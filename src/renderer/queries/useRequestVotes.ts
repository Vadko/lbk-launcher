import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import {
  type RequestLikeClick,
  type RequestLikeWrite,
  requestVote,
} from '../components/Requests/requestVote';
import {
  likedRequestsQuery,
  requestLikeOptions,
  requestLikesKey,
  TranslationRequestError,
} from './translationRequests';

export function useRequestVotes() {
  const { data: likedIds = [] } = useQuery(likedRequestsQuery);
  const { mutate } = useMutation(requestLikeOptions(useQueryClient()));
  const writes = useMutationState({
    filters: { mutationKey: requestLikesKey },
    select: ({ state }): RequestLikeWrite => ({
      ...(state.variables as RequestLikeClick),
      isPending: state.status === 'pending',
      failure:
        state.error instanceof TranslationRequestError ? state.error.failure.code : null,
    }),
  });
  const voteOf = (request: TranslationRequest) => requestVote(request, likedIds, writes);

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
