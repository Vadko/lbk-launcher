import { HeartIcon, Share2Icon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import { StatusBadge } from '../Elements/StatusBadge';
import { AppNumberFlow } from '../ui/AppNumberFlow';
import { Button } from '../ui/Button';
import { RequestProgressCell } from './RequestProgressCell';
import { REQUEST_ROW_STYLE } from './requestRowStyle';
import {
  requestSiteUrl,
  requestStoreUrl,
  requestThumbnailUrl,
  type TranslationRequest,
} from './translationRequest';

const dateFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
);

interface RequestRowProps {
  request: TranslationRequest;
  votes: number;
  isVoted: boolean;
  onToggleVote: () => void;
  onShare: () => void;
}

export function RequestRow({
  request,
  votes,
  isVoted,
  onToggleVote,
  onShare,
}: RequestRowProps) {
  const isFundraising = request.status === 'fundraising';

  return (
    <div className={`${REQUEST_ROW_STYLE} glass-card-no-motion gap-y-3 p-4!`}>
      <div className="flex min-w-0 items-center gap-4">
        <img
          src={requestThumbnailUrl(request)}
          alt=""
          draggable={false}
          decoding="async"
          className="h-12 w-20 shrink-0 rounded-lg bg-glass object-cover"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate font-head text-lg font-bold leading-tight text-text-main">
            {request.name}
          </p>
          <p className="truncate text-xs text-text-muted">
            {t('translationRequests.meta', {
              number: request.id,
              date: dateFormat().format(new Date(request.createdAt)),
            })}
          </p>
          <div className="@4xl:hidden">
            <StatusBadge
              status={request.status}
              style="capsule"
              className="inline-block text-xs font-semibold"
            />
          </div>
        </div>
      </div>
      <div className="hidden @4xl:block">
        <StatusBadge
          status={request.status}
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
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          width="narrow"
          icon={<Share2Icon size={20} />}
          onClick={onShare}
          title={t('translationRequests.share')}
          data-gamepad-action
          className="min-h-12! size-12! p-0!"
        />
        <Button
          variant={isFundraising ? 'accent' : 'secondary_simple'}
          width="narrow"
          className="min-h-12! w-[150px] py-2! font-bold"
          data-gamepad-action
          onClick={() => {
            if (isFundraising) {
              void window.electronAPI.openExternal(requestSiteUrl(request.id));
            } else {
              void window.electronAPI.openAppLink('steam', requestStoreUrl(request));
            }
          }}
        >
          {t(
            isFundraising ? 'translationRequests.support' : 'translationRequests.details'
          )}
        </Button>
      </div>
    </div>
  );
}
