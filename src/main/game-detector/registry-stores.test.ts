import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type * as RegistryJs from 'registry-js';
import { HKEY } from 'registry-js';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getRegistryString } from '../utils/registry';
import { encodeProductDb } from './battlenet-product-db.fixture';

vi.mock('../utils/platform', () => ({
  isLinux: () => false,
  isMacOS: () => false,
  isWindows: () => true,
}));

const registry = vi.hoisted(() => ({
  // `HIVE\key` -> string values; parent keys exist implicitly, as in the real registry
  keys: new Map<string, Record<string, string>>(),
}));

vi.mock('registry-js', async (importOriginal) => {
  const actual = await importOriginal<typeof RegistryJs>();
  return {
    ...actual,
    enumerateValuesSafe: (hive: HKEY, key: string) => {
      // Each key also holds a binary value, which the native module returns as a hole
      const values = new Array<RegistryJs.RegistryValue>(1);
      for (const [name, data] of Object.entries(
        registry.keys.get(`${hive}\\${key}`) ?? {}
      )) {
        values.push({ name, type: actual.RegistryValueType.REG_SZ, data });
      }
      return values;
    },
    enumerateKeysSafe: (hive: HKEY, key: string) => {
      const prefix = `${hive}\\${key}\\`.toLowerCase();
      const children = [...registry.keys.keys()]
        .filter((path) => path.toLowerCase().startsWith(prefix))
        .map((path) => path.slice(prefix.length).split('\\')[0]);
      return [...new Set(children)];
    },
  };
});

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof fs>();
  return {
    ...actual,
    existsSync: (file: string) => file.replace(/\\/g, '/').startsWith('/games/'),
    readdirSync: () => [],
  };
});

function setKey(key: string, values: Record<string, string>) {
  registry.keys.set(`${HKEY.HKEY_LOCAL_MACHINE}\\SOFTWARE\\${key}`, values);
}

beforeEach(() => {
  registry.keys.clear();
  vi.resetModules();
});

describe('getRegistryString', () => {
  it('matches value names case-insensitively and returns null when missing', () => {
    setKey('Valve\\Steam', { InstallPath: 'D:\\Games\\Steam' });
    const key = 'SOFTWARE\\Valve\\Steam';
    expect(getRegistryString(HKEY.HKEY_LOCAL_MACHINE, key, 'installpath')).toBe(
      'D:\\Games\\Steam'
    );
    expect(getRegistryString(HKEY.HKEY_LOCAL_MACHINE, key, 'Missing')).toBeNull();
    expect(getRegistryString(HKEY.HKEY_CURRENT_USER, key, 'InstallPath')).toBeNull();
  });
});

describe('Rockstar', () => {
  beforeEach(() => {
    setKey('WOW6432Node\\Rockstar Games\\Launcher', { InstallFolder: '/games/Launcher' });
    setKey('WOW6432Node\\Rockstar Games\\Grand Theft Auto V', {
      InstallFolder: '/games/Grand Theft Auto V\\',
    });
    setKey('WOW6432Node\\Rockstar Games\\GTAV Enhanced', {
      InstallFolder: '/games/New folder/Grand Theft Auto V Enhanced',
    });
    setKey('WOW6432Node\\Rockstar Games\\Max Payne 3', {
      InstallFolder: '/elsewhere/MP3',
    });
    setKey('Rockstar Games\\Max Payne 3', { InstallFolder: '/games/MaxPayne3' });
  });

  it('lists every registered game whose folder exists, without the launcher', async () => {
    const { getInstalledRockstarGamePaths } = await import('./rockstar');
    expect(getInstalledRockstarGamePaths().sort()).toEqual([
      'Grand Theft Auto V',
      'Grand Theft Auto V Enhanced',
      'MaxPayne3',
    ]);
  });

  it.each([
    ['Grand Theft Auto V Enhanced', '/games/New folder/Grand Theft Auto V Enhanced'],
    ['grand theft auto v', '/games/Grand Theft Auto V'],
    ['Grand Theft Auto', null],
    ['Launcher', null],
  ])('finds %s by its exact folder name', async (folder, expected) => {
    const { findRockstarGame } = await import('./rockstar');
    expect(findRockstarGame(folder)).toBe(expected);
  });

  it('does not take Legacy for Enhanced', async () => {
    registry.keys.delete(
      `${HKEY.HKEY_LOCAL_MACHINE}\\SOFTWARE\\WOW6432Node\\Rockstar Games\\GTAV Enhanced`
    );
    const { findRockstarGame } = await import('./rockstar');
    expect(findRockstarGame('Grand Theft Auto V Enhanced')).toBeNull();
  });
});

