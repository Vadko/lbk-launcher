import pTimeout from 'p-timeout';
import type { PluginFrame } from './protocol';

const ANSWER_TIMEOUT_MS = 1500;

export interface OpenRequests {
  attach(send: (frame: PluginFrame) => void): void;
  detach(): void;
  opened(id: number): void;
  // Whether LBK took the request; false at once without a connection.
  ask(gameId: string): Promise<boolean>;
}

export function createOpenRequests(
  timers: Pick<typeof globalThis, 'setTimeout' | 'clearTimeout'>
): OpenRequests {
  let send: ((frame: PluginFrame) => void) | null = null;
  let nextId = 1;
  const waiting = new Map<number, (taken: boolean) => void>();

  return {
    attach(next) {
      send = next;
    },
    detach() {
      send = null;
      for (const answer of waiting.values()) {
        answer(false);
      }
    },
    opened(id) {
      waiting.get(id)?.(true);
    },
    async ask(gameId) {
      if (!send) {
        return false;
      }
      const id = nextId++;
      const answer = new Promise<boolean>((resolve) => waiting.set(id, resolve));
      send({ t: 'open', id, gameId });
      try {
        return await pTimeout(answer, {
          milliseconds: ANSWER_TIMEOUT_MS,
          customTimers: timers,
          fallback: () => false,
        });
      } finally {
        waiting.delete(id);
      }
    },
  };
}
