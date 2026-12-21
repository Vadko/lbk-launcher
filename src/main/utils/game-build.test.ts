import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { resolveGameBuildOs } from './game-build';

const mocks = vi.hoisted(() => ({ runPrefix: vi.fn() }));

vi.mock('@/main/game-detector/steam', () => ({ getSteamPath: () => null }));
vi.mock('@/main/installer/game-prefix', () => ({
  findRunGamePrefix: mocks.runPrefix,
}));
vi.mock('@/main/wine/prefixes', () => ({ winePrefixRefOf: () => null }));
vi.mock('@/main/utils/platform', () => ({ getPlatform: () => 'linux' }));

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-game-build-'));
const ELF = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0]);

function gameDir(name: string, files: Record<string, Buffer | string>): string {
  const dir = path.join(ROOT, name);
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), content);
  }
  return dir;
}

// A translation's patcher left both its builds at the root; the game's exe sits two levels down.
const LEFTOVER = gameDir('leftover', {
  patcher: ELF,
  'patcher.exe': 'MZ',
  'bin/x64/witcher3.exe': 'MZ',
});
const NATIVE = gameDir('native', { 'game.x86_64': ELF });

afterAll(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

describe('resolveGameBuildOs', () => {
  it.each([
    ['an inconclusive folder Proton ran', LEFTOVER, '/compatdata/292030', 'windows'],
    ['an inconclusive folder no Proton ran', LEFTOVER, null, 'linux'],
    ['a native build, whatever the prefix', NATIVE, '/compatdata/1', 'linux'],
  ])('%s', async (_case, dir, prefix, expected) => {
    mocks.runPrefix.mockResolvedValue(prefix);
    expect(await resolveGameBuildOs(dir, 292030)).toBe(expected);
  });
});
