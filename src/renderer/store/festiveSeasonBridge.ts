import { useFestiveSeasonStore } from './useFestiveSeasonStore';

// The launcher lives in the tray for days, so the season can start or end while it runs
const CHECK_INTERVAL_MS = 10 * 60 * 1000;

export function initFestiveSeason(): void {
  setInterval(() => useFestiveSeasonStore.getState().refresh(), CHECK_INTERVAL_MS);
}
