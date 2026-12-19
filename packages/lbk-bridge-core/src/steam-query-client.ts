import { containerRootFiber, findQueryClient } from './achievement-page-fiber';
import type { QueryClient } from './achievement-query-cache';
import type { SteamGlobals } from './steam-globals';

// Steam's Vite build has no module registry to search; the provider near the React root holds the same client.
export function steamQueryClient(g: SteamGlobals): QueryClient | undefined {
  const root = (g.window ?? g).document?.getElementById('root');
  return root ? findQueryClient(containerRootFiber(root)) : undefined;
}
