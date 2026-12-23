import { EyeOffIcon } from 'lucide-react';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import { useSettingsStore } from '../../store/useSettingsStore';
import { twitchThumbnail } from '../../utils/twitchThumbnail';

interface StreamThumbnailProps {
  stream: TwitchStream;
  fetchedAt: string | null;
  className?: string;
}

export function StreamThumbnail({
  stream,
  fetchedAt,
  className = '',
}: StreamThumbnailProps) {
  const showAdultGames = useSettingsStore((state) => state.showAdultGames);
  const isBlurred = stream.game.isAdult && !showAdultGames;

  return (
    <>
      <img
        src={twitchThumbnail(stream.thumbnailUrl, fetchedAt)}
        alt=""
        loading="lazy"
        decoding="async"
        className={`h-full w-full object-cover ${isBlurred ? 'blur-lg' : ''} ${className}`}
      />
      {isBlurred && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/60">
          <EyeOffIcon size={24} className="text-white/70" />
        </span>
      )}
    </>
  );
}
