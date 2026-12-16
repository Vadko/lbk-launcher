import { spawn } from 'node:child_process';
import { once } from 'node:events';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { HKEY } from 'registry-js';
import { findGogRegistryGame } from '../game-detector/gog-registry';
import { isMacOS, isWindows } from './platform';
import { getRegistryString } from './registry';

/**
 * Get GOG Galaxy client executable path
 */
export function getGOGGalaxyClientPath(): string | null {
  try {
    if (isWindows()) {
      const clientDir = getRegistryString(
        HKEY.HKEY_LOCAL_MACHINE,
        'SOFTWARE\\WOW6432Node\\GOG.com\\GalaxyClient\\paths',
        'client'
      );
      const clientPath = clientDir ? path.join(clientDir, 'GalaxyClient.exe') : null;
      if (clientPath && fs.existsSync(clientPath)) {
        return clientPath;
      }
      const defaultPath = 'C:\\Program Files (x86)\\GOG Galaxy\\GalaxyClient.exe';
      if (fs.existsSync(defaultPath)) {
        return defaultPath;
      }
    } else if (isMacOS()) {
      const appPath = path.join(
        '/Applications/GOG Galaxy.app/Contents/MacOS/GOG Galaxy',
        'GalaxyClient.exe'
      );
      if (fs.existsSync(appPath)) {
        return appPath;
      }
    }
  } catch (error) {
    console.error('[GOG] Error detecting Galaxy client path:', error);
  }

  return null;
}

/** Starts a GOG game without Galaxy, the way its own shortcut does. */
export async function launchRegisteredGogGame(gamePath: string): Promise<boolean> {
  const game = findGogRegistryGame(gamePath);
  const exe = game?.exe ? path.resolve(game.installationPath, game.exe) : null;
  if (!game || !exe || !fs.existsSync(exe)) {
    return false;
  }
  try {
    console.log('[GOG] Launching the registered executable:', exe);
    const child = spawn(exe, game.launchParam ? [game.launchParam] : [], {
      // launchParam is a ready command line (DOSBox games quote paths in it), and verbatim mode leaves argv0 unquoted too
      argv0: `"${exe}"`,
      windowsVerbatimArguments: true,
      cwd:
        game.workingDir && fs.existsSync(game.workingDir)
          ? game.workingDir
          : path.dirname(exe),
      detached: true,
      stdio: 'ignore',
    });
    await once(child, 'spawn');
    child.unref();
    return true;
  } catch (error) {
    console.error('[GOG] Failed to launch the registered executable:', error);
    return false;
  }
}
