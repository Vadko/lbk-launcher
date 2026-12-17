import { expect, it } from 'vitest';
import { t } from '@/shared/i18n/i18n';
import { requestVoteError } from './requestVoteError';

it.each([
  ['rate_limit', t('translationRequests.voteFailed.limit')],
  ['unreachable', t('translationRequests.voteFailed.other')],
] as const)('words a vote refused with %s', (code, text) => {
  expect(requestVoteError(code)).toBe(text);
});
