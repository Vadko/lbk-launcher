import { useSettingsStore } from '../../store/useSettingsStore';
import { Garland } from './Garland';
import { SnowDrift } from './SnowDrift';
import { Snowfall } from './Snowfall';

interface FestiveBackdropProps {
  isHorizontal: boolean;
}

// Sidebar padding (px-2) plus the gap to the content (gap-2)
const CONTENT_OFFSET = 16;

export function FestiveBackdrop({ isHorizontal }: FestiveBackdropProps) {
  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);
  const sidebarWidth = useSettingsStore((state) => state.sidebarWidth);

  return (
    <>
      {animationsEnabled && <Snowfall light={isHorizontal} />}
      {animationsEnabled && <SnowDrift />}
      <Garland
        className="top-8 right-2 -z-10"
        style={{ left: isHorizontal ? 8 : sidebarWidth + CONTENT_OFFSET }}
      />
    </>
  );
}
