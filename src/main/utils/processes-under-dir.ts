import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { A } from '@mobily/ts-belt';
import { errorMessage } from '@/shared/errors';
import { system32 } from './host-exec';

const execFileAsync = promisify(execFile);

interface WindowsProcess {
  pid: number;
  name: string;
  // Null for a process LBK cannot open: an elevated or anti-cheat protected game
  path: string | null;
}

const SCRIPT = [
  '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
  'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId)`t$($_.Name)`t$($_.ExecutablePath)" }',
].join('\n');

export function parseProcessList(stdout: string): readonly WindowsProcess[] {
  // trim() also drops the byte order mark PowerShell may put first
  return A.filterMap(stdout.split(/\r?\n/), (line) => {
    const [pid, name, exe] = line.trim().split('\t');
    const id = Number(pid);
    return Number.isInteger(id) && id > 0 && name
      ? { pid: id, name: name.toLowerCase(), path: exe?.trim() || null }
      : undefined;
  });
}

const folderPrefix = (dir: string) => {
  const resolved = path.win32.resolve(dir).toLowerCase();
  return resolved.endsWith('\\') ? resolved : `${resolved}\\`;
};

/** PIDs of the processes whose exe lies inside dir; one without a path counts when its name is one of exeNames. */
export function gameProcessIds(
  processes: readonly WindowsProcess[],
  dir: string,
  exeNames: ReadonlySet<string>
): number[] {
  const prefix = folderPrefix(dir);
  return processes
    .filter((process) =>
      process.path === null
        ? exeNames.has(process.name)
        : path.win32.resolve(process.path).toLowerCase().startsWith(prefix)
    )
    .map((process) => process.pid);
}

const exeNamesIn = (dir: string): string[] => {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.exe'))
      .map((entry) => entry.name.toLowerCase());
  } catch {
    return [];
  }
};

// The game's own exes, in its folder and one level down (StarCraft\x86_64\StarCraft.exe)
function gameExeNames(dir: string): Set<string> {
  const subdirs = (() => {
    try {
      return fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(dir, entry.name));
    } catch {
      return [];
    }
  })();
  return new Set([dir, ...subdirs].flatMap(exeNamesIn));
}

async function listWindowsProcesses(): Promise<readonly WindowsProcess[] | null> {
  try {
    const { stdout } = await execFileAsync(
      system32('WindowsPowerShell', 'v1.0', 'powershell.exe'),
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        Buffer.from(SCRIPT, 'utf16le').toString('base64'),
      ],
      { timeout: 10_000, windowsHide: true, maxBuffer: 16 * 1024 * 1024 }
    );
    return parseProcessList(stdout);
  } catch (error) {
    console.warn('[Processes] Process query failed:', errorMessage(error));
    return null;
  }
}

/** Reads the PIDs running from a game's folder; each read is null when the process list cannot be had. */
export function watchGameProcesses(installDir: string): () => Promise<number[] | null> {
  // A junction or SUBST install is reported by Windows under its real path
  const dir = (() => {
    try {
      return fs.realpathSync.native(installDir);
    } catch {
      return installDir;
    }
  })();
  const exeNames = gameExeNames(dir);
  return async () => {
    const processes = await listWindowsProcesses();
    return processes && gameProcessIds(processes, dir, exeNames);
  };
}
