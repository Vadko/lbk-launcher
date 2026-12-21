import { useId } from 'react';
import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import type { VoteFailure } from '../../queries/requestVote';
import { StatusBadge } from '../Elements/StatusBadge';
import { RequestOpenButton } from './RequestOpenButton';
import { RequestProgressCell } from './RequestProgressCell';
import { RequestThumbnail } from './RequestThumbnail';
import { RequestVoteButton } from './RequestVoteButton';
import { REQUEST_ROW_STYLE } from './requestRowStyle';
import { requestVoteError } from './requestVoteError';

const dateFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
);

interface RequestRowProps {
  request: TranslationRequest;
  votes: number;
  isVoted: boolean;
  voteFailure: VoteFailure;
  onToggleVote: () => void;
}

export function RequestRow({
  request,
  votes,
  isVoted,
  voteFailure,
  onToggleVote,
}: RequestRowProps) {
  const nameId = `${useId()}-name`;
  // A narrow row shows the status under the name, a wide one in its own column
  const badge = (
    <StatusBadge
      status={request.stage}
      style="capsule"
      className="inline-block text-xs font-semibold"
    />
  );

  return (
    <li className={`${REQUEST_ROW_STYLE} glass-card-no-motion gap-y-3 p-4!`}>
      <div className="flex min-w-0 items-center gap-4">
        <RequestThumbnail request={request} />
        <div className="flex min-w-0 flex-col gap-1">
          <p
            id={nameId}
            className="truncate font-head text-lg font-bold leading-tight text-text-main"
          >
            {request.name}
          </p>
          <p className="truncate text-xs text-text-muted">
            {t('translationRequests.meta', {
              number: request.number,
              date: dateFormat().format(new Date(request.createdAt)),
            })}
          </p>
          <div className="@4xl:hidden">{badge}</div>
        </div>
      </div>
      <div className="hidden @4xl:block">{badge}</div>
      <div className="order-last col-span-full @4xl:order-0 @4xl:col-span-1">
        <RequestProgressCell request={request} />
      </div>
      <RequestVoteButton
        name={request.name}
        votes={votes}
        isVoted={isVoted}
        onToggle={onToggleVote}
      />
      {(request.translation || request.storeUrl) && (
        <RequestOpenButton request={request} nameId={nameId} />
      )}
      {voteFailure && (
        <p role="alert" className="order-last col-span-full text-sm text-red-400">
          {requestVoteError(voteFailure)}
        </p>
      )}
    </li>
  );
}
