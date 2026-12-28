import { A, D, F, G, pipe, R } from '@mobily/ts-belt';
import pLimit from 'p-limit';
import pTimeout from 'p-timeout';
import type { AppStrings } from './achievement-text';
import { createAchievements } from './achievements';
import {
  type AchievementsHookReport,
  BRIDGE_PLUGIN_NAME,
  BRIDGE_PROTOCOL,
  BRIDGE_VERSION,
  BRIDGE_WS_PATH,
  type BridgeHost,
} from './contract';
import { createLbkPage } from './lbk-page';
import { createLbkShortcut } from './lbk-shortcut';
import { createLibrarySettings } from './library-settings';
import { createLibraryTranslations } from './library-translations';
import { createOpenRequests } from './open-requests';
import { createOps } from './ops';
import {
  type BridgeConfig,
  bridgeConfigSchema,
  hmacHex,
  type PluginFrame,
  type RequestFrame,
  safeEqual,
  serverFrameSchema,
  toHex,
} from './protocol';
import { abortableDelay, type BridgeSocket, neverSettles, SOCKET_OPEN } from './socket';
import { type BridgeHandle, type SteamGlobals, steamGlobals } from './steam-globals';
import type { SwitchSource } from './use-library-switch';

const RETRY_MIN_MS = 2000;
// LBK often starts long after Steam, and until the plugin dials in every bridge op waits or fails.
const RETRY_MAX_MS = 10000;
const HANDSHAKE_TIMEOUT_MS = 5000;
const OP_TIMEOUT_MS = 30000;
// localStorage outlives a Steam restart: after an LBK crash the stale bridge.json still holds a secret whose session ended.
const SPENT_KEY = 'lbk-bridge-spent-secrets';
const SPENT_MAX = 8;

// Reconnect backoff, achievements.json retries and the handshake and op timeouts run on env's clock via p-timeout.
export interface BridgeEnv
  extends Pick<WindowOrWorkerGlobalScope, 'setTimeout' | 'clearTimeout'> {
  steam: SteamGlobals;
  openSocket(url: string): BridgeSocket;
  fetch(
    url: string,
    init: RequestInit
  ): Promise<{ ok: boolean; json(): Promise<unknown> }>;
  crypto: Pick<Crypto, 'getRandomValues' | 'subtle'>;
}

export type BridgeStatus = 'idle' | 'waiting' | 'connecting' | 'connected' | 'disposed';

interface BridgeState extends BridgeHandle {
  host: BridgeHost;
  version: string;
  status: BridgeStatus;
  idle: boolean;
  connectedAt: number | null;
  lastError: string | null;
  achievements: () => AchievementsHookReport;
  dispose: (successor?: string) => void;
}

type ObservedState = Pick<BridgeState, 'status' | 'idle' | 'connectedAt' | 'lastError'>;

export interface Bridge {
  state: BridgeState;
  // Dispatches 'change' whenever a field of ObservedState changes and 'achievements' whenever achievementApps() does, never after 'disposed'.
  events: EventTarget;
  start(): void;
  dispose(): void;
  // Public strings of one app for a Steam web page; never anything that reaches LBK.
  achievementStrings(appid: string): Promise<AppStrings | undefined>;
  // The apps that have such strings, for the Decky page injector's document-start hint.
  achievementApps(): readonly string[];
  // For the hosts' settings pages.
  switches: readonly SwitchSource[];
}

interface BridgeOptions {
  host: BridgeHost;
  dataBase: URL;
  env: BridgeEnv;
}

export function browserEnv(): BridgeEnv {
  return {
    steam: steamGlobals(),
    openSocket: (url) => new WebSocket(url),
    fetch: (url, init) => fetch(url, init),
    crypto,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (handle) => clearTimeout(handle),
  };
}

// SteamClient rejects with plain objects like {result, message}; keep them readable like the CDP transport does.
function errText(e: unknown): string {
  if (G.isError(e)) {
    return e.message || String(e);
  }
  if (G.isObject(e) || G.isArray(e)) {
    return R.toUndefined(R.fromExecution(() => JSON.stringify(e))) ?? String(e);
  }
  return String(e);
}

