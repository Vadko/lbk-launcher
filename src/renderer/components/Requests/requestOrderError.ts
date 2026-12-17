import type { ReviewFailure } from '@/shared/game-reviews-api-types';
import { t } from '@/shared/i18n/i18n';

const REASONS: Partial<Record<ReviewFailure['code'], 'limit' | 'invalid'>> = {
  rate_limit: 'limit',
  invalid_body: 'invalid',
};

export function requestOrderError(code: ReviewFailure['code']): string {
  return t(`translationRequests.orderModal.failed.${REASONS[code] ?? 'other'}`);
}
