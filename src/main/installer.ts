import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { t } from '@/shared/i18n/i18n';
import { formatBytes, parseSizeToBytes } from '../shared/formatters';
import { isExeInstaller } from '../shared/installer-kind';
import { offersSteamArtwork } from '../shared/offers-steam-artwork';
import type { AchievementsDelivery } from '../shared/plugin-host-types';
import type {
  AchievementsComponent,
  DownloadProgress,
  Game,
  GamePath,
  InstallationInfo,
  InstallationStatus,
  InstallOptions,
  RunInstallerDecision,
  RunInstallerRequest,
} from '../shared/types';
import { deliveryWithinInstallWait, syncAchievementsToPlugin } from './achievements';
import {
  commitAchievementStrings,
  type PreparedAchievements,
  prepareAchievements,
} from './achievements/install';
import { detectGamePath, getFirstAvailableGamePath } from './game-detector';
import { refreshXboxRootsForGame } from './game-detector/xbox';
import { backupOriginals } from './installer/backup';
import { readInstallationInfo, saveInstallationInfo } from './installer/cache';
import { checkDiskSpace } from './installer/disk';
import { downloadAndExtractArchive } from './installer/download-and-extract';
import { droppedFiles, revertDroppedFiles } from './installer/dropped-files';
import { applyEglIntegration } from './installer/egl-integration';
import { handleInstallationError } from './installer/error-handler';
import {
  CancelledByPlayerError,
  ManualSelectionError,
  PausedSignal,
} from './installer/errors';
import { isExecutableInstaller } from './installer/executable';
import {
  cleanupDownloadDir,
  copyDirectory,
  getAllFiles,
  partialDownloadBytes,
} from './installer/files';
import { findGameProton } from './installer/game-prefix';
import {
  keepInstalledText,
  recordedFiles,
  withAchievementsComponent,
  withComponentChoices,
  withSteamArtworkChoice,
} from './installer/installation-info';
import { resolveMacBundleTarget } from './installer/mac-bundle';
import { resignMacBundles } from './installer/mac-codesign';
import {
  checkPlatformCompatibility,
  getInstallerFileName,
  isWindowsInstallerFile,
  runInstaller,
} from './installer/platform';
import { findProtons } from './installer/proton-builds';
import { resolveShippedInstaller } from './installer/shipped-installer';
import { applySteamIntegration } from './installer/steam-integration';
import { isCurrentSessionFirstLaunch } from './tracking';
import { resolveGameBuildOs } from './utils/game-build';
import { isLinux } from './utils/platform';
import { findBottleGameCopy } from './wine/bottle-game-copies';
import { winePrefixRefOf } from './wine/prefixes';
import { hasWineRunner } from './wine/run';

const mkdir = promisify(fs.mkdir);

type InstallTranslationResult = Awaited<ReturnType<typeof applySteamIntegration>> &
  Awaited<ReturnType<typeof applyEglIntegration>> & {
    achievementsDelivery?: AchievementsDelivery;
  };

// The shared tail: strings are written only once the install is about to be recorded, so a failed install leaves none behind.
async function finishInstall(i: {
  game: Game;
  gamePath: GamePath;
  onStatus?: (status: InstallationStatus) => void;
  installSteamArtwork: boolean;
  componentChoices: InstallOptions['componentChoices'];
  existingInfo: InstallationInfo | null;
  achievements: PreparedAchievements;
  record: (achievements: AchievementsComponent | null) => InstallationInfo;
  // Runs between building the record and saving it; throwing there skips the save.
  beforeSave?: (info: InstallationInfo) => Promise<void>;
}): Promise<InstallTranslationResult> {
  const previous = i.existingInfo?.components?.achievements;
  const component = await commitAchievementStrings({
    extracted: i.achievements.extracted,
    gameId: i.game.id,
    gamePath: i.gamePath.path,
    archiveHash: i.achievements.archiveHash,
    component: i.achievements.component,
    previous:
      i.existingInfo && previous
        ? { gameId: i.existingInfo.gameId, component: previous }
        : null,
  });
  const info = withComponentChoices(
    withSteamArtworkChoice(
      i.record(component),
      offersSteamArtwork(i.game, i.gamePath.platform) ? i.installSteamArtwork : undefined,
      i.existingInfo
    ),
    i.componentChoices,
    i.existingInfo
  );
  // Only the success modal needs its answer, so the plugin's reload runs alongside the rest.
  const sync = component || previous ? syncAchievementsToPlugin() : undefined;
  await i.beforeSave?.(info);
  await saveInstallationInfo(i.gamePath.path, info);
  const steam = await applySteamIntegration(
    i.game,
    i.gamePath,
    i.installSteamArtwork,
    i.onStatus
  );
  const egl = await applyEglIntegration(i.game, i.gamePath);
  return {
    ...steam,
    ...egl,
    achievementsDelivery:
      component && sync ? await deliveryWithinInstallWait(sync) : undefined,
  };
}

