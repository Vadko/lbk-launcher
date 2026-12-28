import * as z from 'zod/mini';

const KEY = 'lbk-bridge-library';

const schema = z.object({
  shown: z.boolean(),
  listOpen: z.boolean(),
  // Settings saved before LBK's page existed lack it and must keep the rest.
  lbkPage: z._default(z.boolean(), true),
});
type Values = z.infer<typeof schema>;

const DEFAULTS: Values = { shown: true, listOpen: false, lbkPage: true };

// The player's choices for the library block, kept in Steam's localStorage so they hold without LBK.
export interface LibrarySettings {
  shown(): boolean;
  setShown(shown: boolean): void;
  listOpen(): boolean;
  toggleList(): void;
  lbkPage(): boolean;
  setLbkPage(shown: boolean): void;
  subscribe(onChange: () => void): () => void;
}

export function createLibrarySettings(
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined
): LibrarySettings {
  const listeners = new Set<() => void>();

  const read = (): Values => {
    try {
      const saved: unknown = JSON.parse(storage?.getItem(KEY) ?? 'null');
      return schema.safeParse(saved).data ?? DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  };
  const state = { values: read() };

  const change = (patch: Partial<Values>): void => {
    state.values = { ...state.values, ...patch };
    try {
      storage?.setItem(KEY, JSON.stringify(state.values));
    } catch (e) {
      console.warn('[LBK] library settings not saved', e);
    }
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    shown: () => state.values.shown,
    setShown: (shown) => change({ shown }),
    listOpen: () => state.values.listOpen,
    toggleList: () => change({ listOpen: !state.values.listOpen }),
    lbkPage: () => state.values.lbkPage,
    setLbkPage: (lbkPage) => change({ lbkPage }),
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}
