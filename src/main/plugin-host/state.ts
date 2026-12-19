import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { BRIDGE_VERSION } from '@lbk/bridge-core/contract';
import { app } from 'electron';
import { LRUCache } from 'lru-cache';
import { getSteamPath } from '@/main/game-detector/steam';
import type { InstallTarget, MillenniumOsDriver } from '@/main/millennium-install/driver';
import { MILLENNIUM_DRIVERS } from '@/main/millennium-install/drivers';
import { isI386Elf, parseLdconfig } from '@/main/millennium-install/linux';
import { parseHwArm64 } from '@/main/millennium-install/macos';
import {
  installPathsFor,
  type MillenniumInstallPaths,
} from '@/main/millennium-install/paths';
import {
  type MillenniumInstallRecord,
  managedByFor,
  readInstallRecord,
  recordPathIn,
} from '@/main/millennium-install/record';
import {
  type MacHardwareArch,
  MILLENNIUM_PIN,
  type MillenniumOs,
  type SelectedMillenniumRelease,
  selectMillenniumAsset,
} from '@/main/millennium-install/release';
import { publishResource } from '@/main/resources/resource-hub';
import { getConnectedPluginInfo } from '@/main/steam-bridge-server/bridge-server';
import { getPendingSteamActions } from '@/main/steam-pending-actions/queue';
import { findSteamPids, isSteamElevated } from '@/main/steam-process/lifecycle';
import {
  type DeckyInfo,
  detectDecky,
  isDeckyInstalledSync,
  resetDeckyDetectCache,
} from '@/main/utils/decky';
import { realpathOrNull } from '@/main/utils/fs-safe';
import { execFileOnHost, isFlatpak } from '@/main/utils/host-exec';
import { detectMillennium, resetMillenniumDetectCache } from '@/main/utils/millennium';
import { getMillenniumPluginState } from '@/main/utils/millennium-plugin';
import {
  getDarwinVersion,
  getPlatform,
  isGamescopeSession,
  isSteamDeckHardware,
  isSteamOS,
} from '@/main/utils/platform';
import { refreshSteamBridgeStatus } from '@/main/utils/steam-bridge';
import { currentLinuxSteamType } from '@/main/utils/steam-launcher';
import { isCefDebuggingEnabledInSettings } from '@/main/utils/store-storage';
import type { AchievementsBadge, PluginHostState } from '@/shared/plugin-host-types';
import { compareVersions } from '@/shared/version';
import { isDeckyLoaderOutdated } from './decky-loader-version';
import {
  computeAchievementsBadge,
  deckyLoaderOffer,
  evaluateMillenniumSupport,
  type HostFacts,
  type MillenniumSupport,
  pickPluginHost,
  withPluginHostOverride,
} from './support';

const execFileAsync = promisify(execFile);
const FACTS_CACHE_MS = 60_000;
const LIBSSL_DIRS = ['/usr/lib32', '/usr/lib/i386-linux-gnu', '/usr/lib'];
const LDCONFIG_CANDIDATES = ['/sbin/ldconfig', '/usr/sbin/ldconfig', 'ldconfig'];

export interface HostSnapshot {
  facts: HostFacts;
  support: MillenniumSupport;
  host: PluginHostState['host'];
  os: MillenniumOs | null;
  paths: MillenniumInstallPaths | null;
  record: MillenniumInstallRecord | null;
  release: SelectedMillenniumRelease | null;
  hwArch: MacHardwareArch | null;
  decky: DeckyInfo | null;
}

async function macHardwareArch(): Promise<MacHardwareArch> {
  try {
    const { stdout } = await execFileAsync(
      '/usr/sbin/sysctl',
      ['-n', 'hw.optional.arm64'],
      {
        timeout: 5000,
      }
    );
    return parseHwArm64(stdout) ? 'arm64' : 'x86_64';
  } catch {
    // Intel Macs have no such OID.
    return 'x86_64';
  }
}

async function hasI386OpenSsl(): Promise<boolean> {
  for (const ldconfig of LDCONFIG_CANDIDATES) {
    try {
      const { stdout } = await execFileOnHost(ldconfig, ['-p'], 5000);
      return parseLdconfig(stdout);
    } catch {
      // Try the next location.
    }
  }
  if (isFlatpak()) {
    return false;
  }
  return LIBSSL_DIRS.some((dir) => {
    try {
      const fd = fs.openSync(path.join(dir, 'libssl.so.3'), 'r');
      try {
        const header = Buffer.alloc(20);
        fs.readSync(fd, header, 0, 20, 0);
        return isI386Elf(header);
      } finally {
        fs.closeSync(fd);
      }
    } catch {
      return false;
    }
  });
}

