import { t } from '@/shared/i18n/i18n';

export function AdBadge() {
  return (
    <span className="absolute top-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] leading-none font-medium text-white/85 pointer-events-none">
      {t('adPlacement.label')}
    </span>
  );
}
