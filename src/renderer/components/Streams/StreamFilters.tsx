import { t } from '@/shared/i18n/i18n';
import { Checkbox } from '../ui/Checkbox';
import { SelectDropdown } from '../ui/SelectDropdown';

const ALL_GAMES = '';

interface StreamFiltersProps {
  games: { id: string; name: string }[];
  gameId: string | null;
  onGameChange: (gameId: string | null) => void;
  verifiedOnly: boolean;
  onVerifiedOnlyChange: (verifiedOnly: boolean) => void;
}

export function StreamFilters({
  games,
  gameId,
  onGameChange,
  verifiedOnly,
  onVerifiedOnlyChange,
}: StreamFiltersProps) {
  const options = [
    { name: t('twitchStreams.allGames'), value: ALL_GAMES },
    ...games.map((game) => ({ name: game.name, value: game.id })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-4">
      <SelectDropdown
        options={options}
        selectedValue={gameId ?? ALL_GAMES}
        onSelectionChange={(value) => onGameChange(value === ALL_GAMES ? null : value)}
        className="w-72"
      />
      <label className="flex items-center gap-2 text-sm text-text-main cursor-pointer">
        <Checkbox checked={verifiedOnly} onCheckedChange={onVerifiedOnlyChange} />
        {t('twitchStreams.verifiedOnly')}
      </label>
    </div>
  );
}
