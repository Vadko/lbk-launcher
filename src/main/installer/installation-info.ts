import fs from 'node:fs';
import path from 'node:path';
import { D, G } from '@mobily/ts-belt';
import { app } from 'electron';
import { z } from 'zod';
import { Constants } from '@/lib/database.types';
import { readJsonFile } from '@/main/utils/json-file';
import type {
  AchievementsComponent,
  ComponentChoices,
  InstallationInfo,
} from '@/shared/types';

export const INSTALLATION_INFO_FILE = '.lbk-translation.json';

const componentSchema = z.looseObject({
  installed: z.boolean(),
  files: z.array(z.string()),
  archiveHash: z.string().optional(),
});

// Loose: a record rewritten from this keeps every field an older or newer LBK wrote.
const installationInfoSchema = z.looseObject({
  gameId: z.string(),
  version: z.string(),
  installedAt: z.string(),
  gamePath: z.string(),
  hasBackup: z.boolean().optional(),
  hasInstallError: z.boolean().optional(),
  protonPath: z.string().optional(),
  isCustomPath: z.boolean().optional(),
  installerPath: z.string().optional(),
  installedFiles: z.array(z.string()).optional(),
  installedPlatform: z.enum(Constants.public.Enums.install_source).optional(),
  steamArtwork: z.boolean().optional(),
  componentChoices: z
    .looseObject({ voice: z.boolean().optional(), achievements: z.boolean().optional() })
    .optional(),
  components: z
    .looseObject({
      text: componentSchema,
      voice: componentSchema.optional(),
      achievements: componentSchema
        .extend({ appIds: z.array(z.number()).optional() })
        .optional(),
    })
    .optional(),
}) satisfies z.ZodType<InstallationInfo>;

const getInstallationCacheDir = (): string =>
  path.join(app.getPath('userData'), 'installation-cache');

/**
 * Find the installation info file path, supporting both new and legacy formats.
 * If old format is found, attempts to rename it to the new format.
 * @param gamePath The path to the game installation directory.
 * @returns The path to the installation info file.
 */
type Component = { installed: boolean; files: string[] } | undefined;

export const componentFiles = (component: Component) =>
  component?.installed ? component.files : [];

// The files an install wrote into the folder, as its record lists them; Kurin imports put booleans in `files`.
export function recordedFiles(info: InstallationInfo | null): string[] {
  if (!info) {
    return [];
  }
  const { components } = info;
  const files = components
    ? [...componentFiles(components.text), ...componentFiles(components.voice)]
    : (info.installedFiles ?? []);
  return files.filter(G.isString);
}

export function findInstallationInfoFile(gamePath: string) {
  const oldFormatPath = path.join(gamePath, '.littlebit-translation.json');
  const newFormatPath = path.join(gamePath, INSTALLATION_INFO_FILE);

  if (fs.existsSync(oldFormatPath)) {
    try {
      // Try to rename old format to new format
      fs.renameSync(oldFormatPath, newFormatPath);
      return newFormatPath;
    } catch (error) {
      // If rename fails, return path to old format
      console.warn(
        '[Installer] Failed to rename old format file, using old path:',
        error
      );
      return oldFormatPath;
    }
  }

  return newFormatPath;
}

// A corrupt or mismatched cache entry is skipped: it is the installer's problem, not the caller's.
export function listInstallationRecords(): InstallationInfo[] {
  const dir = getInstallationCacheDir();
  let names: string[];
  try {
    names = fs.readdirSync(dir).filter((name) => name.endsWith('.json'));
  } catch {
    return [];
  }
  return names.flatMap((name) => {
    const info = readJsonFile(path.join(dir, name), installationInfoSchema);
    return info?.gameId === name.slice(0, -'.json'.length) ? [info] : [];
  });
}

// Both copies, since checkInstallation prefers the game folder's; another translation's file there stays untouched.
export async function rewriteInstallationRecord(
  record: InstallationInfo,
  update: (info: InstallationInfo) => InstallationInfo
): Promise<void> {
  try {
    const gameInfoPath = findInstallationInfoFile(record.gamePath);
    const gameInfo = readJsonFile(gameInfoPath, installationInfoSchema);
    if (gameInfo?.gameId === record.gameId) {
      await fs.promises.writeFile(
        gameInfoPath,
        JSON.stringify(update(gameInfo), null, 2),
        'utf-8'
      );
    }
  } catch (error) {
    console.warn(`[Installer] Could not update ${record.gamePath} install info:`, error);
  }
  await fs.promises.writeFile(
    path.join(getInstallationCacheDir(), `${record.gameId}.json`),
    JSON.stringify(update(record), null, 2),
    'utf-8'
  );
}

// A components-only change keeps the record as installed; only the achievements entry is replaced or dropped.
export function withAchievementsComponent(
  base: InstallationInfo,
  achievements: AchievementsComponent | null
): InstallationInfo {
  const components = {
    ...(base.components ?? { text: { installed: false, files: [] } }),
  };
  delete components.achievements;
  return {
    ...base,
    components: achievements ? { ...components, achievements } : components,
  };
}

// `choice` is set only by a dialog that offered artwork; otherwise the record keeps the earlier one, as it was.
export function withSteamArtworkChoice(
  record: InstallationInfo,
  choice: boolean | undefined,
  existing: InstallationInfo | null
): InstallationInfo {
  const steamArtwork =
    choice ?? (existing?.gameId === record.gameId ? existing.steamArtwork : undefined);
  return steamArtwork === undefined ? record : { ...record, steamArtwork };
}

// A box the dialog did not offer keeps the earlier choice; a checked box counts only once its component is in place, so a download the install dropped is not checked again by default.
export function withComponentChoices(
  record: InstallationInfo,
  choices: ComponentChoices | undefined,
  existing: InstallationInfo | null
): InstallationInfo {
  const earlier =
    existing?.gameId === record.gameId ? existing.componentChoices : undefined;
  const kept = D.filterWithKey(
    choices ?? {},
    (component, chosen) => !chosen || record.components?.[component]?.installed === true
  );
  return choices || earlier
    ? { ...record, componentChoices: { ...earlier, ...kept } }
    : record;
}

// An install without the text leaves the installed text in place, so its files, backup and version stay recorded.
export function keepInstalledText(
  record: InstallationInfo,
  existing: InstallationInfo
): InstallationInfo {
  const text = existing.components?.text ??
    record.components?.text ?? { installed: false, files: [] };
  const voice = record.components?.voice ?? existing.components?.voice;
  return {
    ...existing,
    ...record,
    version: existing.version,
    hasBackup: !!(existing.hasBackup || record.hasBackup),
    installedFiles: [
      ...new Set([...(existing.installedFiles ?? []), ...(record.installedFiles ?? [])]),
    ],
    components: { ...record.components, text, ...(voice ? { voice } : {}) },
  };
}