function readsSteamRt64Beta(home: string): boolean {
  try {
    const beta = fs.readFileSync(path.join(home, '.steam/steam/package/beta'), 'utf8');
    return /steamrt64|rt3|64-?bit/i.test(beta);
  } catch {
    return false;
  }
}

const SYSTEM_MILLENNIUM_LIBS = [
  '/usr/lib/millennium/libmillennium_x86.so',
  '/run/host/usr/lib/millennium/libmillennium_x86.so',
];

async function gatherLinuxFacts(steamPath: string | null): Promise<HostFacts['linux']> {
  const home = os.homedir();
  const homeLink = realpathOrNull(path.join(home, '.steam/steam'));
  return {
    steamType: currentLinuxSteamType(steamPath),
    steamOS: isSteamOS() || isSteamDeckHardware(),
    systemMillennium: SYSTEM_MILLENNIUM_LIBS.some((lib) => fs.existsSync(lib)),
    deckyInstalled: isDeckyInstalledSync(),
    nixos: fs.existsSync('/etc/NIXOS') || fs.existsSync('/run/host/etc/NIXOS'),
    homeLinkOk:
      homeLink !== null && steamPath !== null && homeLink === realpathOrNull(steamPath),
    rt64: readsSteamRt64Beta(home),
    libssl32: await hasI386OpenSsl(),
  };
}

interface GatheredFacts {
  facts: HostFacts;
  release: SelectedMillenniumRelease | null;
  hwArch: MacHardwareArch | null;
}

async function gatherHostFacts(): Promise<GatheredFacts> {
  const platform = getPlatform();
  const steamPath = getSteamPath();
  const hwArch = platform === 'macos' ? await macHardwareArch() : null;
  const release =
    platform === 'unknown'
      ? null
      : selectMillenniumAsset(MILLENNIUM_PIN, platform, hwArch);
  const facts: HostFacts = {
    os: platform,
    arch: process.arch,
    steamPath,
    millenniumGeneration: detectMillennium().generation,
    releaseAvailable: release !== null,
    macos: platform === 'macos' ? { darwin: getDarwinVersion() } : null,
    linux: platform === 'linux' ? await gatherLinuxFacts(steamPath) : null,
  };
  return {
    release,
    hwArch,
    facts: withPluginHostOverride(
      facts,
      app.isPackaged ? undefined : process.env.LBK_PLUGIN_HOST
    ),
  };
}

// Concurrent callers share one gathering; a failed one is not kept.
const gatheredFacts = new LRUCache<'facts', GatheredFacts>({
  max: 1,
  ttl: FACTS_CACHE_MS,
  ignoreFetchAbort: true,
  fetchMethod: gatherHostFacts,
});

export function resetHostFacts(): void {
  gatheredFacts.clear();
  resetDeckyDetectCache();
  resetMillenniumDetectCache();
}

export async function getHostSnapshot(): Promise<HostSnapshot> {
  const { facts, release, hwArch } = await gatheredFacts.forceFetch('facts');
  // Millennium detection has its own cache and may have changed since the facts were gathered.
  const live: HostFacts = {
    ...facts,
    millenniumGeneration: detectMillennium().generation,
  };
  const support = evaluateMillenniumSupport(live);
  const platform = live.os === 'unknown' ? null : live.os;
  const paths =
    platform && live.steamPath ? installPathsFor(platform, live.steamPath) : null;
  const record = paths ? readInstallRecord(recordPathIn(paths.root)) : null;
  return {
    facts: live,
    support,
    host: pickPluginHost(live, support),
    os: platform,
    paths,
    record:
      platform && managedByFor(record, platform, live.steamPath) === 'lbk'
        ? record
        : null,
    release,
    hwArch,
    decky: await detectDecky(),
  };
}

// The OS driver and its install target, once Steam and Millennium's paths are known.
export function hostTarget(
  snapshot: HostSnapshot
): { driver: MillenniumOsDriver; target: InstallTarget } | null {
  const { os, paths, record, facts } = snapshot;
  if (!os || !paths || !facts.steamPath) {
    return null;
  }
  return {
    driver: MILLENNIUM_DRIVERS[os],
    target: { steamPath: facts.steamPath, paths, record },
  };
}

export function deckyStateFor(decky: DeckyInfo | null): PluginHostState['decky'] {
  if (!decky) {
    return null;
  }
  const version = decky.plugin.version;
  const connected = getConnectedPluginInfo();
  const live = connected?.host === 'decky' ? connected.pluginVersion : null;
  const older = (v: string | null) =>
    v === null || compareVersions(v, BRIDGE_VERSION) < 0;
  return {
    installed: decky.installed,
    running: decky.running,
    loaderOutdated: isDeckyLoaderOutdated(decky),
    plugin: {
      installed: decky.plugin.installed,
      version,
      disabled: decky.plugin.disabled,
      connected: live !== null,
      outdated:
        decky.plugin.installed && (older(version) || (live !== null && older(live))),
    },
  };
}

