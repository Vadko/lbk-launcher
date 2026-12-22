import { exec, spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';
import { t } from '@/shared/i18n/i18n';
import { isMacOS, isWindows } from './utils/platform';

const execAsync = promisify(exec);

/**
 * Find and launch the main executable in the game folder
 */
export async function launchGameExecutable(gamePath: string): Promise<void> {
  try {
    console.log('[GameLauncher] Looking for executable in:', gamePath);

    // Common executable patterns for Windows
    const windowsExecutablePatterns = [
      // Inno Setup, GOG's installer included, leaves unins000.exe next to the game
      /^(?!unins\d+\.exe$).*\.exe$/i,
    ];

    // macOS app bundles
    const macAppPattern = /\.app$/i;

    // Find all potential executables
    const files = fs.readdirSync(gamePath);
    const executables: string[] = [];

    for (const file of files) {
      const filePath = path.join(gamePath, file);
      const stats = fs.statSync(filePath);

      if (stats.isFile()) {
        // Windows: check by extension
        if (isWindows()) {
          for (const pattern of windowsExecutablePatterns) {
            if (pattern.test(file)) {
              executables.push(filePath);
              break;
            }
          }
        }
        // macOS/Linux: check executable permission or .app bundle
        else {
          // Check for .app bundles on macOS
          if (isMacOS() && macAppPattern.test(file)) {
            executables.push(filePath);
          }
          // Check for executable permission on Unix-like systems
          else {
            try {
              fs.accessSync(filePath, fs.constants.X_OK);
              // Skip common non-executable file types
              const skipExtensions = [
                '.txt',
                '.md',
                '.json',
                '.xml',
                '.cfg',
                '.ini',
                '.log',
                '.png',
                '.jpg',
                '.ico',
                '.dll',
                '.so',
                '.dylib',
              ];
              const ext = path.extname(file).toLowerCase();
              if (!skipExtensions.includes(ext)) {
                executables.push(filePath);
              }
            } catch {
              // Not executable, skip
            }
          }
        }
      }
      // Also check directories for .app bundles on macOS
      else if (stats.isDirectory() && isMacOS() && macAppPattern.test(file)) {
        executables.push(filePath);
      }
    }

    if (executables.length === 0) {
      throw new Error(t('gameLaunch.executableNotFound'));
    }

    // Prefer executables with certain names
    const preferredNames = ['game', 'launcher', 'start', 'play'];
    let selectedExecutable = executables[0];

    for (const exe of executables) {
      const baseName = path.basename(exe, path.extname(exe)).toLowerCase();
      if (preferredNames.some((name) => baseName.includes(name))) {
        selectedExecutable = exe;
        break;
      }
    }

    console.log('[GameLauncher] Launching executable:', selectedExecutable);

    // Launch the game
    if (isWindows()) {
      // On Windows, use spawn with detached option
      spawn(selectedExecutable, [], {
        detached: true,
        stdio: 'ignore',
        cwd: path.dirname(selectedExecutable),
      }).unref();
    } else if (isMacOS()) {
      // On macOS, use 'open' command
      if (selectedExecutable.endsWith('.app')) {
        await execAsync(`open "${selectedExecutable}"`);
      } else {
        spawn(selectedExecutable, [], {
          detached: true,
          stdio: 'ignore',
          cwd: path.dirname(selectedExecutable),
        }).unref();
      }
    } else {
      // On Linux - try multiple methods
      const cwd = path.dirname(selectedExecutable);

      // First, try to run with shell (handles scripts and binaries)
      try {
        spawn(selectedExecutable, [], {
          detached: true,
          stdio: 'ignore',
          cwd,
          shell: true,
        }).unref();
      } catch (shellError) {
        console.warn(
          '[GameLauncher] Shell spawn failed, trying direct spawn:',
          shellError
        );
        // Fallback to direct spawn
        spawn(selectedExecutable, [], {
          detached: true,
          stdio: 'ignore',
          cwd,
        }).unref();
      }
    }

    console.log('[GameLauncher] Game launched successfully');
  } catch (error) {
    console.error('[GameLauncher] Error launching game:', error);
    throw error;
  }
}
