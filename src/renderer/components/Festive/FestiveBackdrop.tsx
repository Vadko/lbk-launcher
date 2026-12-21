import { useWindowFocused } from '../../hooks/useWindowFocused';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useStore } from '../../store/useStore';
import { Garland } from './Garland';
import { SnowDrift } from './SnowDrift';
import { Snowfall } from './Snowfall';

interface FestiveBackdropProps {
  isHorizontal: boolean;
}

export function FestiveBackdrop({ isHorizontal }: FestiveBackdropProps) {
  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);
  // The startup sync has the GPU busy enough already
  const loaderVisible = useStore((state) => state.loaderVisible);
  // Every festive frame costs the GPU a blur of each glass panel, so nothing moves behind a game
  const paused = !useWindowFocused();

  return (
    <>
      {animationsEnabled && !loaderVisible && (
        <Snowfall light={isHorizontal} paused={paused} />
      )}
      {/* The gamepad cannot shovel, so the drift would cover the corner cards for good */}
      {animationsEnabled && !isHorizontal && <SnowDrift paused={paused} />}
      <Garland className="inset-x-0 top-0 z-10" paused={paused} />
    </>
  );
}
