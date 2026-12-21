import { z } from 'zod';
import { errorMessage } from '../../shared/errors';
import type { ReviewResult } from '../../shared/game-reviews-api-types';
import { IS_E2E } from '../tracking';
import { httpFailure, reviewFailure } from './review-failure';
import { getSupabaseClient } from './supabase-client';

const READ_TIMEOUT_MS = 15_000;
// Siteverify (2 × 4 s), inline moderation (6 s) and the RPCs can hold a public write ~15 s
const WRITE_TIMEOUT_MS = 30_000;

interface EdgeFunctionCall<T> {
  endpoint: string;
  // Anything but a read never leaves an E2E run built with the production keys
  read: boolean;
  body: () => Record<string, unknown> | Promise<Record<string, unknown>>;
  schema: z.ZodType<T>;
}

export async function callEdgeFunction<T>({
  endpoint,
  read,
  body,
  schema,
}: EdgeFunctionCall<T>): Promise<ReviewResult<T>> {
  if (!read && IS_E2E) {
    return { ok: false, failure: reviewFailure('e2e_mode', endpoint) };
  }
  try {
    const { data, error } = await getSupabaseClient().functions.invoke<unknown>(
      endpoint,
      { body: await body(), timeout: read ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS }
    );
    if (error) {
      return { ok: false, failure: await httpFailure(error, endpoint) };
    }
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      // Issues name paths and expectations, never the values, so no user text reaches Sentry
      const detail = z.prettifyError(parsed.error);
      return { ok: false, failure: reviewFailure('bad_response', endpoint, detail) };
    }
    return { ok: true, data: parsed.data };
  } catch (error) {
    console.error(`[EdgeFunction] ${endpoint} threw:`, errorMessage(error));
    return { ok: false, failure: reviewFailure('unreachable', endpoint) };
  }
}
