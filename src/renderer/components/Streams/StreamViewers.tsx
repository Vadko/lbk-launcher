import { UsersIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';

interface StreamViewersProps {
  viewerCount: number;
}

export function StreamViewers({ viewerCount }: StreamViewersProps) {
  return (
    <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
      <UsersIcon size={12} />
      {t('twitchStreams.viewers', { count: viewerCount })}
    </span>
  );
}
