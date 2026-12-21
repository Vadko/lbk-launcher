import { useQuery } from '@tanstack/react-query';
import { ArrowUpDownIcon, SearchIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import type { RequestsSort } from '@/shared/translation-requests-types';
import { requestStatsQuery } from '../../queries/translationRequests';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { SlidingTabs } from '../ui/SlidingTabs';
import { NEXT_SORT, REQUESTS_TABS, type RequestsTab, tabCount } from './requestsView';

const SEARCH_MAX_LENGTH = 200;

interface RequestsToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  sort: RequestsSort;
  onSortChange: (sort: RequestsSort) => void;
  tab: RequestsTab;
  onTabChange: (tab: RequestsTab) => void;
}

export function RequestsToolbar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  tab,
  onTabChange,
}: RequestsToolbarProps) {
  const { data: stats } = useQuery(requestStatsQuery);

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <Input
        type="search"
        aria-label={t('translationRequests.search')}
        value={query}
        onChange={onQueryChange}
        maxLength={SEARCH_MAX_LENGTH}
        placeholder={t('translationRequests.search')}
        icon={<SearchIcon size={18} className="text-text-muted" />}
        className="mr-auto w-70"
        data-gamepad-action
      />
      <Button
        variant="secondary_simple"
        width="narrow"
        icon={<ArrowUpDownIcon size={18} />}
        title={t('translationRequests.sortBy')}
        onClick={() => onSortChange(NEXT_SORT[sort])}
        className="min-h-14.5! px-5! py-2! text-sm! font-medium!"
        data-gamepad-action
      >
        {t(`translationRequests.sort.${sort}`)}
      </Button>
      <div role="group" aria-label={t('translationRequests.column.status')}>
        <SlidingTabs
          tabs={REQUESTS_TABS}
          active={tab}
          onChange={onTabChange}
          label={(id, isActive) => (
            <span className="flex items-center gap-1.5">
              {t(`translationRequests.tab.${id}`)}
              <span className={isActive ? 'opacity-60' : 'text-text-muted'}>
                {tabCount(id, stats)}
              </span>
            </span>
          )}
        />
      </div>
    </div>
  );
}
