import type { RequestLikeInput } from '@/shared/translation-requests-types';

// What the row shows until the server has answered and the list is read again
export interface RequestLikeWrite extends RequestLikeInput {
  votes: number;
}

interface RequestVote {
  isVoted: boolean;
  votes: number;
}

export function requestVote(
  { id, likes }: { id: string; likes: number },
  likedIds: readonly string[],
  pending: readonly RequestLikeWrite[]
): RequestVote {
  const write = pending.findLast(({ requestId }) => requestId === id);
  return write
    ? { isVoted: write.liked, votes: write.votes }
    : { isVoted: likedIds.includes(id), votes: likes };
}