describe('Ubisoft Connect', () => {
  it('takes install ids from subkeys', async () => {
    setKey('WOW6432Node\\Ubisoft\\Launcher\\Installs\\635', {
      InstallDir: '/games/Far Cry 3/',
    });
    setKey('WOW6432Node\\Ubisoft\\Launcher\\Installs\\720', {
      InstallDir: '/gone/Old Game',
    });

    const uplay = await import('./uplay');
    expect(uplay.getInstalledUplayGamePaths()).toEqual(['Far Cry 3']);
    expect(uplay.getUplayGameId('/games/Far Cry 3')).toBe('635');
    // uplay.ts rewrites the registry's forward slashes to path.sep.
    expect(uplay.findUplayGame('far cry 3')).toBe(path.normalize('/games/Far Cry 3'));
  });
});

describe('EA app', () => {
  it('walks nested keys and dedupes the same folder', async () => {
    setKey('WOW6432Node\\Electronic Arts\\Battlefield 1', {
      'Install Dir': '/games/Battlefield 1\\',
    });
    setKey('Electronic Arts\\Electronic Arts\\Battlefield 1', {
      'Install Dir': '/games/Battlefield 1',
    });
    setKey('Electronic Arts\\Dead Space', { 'Install Dir': '/games/Dead Space' });
    setKey('Electronic Arts\\EA Desktop', { Version: '13.0' });

    const { getInstalledEAGamePaths } = await import('./ea');
    expect(getInstalledEAGamePaths().sort()).toEqual(['Battlefield 1', 'Dead Space']);
  });
});

describe('GOG registry', () => {
  const game = (id: string, values: Record<string, string>, view = 'WOW6432Node\\') =>
    setKey(`${view}GOG.com\\Games\\${id}`, values);

  it('finds games installed without Galaxy and skips DLC and gone folders', async () => {
    game('1207658924', { gameName: 'Unreal Gold', path: '/games/Unreal Gold\\' });
    game('1207658924', { gameName: 'Unreal Gold', path: '/games/Unreal Gold' }, '');
    game('1', { gameName: 'DLC', path: '/games/Dlc', dependsOn: '1207658924' });
    game('2', { gameName: 'Gone', path: '/gone/Gone' });

    const gog = await import('./gog');
    expect(gog.getInstalledGOGGamePaths()).toEqual(['Unreal Gold']);
    expect(gog.findGOGGame('Unreal Gold')).toBe('/games/Unreal Gold');
    expect(gog.getGogLibrary()).toEqual(['Unreal Gold']);
    expect(gog.findGOGGame('Dlc')).toBeNull();
    // Galaxy starts only games from its own database
    expect(gog.getGOGGameId('/games/Unreal Gold')).toBeNull();
  });

  it('lists a game under its catalog title, as a Galaxy one', async () => {
    game('1', { gameName: 'Darksiders II Deathinitive Edition', path: '/games/DS2' });

    const { getGogLibrary } = await import('./gog');
    expect(getGogLibrary()).toEqual(['Darksiders 2: Deathinitive edition']);
  });

  it.each([
    ['another game', { productId: 2, installationPath: '/games/Other' }, ['Unreal']],
    ['the same id', { productId: 1, installationPath: '/games/Moved' }, []],
    ['the same folder', { productId: 2, installationPath: '/games/unreal' }, []],
    ['the same id, folder gone', { productId: 1, installationPath: '/gone' }, ['Unreal']],
  ])('adds to a Galaxy that lists %s', async (_name, galaxyGame, expected) => {
    game('1', { gameName: 'Unreal', path: '/games/Unreal' });

    const { getGogGamesMissingFromGalaxy } = await import('./gog-registry');
    expect(getGogGamesMissingFromGalaxy([galaxyGame]).map((g) => g.title)).toEqual(
      expected
    );
  });

  it('reads what a launch without Galaxy needs', async () => {
    game('1', {
      path: '/games/Theme Hospital',
      exe: '/games/Theme Hospital/DOSBOX/DOSBox.exe',
      launchParam: '-conf "..\\dosbox hospital.conf" -noconsole',
      workingDir: '/games/Theme Hospital/DOSBOX',
    });

    const { findGogRegistryGame } = await import('./gog-registry');
    expect(findGogRegistryGame('/games/theme hospital')).toEqual({
      productId: 1,
      title: 'Theme Hospital',
      installationPath: '/games/Theme Hospital',
      exe: '/games/Theme Hospital/DOSBOX/DOSBox.exe',
      launchParam: '-conf "..\\dosbox hospital.conf" -noconsole',
      workingDir: '/games/Theme Hospital/DOSBOX',
    });
    expect(findGogRegistryGame('/games/Other')).toBeNull();
  });
});

