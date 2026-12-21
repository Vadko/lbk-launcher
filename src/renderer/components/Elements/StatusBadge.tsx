import { t } from '@/shared/i18n/i18n';
import { REQUEST_STAGES, type RequestStage } from '@/shared/translation-requests-types';
import type { Game } from '@/shared/types';

type BadgeStatus = NonNullable<Game['status']> | RequestStage;

interface StatusBadgeProps {
  status: BadgeStatus;
  className?: string;
  style?: 'capsule' | 'text';
}

interface BadgeColors {
  capsule: string;
  text: string;
}

const COLORS: Record<BadgeStatus, BadgeColors> = {
  completed: { capsule: 'bg-[rgba(168,207,150,0.25)]', text: 'text-color-main' },
  'in-progress': { capsule: 'bg-[rgba(255,164,122,0.25)]', text: 'text-color-accent' },
  planned: { capsule: 'bg-[rgba(239,238,173,0.25)]', text: 'text-color-mixed' },
  'tech-improvement': { capsule: 'bg-[rgba(148,163,184,0.25)]', text: 'text-white' },
  fundraising: { capsule: 'bg-neon-green/25', text: 'text-neon-green' },
  queued: { capsule: 'bg-color-sky/25', text: 'text-color-sky' },
  in_progress: { capsule: 'bg-color-lavender/25', text: 'text-color-lavender' },
  done: { capsule: 'bg-color-main/25', text: 'text-color-main' },
};

const UNKNOWN: BadgeColors = {
  capsule: 'bg-[rgba(255,164,122,0.25)]',
  text: 'text-color-accent',
};

const STAGES: ReadonlySet<string> = new Set(REQUEST_STAGES);

const isRequestStage = (status: BadgeStatus): status is RequestStage =>
  STAGES.has(status);

// A status from a newer catalog than this build shows as unknown instead of nothing
function badgeOf(status: BadgeStatus): BadgeColors & { label: string } {
  if (!Object.hasOwn(COLORS, status)) {
    return { ...UNKNOWN, label: t('statusBadge.unknown') };
  }
  const label = isRequestStage(status)
    ? t(`translationRequests.status.${status}`)
    : t(`gameStatus.${status}`);
  return { ...COLORS[status], label };
}

export function StatusBadge({
  status,
  className = '',
  style = 'text',
}: StatusBadgeProps) {
  const badge = badgeOf(status);

  return (
    <span
      className={`${className} ${badge.text} ${
        style === 'capsule'
          ? `py-1 px-2  rounded-xl shrink-0 text-nowrap ${badge.capsule}`
          : ''
      }`}
    >
      {badge.label}
    </span>
  );
}
