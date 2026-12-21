import { HeartIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { AppNumberFlow } from '../ui/AppNumberFlow';
import { Button } from '../ui/Button';

interface RequestVoteButtonProps {
  name: string;
  votes: number;
  isVoted: boolean;
  onToggle: () => void;
}

export function RequestVoteButton({
  name,
  votes,
  isVoted,
  onToggle,
}: RequestVoteButtonProps) {
  return (
    <Button
      variant="secondary"
      width="narrow"
      icon={
        <HeartIcon
          size={20}
          className={`fill-current transition-[fill-opacity,color] duration-200 ${isVoted ? 'text-color-main [fill-opacity:1]' : '[fill-opacity:0]'}`}
        />
      }
      onClick={onToggle}
      aria-pressed={isVoted}
      aria-label={t('translationRequests.voteLabel', { name, votes })}
      title={t(isVoted ? 'translationRequests.unvote' : 'translationRequests.vote')}
      data-gamepad-action
      className="min-h-12! min-w-[84px] gap-1! py-2!"
    >
      <AppNumberFlow className="text-sm leading-none" value={votes} />
    </Button>
  );
}
