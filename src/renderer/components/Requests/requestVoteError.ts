import type { ReviewFailure } from '@/shared/game-reviews-api-types';
import { t } from '@/shared/i18n/i18n';

const REASONS: Partial<Record<ReviewFailure['code'], 'limit'>> = { rate_limit: 'limit' };

export function requestVoteError(code: ReviewFailure['code']): string {
  return t(`translationRequests.voteFailed.${REASONS[code] ?? 'other'}`);
}
