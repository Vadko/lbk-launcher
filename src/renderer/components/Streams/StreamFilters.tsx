import { t } from '@/shared/i18n/i18n';
import { STREAM_SORTS, type StreamSort } from '../../utils/streamSorts';
import { Checkbox } from '../ui/Checkbox';
import { SelectDropdown } from '../ui/SelectDropdown';

const ALL_GAMES = '';

interface StreamFiltersProps {
  games: { id: string; name: string }[];
  gameId: string | null;
  onGameChange: (gameId: string | null) => void;
  verifiedOnly: boolean;
  onVerifiedOnlyChange: (verifiedOnly: boolean) => void;
  sort: StreamSort;
  onSortChange: (sort: StreamSort) => void;
}

export function StreamFilters({
  games,
  gameId,
  onGameChange,
  verifiedOnly,
  onVerifiedOnlyChange,
  sort,
  onSortChange,
}: StreamFiltersProps) {
  const options = [
    { name: t('twitchStreams.allGames'), value: ALL_GAMES },
    ...games.map((game) => ({ name: game.name, value: game.id })),
  ];
  const sortNames: Record<StreamSort, string> = {
    random: t('twitchStreams.sortRandom'),
    viewers: t('twitchStreams.sortViewers'),
  };
  const handleSortChange = (value: string) => {
    const next = STREAM_SORTS.find((item) => item === value);
    if (next) {
      onSortChange(next);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <SelectDropdown
        options={options}
        selectedValue={gameId ?? ALL_GAMES}
        onSelectionChange={(value) => onGameChange(value === ALL_GAMES ? null : value)}
        className="w-72"
      />
      <SelectDropdown
        options={STREAM_SORTS.map((value) => ({ name: sortNames[value], value }))}
        selectedValue={sort}
        onSelectionChange={handleSortChange}
        className="w-64"
      />
      <label className="flex items-center gap-2 text-sm text-text-main cursor-pointer">
        <Checkbox checked={verifiedOnly} onCheckedChange={onVerifiedOnlyChange} />
        {t('twitchStreams.verifiedOnly')}
      </label>
    </div>
  );
}
