import { t } from '@/shared/i18n/i18n';
import type { RequestStage } from '@/shared/translation-requests-types';

interface StatusBadgeProps {
  status: 'completed' | 'in-progress' | 'planned' | 'tech-improvement' | RequestStage;
  className?: string;
  style?: 'capsule' | 'text';
}

export function StatusBadge({
  status,
  className = '',
  style = 'text',
}: StatusBadgeProps) {
  const badgeConfig = {
    completed: {
      textLabel: t('gameStatus.completed'),
      capsuleColor: 'bg-[rgba(168,207,150,0.25)]',
      textColor: 'text-color-main',
    },
    'in-progress': {
      textLabel: t('gameStatus.in-progress'),
      capsuleColor: 'bg-[rgba(255,164,122,0.25)]',
      textColor: 'text-color-accent',
    },
    planned: {
      textLabel: t('gameStatus.planned'),
      capsuleColor: 'bg-[rgba(239,238,173,0.25)]',
      textColor: 'text-color-mixed',
    },
    'tech-improvement': {
      textLabel: t('gameStatus.tech-improvement'),
      capsuleColor: 'bg-[rgba(148,163,184,0.25)]',
      textColor: 'text-white',
    },
    fundraising: {
      textLabel: t('translationRequests.status.fundraising'),
      capsuleColor: 'bg-[rgba(16,185,129,0.25)]',
      textColor: 'text-neon-green',
    },
    queued: {
      textLabel: t('translationRequests.status.queued'),
      capsuleColor: 'bg-[rgba(165,216,255,0.25)]',
      textColor: 'text-[#a5d8ff]',
    },
    in_progress: {
      textLabel: t('translationRequests.status.in_progress'),
      capsuleColor: 'bg-[rgba(196,181,253,0.25)]',
      textColor: 'text-[#c4b5fd]',
    },
    done: {
      textLabel: t('translationRequests.status.done'),
      capsuleColor: 'bg-[rgba(168,207,150,0.25)]',
      textColor: 'text-color-main',
    },
    unknown: {
      textLabel: t('statusBadge.unknown'),
      capsuleColor: 'bg-[rgba(255,164,122,0.25)]',
      textColor: 'text-color-accent',
    },
  };

  const config = badgeConfig[status] || badgeConfig['unknown'];

  return (
    <span
      className={`${className} ${config.textColor} ${
        style === 'capsule'
          ? `py-1 px-2  rounded-xl shrink-0 text-nowrap ${config.capsuleColor}`
          : ''
      }`}
    >
      {config.textLabel}
    </span>
  );
}
