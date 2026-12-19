import type { ReviewFailure } from '@/shared/game-reviews-api-types';
import { t } from '@/shared/i18n/i18n';

export function requestVoteError(code: ReviewFailure['code']): string {
  return t(`translationRequests.voteFailed.${code === 'rate_limit' ? 'limit' : 'other'}`);
}
