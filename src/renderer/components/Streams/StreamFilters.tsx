import { t } from '@/shared/i18n/i18n';
import { Checkbox } from '../ui/Checkbox';
import { SelectDropdown } from '../ui/SelectDropdown';
import { StreamTagChip } from './StreamTagChip';

const ALL_GAMES = '';

interface StreamFiltersProps {
  games: { id: string; name: string }[];
  gameId: string | null;
  onGameChange: (gameId: string | null) => void;
  tags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  verifiedOnly: boolean;
  onVerifiedOnlyChange: (verifiedOnly: boolean) => void;
}

export function StreamFilters({
  games,
  gameId,
  onGameChange,
  tags,
  selectedTags,
  onTagsChange,
  verifiedOnly,
  onVerifiedOnlyChange,
}: StreamFiltersProps) {
  const options = [
    { name: t('twitchStreams.allGames'), value: ALL_GAMES },
    ...games.map((game) => ({ name: game.name, value: game.id })),
  ];
  const toggleTag = (tag: string) =>
    onTagsChange(
      selectedTags.includes(tag)
        ? selectedTags.filter((item) => item !== tag)
        : [...selectedTags, tag]
    );

  return (
    <div className="grid gap-3">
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
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <StreamTagChip
              key={tag}
              tag={tag}
              selected={selectedTags.includes(tag)}
              onToggle={toggleTag}
            />
          ))}
        </div>
      )}
    </div>
  );
}
