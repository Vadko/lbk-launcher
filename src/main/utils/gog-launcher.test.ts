import { EventEmitter } from 'node:events';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { launchRegisteredGogGame } from './gog-launcher';

const mocks = vi.hoisted(() => ({ spawn: vi.fn(), find: vi.fn() }));

vi.mock('node:child_process', () => ({ spawn: mocks.spawn }));
vi.mock('./platform', () => ({ isMacOS: () => false, isWindows: () => true }));
vi.mock('../game-detector/gog-registry', () => ({ findGogRegistryGame: mocks.find }));

let dir: string;

function spawnEmits(event: 'spawn' | 'error') {
  mocks.spawn.mockImplementation(() => {
    const child = Object.assign(new EventEmitter(), { unref: vi.fn() });
    queueMicrotask(() => child.emit(event, new Error('EACCES')));
    return child;
  });
}

function registered(values: Record<string, unknown>) {
  mocks.find.mockReturnValue({
    installationPath: dir,
    exe: path.join(dir, 'game.exe'),
    launchParam: '',
    workingDir: null,
    ...values,
  });
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-gog-'));
  fs.writeFileSync(path.join(dir, 'game.exe'), '');
  fs.mkdirSync(path.join(dir, 'DOSBOX'));
  mocks.spawn.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

it('passes the registered command line as it is, from the registered folder', async () => {
  spawnEmits('spawn');
  const launchParam = '-conf "..\\dosbox hospital.conf" -noconsole';
  registered({ launchParam, workingDir: path.join(dir, 'DOSBOX') });

  expect(await launchRegisteredGogGame(dir)).toBe(true);
  const exe = path.join(dir, 'game.exe');
  expect(mocks.spawn).toHaveBeenCalledWith(
    exe,
    [launchParam],
    expect.objectContaining({
      argv0: `"${exe}"`,
      windowsVerbatimArguments: true,
      cwd: path.join(dir, 'DOSBOX'),
    })
  );
});

it('starts in the folder of the executable when the registered one is gone', async () => {
  spawnEmits('spawn');
  registered({ workingDir: path.join(dir, 'gone') });

  expect(await launchRegisteredGogGame(dir)).toBe(true);
  expect(mocks.spawn).toHaveBeenCalledWith(
    path.join(dir, 'game.exe'),
    [],
    expect.objectContaining({ cwd: dir })
  );
});

it('answers false when the process does not start', async () => {
  spawnEmits('error');
  registered({});
  expect(await launchRegisteredGogGame(dir)).toBe(false);
});

it.each([
  ['the game is not registered', () => mocks.find.mockReturnValue(null)],
  ['no executable is registered', () => registered({ exe: null })],
  ['the executable is gone', () => registered({ exe: path.join(dir, 'gone.exe') })],
])('starts nothing when %s', async (_name, arrange) => {
  arrange();
  expect(await launchRegisteredGogGame(dir)).toBe(false);
  expect(mocks.spawn).not.toHaveBeenCalled();
});
