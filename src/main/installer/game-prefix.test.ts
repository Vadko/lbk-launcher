import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { findGamePrefix, findGameProton, gamePrefixEnv } from './game-prefix';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-game-prefix-'));
const STEAM = path.join(ROOT, 'Steam');
const CARD = path.join(ROOT, 'card');
const EGL_PREFIX = path.join(ROOT, 'egl/compat/compatdata/artifact');

const INSTALLED = new Map<number, string>();

vi.mock('@/main/game-detector/steam', () => ({
  getSteamPath: () => STEAM,
  getInstalledSteamGames: () => ({ byAppId: INSTALLED, byFolder: new Map() }),
  findSteamAppId: (file: string) =>
    [...INSTALLED].find(([, dir]) => file.startsWith(`${dir}${path.sep}`))?.[0] ?? null,
}));
vi.mock('@/main/game-detector/egl-v2', () => ({
  findEglPrefix: (file: string) =>
    file.startsWith(path.join(ROOT, 'Games/Epic')) ? EGL_PREFIX : null,
}));

function write(file: string, content = ''): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function installSteamGame(library: string, appId: string, installdir: string): string {
  const gameDir = path.join(library, 'steamapps/common', installdir);
  write(path.join(gameDir, 'setup.exe'));
  INSTALLED.set(Number(appId), gameDir);
  return gameDir;
}

function makePrefix(compatData: string, protonDir: string): void {
  fs.mkdirSync(path.join(compatData, 'pfx'), { recursive: true });
  write(
    path.join(compatData, 'config_info'),
    `9.0-205\n${protonDir}/files/share/fonts/\n${protonDir}/files/share/default_pfx/\n`
  );
}

const PROTON_9 = installSteamGame(STEAM, '2805730', 'Proton 9.0');
const PROTON_EXP = installSteamGame(STEAM, '1493710', 'Proton - Experimental');
const MAIN_GAME = installSteamGame(STEAM, '440', 'Main Game');
const CARD_GAME = installSteamGame(CARD, '620', 'Card Game');
const FRESH_GAME = installSteamGame(CARD, '730', 'Fresh Game');
const ROOT_PREFIX_GAME = installSteamGame(CARD, '840', 'Root Prefix Game');

makePrefix(path.join(STEAM, 'steamapps/compatdata/440'), PROTON_9);
makePrefix(path.join(CARD, 'steamapps/compatdata/620'), PROTON_EXP);
makePrefix(path.join(STEAM, 'steamapps/compatdata/840'), PROTON_9);

const PROTONS = [
  { name: 'Proton 9.0', path: path.join(PROTON_9, 'proton') },
  { name: 'Proton - Experimental', path: path.join(PROTON_EXP, 'proton') },
];

// Steam's choice for app 620 differs from the Proton that last built its prefix.
write(
  path.join(STEAM, 'config/config.vdf'),
  '"InstallConfigStore"\n{\n\t"Software"\n\t{\n\t\t"Valve"\n\t\t{\n\t\t\t"Steam"\n\t\t\t{\n\t\t\t\t"CompatToolMapping"\n\t\t\t\t{\n\t\t\t\t\t"620"\n\t\t\t\t\t{\n\t\t\t\t\t\t"name"\t\t"proton_9"\n\t\t\t\t\t\t"config"\t\t""\n\t\t\t\t\t\t"priority"\t\t"250"\n\t\t\t\t\t}\n\t\t\t\t}\n\t\t\t}\n\t\t}\n\t}\n}\n'
);

afterAll(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

describe('findGamePrefix', () => {
  it.each([
    [
      'a game in the main library',
      path.join(MAIN_GAME, 'setup.exe'),
      path.join(STEAM, 'steamapps/compatdata/440'),
    ],
    [
      'an installer in a subfolder of the game',
      path.join(MAIN_GAME, 'ukr/setup.exe'),
      path.join(STEAM, 'steamapps/compatdata/440'),
    ],
    [
      'a game on another library',
      path.join(CARD_GAME, 'setup.exe'),
      path.join(CARD, 'steamapps/compatdata/620'),
    ],
    [
      'a game never launched: its own library, where Steam will create it',
      path.join(FRESH_GAME, 'setup.exe'),
      path.join(CARD, 'steamapps/compatdata/730'),
    ],
    [
      'a prefix Steam put in its main library',
      path.join(ROOT_PREFIX_GAME, 'setup.exe'),
      path.join(STEAM, 'steamapps/compatdata/840'),
    ],
    ['an EGL game', path.join(ROOT, 'Games/Epic/Game/setup.exe'), EGL_PREFIX],
    ['a folder no store knows', path.join(ROOT, 'Games/Other/setup.exe'), null],
    [
      'a Steam folder the library scan does not list',
      path.join(STEAM, 'steamapps/common/Unknown/setup.exe'),
      null,
    ],
  ])('%s', async (_case, file, expected) => {
    expect(findGamePrefix(file)).toBe(expected);
  });
});

describe('findGameProton', () => {
  it.each([
    ['the Proton that built the prefix', MAIN_GAME, 'Proton 9.0'],
    [
      'the one picked in Steam over the one that built the prefix',
      CARD_GAME,
      'Proton 9.0',
    ],
    ['none for a prefix not created yet', FRESH_GAME, undefined],
  ])('%s', async (_case, gameDir, expected) => {
    const proton = await findGameProton(path.join(gameDir, 'setup.exe'), PROTONS);
    expect(proton?.name).toBe(expected);
  });

  it('skips a Proton that is not installed', async () => {
    const proton = await findGameProton(path.join(MAIN_GAME, 'setup.exe'), [PROTONS[1]]);
    expect(proton).toBeUndefined();
  });
});

describe('gamePrefixEnv', () => {
  it.each([
    [
      'a game that ran under Proton',
      MAIN_GAME,
      {
        STEAM_COMPAT_DATA_PATH: path.join(STEAM, 'steamapps/compatdata/440'),
        WINEPREFIX: path.join(STEAM, 'steamapps/compatdata/440/pfx'),
      },
    ],
    ['a game whose prefix does not exist yet', FRESH_GAME, {}],
  ])('%s', async (_case, gameDir, expected) => {
    expect(gamePrefixEnv(path.join(gameDir, 'install.sh'))).toEqual(expected);
  });
});
