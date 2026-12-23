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

export function createOpenRequests(
  timers: Pick<typeof globalThis, 'setTimeout' | 'clearTimeout'>
): OpenRequests {
  let send: ((frame: PluginFrame) => void) | null = null;
  let nextId = 1;
  const starting = new Map<'game', { gameId: string; until: number }>();
  const waiting = new Map<number, (answer: OpenAnswer) => void>();

  const awaited = (): string | undefined => {
    const game = starting.get('game');
    return game && performance.now() < game.until ? game.gameId : undefined;
  };

  const ask = async (gameId: string): Promise<OpenAnswer> => {
    if (!send) {
      return 'silent';
    }
    const id = nextId++;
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
      send = next;
      const gameId = awaited();
      starting.clear();
      if (gameId !== undefined) {
        void ask(gameId);
      }
    },
    detach() {
      send = null;
      for (const answer of waiting.values()) {
        answer('silent');
      }
    },
    opened(id, gameMode) {
      waiting.get(id)?.(gameMode ? 'game-mode' : 'opened');
    },
    ask,
    askOnceConnected(gameId) {
      starting.set('game', { gameId, until: performance.now() + START_TIMEOUT_MS });
    },
    expectsConnection: () => awaited() !== undefined,
  };
}
