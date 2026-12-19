import type { z } from 'zod';
import type { ReviewResult } from '../../shared/game-reviews-api-types';
import { getMachineId } from '../tracking';
import { callEdgeFunction } from './edge-function';

type ReviewEndpoint =
  | 'reviews?action=list'
  | 'reviews?action=author'
  | 'reviews?action=spin'
  | 'reviews?action=claim'
  | 'reviews?action=reply'
  | 'reviews?action=edit'
  | 'submit-feedback'
  | 'submit-feedback?action=upload-urls'
  | 'get-feedback-replies';

// Everything else is a write
const READS = new Set<ReviewEndpoint>([
  'reviews?action=list',
  'reviews?action=author',
  'get-feedback-replies',
]);

// Main alone adds the machine id, after the caller's fields, so nothing the renderer sends can replace it
export function callReviewFunction<T>(
  endpoint: ReviewEndpoint,
  body: Record<string, unknown>,
  schema: z.ZodType<T>,
  // A public write's single-use Turnstile token, null when none can be had
  captchaToken?: () => Promise<string | null>
): Promise<ReviewResult<T>> {
  return callEdgeFunction({
    endpoint,
    read: READS.has(endpoint),
    schema,
    body: async () => {
      const machineId = getMachineId();
      // Without a token a write still goes out: a resend is answered before the captcha, and REVIEWS_CAPTCHA=off passes it
      const token = captchaToken ? await captchaToken() : null;
      return {
        ...body,
        ...(machineId ? { machineId } : {}),
        ...(token ? { captchaToken: token } : {}),
      };
    },
  });
}
