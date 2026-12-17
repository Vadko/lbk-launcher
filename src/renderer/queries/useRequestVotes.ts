import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import { type RequestLikeWrite, requestVote } from '../components/Requests/requestVote';
import {
  likedRequestsQuery,
  requestLikeOptions,
  requestLikesKey,
} from './translationRequests';

export function useRequestVotes() {
  const { data: likedIds = [] } = useQuery(likedRequestsQuery);
  const { mutate } = useMutation(requestLikeOptions(useQueryClient()));
  const pending = useMutationState({
    filters: { mutationKey: requestLikesKey, status: 'pending' },
    select: (mutation) => mutation.state.variables as RequestLikeWrite,
  });
  const voteOf = (request: TranslationRequest) => requestVote(request, likedIds, pending);

  return {
    voteOf,
    toggleVote: (request: TranslationRequest) => {
      const { isVoted, votes } = voteOf(request);
      mutate({
        requestId: request.id,
        liked: !isVoted,
        votes: Math.max(0, votes + (isVoted ? -1 : 1)),
      });
    },
  };
}
