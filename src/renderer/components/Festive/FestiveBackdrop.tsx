import { useSettingsStore } from '../../store/useSettingsStore';
import { Garland } from './Garland';
import { SnowDrift } from './SnowDrift';
import { Snowfall } from './Snowfall';

interface FestiveBackdropProps {
  isHorizontal: boolean;
}

export function FestiveBackdrop({ isHorizontal }: FestiveBackdropProps) {
  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);

  return (
    <>
      {animationsEnabled && <Snowfall light={isHorizontal} />}
      {animationsEnabled && <SnowDrift />}
      <Garland className="inset-x-0 top-0 z-10" />
    </>
  );
}
