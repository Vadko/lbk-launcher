import type { ReviewFailure, ReviewResult } from '@/shared/game-reviews-api-types';

// A failure main answered with, thrown so React Query keeps it as the query's or the write's error
export class FailureError extends Error {
  constructor(readonly failure: ReviewFailure) {
    super(failure.code);
  }
}

export async function dataOf<T>(result: Promise<ReviewResult<T>>): Promise<T> {
  const answer = await result;
  if (!answer.ok) {
    throw new FailureError(answer.failure);
  }
  return answer.data;
}