/**
 * Main installation function
 */
export async function installTranslation(
  game: Game,
  options: InstallOptions,
  customGamePath?: string,
  onDownloadProgress?: (progress: DownloadProgress) => void,
  onStatus?: (status: InstallationStatus) => void,
  onConfirmRunInstaller?: (request: RunInstallerRequest) => Promise<RunInstallerDecision>
): Promise<InstallTranslationResult> {
  const { createBackup, installText, installVoice, installAchievements, platform } =
    options;

  try {
    console.log(`[Installer] ========== INSTALLATION START ==========`);
    console.log(`[Installer] Installing translation for: ${game.name} (${game.id})`);
    console.log(`[Installer] Options:`, JSON.stringify(options));

    // 2. Detect game installation path
    // If license_only is enabled, don't allow custom path selection
    if (game.license_only && customGamePath) {
      console.error(
        `[Installer] Manual selection not allowed for license-only game: ${game.id}`
      );
      throw new Error(t('installSteps.licenseOnlyManual'));
    }

    let gamePath: ReturnType<typeof getFirstAvailableGamePath>;
    if (!customGamePath) {
      await refreshXboxRootsForGame(game.install_paths);
    }
    if (customGamePath) {
      const customPlatform = platform === 'auto' ? 'steam' : platform;
      const wine = winePrefixRefOf(customGamePath);
      gamePath = {
        platform: customPlatform,
        path: customGamePath,
        exists: true,
        ...(wine ? { wine } : {}),
      };
    } else if (platform === 'auto') {
      gamePath = getFirstAvailableGamePath(game.install_paths || [], game.steam_app_id);
    } else {
      const selectedInstallPath = (game.install_paths || []).find(
        (p) => p.type === platform
      );
      gamePath = options.winePrefix
        ? findBottleGameCopy(selectedInstallPath, game.steam_app_id, options.winePrefix)
        : detectGamePath(selectedInstallPath, game.steam_app_id);
    }

    if (!gamePath || !gamePath.exists || !gamePath.path) {
      console.error(`[Installer] Game not found. Searched paths:`, game.install_paths);
      const platformPath = (game.install_paths || []).find(
        (p) => p.type === platform
      )?.path;

      // If license_only, show a different error message
      if (game.license_only) {
        throw new Error(t('installSteps.licenseOnlyNotFound'));
      }

      throw new ManualSelectionError(
        t('installSteps.gameNotFound', {
          path: platformPath || t('installSteps.pathNotSpecified'),
        })
      );
    }

    console.log(
      `[Installer] ✓ Game found at: ${gamePath.path} (${gamePath.platform}${gamePath.wine ? `, Wine prefix ${gamePath.wine.prefix}` : ''})`
    );

    // Checked once the copy is known: a game in a Wine prefix takes the Windows installer
    const platformError = checkPlatformCompatibility(game, !!gamePath.wine);
    if (platformError) {
      console.error(`[Installer] Platform incompatible: ${platformError}`);
      throw new Error(platformError);
    }

    // Not the host OS: Linux Steam titles are mostly the Windows build under Proton.
    const buildOs = await resolveGameBuildOs(gamePath.path, game.steam_app_id, [
      game.installation_file_windows_path,
      game.installation_file_linux_path,
    ]);
    console.log(`[Installer] Installed game build: ${buildOs}`);

    // Checked before the download: a Windows installer on Linux is dead without Proton.
    const installerFileName = getInstallerFileName(game, buildOs, !!gamePath.wine);
    const needsProton =
      !!installerFileName && isLinux() && isWindowsInstallerFile(installerFileName);
    const protons = needsProton ? findProtons() : [];
    if (needsProton && protons.length === 0) {
      throw new Error(t('installSteps.protonMissing'));
    }
    if (
      gamePath.wine &&
      installerFileName &&
      isWindowsInstallerFile(installerFileName) &&
      !hasWineRunner(gamePath.wine)
    ) {
      throw new Error(t('installPlatform.wineMissing', { bottle: gamePath.wine.label }));
    }

    // 3. Create temp directory on the same disk as the game (for correct disk space check and faster file operations)
    const downloadDir = path.join(gamePath.path, '.lbk-temp');
    await mkdir(downloadDir, { recursive: true });

    // 4. Check available disk space
    let requiredSpace = 0;
    if (installText) {
      // Pick the matching archive size in priority order:
      //   1. Variant matching the installed build (Linux/macOS) — any store.
      //   2. Store-specific variant (Epic/GOG/Xbox/Uplay/EA/Battle.net) — only if user is on that store.
      //   3. Main archive — default fallback (typically Windows).
      let textArchiveSize: string | null | undefined = game.archive_size;
      if (buildOs === 'linux' && game.steam_linux_archive_size) {
        textArchiveSize = game.steam_linux_archive_size;
      } else if (buildOs === 'macos' && game.steam_mac_archive_size) {
        textArchiveSize = game.steam_mac_archive_size;
      } else if (gamePath.platform === 'epic' && game.epic_archive_size) {
        textArchiveSize = game.epic_archive_size;
      } else if (gamePath.platform === 'gog' && game.gog_archive_size) {
        textArchiveSize = game.gog_archive_size;
      } else if (gamePath.platform === 'xbox' && game.xbox_archive_size) {
        textArchiveSize = game.xbox_archive_size;
      } else if (gamePath.platform === 'uplay' && game.uplay_archive_size) {
        textArchiveSize = game.uplay_archive_size;
      } else if (gamePath.platform === 'ea' && game.ea_archive_size) {
        textArchiveSize = game.ea_archive_size;
      } else if (gamePath.platform === 'battlenet' && game.battlenet_archive_size) {
        textArchiveSize = game.battlenet_archive_size;
      }
      if (textArchiveSize) {
        requiredSpace += parseSizeToBytes(textArchiveSize);
      }
    }
    if (installVoice && game.voice_archive_size) {
      requiredSpace += parseSizeToBytes(game.voice_archive_size);
    }
    if (installAchievements && game.achievements_archive_size) {
      requiredSpace += parseSizeToBytes(game.achievements_archive_size);
    }

    if (requiredSpace > 0) {
      // 2x for archive + extracted (final copy uses rename, not copy, since same disk); a paused .part already holds its share
      const neededSpace =
        requiredSpace * 2 - (await partialDownloadBytes(downloadDir, game.id));
      const diskSpace = await checkDiskSpace(gamePath.path);

      if (diskSpace < neededSpace) {
        // Cleanup temp dir before throwing
        await cleanupDownloadDir(downloadDir);
        throw new Error(
          t('installSteps.notEnoughSpace', {
            needed: formatBytes(neededSpace),
            available: formatBytes(diskSpace),
          })
        );
      }
      console.log(`[Installer] ✓ Disk space check passed`);
    }

    const extractDir = path.join(downloadDir, `${game.id}_extract`);
    // A failed install leaves its extracted files, which the copy below would take for this archive's
    await fs.promises.rm(extractDir, { recursive: true, force: true });

    // Check if this is first session (for conversion tracking)
    const isFirstSession = isCurrentSessionFirstLaunch();

    // 5.1 Download text archive if requested
    let textFiles: string[] = [];
    if (installText) {
      // Selection priority (matches the disk-space check above):
      //   1. Variant matching the installed build (Linux/macOS) — any store.
      //      Translator uploads these when files differ for Linux/macOS builds.
      //   2. Store-specific variant (Epic/GOG/Xbox/Uplay/EA/Battle.net) — only when user is on
      //      that store.
      //   3. Main archive — default fallback.
      let archivePath = game.archive_path;
      let archiveHash = game.archive_hash;

      if (buildOs === 'linux' && game.steam_linux_archive_path) {
        archivePath = game.steam_linux_archive_path;
        archiveHash = game.steam_linux_archive_hash;
        console.log('[Installer] Using Linux variant archive');
      } else if (buildOs === 'macos' && game.steam_mac_archive_path) {
        archivePath = game.steam_mac_archive_path;
        archiveHash = game.steam_mac_archive_hash;
        console.log('[Installer] Using macOS variant archive');
      } else if (gamePath.platform === 'epic' && game.epic_archive_path) {
        archivePath = game.epic_archive_path;
        archiveHash = game.epic_archive_hash;
        console.log('[Installer] Using Epic-specific archive');
      } else if (gamePath.platform === 'gog' && game.gog_archive_path) {
        archivePath = game.gog_archive_path;
        archiveHash = game.gog_archive_hash;
        console.log('[Installer] Using GOG-specific archive');
      } else if (gamePath.platform === 'xbox' && game.xbox_archive_path) {
        archivePath = game.xbox_archive_path;
        archiveHash = game.xbox_archive_hash;
        console.log('[Installer] Using Xbox-specific archive');
      } else if (gamePath.platform === 'uplay' && game.uplay_archive_path) {
        archivePath = game.uplay_archive_path;
        archiveHash = game.uplay_archive_hash;
        console.log('[Installer] Using Uplay-specific archive');
      } else if (gamePath.platform === 'ea' && game.ea_archive_path) {
        archivePath = game.ea_archive_path;
        archiveHash = game.ea_archive_hash;
        console.log('[Installer] Using EA-specific archive');
      } else if (gamePath.platform === 'battlenet' && game.battlenet_archive_path) {
        archivePath = game.battlenet_archive_path;
        archiveHash = game.battlenet_archive_hash;
        console.log('[Installer] Using Battle.net-specific archive');
      }

      if (!archivePath) {
        const otherVariants = [
          game.steam_linux_archive_path ? 'Linux' : null,
          game.steam_mac_archive_path ? 'macOS' : null,
        ].filter((variant): variant is string => variant !== null);

        if (otherVariants.length > 0) {
          const buildLabel = { windows: 'Windows', linux: 'Linux', macos: 'macOS' }[
            buildOs
          ];
          throw new Error(
            t('installSteps.noArchiveForBuild', {
              build: buildLabel,
              variants: otherVariants.join(', '),
            })
          );
        }
      }

      textFiles = await downloadAndExtractArchive({
        game,
        type: 'text',
        archivePath,
        archiveHash,
        downloadDir,
        extractDir,
        isFirstSession,
        onDownloadProgress,
        onStatus,
        downloadContext: { options, customGamePath },
      });
    }

    // 5.2 Download voice archive if requested
    let voiceFiles: string[] = [];
    if (installVoice && game.voice_archive_path) {
      const voiceExtractDir = path.join(downloadDir, `${game.id}_voice_extract`);
      await fs.promises.rm(voiceExtractDir, { recursive: true, force: true });
      voiceFiles = await downloadAndExtractArchive({
        game,
        type: 'voice',
        archivePath: game.voice_archive_path,
        archiveHash: game.voice_archive_hash,
        downloadDir,
        extractDir: voiceExtractDir,
        isFirstSession,
        onDownloadProgress,
        onStatus: (status) =>
          onStatus?.({
            message: t('installSteps.voiceStatus', { message: status.message }),
            phase: status.phase,
          }),
      });
      // Copy voice files to main extract directory
      await copyDirectory(voiceExtractDir, extractDir);
    }

    // 5.3 Achievements (Steam only)
    // Replaced once dropped files are reverted, so the record built below no longer lists them.
    let existingInfo = readInstallationInfo(gamePath.path);
    const achievements = await prepareAchievements({
      game,
      platform: gamePath.platform,
      // The LBK Bridge plugin reaches only the native Steam
      wanted: installAchievements && !gamePath.wine,
      existing:
        existingInfo?.gameId === game.id
          ? existingInfo.components?.achievements
          : undefined,
      downloadDir,
      isFirstSession,
      onDownloadProgress,
      onStatus,
    });
    const finish = (
      record: (achievements: AchievementsComponent | null) => InstallationInfo,
      beforeSave?: (info: InstallationInfo) => Promise<void>
    ) =>
      finishInstall({
        game,
        gamePath,
        onStatus,
        installSteamArtwork: options.installSteamArtwork,
        componentChoices: options.componentChoices,
        existingInfo,
        achievements,
        record,
        beforeSave,
      });

    const revertPrevious = async (nextFiles: string[]) => {
      const previous = existingInfo;
      if (previous?.gameId !== game.id) {
        return [];
      }
      const dropped = droppedFiles(
        gamePath.path,
        previous,
        { installText, installVoice },
        nextFiles
      );
      const { record, reverted } = await revertDroppedFiles(
        gamePath.path,
        previous,
        dropped
      );
      existingInfo = record;
      return reverted;
    };

    // 6. Check for executable installer
    if (installerFileName && isExecutableInstaller(installerFileName) && !installText) {
      // Achievements only: the shipped installer already ran and nothing was extracted to copy.
      await cleanupDownloadDir(downloadDir);
      return await finish((component) =>
        withAchievementsComponent(
          existingInfo?.gameId === game.id
            ? existingInfo
            : {
                gameId: game.id,
                version: game.version || '1.0.0',
                installedAt: new Date().toISOString(),
                gamePath: gamePath.path,
                hasBackup: false,
                isCustomPath: !!customGamePath,
                installedFiles: [],
                installedPlatform: gamePath.platform,
                components: { text: { installed: false, files: [] } },
              },
          component
        )
      );
    }

    if (installerFileName && isExecutableInstaller(installerFileName)) {
      const fullTargetPath = gamePath.path;
      const shippedInstaller = await resolveShippedInstaller(
        extractDir,
        installerFileName
      );
      console.log(`[Installer] Found executable installer: ${shippedInstaller}`);

      const reverted = await revertPrevious(await getAllFiles(extractDir));
      const revertSigned = await resignMacBundles(
        gamePath.path,
        reverted,
        onStatus
      ).catch((error) => {
        console.error('[Installer] Re-signing macOS bundle after restore failed:', error);
        return false;
      });

      onStatus?.({ message: t('installSteps.copying'), phase: 'install' });
      await copyDirectory(extractDir, fullTargetPath);

      onStatus?.({ message: t('installSteps.cleaning'), phase: 'install' });
      await cleanupDownloadDir(downloadDir);

      const installerPath = path.join(fullTargetPath, shippedInstaller);
      const isExeFile = isExeInstaller(shippedInstaller);
      const context = isExeFile ? 'installer' : 'script';

      if (onConfirmRunInstaller) {
        onStatus?.({
          message: t('installSteps.awaitingConfirm', { context }),
          phase: 'install',
          tone: 'waiting',
        });
      }
      const lastProtonPath =
        existingInfo?.gameId === game.id ? existingInfo.protonPath : undefined;
      const gameProton = needsProton
        ? await findGameProton(installerPath, protons)
        : undefined;
      const decision: RunInstallerDecision = onConfirmRunInstaller
        ? await onConfirmRunInstaller({
            gameId: game.id,
            gameName: game.name,
            installerPath,
            isExe: isExeFile,
            protons: needsProton ? protons : undefined,
            wineBottle: gamePath.wine?.label,
            protonPath: needsProton
              ? (
                  gameProton ??
                  protons.find((p) => p.path === lastProtonPath) ??
                  protons[0]
                )?.path
              : undefined,
          })
        : { run: true };

      return await finish(
        (component) => ({
          gameId: game.id,
          version: game.version || '1.0.0',
          installedAt: new Date().toISOString(),
          gamePath: gamePath.path,
          hasBackup: false,
          isCustomPath: !!customGamePath,
          ...(revertSigned ? {} : { hasInstallError: true }),
          protonPath: decision.protonPath,
          installerPath,
          installedFiles: [],
          installedPlatform: gamePath.platform,
          components: {
            text: { installed: true, files: [] },
            ...(component ? { achievements: component } : {}),
          },
        }),
        async (installationInfo) => {
          if (!decision.run) {
            console.log('[Installer] User declined to run installer:', installerPath);
            await saveInstallationInfo(gamePath.path, {
              ...installationInfo,
              hasInstallError: true,
            });
            throw new CancelledByPlayerError(t('installSteps.runDeclined', { context }));
          }
          try {
            await runInstaller(
              fullTargetPath,
              shippedInstaller,
              onStatus,
              decision.protonPath
            );
          } catch (error) {
            await saveInstallationInfo(gamePath.path, {
              ...installationInfo,
              hasInstallError: true,
            });
            throw error;
          }
        }
      );
    }

    // 7. Copy files to game directory
    let additionalPath = game.additional_path || '';

    // On macOS, redirect the copy into the `.app` bundle (data lives inside it,
    // not at the game root). Skip when a macOS archive was used — it already
    // carries the bundle path.
    if (
      (installText || installVoice) &&
      buildOs === 'macos' &&
      !game.steam_mac_archive_path
    ) {
      const macBundle = await resolveMacBundleTarget(gamePath.path, extractDir);
      if (macBundle.target) {
        additionalPath = macBundle.target;
        console.log(`[Installer] macOS .app bundle — installing into: ${additionalPath}`);
      } else if (macBundle.appBundleFound && macBundle.matchedInsideBundle > 0) {
        throw new Error(t('installSteps.macBundleUnresolved'));
      }
    }

    const fullTargetPath = additionalPath
      ? path.join(gamePath.path, additionalPath)
      : gamePath.path;
    let installedFiles: string[] = [];
    let revertedFiles: string[] = [];
    let macSigningFailed = false;

    // Helper to prefix paths with additional_path
    const prefixPaths = (files: string[]) =>
      additionalPath ? files.map((f) => path.join(additionalPath, f)) : files;

    if (installText || installVoice) {
      installedFiles = await getAllFiles(extractDir);
      console.log(`[Installer] Will install ${installedFiles.length} files`);

      if (additionalPath) {
        console.log(`[Installer] Using additional_path: ${additionalPath}`);
        await mkdir(fullTargetPath, { recursive: true });
      }

      revertedFiles = await revertPrevious(prefixPaths(installedFiles));

      if (createBackup) {
        onStatus?.({ message: t('installSteps.backingUp'), phase: 'install' });
        await backupOriginals(
          gamePath.path,
          prefixPaths(installedFiles),
          // Only a record that kept backups vouches its files are no originals: without one, a game update may have put an original back
          new Set(
            existingInfo?.hasBackup === false
              ? []
              : recordedFiles(existingInfo).map((file) => path.normalize(file))
          )
        );
      }

      onStatus?.({ message: t('installSteps.copying'), phase: 'install' });
      await copyDirectory(extractDir, fullTargetPath);

      // The files are already copied by this point, so a signing problem must
      // not abort the install — but it does leave the game unlaunchable, so it
      // is recorded as an install error rather than swallowed.
      try {
        macSigningFailed = !(await resignMacBundles(
          gamePath.path,
          [...prefixPaths(installedFiles), ...revertedFiles],
          onStatus
        ));
      } catch (error) {
        console.error('[Installer] Re-signing macOS bundle failed:', error);
        macSigningFailed = true;
      }
    }

    // 8. Cleanup
    onStatus?.({ message: t('installSteps.cleaning'), phase: 'install' });
    await cleanupDownloadDir(downloadDir);

    // 9. Save installation info
    const result = await finish((component) => {
      const record: InstallationInfo = {
        gameId: game.id,
        version: game.version || '1.0.0',
        installedAt: new Date().toISOString(),
        gamePath: gamePath.path,
        hasBackup: createBackup && installedFiles.length > 0,
        isCustomPath: !!customGamePath,
        installedFiles: prefixPaths(installedFiles),
        installedPlatform: gamePath.platform,
        // Signing failed means the bundle is left unsigned and the game will be
        // killed on launch — not a success, even though every file is in place.
        ...(macSigningFailed ? { hasInstallError: true } : {}),
        components: {
          text: { installed: installText, files: prefixPaths(textFiles) },
          ...(installVoice && voiceFiles.length > 0
            ? { voice: { installed: true, files: prefixPaths(voiceFiles) } }
            : {}),
          ...(component ? { achievements: component } : {}),
        },
      };
      return !installText && existingInfo?.gameId === game.id
        ? keepInstalledText(record, existingInfo)
        : record;
    });
    console.log(`[Installer] Translation for ${game.id} installed successfully`);
    return result;
  } catch (error) {
    if (error instanceof PausedSignal) {
      console.log('[Installer] Installation paused by the player');
      throw error;
    }
    return handleInstallationError(error);
  }
}
