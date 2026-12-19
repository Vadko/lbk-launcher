import fs from 'node:fs';
import path from 'node:path';
import { G } from '@mobily/ts-belt';
import { errnoCode } from '@/shared/errors';
import { t } from '@/shared/i18n/i18n';
import {
  CancelledByPlayerError,
  ManualSelectionError,
  NetworkError,
  RateLimitError,
} from './errors';

interface FileFailure {
  code: string;
  file: string | undefined;
}

// The errno a file operation met, also when a step wrapped it in an error of its own
function fileFailure(error: unknown): FileFailure | null {
  const failed = [error, error instanceof Error ? error.cause : undefined].find(
    (candidate) => G.isString(errnoCode(candidate))
  );
  if (!G.isObject(failed)) {
    return null;
  }
  return {
    code: String(errnoCode(failed)),
    file: ['dest', 'path'].map((key) => Reflect.get(failed, key)).find(G.isString),
  };
}

async function acceptsNewFile(dir: string): Promise<boolean> {
  const probe = path.join(dir, `.lbk-write-test-${process.pid}`);
  return fs.promises.writeFile(probe, '').then(
    () => fs.promises.rm(probe, { force: true }).then(() => true),
    () => false
  );
}

// Windows answers a file held by a running game with EBUSY, sometimes with EPERM: a folder that takes a new file tells it from a missing right
async function blockedFileKind(
  failure: FileFailure
): Promise<'filesInUse' | 'permission' | null> {
  if (failure.code === 'EBUSY' || failure.code === 'ETXTBSY') {
    return 'filesInUse';
  }
  if (failure.code !== 'EACCES' && failure.code !== 'EPERM') {
    return null;
  }
  if (!failure.file) {
    return 'permission';
  }
  const target = failure.file;
  const [writableFolder, readOnlyFile] = await Promise.all([
    acceptsNewFile(path.dirname(target)),
    fs.promises.stat(target).then(
      (stat) => (stat.mode & 0o200) === 0,
      () => false
    ),
  ]);
  return writableFolder && !readOnlyFile ? 'filesInUse' : 'permission';
}

// console.error becomes a Sentry event, so a cancel, the player's lost connection or a file the game holds is logged below that
function logOutcome(error: unknown, kind: 'filesInUse' | 'permission' | null): void {
  if (error instanceof CancelledByPlayerError) {
    console.log('[Installer] Installation stopped by the player:', error.message);
  } else if (error instanceof NetworkError && error.offline) {
    console.warn('[Installer] Installation stopped, the network is gone:', error.message);
  } else if (kind === 'filesInUse') {
    console.warn('[Installer] Installation stopped, a game file is in use:', error);
  } else {
    console.error('[Installer] Installation error:', error);
  }
}

// Turns low-level install errors into messages for the player; the typed ones the renderer reads pass through
export async function handleInstallationError(error: unknown): Promise<never> {
  const failure = fileFailure(error);
  const kind = failure ? await blockedFileKind(failure) : null;
  logOutcome(error, kind);
  if (
    error instanceof ManualSelectionError ||
    error instanceof RateLimitError ||
    error instanceof NetworkError
  ) {
    throw error;
  }
  if (kind) {
    throw new Error(t(`installFailure.${kind}`));
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (
      message.includes('err_connection_refused') ||
      message.includes('enotfound') ||
      message.includes('econnrefused')
    ) {
      throw new Error(t('installFailure.network'));
    }
    if (message.includes('eacces') || message.includes('eperm')) {
      throw new Error(t('installFailure.permission'));
    }
    if (message.includes('enospc')) {
      throw new Error(t('installFailure.diskSpace'));
    }
    if (message.includes('enoent')) {
      throw new Error(t('installFailure.notFound'));
    }

    throw new Error(error.message);
  }

  throw new Error(t('installFailure.unknown'));
}
