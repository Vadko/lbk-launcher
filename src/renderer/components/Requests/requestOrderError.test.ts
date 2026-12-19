import { expect, it } from 'vitest';
import { t } from '@/shared/i18n/i18n';
import { requestOrderError } from './requestOrderError';

it.each([
  ['rate_limit', t('translationRequests.orderModal.failed.limit')],
  ['invalid_body', t('translationRequests.orderModal.failed.invalid')],
  ['unreachable', t('translationRequests.orderModal.failed.other')],
] as const)('words a form refused with %s', (code, text) => {
  expect(requestOrderError(code)).toBe(text);
});
