import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { StreamCard } from '../components/Streams/StreamCard';
import { StreamFilters } from '../components/Streams/StreamFilters';
import { Button } from '../components/ui/Button';
import { Loader } from '../components/ui/Loader';
import { useTwitchStreams } from '../queries/useTwitchStreams';
import { useGamepadModeStore } from '../store/useGamepadModeStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useStore } from '../store/useStore';
import { shuffleStreams } from '../utils/shuffleStreams';
import type { StreamSort } from '../utils/streamSorts';
import {
  filterStreams,
  liveGames,
  representativeGameId,
  withoutAiOnlyGames,
} from '../utils/twitchStreamList';

export function StreamsPage() {
  // The picked game lives in the URL, so a link applies to the page already open
  const [searchParams, setSearchParams] = useSearchParams();
  const setSelectedGame = useStore((state) => state.setSelectedGame);
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);
  const { data, isPending, isError, isFetching, refetch } = useTwitchStreams();
  const gameId = searchParams.get('game');
  const hideAi = useSettingsStore((state) => state.hideAiTranslations);
  const setGameId = (next: string | null) =>
    setSearchParams(next ? { game: next } : {}, { replace: true });
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<StreamSort>('random');
  // One draw per visit, so a refresh does not reshuffle the cards being looked at
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    setSelectedGame(null);
  }, [setSelectedGame]);

  // Ended streams must not outlive a failed refresh, so the last answer is dropped with it
  const live = isError ? [] : (data?.streams ?? []);
  const streams = hideAi ? withoutAiOnlyGames(live, gameId) : live;
  const isLoading = isPending || (isError && isFetching);
  const shownGameId = representativeGameId(streams, gameId);
  const filtered = filterStreams(streams, { gameId: shownGameId, verifiedOnly });
  // The server already lists verified streamers first, then by viewers
  const shown = sort === 'random' ? shuffleStreams(filtered, openedAt) : filtered;

  return (
    <div
      data-gamepad-main-content
      className={`flex-1 grid grid-cols-1 justify-items-center items-start px-8 ${isGamepadMode ? 'py-4' : 'py-6'} overflow-y-auto custom-scrollbar`}
    >
      <div className="main-page flex flex-col gap-6 h-auto w-full max-w-[1564px]">
        <div className="grid gap-2">
          <h1 className="text-4xl font-head font-semibold text-text-main">
            {t('twitchStreams.title')}
          </h1>
          <p className="text-text-muted">{t('twitchStreams.subtitle')}</p>
        </div>

        {streams.length > 0 && (
          <StreamFilters
            games={liveGames(streams)}
            gameId={shownGameId}
            onGameChange={setGameId}
            verifiedOnly={verifiedOnly}
            onVerifiedOnlyChange={setVerifiedOnly}
            sort={sort}
            onSortChange={setSort}
          />
        )}

        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader size="lg" />
          </div>
        )}

        {isError && !isFetching && (
          <div className="glass-card-no-motion grid justify-items-center gap-4 p-8! text-center">
            <p className="text-text-main">{t('twitchStreams.failed')}</p>
            <Button data-gamepad-action onClick={() => refetch()}>
              {t('twitchStreams.retry')}
            </Button>
          </div>
        )}

        {!isError && data && streams.length === 0 && (
          <p className="py-12 text-center text-text-muted">{t('twitchStreams.empty')}</p>
        )}

        {streams.length > 0 && shown.length === 0 && (
          <p className="py-12 text-center text-text-muted">
            {t('twitchStreams.emptyFiltered')}
          </p>
        )}

        {shown.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
            {shown.map((stream) => (
              <StreamCard
                key={stream.streamId}
                stream={stream}
                fetchedAt={data?.fetchedAt ?? null}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
