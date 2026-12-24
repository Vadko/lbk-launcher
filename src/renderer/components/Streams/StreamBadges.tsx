import { UsersIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';

interface StreamBadgesProps {
  viewerCount: number;
}

export function StreamBadges({ viewerCount }: StreamBadgesProps) {
  return (
    <>
      <span className="absolute left-2 top-2 rounded bg-red-500 px-2 py-0.5 text-xs font-bold uppercase text-white">
        {t('twitchStreams.live')}
      </span>
      <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
        <UsersIcon size={12} />
        {t('twitchStreams.viewers', { count: viewerCount })}
      </span>
    </>
  );
}
