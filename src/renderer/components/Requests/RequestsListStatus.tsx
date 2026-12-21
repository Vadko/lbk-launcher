import { useQueryClient } from '@tanstack/react-query';
import { t } from '@/shared/i18n/i18n';
import { refreshTranslationRequests } from '../../queries/translationRequests';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';

interface RequestsListStatusProps {
  isFetching: boolean;
}

export function RequestsListStatus({ isFetching }: RequestsListStatusProps) {
  const queryClient = useQueryClient();

  return (
    <div className="flex flex-col items-center gap-4 py-12">
      {isFetching ? (
        <div role="status" aria-label={t('translationRequests.loading')}>
          <Loader size="md" />
        </div>
      ) : (
        <>
          <p role="alert" className="text-center text-text-muted">
            {t('translationRequests.loadFailed')}
          </p>
          <Button
            variant="secondary_simple"
            width="narrow"
            onClick={() => refreshTranslationRequests(queryClient)}
            data-gamepad-action
          >
            {t('translationRequests.retry')}
          </Button>
        </>
      )}
    </div>
  );
}
