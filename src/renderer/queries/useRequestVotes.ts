import { A, G } from '@mobily/ts-belt';
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import { type RequestLikeWrite, requestVote } from './requestVote';
import {
  likedRequestsQuery,
  type RequestLikeMutation,
  requestLikeOptions,
  requestLikesKey,
} from './translationRequests';

const likeWriteOf = ({ state }: RequestLikeMutation): RequestLikeWrite | undefined =>
  state.variables && {
    ...state.variables,
    isPending: state.status === 'pending',
    failure: state.error?.failure.code ?? null,
  };

export function useRequestVotes() {
  const { data: likedIds = [] } = useQuery(likedRequestsQuery);
  const { mutate } = useMutation(requestLikeOptions(useQueryClient()));
  const states = useMutationState<RequestLikeWrite | undefined, RequestLikeMutation>({
    filters: { mutationKey: requestLikesKey },
    select: likeWriteOf,
  });
  const writes = A.filter(states, G.isNotNullable);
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
