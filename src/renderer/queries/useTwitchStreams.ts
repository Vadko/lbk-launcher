import type { TwitchStreams } from '@/shared/twitch-streams-types';
import { useSettingsStore } from '../store/useSettingsStore';
import { useSyncAwareQuery } from './useSyncAwareQuery';

// The server's snapshot changes every 30 minutes
const REFRESH_MS = 5 * 60_000;

// Main joins the streams with the local catalog, so the read waits for the sync like any catalog query
export function useTwitchStreams(gameId: string | null, enabled = true) {
  // The card on an AI translation's own page stays, so only the list of every game follows the setting
  const skipAi = useSettingsStore((state) => state.hideAiTranslations) && gameId === null;

  return useSyncAwareQuery<TwitchStreams>({
    queryKey: ['twitch-streams', gameId, skipAi],
    queryFn: async () => {
      const streams = await window.electronAPI.fetchTwitchStreams(gameId, skipAi);
      if (!streams) {
        // Never shown: the page words a failed query itself
        throw new Error('twitch:streams answered null');
      }
      return streams;
    },
    enabled,
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    // Coming back from a game, a stale list may name streams that have ended
    refetchOnWindowFocus: true,
    // Main answers a lost connection with null, which a paused query would never ask for
    networkMode: 'always',
    // Off by default with that mode, and a failed read would stay until the next interval
    refetchOnReconnect: true,
  });
}
