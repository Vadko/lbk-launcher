import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { resolveShippedInstaller } from './shipped-installer';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-shipped-installer-'));

function archive(name: string, files: string[]): string {
  const dir = path.join(ROOT, name);
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), '');
  }
  return dir;
}

const RENAMED = archive('renamed', ['BSI_UKR_0.8.8_FULL.exe', 'readme.txt']);
const NESTED = archive('nested', ['Game/install_v2.bat', 'Game/data.pak']);
const TWO_EXES = archive('two', ['setup_a.exe', 'setup_b.exe']);
const NAMED = archive('named', ['setup.exe', 'other.exe']);

afterAll(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

describe('resolveShippedInstaller', () => {
  it.each([
    ['the catalog name when the archive has it', NAMED, 'setup.exe', 'setup.exe'],
    [
      'the only .exe when the catalog name is stale',
      RENAMED,
      'BSI_UKR_0.8.7_FULL.exe',
      'BSI_UKR_0.8.8_FULL.exe',
    ],
    [
      'the only .bat of the same subfolder',
      NESTED,
      'Game\\install.bat',
      'Game/install_v2.bat',
    ],
    [
      'a backslash path the archive has',
      NESTED,
      'Game\\install_v2.bat',
      'Game/install_v2.bat',
    ],
    ['the catalog name when two candidates exist', TWO_EXES, 'setup.exe', 'setup.exe'],
    [
      'the catalog name when the folder is missing',
      RENAMED,
      'Bin/setup.exe',
      'Bin/setup.exe',
    ],
  ])('%s', async (_case, dir, fileName, expected) => {
    expect(await resolveShippedInstaller(dir, fileName)).toBe(expected);
  });
});
