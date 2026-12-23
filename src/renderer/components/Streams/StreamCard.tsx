import { BadgeCheckIcon, UsersIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import { openTwitchChannel } from '../../utils/openTwitchChannel';
import { twitchThumbnail } from '../../utils/twitchThumbnail';

const SHOWN_TAGS = 4;

interface StreamCardProps {
  stream: TwitchStream;
  fetchedAt: string | null;
}

export function StreamCard({ stream, fetchedAt }: StreamCardProps) {
  const navigate = useNavigate();

  return (
    <article className="glass-card-no-motion flex flex-col p-0!">
      <button
        type="button"
        data-gamepad-card
        onClick={() => openTwitchChannel(stream.userLogin)}
        title={t('twitchStreams.watch')}
        className="group relative block aspect-video w-full overflow-hidden rounded-t-[15px] bg-bg-dark"
      >
        <img
          src={twitchThumbnail(stream.thumbnailUrl, fetchedAt)}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
        />
        <span className="absolute left-2 top-2 rounded bg-red-500 px-2 py-0.5 text-xs font-bold uppercase text-white">
          {t('twitchStreams.live')}
        </span>
        <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
          <UsersIcon size={12} />
          {t('twitchStreams.viewers', { count: stream.viewerCount })}
        </span>
      </button>
      <div className="grid gap-1 p-3">
        <p className="line-clamp-2 font-semibold text-text-main" title={stream.title}>
          {stream.title}
        </p>
        <p className="flex items-center gap-1 text-sm text-text-muted">
          {stream.userName}
          {stream.verified && (
            <BadgeCheckIcon
              size={14}
              className="text-color-accent"
              aria-label={t('twitchStreams.verified')}
            />
          )}
        </p>
        <button
          type="button"
          data-gamepad-action
          onClick={() => navigate(`/game/${stream.game.id}`)}
          title={t('twitchStreams.openGame')}
          className="w-fit text-left text-sm text-color-accent hover:underline"
        >
          {stream.game.name}
        </button>
        {stream.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {stream.tags.slice(0, SHOWN_TAGS).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-glass px-2 py-0.5 text-[11px] text-text-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
