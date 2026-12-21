import { z } from 'zod';
import type { ReviewResult } from './game-reviews-api-types';

// Mirrors PUBLIC_STAGES in lbk-admin's supabase/functions/_shared/translationRequestFields.ts, in the requests page's tab order
export const REQUEST_STAGES = ['fundraising', 'queued', 'in_progress', 'done'] as const;

export type RequestStage = (typeof REQUEST_STAGES)[number];

export type RequestsSort = 'popular' | 'newest';

export const translationRequestSchema = z.object({
  id: z.string(),
  number: z.number(),
  name: z.string(),
  steamAppId: z.number().nullable(),
  storeUrl: z.string().nullable(),
  iconPath: z.string().nullable(),
  stage: z.enum(REQUEST_STAGES),
  likes: z.number(),
  createdAt: z.string(),
  // Null while no translation is linked, or the linked one is still hidden
  translation: z
    .object({
      slug: z.string(),
      team: z.string(),
      progress: z.number().nullable(),
      raised: z.number().nullable(),
      goal: z.number().nullable(),
    })
    .nullable(),
});

export type TranslationRequest = z.infer<typeof translationRequestSchema>;

export interface TranslationRequestsPage {
  items: TranslationRequest[];
  total: number;
}

export const requestStatsSchema = z.object({
  active: z.number(),
  raised: z.number(),
  done: z.number(),
  // Optional and partial, so a server with other stages, or none, never blanks the stats
  stages: z
    .object({
      queued: z.number(),
      fundraising: z.number(),
      in_progress: z.number(),
      done: z.number(),
    } satisfies Record<RequestStage, z.ZodNumber>)
    .partial()
    .optional(),
});

export type RequestStats = z.infer<typeof requestStatsSchema>;

export interface TranslationRequestsListInput {
  search: string;
  stage: RequestStage | null;
  sort: RequestsSort;
  page: number;
  limit: number;
}

export interface RequestLikeInput {
  requestId: string;
  liked: boolean;
}

// A type, not an interface, so the form can map over its fields
export type TranslationRequestInput = {
  name: string;
  storeUrl: string;
  email: string;
};

export const submittedRequestSchema = z.object({
  number: z.number(),
  // True when the form joined a request already on the board
  published: z.boolean(),
});

export type SubmittedRequest = z.infer<typeof submittedRequestSchema>;

// The renderer never sends a machine id: main adds it to the likes alone
export interface TranslationRequestsAPI {
  fetchTranslationRequests: (
    input: TranslationRequestsListInput
  ) => Promise<ReviewResult<TranslationRequestsPage>>;
  fetchRequestStats: () => Promise<ReviewResult<RequestStats>>;
  fetchLikedRequestIds: () => Promise<ReviewResult<string[]>>;
  setRequestLike: (input: RequestLikeInput) => Promise<ReviewResult<null>>;
  submitTranslationRequest: (
    input: TranslationRequestInput
  ) => Promise<ReviewResult<SubmittedRequest>>;
}