export function createBridge({ host, dataBase, env }: BridgeOptions): Bridge {
  const life = new AbortController();
  const disposed = () => life.signal.aborted;
  const requests = pLimit(1);
  const connection: { socket: BridgeSocket | null } = { socket: null };

  const delay = abortableDelay(env, life.signal);

  const readJson = async (name: string): Promise<unknown> => {
    const url = new URL(name, dataBase);
    url.searchParams.set('t', String(Date.now()));
    const r = await env.fetch(url.href, { cache: 'no-store' });
    return r.ok ? r.json() : null;
  };

  const spentDigest = (secret: string) => hmacHex(env.crypto.subtle, secret, 'spent');
  const readSpent = (): readonly string[] => {
    const list = R.toUndefined(
      R.fromExecution((): unknown =>
        JSON.parse(env.steam.localStorage?.getItem(SPENT_KEY) || '[]')
      )
    );
    return G.isArray(list) ? A.filter(list, G.isString) : [];
  };
  const rememberSpent = async (secret: string): Promise<void> => {
    const digest = await spentDigest(secret);
    const list = pipe(
      readSpent(),
      A.reject((d) => d === digest),
      A.append(digest),
      A.sliceToEnd(-SPENT_MAX)
    );
    env.steam.localStorage?.setItem(SPENT_KEY, JSON.stringify(list));
  };

  const events = new EventTarget();
  const achievements = createAchievements({
    steam: env.steam,
    readJson,
    delay,
    signal: life.signal,
    errText,
    onAppsChange: () => events.dispatchEvent(new Event('achievements')),
  });
  const opens = createOpenRequests(env);
  const librarySettings = createLibrarySettings(env.steam.localStorage);
  const library = createLibraryTranslations({
    steam: env.steam,
    readJson,
    signal: life.signal,
    requests: opens,
    shortcut: host === 'decky' ? createLbkShortcut(env.steam) : null,
    settings: librarySettings,
  });
  const lbkPage = createLbkPage({
    steam: env.steam,
    readJson,
    signal: life.signal,
    settings: librarySettings,
  });
  const handlers = new Map<string, (args: unknown) => Promise<unknown>>(
    D.toPairs({
      ...createOps(env.steam),
      ...achievements.ops,
      ...library.ops,
      ...lbkPage.ops,
    })
  );

  const state: BridgeState = {
    host,
    version: BRIDGE_VERSION,
    status: 'idle',
    idle: false,
    connectedAt: null,
    lastError: null,
    achievements: () => achievements.report(),
    dispose: (successor) => dispose(successor),
  };

  const update = (patch: Partial<ObservedState>): void => {
    // Disposed is final: closing a still-connecting socket fires onerror later.
    if (state.status === 'disposed') {
      return;
    }
    const changed = A.some(D.keys(patch), (key) => state[key] !== patch[key]);
    Object.assign(state, patch);
    if (changed) {
      events.dispatchEvent(new Event('change'));
    }
  };

  const answer = async ({ id, op, args }: RequestFrame): Promise<PluginFrame> => {
    const handler = handlers.get(op);
    if (!handler) {
      return { t: 'res', id, ok: false, error: 'unknown op' };
    }
    try {
      const value = await pTimeout(handler(args || {}), {
        milliseconds: OP_TIMEOUT_MS,
        message: `timed out after ${OP_TIMEOUT_MS}ms`,
        customTimers: env,
      });
      return { t: 'res', id, ok: true, value: value ?? null };
    } catch (e) {
      return { t: 'res', id, ok: false, error: errText(e) };
    }
  };

  // Resolves once the socket closes, with whether LBK proved the secret first.
  const runSession = (cfg: BridgeConfig): Promise<boolean> =>
    new Promise<boolean>((resolve) => {
      update({ status: 'connecting' });
      const ws = env.openSocket(`ws://127.0.0.1:${cfg.port}${BRIDGE_WS_PATH}`);
      connection.socket = ws;
      const cn = toHex(env.crypto.getRandomValues(new Uint8Array(16)));
      const proof = (message: string) => hmacHex(env.crypto.subtle, cfg.secret, message);
      const session: { sn: string | null; authed: boolean } = { sn: null, authed: false };
      const handshake = pTimeout(neverSettles(), {
        milliseconds: HANDSHAKE_TIMEOUT_MS,
        customTimers: env,
        fallback: () => ws.close(4000, 'handshake timeout'),
      });
      const send = (frame: PluginFrame): void => {
        if (ws.readyState === SOCKET_OPEN) {
          ws.send(JSON.stringify(frame));
        }
      };

      const onFrame = async (msg: unknown): Promise<void> => {
        if (!G.isObject(msg)) {
          ws.close(4001, 'bad message');
          return;
        }
        const frame = serverFrameSchema.safeParse(msg).data;
        if (session.authed) {
          if (frame?.t === 'ping') {
            send({ t: 'pong', id: frame.id });
          } else if (frame?.t === 'req') {
            void requests(async () => send(await answer(frame)));
          } else if (frame?.t === 'opened') {
            opens.opened(frame.id, frame.gameMode);
          }
          return;
        }
        if (frame?.t === 'challenge' && session.sn === null) {
          if (!safeEqual(await proof(`server|${cn}|${frame.sn}`), frame.sp)) {
            ws.close(4003, 'server auth failed');
            return;
          }
          session.sn = frame.sn;
          send({ t: 'auth', cp: await proof(`client|${frame.sn}|${cn}`) });
        } else if (frame?.t === 'ready' && session.sn !== null) {
          session.authed = true;
          handshake.clear();
          opens.attach(send);
          update({ status: 'connected', connectedAt: Date.now() });
        } else {
          ws.close(4002, 'unexpected message before auth');
        }
      };

      ws.onopen = () =>
        send({
          t: 'hello',
          v: BRIDGE_PROTOCOL,
          plugin: BRIDGE_PLUGIN_NAME,
          pv: BRIDGE_VERSION,
          host,
          ops: [...handlers.keys()],
          cn,
        });
      ws.onmessage = (ev) =>
        R.match(
          R.fromExecution((): unknown => JSON.parse(ev.data)),
          (msg) => void onFrame(msg),
          () => ws.close(4001, 'bad json')
        );
      ws.onerror = () => {
        update({ lastError: 'socket error' });
      };
      ws.onclose = () => {
        opens.detach();
        handshake.clear();
        if (connection.socket === ws) {
          connection.socket = null;
        }
        resolve(session.authed);
      };
    }).catch((e: unknown) => {
      update({ lastError: errText(e) });
      return false;
    });

  const transport = async (): Promise<void> => {
    // LBK writes a new secret whenever a session ends; a stale one means LBK is gone and its port may belong to someone else.
    const retry: { spentSecret: string | null; ms: number } = {
      spentSecret: null,
      ms: RETRY_MIN_MS,
    };
    const readConfig = async (): Promise<BridgeConfig | null> => {
      const cfg = bridgeConfigSchema.safeParse(await readJson('bridge.json')).data;
      if (!cfg || cfg.secret === retry.spentSecret) {
        return null;
      }
      return A.includes(readSpent(), await spentDigest(cfg.secret)) ? null : cfg;
    };

    while (!disposed()) {
      const cfg = await readConfig().catch((e: unknown) => {
        update({ lastError: errText(e) });
        return null;
      });
      if (cfg && !disposed() && (await runSession(cfg))) {
        retry.spentSecret = cfg.secret;
        // Without localStorage the in-memory spentSecret still covers this Steam session.
        void rememberSpent(cfg.secret).catch(F.ignore);
        retry.ms = RETRY_MIN_MS;
      }
      if (disposed()) {
        return;
      }
      update({ status: 'waiting' });
      await delay(retry.ms);
      retry.ms = opens.expectsConnection()
        ? RETRY_MIN_MS
        : Math.min(retry.ms * 2, RETRY_MAX_MS);
    }
  };

  // Handed over to another host's copy, it stays idle, so its status line can say who runs the bridge.
  function dispose(successor?: string): void {
    if (disposed()) {
      return;
    }
    life.abort();
    update({ status: 'disposed', idle: successor !== undefined && successor !== host });
    const ws = connection.socket;
    connection.socket = null;
    if (ws) {
      try {
        ws.close(1000, 'disposed');
      } catch {
        // Already closing.
      }
    }
    achievements.dispose();
    library.dispose();
    lbkPage.dispose();
    if (env.steam.__LBK_BRIDGE__ === state) {
      delete env.steam.__LBK_BRIDGE__;
    }
  }

  // One copy per SharedJSContext: a reload replaces its own host's copy, and Millennium's copy wins over Decky's.
  const start = (): void => {
    if (disposed() || env.steam.__LBK_BRIDGE__ === state) {
      return;
    }
    const prev = env.steam.__LBK_BRIDGE__;
    if (prev) {
      if (prev.host !== host && host !== 'millennium') {
        update({ idle: true });
        return;
      }
      try {
        prev.dispose?.(host);
      } catch (e) {
        console.warn('[LBK] previous bridge dispose', e);
      }
    }
    env.steam.__LBK_BRIDGE__ = state;
    achievements.start();
    void transport();
    library.start();
    lbkPage.start();
  };

  return {
    state,
    events,
    start,
    dispose: () => dispose(),
    achievementStrings: achievements.strings,
    achievementApps: achievements.apps,
    switches: [
      {
        id: 'translations',
        labels: library.labels,
        subscribe: librarySettings.subscribe,
        checked: librarySettings.shown,
        setChecked: librarySettings.setShown,
      },
      {
        id: 'lbk-page',
        labels: lbkPage.labels,
        subscribe: librarySettings.subscribe,
        checked: librarySettings.lbkPage,
        setChecked: librarySettings.setLbkPage,
      },
    ],
  };
}
