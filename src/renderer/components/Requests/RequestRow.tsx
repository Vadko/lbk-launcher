import { HeartIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import { StatusBadge } from '../Elements/StatusBadge';
import { AppNumberFlow } from '../ui/AppNumberFlow';
import { Button } from '../ui/Button';
import { openRequest } from './openRequest';
import { RequestProgressCell } from './RequestProgressCell';
import { RequestThumbnail } from './RequestThumbnail';
import { REQUEST_ROW_STYLE } from './requestRowStyle';

const dateFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
);

interface RequestRowProps {
  request: TranslationRequest;
  votes: number;
  isVoted: boolean;
  onToggleVote: () => void;
}

export function RequestRow({ request, votes, isVoted, onToggleVote }: RequestRowProps) {
  const navigate = useNavigate();
  const isFundraising = request.stage === 'fundraising' && request.translation !== null;

  return (
    <div className={`${REQUEST_ROW_STYLE} glass-card-no-motion gap-y-3 p-4!`}>
      <div className="flex min-w-0 items-center gap-4">
        <RequestThumbnail request={request} />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate font-head text-lg font-bold leading-tight text-text-main">
            {request.name}
          </p>
          <p className="truncate text-xs text-text-muted">
            {t('translationRequests.meta', {
              number: request.number,
              date: dateFormat().format(new Date(request.createdAt)),
            })}
          </p>
          <div className="@4xl:hidden">
            <StatusBadge
              status={request.stage}
              style="capsule"
              className="inline-block text-xs font-semibold"
            />
          </div>
        </div>
      </div>
      <div className="hidden @4xl:block">
        <StatusBadge
          status={request.stage}
          style="capsule"
          className="inline-block text-xs font-semibold"
        />
      </div>
      <div className="order-last col-span-full @4xl:order-0 @4xl:col-span-1">
        <RequestProgressCell request={request} />
      </div>
      <Button
        variant="secondary"
        width="narrow"
        icon={
          <HeartIcon
            size={20}
            className={`fill-current transition-[fill-opacity,color] duration-200 ${isVoted ? 'text-color-main [fill-opacity:1]' : '[fill-opacity:0]'}`}
          />
        }
        onClick={onToggleVote}
        aria-pressed={isVoted}
        title={t(isVoted ? 'translationRequests.unvote' : 'translationRequests.vote')}
        data-gamepad-action
        className="min-h-12! min-w-[84px] gap-1! py-2!"
      >
        <AppNumberFlow className="text-sm leading-none" value={votes} />
      </Button>
      {(request.translation || request.storeUrl) && (
        <Button
          variant={isFundraising ? 'accent' : 'secondary_simple'}
          width="narrow"
          className="min-h-12! w-[150px] py-2! font-bold"
          data-gamepad-action
          onClick={() => void openRequest(request, navigate)}
        >
          {t(
            isFundraising ? 'translationRequests.support' : 'translationRequests.details'
          )}
        </Button>
      )}
    </div>
  );
}