let deckyLoaderInstalling = false;

export function setDeckyLoaderInstalling(value: boolean): void {
  deckyLoaderInstalling = value;
}

export function deckyLoaderStateFor(
  snapshot: HostSnapshot
): PluginHostState['deckyLoader'] {
  return deckyLoaderOffer({
    host: snapshot.host,
    deckyInstalled: snapshot.decky?.installed === true,
    deckyRunning: snapshot.decky?.running === true,
    deckyOutdated: isDeckyLoaderOutdated(snapshot.decky),
    gamescope: isGamescopeSession(),
    installing: deckyLoaderInstalling,
  });
}

let millenniumBusy = false;

export function isMillenniumBusy(): boolean {
  return millenniumBusy;
}

export function setMillenniumBusy(value: boolean): void {
  millenniumBusy = value;
  void publishPluginHostState();
}

export function pendingMillenniumAction(): 'activate' | 'deactivate' | null {
  for (const action of getPendingSteamActions()) {
    if (action.kind === 'millennium-activate') {
      return 'activate';
    }
    if (action.kind === 'millennium-deactivate') {
      return 'deactivate';
    }
  }
  return null;
}

export async function getAchievementsBadge(
  opts: { steamRunning?: boolean; snapshot?: HostSnapshot } = {}
): Promise<AchievementsBadge> {
  const snapshot = opts.snapshot ?? (await getHostSnapshot());
  const plugin = getMillenniumPluginState();
  const connected = getConnectedPluginInfo();
  const steamRunning = opts.steamRunning ?? (await findSteamPids()).length > 0;
  return computeAchievementsBadge({
    os: snapshot.facts.os,
    settingOn: isCefDebuggingEnabledInSettings(),
    host: snapshot.host,
    steamRunning,
    connectedHost: connected?.host ?? null,
    millennium: {
      v3: snapshot.facts.millenniumGeneration === 'v3',
      pluginInstalled: plugin.installed,
      pluginEnabled: plugin.enabled,
      activationPending: pendingMillenniumAction() === 'activate',
    },
    support: snapshot.support,
    decky: snapshot.decky
      ? {
          installed: snapshot.decky.installed,
          running: snapshot.decky.running,
          loaderOutdated: isDeckyLoaderOutdated(snapshot.decky),
          pluginInstalled: snapshot.decky.plugin.installed,
          pluginDisabled: snapshot.decky.plugin.disabled,
        }
      : null,
  });
}

async function computePluginHostState(): Promise<PluginHostState> {
  const snapshot = await getHostSnapshot();
  const steamRunning = (await findSteamPids()).length > 0;
  const elevated = steamRunning ? await isSteamElevated() : false;
  const { record, release, facts } = snapshot;
  const host = hostTarget(snapshot);

  let installed: PluginHostState['millennium']['installed'] = null;
  if (host && record) {
    const target = { ...host.target, record };
    installed = {
      managedBy: 'lbk',
      version: host.driver.installedVersion(target),
      mode: record.mode,
      needsRepair: host.driver.needsRepair(target),
    };
  } else if (facts.millenniumGeneration !== null || facts.linux?.systemMillennium) {
    installed = { managedBy: 'external', version: null, mode: null, needsRepair: false };
  }

  const update =
    record && host?.driver.offersUpdates && release && record.tag !== release.tag
      ? { version: release.version }
      : null;

  return {
    host: snapshot.host,
    millennium: {
      supported: snapshot.support.supported,
      unsupportedReason: snapshot.support.reason,
      installed,
      update,
      pending: pendingMillenniumAction(),
      downloadSize: release?.asset.size ?? null,
    },
    decky: deckyStateFor(snapshot.decky),
    deckyLoader: deckyLoaderStateFor(snapshot),
    busy: millenniumBusy,
    steamRunning,
    canRestartSteam: steamRunning && !elevated && !isGamescopeSession(),
  };
}

// Every read reaches the open page too, so a caller that awaits one and the views agree
export async function getPluginHostState(): Promise<PluginHostState> {
  const state = await computePluginHostState();
  publishResource('pluginHostState', state);
  return state;
}

export async function publishPluginHostState(): Promise<void> {
  try {
    await getPluginHostState();
  } catch (error) {
    console.warn('[Millennium] State refresh failed:', error);
  }
  await refreshSteamBridgeStatus();
}
