import { z } from 'zod';
import type { ReviewResult } from '../../shared/game-reviews-api-types';
import {
  type RequestLikeInput,
  type RequestStats,
  requestStatsSchema,
  type SubmittedRequest,
  submittedRequestSchema,
  type TranslationRequestInput,
  type TranslationRequestsListInput,
  type TranslationRequestsPage,
  translationRequestSchema,
} from '../../shared/translation-requests-types';
import { getMachineId } from '../tracking';
import { callEdgeFunction } from './edge-function';
import { keepValid } from './keep-valid';
import { failureOf } from './review-failure';

const pageSchema = z
  .object({
    items: z.array(z.unknown()),
    pagination: z.object({ total: z.number() }),
  })
  .transform(({ items, pagination }) => ({
    items: keepValid(items, translationRequestSchema, 'translation requests'),
    total: pagination.total,
  }));

const likedSchema = z
  .object({ requestIds: z.array(z.string()) })
  .transform(({ requestIds }) => requestIds);

const likeSchema = z.object({ liked: z.boolean() }).transform(() => null);

export function fetchTranslationRequests({
  search,
  stage,
  sort,
  page,
  limit,
}: TranslationRequestsListInput): Promise<ReviewResult<TranslationRequestsPage>> {
  return callEdgeFunction({
    endpoint: 'translation-requests?action=list',
    read: true,
    body: () => ({ search, stage, sort, page, limit }),
    schema: pageSchema,
  });
}

export function fetchRequestStats(): Promise<ReviewResult<RequestStats>> {
  return callEdgeFunction({
    endpoint: 'translation-requests?action=stats',
    read: true,
    body: () => ({}),
    schema: requestStatsSchema,
  });
}

export function fetchLikedRequestIds(): Promise<ReviewResult<string[]>> {
  const userIdentifier = getMachineId();
  if (!userIdentifier) {
    return Promise.resolve({ ok: true, data: [] });
  }
  return callEdgeFunction({
    endpoint: 'translation-requests?action=liked',
    read: true,
    body: () => ({ userIdentifier }),
    schema: likedSchema,
  });
}

export function setRequestLike({
  requestId,
  liked,
}: RequestLikeInput): Promise<ReviewResult<null>> {
  const endpoint = 'translation-requests?action=like';
  const userIdentifier = getMachineId();
  // Tracking has logged the missing id already, so a vote click adds no Sentry event of its own
  if (!userIdentifier) {
    return Promise.resolve({ ok: false, failure: failureOf('invalid_body') });
  }
  return callEdgeFunction({
    endpoint,
    read: false,
    body: () => ({ requestId, liked, userIdentifier }),
    schema: likeSchema,
  });
}

// No machine id here, so the email is never tied to one
export function submitTranslationRequest({
  name,
  storeUrl,
  email,
}: TranslationRequestInput): Promise<ReviewResult<SubmittedRequest>> {
  return callEdgeFunction({
    endpoint: 'translation-requests?action=submit',
    read: false,
    body: () => ({ name, storeUrl, email, source: 'launcher' }),
    schema: submittedRequestSchema,
  });
}
