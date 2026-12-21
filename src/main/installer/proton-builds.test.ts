import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { findProtons } from './proton-builds';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-proton-builds-'));
const STEAM = path.join(ROOT, 'Steam');
const EXTRA = path.join(ROOT, 'extra');

function tool(dir: string, withProton = true): string {
  fs.mkdirSync(dir, { recursive: true });
  if (withProton) {
    fs.writeFileSync(path.join(dir, 'proton'), '#!/usr/bin/env python3\n');
  }
  return dir;
}

const COMMON = path.join(STEAM, 'steamapps/common');
const GAMES = new Map([
  ['Proton 9.0', tool(path.join(COMMON, 'Proton 9.0'))],
  ['Proton 10.0', tool(path.join(COMMON, 'Proton 10.0'))],
  ['Proton 9.0 (Beta)', tool(path.join(COMMON, 'Proton 9.0 (Beta)'))],
  ['Proton - Experimental', tool(path.join(COMMON, 'Proton - Experimental'))],
  ['Some Game', tool(path.join(COMMON, 'Some Game'))],
]);
tool(path.join(STEAM, 'compatibilitytools.d/GE-Proton9-27'));
tool(path.join(STEAM, 'compatibilitytools.d/GE-Proton10-34'));
tool(path.join(STEAM, 'compatibilitytools.d/LegacyRuntime'), false);
tool(path.join(EXTRA, 'proton-cachyos'));
tool(path.join(EXTRA, 'GE-Proton10-34'));

vi.mock('@/main/game-detector/steam', () => ({
  getAllInstalledSteamGames: () => GAMES,
  getSteamPath: () => STEAM,
}));
vi.mock('@/main/utils/platform', () => ({ isLinux: () => true }));
vi.stubEnv('STEAM_EXTRA_COMPAT_TOOLS_PATHS', `${EXTRA}:${path.join(ROOT, 'missing')}`);

afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(ROOT, { recursive: true, force: true });
});

describe('findProtons', () => {
  it('lists Steam builds by number, then custom tools with a proton script', () => {
    expect(findProtons()).toEqual([
      { name: 'Proton 10.0', path: path.join(COMMON, 'Proton 10.0/proton') },
      { name: 'Proton 9.0', path: path.join(COMMON, 'Proton 9.0/proton') },
      {
        name: 'Proton - Experimental',
        path: path.join(COMMON, 'Proton - Experimental/proton'),
      },
      {
        name: 'proton-cachyos',
        path: path.join(EXTRA, 'proton-cachyos/proton'),
      },
      {
        name: 'GE-Proton10-34',
        path: path.join(STEAM, 'compatibilitytools.d/GE-Proton10-34/proton'),
      },
      {
        name: 'GE-Proton9-27',
        path: path.join(STEAM, 'compatibilitytools.d/GE-Proton9-27/proton'),
      },
    ]);
  });
});
