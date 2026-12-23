import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLinkIcon, XIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { useInBottomStrip } from '../../hooks/useInBottomStrip';
import { useUpdateNoticeShown } from '../../hooks/useUpdateNoticeShown';
import { useTwitchStreams } from '../../queries/useTwitchStreams';
import { useGamepadModeStore } from '../../store/useGamepadModeStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useTwitchPopupStore } from '../../store/useTwitchPopupStore';
import { openTwitchChannel } from '../../utils/openTwitchChannel';
import { sortStreams } from '../../utils/twitchStreamList';
import { StreamBadges } from './StreamBadges';
import { StreamThumbnail } from './StreamThumbnail';
import { VerifiedMark } from './VerifiedMark';

interface TwitchStreamPopupProps {
  gameId: string;
  // The card gives way while either is scrolled underneath, since a covered banner still counts views
  narrowBanner: HTMLElement | null;
  squareBanner: HTMLElement | null;
}

// The card at its tallest with its offset from the bottom
const STRIP_HEIGHT = 329;
const GAMEPAD_STRIP_HEIGHT = 401;

export function TwitchStreamPopup({
  gameId,
  narrowBanner,
  squareBanner,
}: TwitchStreamPopupProps) {
  const navigate = useNavigate();
  const enabled = useSettingsStore((state) => state.twitchStreamPopupEnabled);
  const closed = useTwitchPopupStore((state) => state.closedGameIds.includes(gameId));
  const close = useTwitchPopupStore((state) => state.close);
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);
  // The update toast takes the same corner
  const updateNoticeShown = useUpdateNoticeShown();
  const stripHeight = isGamepadMode ? GAMEPAD_STRIP_HEIGHT : STRIP_HEIGHT;
  const overNarrow = useInBottomStrip(narrowBanner, stripHeight);
  const overSquare = useInBottomStrip(squareBanner, stripHeight);
  const isCornerFree = !overNarrow && !overSquare && !updateNoticeShown;
  const wanted = enabled && !closed;
  const { data, isError } = useTwitchStreams(gameId, wanted);

  // Ended streams must not outlive a failed refresh
  const streams = wanted && !isError && data ? sortStreams(data.streams) : [];
  const best = streams.at(0);
  const isShown = best !== undefined && isCornerFree;
  const more = streams.length - 1;

  return (
    <>
      {/* Room to scroll the end of the page out from under the card */}
      {isShown && <div aria-hidden style={{ height: stripHeight }} />}
      <AnimatePresence>
        {isShown && (
          <motion.aside
            key={gameId}
            data-gamepad-overlay
            aria-label={t('twitchStreams.popupLabel')}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className={`floating-surface fixed right-6 z-30 w-80 overflow-hidden rounded-xl border border-border bg-bg-dark/95 shadow-2xl ${
              isGamepadMode ? 'bottom-24' : 'bottom-6'
            }`}
          >
            <div className="relative aspect-video overflow-hidden bg-bg-dark">
              <StreamThumbnail stream={best} fetchedAt={data?.fetchedAt ?? null} />
              <StreamBadges viewerCount={best.viewerCount} />
              <button
                type="button"
                data-gamepad-action
                onClick={() => close([gameId, ...best.gameIds])}
                title={t('twitchStreams.close')}
                aria-label={t('twitchStreams.close')}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90"
              >
                <XIcon size={16} />
              </button>
            </div>
            <div className="grid gap-2 p-3">
              <p
                className="line-clamp-2 text-sm font-semibold text-text-main"
                title={best.title}
              >
                {best.title}
              </p>
              <p className="flex items-center gap-1 text-xs text-text-muted">
                {best.userName}
                {best.verified && <VerifiedMark size={12} />}
              </p>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-gamepad-action
                  onClick={() => openTwitchChannel(best.userLogin)}
                  aria-label={t('twitchStreams.watchChannel', { name: best.userName })}
                  className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-color-accent/20 px-3 py-1.5 text-xs font-semibold text-text-main hover:bg-color-accent/30"
                >
                  <ExternalLinkIcon size={14} />
                  {t('twitchStreams.watch')}
                </button>
                {more > 0 && (
                  <button
                    type="button"
                    data-gamepad-action
                    onClick={() =>
                      navigate(`/streams?game=${encodeURIComponent(gameId)}`)
                    }
                    className="whitespace-nowrap text-xs text-color-accent hover:underline"
                  >
                    {t('twitchStreams.moreStreams', { count: more })}
                  </button>
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
