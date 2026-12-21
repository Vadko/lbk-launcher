import { t } from '@/shared/i18n/i18n';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import { isFundraising } from './isFundraising';
import { RequestFunding } from './RequestFunding';

function progressText({ stage, translation }: TranslationRequest): string {
  if (stage === 'in_progress' && translation?.progress) {
    return t('translationRequests.progress.percent', { percent: translation.progress });
  }
  return t(`translationRequests.progress.${stage}`);
}

interface RequestProgressCellProps {
  request: TranslationRequest;
}

export function RequestProgressCell({ request }: RequestProgressCellProps) {
  const goal = request.translation?.goal;

  return isFundraising(request) && goal ? (
    <RequestFunding raised={request.translation?.raised ?? 0} goal={goal} />
  ) : (
    <p className="text-sm text-text-muted">{progressText(request)}</p>
  );
}
