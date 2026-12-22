import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { protonOfCompatTool } from './steam-compat-tool';

vi.mock('@/main/game-detector/steam', () => ({ getSteamPath: () => null }));

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-compat-tool-'));

function build(name: string, internalName?: string) {
  const dir = path.join(ROOT, name);
  fs.mkdirSync(dir, { recursive: true });
  if (internalName) {
    fs.writeFileSync(
      path.join(dir, 'compatibilitytool.vdf'),
      `"compatibilitytools"\n{\n  "compat_tools"\n  {\n    "${internalName}"\n    {\n      "install_path" "."\n      "display_name" "${name}"\n    }\n  }\n}\n`
    );
  }
  return { name, path: path.join(dir, 'proton') };
}

const PROTONS = [
  build('Proton 11.0'),
  build('Proton 10.0'),
  build('Proton 9.0'),
  build('Proton 6.3'),
  build('Proton 5.13'),
  build('Proton - Experimental'),
  build('Proton Hotfix'),
  build('GE-Proton10-34', 'GE-Proton10-34'),
  build('proton-cachyos-10', 'proton-cachyos'),
  build('GE-Proton9-27'),
];

afterAll(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

describe('protonOfCompatTool', () => {
  it.each([
    ['proton_11', 'Proton 11.0'],
    ['proton_10', 'Proton 10.0'],
    ['proton_9', 'Proton 9.0'],
    ['proton_63', 'Proton 6.3'],
    ['proton_513', 'Proton 5.13'],
    ['proton_experimental', 'Proton - Experimental'],
    ['proton_hotfix', 'Proton Hotfix'],
    ['GE-Proton10-34', 'GE-Proton10-34'],
    ['proton-cachyos', 'proton-cachyos-10'],
    ['GE-Proton9-27', 'GE-Proton9-27'],
    ['proton_8', undefined],
    ['steamlinuxruntime_sniper', undefined],
  ])('%s', (tool, expected) => {
    expect(protonOfCompatTool(tool, PROTONS)?.name).toBe(expected);
  });
});
