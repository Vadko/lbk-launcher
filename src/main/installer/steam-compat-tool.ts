import fs from 'fs';
import path from 'path';
import { getSteamPath } from '../game-detector/steam';
import { readTextOrNull } from '../utils/fs-safe';
import { parseCompatToolName } from '../utils/vdf-parser';

interface ProtonBuild {
  name: string;
  path: string;
}

// Steam names its own builds proton_<version> without the dot: proton_9 is 9.0, proton_63 is 6.3, proton_513 is 5.13.
function valveFolder(tool: string): string | null {
  if (tool === 'proton_experimental') {
    return 'Proton - Experimental';
  }
  if (tool === 'proton_hotfix') {
    return 'Proton Hotfix';
  }
  const digits = /^proton_(\d+)$/.exec(tool)?.[1];
  if (!digits) {
    return null;
  }
  return Number(digits) <= 20
    ? `Proton ${Number(digits)}.0`
    : `Proton ${digits[0]}.${digits.slice(1)}`;
}

// A custom tool is known to Steam by the first name in its compatibilitytool.vdf, often but not always its folder.
function customToolName(protonPath: string): string | null {
  const vdf = readTextOrNull(
    path.join(path.dirname(protonPath), 'compatibilitytool.vdf')
  );
  return vdf ? (/"compat_tools"\s*\{\s*"([^"]+)"/.exec(vdf)?.[1] ?? null) : null;
}

export function protonOfCompatTool<T extends ProtonBuild>(
  tool: string,
  protons: T[]
): T | undefined {
  const folder = valveFolder(tool);
  return (
    (folder ? protons.find(({ name }) => name === folder) : undefined) ??
    protons.find(({ path: proton }) => customToolName(proton) === tool) ??
    protons.find(({ name }) => name === tool)
  );
}

// The tool picked for this game in its Steam properties; Steam records one only after a manual choice.
export async function steamChosenProton<T extends ProtonBuild>(
  appId: string,
  protons: T[]
): Promise<T | undefined> {
  const steamPath = getSteamPath();
  const config =
    steamPath &&
    (await fs.promises
      .readFile(path.join(steamPath, 'config', 'config.vdf'), 'utf-8')
      .catch(() => null));
  const tool = config ? parseCompatToolName(config, Number(appId)) : null;
  return tool ? protonOfCompatTool(tool, protons) : undefined;
}
