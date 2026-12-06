import { HeartIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { SPECIAL_TRANSLATORS } from '../../constants/specialTranslators';

export function CreditsSection() {
  return (
    <div
      className="p-4 rounded-xl border credits-section"
      style={{
        background:
          'linear-gradient(to right, rgba(236, 72, 153, 0.2), rgba(168, 85, 247, 0.2))',
        borderColor: 'rgba(236, 72, 153, 0.5)',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <HeartIcon size={18} className="text-pink-500" />
        <h4 className="text-sm font-semibold text-pink-500">
          {t('settings.credits.title')}
        </h4>
      </div>
      <p className="text-xs text-text-muted mb-3">{t('settings.credits.description')}</p>
      <div className="flex flex-wrap gap-2">
        {SPECIAL_TRANSLATORS.map((translator) => (
          <span
            key={translator.name}
            className="px-3 py-1.5 text-xs font-medium rounded-full border text-purple-400 border-purple-500/50"
            style={{ background: 'rgba(168, 85, 247, 0.25)' }}
          >
            {translator.name}
            {translator.team && (
              <span className="text-purple-300 ml-1">({translator.team})</span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
