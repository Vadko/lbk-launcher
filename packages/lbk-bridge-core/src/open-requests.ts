import pTimeout from 'p-timeout';
import type { PluginFrame } from './protocol';

const ANSWER_TIMEOUT_MS = 1500;
// How long a click waits for a starting LBK to connect.
const START_TIMEOUT_MS = 60_000;

// 'game-mode': LBK took the request but cannot come in front of Steam by itself.
export type OpenAnswer = 'opened' | 'game-mode' | 'silent';

export interface OpenRequests {
  attach(send: (frame: PluginFrame) => void): void;
  detach(): void;
  opened(id: number, gameMode?: boolean): void;
  // 'silent' at once without a connection.
  ask(gameId: string): Promise<OpenAnswer>;
  // For an LBK that is starting; a later call replaces the game.
  askOnceConnected(gameId: string): void;
  expectsConnection(): boolean;
}

interface OpenState {
  send: ((frame: PluginFrame) => void) | null;
  nextId: number;
  starting: { gameId: string; until: number } | null;
}

export function createOpenRequests(
  timers: Pick<typeof globalThis, 'setTimeout' | 'clearTimeout'>
): OpenRequests {
  const state: OpenState = { send: null, nextId: 1, starting: null };
  const waiting = new Map<number, (answer: OpenAnswer) => void>();

  const awaited = (): string | undefined =>
    state.starting && performance.now() < state.starting.until
      ? state.starting.gameId
      : undefined;

  const ask = async (gameId: string): Promise<OpenAnswer> => {
    const { send } = state;
    if (!send) {
      return 'silent';
    }
    const id = state.nextId++;
    const answer = new Promise<OpenAnswer>((resolve) => waiting.set(id, resolve));
    send({ t: 'open', id, gameId });
    try {
      return await pTimeout(answer, {
        milliseconds: ANSWER_TIMEOUT_MS,
        customTimers: timers,
        fallback: () => 'silent' as const,
      });
    } finally {
      waiting.delete(id);
    }
  };

  return {
    attach(next) {
      state.send = next;
      const gameId = awaited();
      state.starting = null;
      if (gameId !== undefined) {
        void ask(gameId);
      }
    },
    detach() {
      state.send = null;
      for (const answer of waiting.values()) {
        answer('silent');
      }
    },
    opened(id, gameMode) {
      waiting.get(id)?.(gameMode ? 'game-mode' : 'opened');
    },
    ask,
    askOnceConnected(gameId) {
      state.starting = { gameId, until: performance.now() + START_TIMEOUT_MS };
    },
    expectsConnection: () => awaited() !== undefined,
  };
}
