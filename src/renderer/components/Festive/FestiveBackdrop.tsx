import { useSettingsStore } from '../../store/useSettingsStore';
import { Snowfall } from './Snowfall';

interface FestiveBackdropProps {
  isHorizontal: boolean;
}

export function FestiveBackdrop({ isHorizontal }: FestiveBackdropProps) {
  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);
  return animationsEnabled ? <Snowfall light={isHorizontal} /> : null;
}
