import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { launchBattleNetGame } from './battlenet-launcher';

const EXE = 'C:\\Program Files (x86)\\Battle.net\\Battle.net.exe';
const START = Date.UTC(2026, 11, 12, 12);
const DIR = 'C:\\Program Files (x86)\\StarCraft';
const S1 = { uid: 's1', productCode: 's1', installDir: DIR };

const client = vi.hoisted(() => ({
  exe: null as string | null,
  pids: [] as number[] | null,
  failSpawn: false,
  spawn: vi.fn(),
}));

vi.mock('node:child_process', () => ({ spawn: client.spawn }));

// Fake timers patch the global setTimeout, which node:timers/promises does not go through
vi.mock('node:timers/promises', () => ({
  setTimeout: (ms: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    }),
}));

vi.mock('../game-detector/battlenet', () => ({
  getBattleNetClientPath: () => client.exe,
}));

vi.mock('./processes-under-dir', () => ({
  watchGameProcesses: (dir: string) => async () => (dir === DIR ? client.pids : []),
}));

const sentArgs = () => client.spawn.mock.calls.map((call) => call[1]);

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  client.exe = EXE;
  client.pids = [];
  client.failSpawn = false;
  client.spawn.mockReset();
  client.spawn.mockImplementation(() => {
    const child = Object.assign(new EventEmitter(), { unref: () => undefined });
    queueMicrotask(() =>
      client.failSpawn
        ? child.emit('error', new Error('spawn EACCES'))
        : child.emit('spawn')
    );
    return child;
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('launchBattleNetGame', () => {
  it('sends the case-sensitive exec code as one argument, detached', async () => {
    expect(await launchBattleNetGame(S1)).toEqual({
      success: true,
    });
    // One argv element; Node quotes it into "--exec=launch S1" on the command line
    expect(client.spawn).toHaveBeenCalledWith(EXE, ['--exec=launch S1'], {
      detached: true,
      stdio: 'ignore',
    });
  });

  it('resends every 2 s until a new process runs from the game folder', async () => {
    await launchBattleNetGame(S1);

    await vi.advanceTimersByTimeAsync(2_000);
    expect(client.spawn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(client.spawn).toHaveBeenCalledTimes(3);

    client.pids = [100];
    await vi.advanceTimersByTimeAsync(12_000);
    expect(client.spawn).toHaveBeenCalledTimes(3);
    expect(sentArgs()).toEqual(Array(3).fill(['--exec=launch S1']));
  });

  it('stops at the first check once the game runs', async () => {
    await launchBattleNetGame(S1);
    client.pids = [100];

    await vi.advanceTimersByTimeAsync(10_000);
    expect(client.spawn).toHaveBeenCalledTimes(1);
  });

  it('skips a resend while the process list cannot be read, then goes on', async () => {
    await launchBattleNetGame(S1);
    client.pids = null;
    await vi.advanceTimersByTimeAsync(4_000);
    expect(client.spawn).toHaveBeenCalledTimes(1);

    client.pids = [];
    await vi.advanceTimersByTimeAsync(2_000);
    expect(client.spawn).toHaveBeenCalledTimes(2);
  });

  it('waits out the previous run still exiting, then resends until the new one runs', async () => {
    client.pids = [50];
    await launchBattleNetGame(S1);

    await vi.advanceTimersByTimeAsync(4_000);
    expect(client.spawn).toHaveBeenCalledTimes(1);

    client.pids = [];
    await vi.advanceTimersByTimeAsync(4_000);
    expect(client.spawn).toHaveBeenCalledTimes(3);

    client.pids = [60];
    await vi.advanceTimersByTimeAsync(10_000);
    expect(client.spawn).toHaveBeenCalledTimes(3);
  });

  it('stops without resending when the game was already running', async () => {
    client.pids = [50];
    await launchBattleNetGame(S1);

    await vi.advanceTimersByTimeAsync(60_000);
    client.pids = [];
    await vi.advanceTimersByTimeAsync(20_000);
    expect(client.spawn).toHaveBeenCalledTimes(1);
  });

  it('gives up 60 s after the first send', async () => {
    await launchBattleNetGame(S1);

    await vi.advanceTimersByTimeAsync(120_000);
    // Sends at 0, 2, ..., 58 s; the check at 60 s ends it
    expect(client.spawn).toHaveBeenCalledTimes(30);
  });

  it('finds the code from the uid the registry fallback carries', async () => {
    await launchBattleNetGame({ uid: 'prometheus', productCode: null, installDir: DIR });
    expect(sentArgs()).toEqual([['--exec=launch Pro']]);
  });

  it("opens the game's page for a product without a known code", async () => {
    expect(
      await launchBattleNetGame({ uid: 'aqua', productCode: 'aqua', installDir: DIR })
    ).toEqual({
      success: true,
    });

    await vi.advanceTimersByTimeAsync(10_000);
    expect(sentArgs()).toEqual([['--game=aqua']]);
  });

  it('fails without Battle.net.exe', async () => {
    client.exe = null;
    expect(await launchBattleNetGame(S1)).toMatchObject({
      success: false,
    });
    expect(client.spawn).not.toHaveBeenCalled();
  });

  it('fails when Battle.net.exe does not start, without resending', async () => {
    client.failSpawn = true;
    expect(await launchBattleNetGame(S1)).toMatchObject({
      success: false,
    });

    await vi.advanceTimersByTimeAsync(10_000);
    expect(client.spawn).toHaveBeenCalledTimes(1);
  });
});
