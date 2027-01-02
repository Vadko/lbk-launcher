import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  home: '',
  analytics: true,
  installed: [] as string[],
}));

vi.mock('os', async (importOriginal) => {
  const actual = await importOriginal<typeof os>();
  return { ...actual, homedir: () => state.home };
});
vi.mock('electron', () => ({ app: { getPath: () => state.home } }));
vi.mock('registry-js', () => ({ HKEY: {} }));
vi.mock('./utils/registry', () => ({ getRegistryString: vi.fn() }));
vi.mock('./utils/steam-bridge', () => ({ getSteamBridge: () => Promise.resolve(null) }));
vi.mock('./utils/platform', () => ({
  forCurrentOS: (table: { linux: unknown }) => table.linux,
  getPlatform: () => 'linux',
  isWindows: () => false,
}));
vi.mock('./wine/bottle-steam-roots', () => ({
  bottleInstalledSteamGames: () => [],
  invalidateBottleSteamCaches: () => undefined,
}));
vi.mock('./steam-library-api', () => ({}));
vi.mock('./utils/store-storage', () => ({
  isLocalizationAnalyticsEnabled: () => state.analytics,
}));
vi.mock('./installer/cache', () => ({
  getLocallyInstalledGameIds: () => Promise.resolve(new Set(state.installed)),
}));
vi.mock('./db/database', () => ({
  getDatabase: () => ({
    prepare: () => ({ get: (id: string) => ({ steam_app_id: APPS[id] }) }),
  }),
}));

const APPS: Record<string, number> = { hades: 1145360, portal: 620, portalVoice: 620 };
const HOME_ACCOUNT = '126948360';
const OTHER_ACCOUNT = '99';
const NOW = new Date('2026-12-20T12:00:00Z');
const HOUR = 60;

type Playtimes = Record<number, { minutes?: number; lastPlayed?: Date }>;

let steamRoot = '';
const configFile = (account: string) =>
  path.join(steamRoot, 'userdata', account, 'config', 'localconfig.vdf');
const cacheFile = () => path.join(state.home, 'playtime-cache.json');

const steam64 = (account: string) => String(76561197960265728n + BigInt(account));
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

// Shaped as the current Steam writes it: AutoLogin and a lowercase timestamp, no MostRecent
function logIn(account: string): void {
  const users = [HOME_ACCOUNT, OTHER_ACCOUNT].map((id) => {
    const isCurrent = id === account;
    return `\t"${steam64(id)}"\n\t{\n\t\t"AutoLogin"\t\t"${isCurrent ? 1 : 0}"\n\t\t"timestamp"\t\t"${isCurrent ? 1_700_000_001 : 1_700_000_000}"\n\t}\n`;
  });
  fs.writeFileSync(
    path.join(steamRoot, 'config', 'loginusers.vdf'),
    `"users"\n{\n${users.join('')}}\n`
  );
}

function writePlaytimes(playtimes: Playtimes, account = HOME_ACCOUNT): void {
  const apps = Object.entries(playtimes).map(
    ([appId, { minutes, lastPlayed = new Date() }]) =>
      `"${appId}" { "LastPlayed" "${Math.floor(lastPlayed.getTime() / 1000)}" ${minutes === undefined ? '' : `"Playtime" "${minutes}"`} }`
  );
  fs.writeFileSync(
    configFile(account),
    `"UserLocalConfigStore" { "Software" { "Valve" { "Steam" { "apps" { ${apps.join('\n')} } } } } }`
  );
}

const pass = (minutes: number) => vi.setSystemTime(Date.now() + minutes * 60_000);

// A launcher process: its module state starts empty
async function launch() {
  vi.resetModules();
  const tracker = await import('./playtime-tracker');
  const recovered = await tracker.recordPlaytimeAtSessionStart();
  return { recovered, quit: () => tracker.calculatePlaytimeDeltas() };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  state.home = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-playtime-'));
  state.analytics = true;
  state.installed = ['hades', 'portal'];
  steamRoot = path.join(state.home, '.steam', 'steam');
  for (const dir of [
    'appcache',
    'config',
    'steamapps',
    `userdata/${HOME_ACCOUNT}/config`,
    `userdata/${OTHER_ACCOUNT}/config`,
  ]) {
    fs.mkdirSync(path.join(steamRoot, dir), { recursive: true });
  }
  logIn(HOME_ACCOUNT);
});

afterEach(() => {
  vi.useRealTimers();
  fs.rmSync(state.home, { recursive: true, force: true });
});

