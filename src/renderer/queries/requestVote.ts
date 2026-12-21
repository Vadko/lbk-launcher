import type { ReviewFailure } from '@/shared/game-reviews-api-types';
import type { RequestLikeInput } from '@/shared/translation-requests-types';

export type VoteFailure = ReviewFailure['code'] | null;

// What the row shows until the server has answered and the list is read again
export interface RequestLikeClick extends RequestLikeInput {
  votes: number;
}

export interface RequestLikeWrite extends RequestLikeClick {
  isPending: boolean;
  failure: VoteFailure;
}

interface RequestVote {
  isVoted: boolean;
  votes: number;
  failure: VoteFailure;
}

export function requestVote(
  { id, likes }: { id: string; likes: number },
  likedIds: readonly string[],
  writes: readonly RequestLikeWrite[]
): RequestVote {
  const write = writes.findLast(({ requestId }) => requestId === id);
  return write?.isPending
    ? { isVoted: write.liked, votes: write.votes, failure: null }
    : { isVoted: likedIds.includes(id), votes: likes, failure: write?.failure ?? null };
}
