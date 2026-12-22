import { useFestiveSeasonStore } from '../store/useFestiveSeasonStore';
import { useSettingsStore } from '../store/useSettingsStore';

export function useFestiveMode(): boolean {
  const festiveEnabled = useSettingsStore((state) => state.festiveEnabled);
  const inSeason = useFestiveSeasonStore((state) => state.inSeason);
  return festiveEnabled && inSeason;
}
