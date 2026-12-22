import fs from 'fs';
import path from 'path';

// A translator who renames the installer in a new archive (BSI_UKR_0.8.7 → 0.8.8) often leaves the catalog's name behind.
export async function resolveShippedInstaller(
  extractDir: string,
  fileName: string
): Promise<string> {
  const relative = fileName.replaceAll('\\', '/');
  const named = [fileName, relative].find((name) =>
    fs.existsSync(path.join(extractDir, name))
  );
  if (named) {
    return named;
  }
  const dir = path.posix.dirname(relative);
  const extension = path.extname(relative).toLowerCase();
  const entries = await fs.promises
    .readdir(path.join(extractDir, dir), { withFileTypes: true })
    .catch(() => []);
  const sameKind = entries.filter(
    (entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === extension
  );
  if (sameKind.length !== 1) {
    return fileName;
  }
  const shipped = path.posix.join(dir, sameKind[0].name);
  console.warn(
    `[Installer] ${fileName} is not in the archive, running its only ${extension} instead: ${shipped}`
  );
  return shipped;
}