describe('Battle.net', () => {
  const uninstallKey = (name: string) =>
    `WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${name}`;
  const blizzardUninstaller = (uid: string) =>
    `"C:\\ProgramData\\Battle.net\\Agent\\Blizzard Uninstaller.exe" --lang=enUS --uid=${uid} --displayname="Game"`;

  const programData = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-battlenet-'));

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(path.join(programData, 'Battle.net'), { recursive: true, force: true });
  });

  afterAll(() => {
    fs.rmSync(programData, { recursive: true, force: true });
  });

  function writeProductDb(db: Buffer) {
    const agentDir = path.join(programData, 'Battle.net', 'Agent');
    fs.mkdirSync(agentDir, { recursive: true });
    fs.writeFileSync(path.join(agentDir, 'product.db'), db);
    vi.stubEnv('PROGRAMDATA', programData);
  }

  it('falls back to Blizzard uninstall entries when product.db is missing', async () => {
    vi.stubEnv('PROGRAMDATA', programData);
    setKey(uninstallKey('StarCraft'), {
      Publisher: 'Blizzard Entertainment',
      InstallLocation: '/games/StarCraft',
      UninstallString: blizzardUninstaller('s1'),
    });
    setKey(uninstallKey('Battle.net'), {
      InstallLocation: '/games/Battle.net',
      UninstallString: blizzardUninstaller('battle.net'),
    });
    setKey(uninstallKey('Other'), {
      InstallLocation: '/games/Other',
      UninstallString: 'MsiExec.exe /X{0000}',
    });
    setKey('Microsoft\\Windows\\CurrentVersion\\Uninstall\\Diablo IV', {
      InstallLocation: '/games/Diablo IV',
      UninstallString: blizzardUninstaller('fenris'),
    });

    const battlenet = await import('./battlenet');
    expect(battlenet.getInstalledBattleNetGamePaths().sort()).toEqual([
      'Diablo IV',
      'StarCraft',
    ]);
    expect(battlenet.findBattleNetGame('starcraft')).toBe(
      path.normalize('/games/StarCraft')
    );
    expect(battlenet.findBattleNetGame('Overwatch')).toBeNull();
  });

  it('merges product.db with the registry and drops missing or unfinished installs', async () => {
    writeProductDb(
      encodeProductDb([
        {
          uid: 'fenris',
          productCode: 'fen',
          installPath: '/games/Diablo IV/',
          installed: true,
        },
        {
          uid: 'pro',
          productCode: 'pro',
          installPath: '/gone/Overwatch',
          installed: true,
        },
        {
          uid: 'wow',
          productCode: 'wow',
          installPath: '/games/World of Warcraft',
          installed: false,
        },
      ])
    );
    setKey(uninstallKey('Diablo IV'), {
      InstallLocation: '/games/diablo iv',
      UninstallString: blizzardUninstaller('fenris'),
    });
    setKey(uninstallKey('StarCraft'), {
      InstallLocation: '/games/StarCraft',
      UninstallString: blizzardUninstaller('s1'),
    });
    setKey(uninstallKey('World of Warcraft'), {
      InstallLocation: '/games/World of Warcraft',
      UninstallString: blizzardUninstaller('wow'),
    });

    const battlenet = await import('./battlenet');
    expect(battlenet.getInstalledBattleNetGamePaths()).toEqual([
      'Diablo IV',
      'StarCraft',
    ]);
    expect(battlenet.findBattleNetGame('DIABLO IV')).toBe(
      path.normalize('/games/Diablo IV')
    );
  });

  it('finds the product and Battle.net.exe for a launch', async () => {
    writeProductDb(
      encodeProductDb([
        {
          uid: 'fenris',
          productCode: 'fenris',
          installPath: '/games/Diablo IV',
          installed: true,
        },
        {
          uid: 'battle.net',
          productCode: 'bna',
          installPath: '/games/Battle.net',
          installed: true,
        },
      ])
    );
    setKey(uninstallKey('StarCraft'), {
      InstallLocation: '/games/StarCraft',
      UninstallString: blizzardUninstaller('s1'),
    });
    setKey(uninstallKey('Battle.net'), {
      InstallLocation: '/games/Elsewhere',
      UninstallString: blizzardUninstaller('battle.net'),
    });

    const battlenet = await import('./battlenet');
    expect(battlenet.getBattleNetProduct('/games/diablo iv')).toEqual({
      uid: 'fenris',
      productCode: 'fenris',
    });
    expect(battlenet.getBattleNetProduct('/games/StarCraft')).toEqual({
      uid: 's1',
      productCode: null,
    });
    expect(battlenet.getBattleNetProduct('/games/Overwatch')).toBeNull();
    expect(battlenet.getBattleNetClientPath()).toBe(
      path.join(path.normalize('/games/Battle.net'), 'Battle.net.exe')
    );
  });

  it("takes Battle.net.exe from the app's uninstall entry without product.db", async () => {
    vi.stubEnv('PROGRAMDATA', programData);
    setKey(uninstallKey('Battle.net'), {
      InstallLocation: '/games/Battle.net\\',
      UninstallString: blizzardUninstaller('battle.net'),
    });

    const battlenet = await import('./battlenet');
    expect(battlenet.getBattleNetClientPath()).toBe(
      path.join(path.normalize('/games/Battle.net'), 'Battle.net.exe')
    );
  });

  it('finds no Battle.net.exe when the app is not installed', async () => {
    vi.stubEnv('PROGRAMDATA', programData);
    setKey(uninstallKey('Battle.net'), { InstallLocation: '/gone/Battle.net' });

    const battlenet = await import('./battlenet');
    expect(battlenet.getBattleNetClientPath()).toBeNull();
  });
});
