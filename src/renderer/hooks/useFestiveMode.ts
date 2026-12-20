import { useSettingsStore } from '../store/useSettingsStore';
import { isFestiveSeason } from '../utils/festiveSeason';

export function useFestiveMode(): boolean {
  const festiveEnabled = useSettingsStore((state) => state.festiveEnabled);
  return festiveEnabled && isFestiveSeason(new Date());
}
