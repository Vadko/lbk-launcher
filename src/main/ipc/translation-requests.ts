import type { ReviewResult } from '../../shared/game-reviews-api-types';
import type {
  RequestLikeInput,
  TranslationRequestInput,
  TranslationRequestsListInput,
} from '../../shared/translation-requests-types';
import { failureOf } from '../db/review-failure';
import {
  fetchLikedRequestIds,
  fetchRequestStats,
  fetchTranslationRequests,
  setRequestLike,
  submitTranslationRequest,
} from '../db/translation-requests-api';
import { createHandleOr } from './handle-or';

const handleOr = createHandleOr('Requests');

// handleOr has logged the throw; the renderer gets a failure it can offer a retry for
const orUnreachable = (): ReviewResult<never> => ({
  ok: false,
  failure: failureOf('unreachable'),
});

export function setupTranslationRequestsHandlers(): void {
  handleOr(
    'requests:list',
    (input: TranslationRequestsListInput) => fetchTranslationRequests(input),
    orUnreachable
  );
  handleOr('requests:stats', fetchRequestStats, orUnreachable);
  handleOr('requests:liked', fetchLikedRequestIds, orUnreachable);
  handleOr(
    'requests:like',
    (input: RequestLikeInput) => setRequestLike(input),
    orUnreachable
  );
  handleOr(
    'requests:submit',
    (input: TranslationRequestInput) => submitTranslationRequest(input),
    orUnreachable
  );
}
