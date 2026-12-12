import { describe, expect, it } from 'vitest';
import { gameProcessIds, parseProcessList } from './processes-under-dir';

const DIR = 'C:\\Program Files (x86)\\StarCraft';
const EXES = new Set(['starcraft.exe', 'starcraft launcher.exe']);

describe('parseProcessList', () => {
  it('reads pid, name and path, a missing path as null', () => {
    expect(
      parseProcessList(
        '\uFEFF4\tSystem\t\r\n15696\tStarCraft.exe\tC:\\Program Files (x86)\\StarCraft\\x86_64\\StarCraft.exe\r\n\r\nnot a row\n'
      )
    ).toEqual([
      { pid: 4, name: 'system', path: null },
      {
        pid: 15696,
        name: 'starcraft.exe',
        path: 'C:\\Program Files (x86)\\StarCraft\\x86_64\\StarCraft.exe',
      },
    ]);
  });
});

describe('gameProcessIds', () => {
  it('finds an exe in a subfolder of the game, case-insensitively', () => {
    const processes = parseProcessList(
      '1\texplorer.exe\tC:\\Windows\\explorer.exe\n2\tStarCraft.exe\tc:\\program files (x86)\\starcraft\\x86_64\\StarCraft.exe'
    );
    expect(gameProcessIds(processes, DIR, EXES)).toEqual([2]);
    expect(gameProcessIds(processes, `${DIR}\\`, EXES)).toEqual([2]);
  });

  it('ignores a sibling folder with the same prefix and a copy elsewhere', () => {
    const processes = parseProcessList(
      '1\tSC2Switcher_x64.exe\tC:\\Program Files (x86)\\StarCraft II\\SC2Switcher_x64.exe\n2\tStarCraft.exe\tD:\\Games\\Starcraft\\StarCraft.exe'
    );
    expect(gameProcessIds(processes, DIR, EXES)).toEqual([]);
  });

  it('matches a process without a path by the name of an exe in the game folder', () => {
    const processes = parseProcessList('7\tStarCraft.exe\t\n8\tsvchost.exe\t');
    expect(gameProcessIds(processes, DIR, EXES)).toEqual([7]);
  });

  it('matches a game installed at a drive root', () => {
    const processes = parseProcessList('3\tWow.exe\tD:\\Wow.exe');
    expect(gameProcessIds(processes, 'D:\\', EXES)).toEqual([3]);
  });
});
