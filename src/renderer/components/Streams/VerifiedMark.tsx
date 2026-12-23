import { BadgeCheckIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';

interface VerifiedMarkProps {
  size: number;
}

export function VerifiedMark({ size }: VerifiedMarkProps) {
  return (
    <BadgeCheckIcon
      size={size}
      className="text-color-accent"
      aria-label={t('twitchStreams.verified')}
    />
  );
}
