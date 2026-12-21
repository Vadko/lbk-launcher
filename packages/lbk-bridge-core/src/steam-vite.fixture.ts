import type { QueryClient } from './achievement-query-cache';

// SharedJSContext of Steam's Vite build: createRoot() marks #root, and the client's provider sits below the root fiber.
export function steamDocument(client: QueryClient) {
  const provider = { memoizedProps: { client } };
  const current = { memoizedProps: null, child: { memoizedProps: {}, child: provider } };
  const root = { __reactContainer$fixture: { stateNode: { current } } };
  return { getElementById: (id: string) => (id === 'root' ? root : null) };
}