describe('playtime of a session', () => {
  it('reports what was played between the start and the exit', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 1_000, lastPlayed: minutesAgo(5_000) } });
    const session = await launch();
    pass(3 * HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 1_170 } });

    expect(session.recovered).toEqual([]);
    expect(await session.quit()).toEqual([
      { gameId: 'hades', steamAppId: APPS.hades, deltaMinutes: 170 },
    ]);
    expect(fs.existsSync(cacheFile())).toBe(false);
  });

  it('counts the first play of a game Steam had no playtime for', async () => {
    writePlaytimes({});
    const session = await launch();
    pass(HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 45 } });

    expect(await session.quit()).toMatchObject([{ gameId: 'hades', deltaMinutes: 45 }]);
  });

  it('counts a game that was running before the launcher started', async () => {
    writePlaytimes({
      [APPS.hades]: { minutes: 1_000, lastPlayed: minutesAgo(5 * HOUR) },
    });
    const session = await launch();
    pass(20);
    writePlaytimes({ [APPS.hades]: { minutes: 1_000 + 5 * HOUR + 15 } });

    expect(await session.quit()).toMatchObject([{ deltaMinutes: 5 * HOUR + 15 }]);
  });

  it('counts the first play of a game that was running before the launcher started', async () => {
    writePlaytimes({ [APPS.hades]: { lastPlayed: minutesAgo(5 * HOUR) } });
    const session = await launch();
    pass(20);
    writePlaytimes({ [APPS.hades]: { minutes: 5 * HOUR + 15 } });

    expect(await session.quit()).toMatchObject([{ deltaMinutes: 5 * HOUR + 15 }]);
  });

  it('gives two translations of one game the same playtime', async () => {
    state.installed = ['portal', 'portalVoice'];
    writePlaytimes({ [APPS.portal]: { minutes: 100, lastPlayed: minutesAgo(5_000) } });
    const session = await launch();
    pass(HOUR);
    writePlaytimes({ [APPS.portal]: { minutes: 155 } });

    expect(await session.quit()).toMatchObject([
      { gameId: 'portal', deltaMinutes: 55 },
      { gameId: 'portalVoice', deltaMinutes: 55 },
    ]);
  });

  it('counts two games that ran at once', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 1_000 }, [APPS.portal]: { minutes: 500 } });
    const session = await launch();
    pass(3 * HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 1_170 }, [APPS.portal]: { minutes: 540 } });

    expect(await session.quit()).toMatchObject([
      { gameId: 'hades', deltaMinutes: 170 },
      { gameId: 'portal', deltaMinutes: 40 },
    ]);
  });

  it('reports a crashed session at the next start', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 1_000, lastPlayed: minutesAgo(5_000) } });
    await launch();
    pass(2 * HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 1_090 } });
    pass(24 * HOUR);

    const next = await launch();
    expect(next.recovered).toMatchObject([{ gameId: 'hades', deltaMinutes: 90 }]);
    expect(await next.quit()).toEqual([]);
  });

  it('recovers a cache an older version left without an account', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 1_090 } });
    fs.writeFileSync(
      cacheFile(),
      JSON.stringify({
        sessionStart: minutesAgo(2 * HOUR).toISOString(),
        entries: [{ steamAppId: APPS.hades, gameId: 'hades', playtimeAtStart: 1_000 }],
      })
    );

    expect((await launch()).recovered).toMatchObject([{ deltaMinutes: 90 }]);
  });
});

describe('playtime that was not played in the session', () => {
  it.each([
    ['is missing', () => fs.rmSync(configFile(HOME_ACCOUNT), { force: true })],
    ['is empty', () => fs.writeFileSync(configFile(HOME_ACCOUNT), '')],
    [
      'is cut off',
      () =>
        fs.writeFileSync(
          configFile(HOME_ACCOUNT),
          '"UserLocalConfigStore" { "Software" {'
        ),
    ],
    [
      'has no apps yet',
      () => fs.writeFileSync(configFile(HOME_ACCOUNT), '"UserLocalConfigStore" { }'),
    ],
  ])('records nothing when the Steam file %s at the start', async (_, arrange) => {
    arrange();
    const session = await launch();
    pass(HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 50 } });

    expect(await session.quit()).toEqual([]);
  });

  it('leaves out lifetime totals Steam downloads from the account', async () => {
    writePlaytimes({});
    const session = await launch();
    pass(3 * HOUR);
    writePlaytimes({
      [APPS.hades]: { minutes: 90, lastPlayed: minutesAgo(90 * 24 * HOUR) },
      [APPS.portal]: { minutes: 60 },
    });

    expect(await session.quit()).toEqual([
      { gameId: 'portal', steamAppId: APPS.portal, deltaMinutes: 60 },
    ]);
  });

  it('leaves out a lifetime total of a game that was also played now', async () => {
    writePlaytimes({});
    const session = await launch();
    pass(3 * HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 9_000 } });

    expect(await session.quit()).toEqual([]);
  });

  it('gives a total that arrived late no time after the game was closed', async () => {
    writePlaytimes({});
    await launch();
    pass(2 * HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 715 } });
    pass(12 * HOUR);

    expect((await launch()).recovered).toEqual([]);
  });

  it('compares with the account the session started on after a switch', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 10 } });
    writePlaytimes({ [APPS.hades]: { minutes: 60 } }, OTHER_ACCOUNT);
    const session = await launch();
    pass(3 * HOUR);
    writePlaytimes({ [APPS.hades]: { minutes: 35 } });
    logIn(OTHER_ACCOUNT);
    writePlaytimes({ [APPS.hades]: { minutes: 70 } }, OTHER_ACCOUNT);

    expect(await session.quit()).toMatchObject([{ deltaMinutes: 25 }]);
  });
});

describe('a Steam file that cannot be read', () => {
  it('leaves the session to the next start when it happens at the exit', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 1_000, lastPlayed: minutesAgo(5_000) } });
    const session = await launch();
    pass(2 * HOUR);
    fs.rmSync(configFile(HOME_ACCOUNT));
    expect(await session.quit()).toEqual([]);

    writePlaytimes({ [APPS.hades]: { minutes: 1_090 } });
    expect((await launch()).recovered).toMatchObject([{ deltaMinutes: 90 }]);
  });

  it('ends a crashed session at the next start all the same', async () => {
    writePlaytimes({ [APPS.hades]: { minutes: 1_000 } });
    await launch();
    fs.rmSync(configFile(HOME_ACCOUNT));

    expect((await launch()).recovered).toEqual([]);
    expect(fs.existsSync(cacheFile())).toBe(false);
  });
});

it('reads nothing with product analytics off, and drops the cache', async () => {
  writePlaytimes({ [APPS.hades]: { minutes: 1_000 } });
  await launch();
  state.analytics = false;
  pass(HOUR);
  writePlaytimes({ [APPS.hades]: { minutes: 1_050 } });

  expect((await launch()).recovered).toEqual([]);
  expect(fs.existsSync(cacheFile())).toBe(false);
});
