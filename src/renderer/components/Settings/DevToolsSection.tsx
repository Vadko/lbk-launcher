import { PlayIcon, Settings2Icon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { type DevModeType, usePromoModalStore } from '../../store/usePromoModalStore';
import {
  playBackSound,
  playConfirmSound,
  playNavigateSound,
} from '../../utils/gamepadSounds';
import { playNotificationSound } from '../../utils/notificationSounds';
import { SelectDropdown } from '../ui/SelectDropdown';

export function DevToolsSection() {
  const devMode = usePromoModalStore((state) => state.devMode);
  const setDevMode = usePromoModalStore((state) => state.setDevMode);

  return (
    <div className="p-4 rounded-xl bg-glass border border-border">
      <div className="flex items-center gap-2 mb-3">
        <Settings2Icon size={18} className="text-color-accent" />
        <h4 className="text-sm font-semibold text-text-main">
          {t('settings.dev.title')}
        </h4>
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-xs text-text-muted mb-2">
            {t('settings.dev.notificationSounds')}
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              {
                type: 'status-change' as const,
                label: t('settings.dev.soundStatus'),
                color: 'from-green-500 to-green-600',
              },
              {
                type: 'version-update' as const,
                label: t('settings.dev.soundVersion'),
                color: 'from-color-accent to-color-main',
              },
              {
                type: 'app-update' as const,
                label: t('settings.dev.soundApp'),
                color: 'from-color-main to-color-mixed',
              },
              {
                type: 'progress-change' as const,
                label: t('settings.dev.soundProgress'),
                color: 'from-amber-500 to-orange-500',
              },
              {
                type: 'team-new-game' as const,
                label: t('settings.dev.soundNewGame'),
                color: 'from-yellow-500 to-yellow-600',
              },
              {
                type: 'team-status-change' as const,
                label: t('settings.dev.soundTeam'),
                color: 'from-cyan-500 to-cyan-600',
              },
            ].map(({ type, label, color }) => (
              <button
                key={type}
                onClick={() => playNotificationSound(type)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linear-to-r/srgb ${color} text-white text-xs font-medium hover:opacity-90 transition-opacity`}
              >
                <PlayIcon size={12} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs text-text-muted mb-2">{t('settings.dev.uiSounds')}</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => playNavigateSound({ ignoreSettings: true })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linear-to-r/srgb from-gray-500 to-gray-600 text-white text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <PlayIcon size={12} />
              {t('settings.dev.navigate')}
            </button>
            <button
              onClick={() => playConfirmSound({ ignoreSettings: true })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linear-to-r/srgb from-green-500 to-green-600 text-white text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <PlayIcon size={12} />
              {t('settings.dev.confirm')}
            </button>
            <button
              onClick={() => playBackSound({ ignoreSettings: true })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linear-to-r/srgb from-red-500 to-red-600 text-white text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <PlayIcon size={12} />
              {t('settings.dev.back')}
            </button>
          </div>
        </div>
        <div>
          <p className="text-xs text-text-muted mb-2">{t('settings.dev.promoMode')}</p>
          <SelectDropdown
            options={[
              { name: t('settings.dev.promoNormal'), value: 'normal' },
              { name: t('settings.dev.promoAlways'), value: 'always' },
              { name: t('settings.dev.promoNever'), value: 'never' },
            ]}
            selectedValue={devMode}
            onSelectionChange={(value) => setDevMode(value as DevModeType)}
            placeholder={t('settings.dev.promoPlaceholder')}
          />
        </div>
      </div>
    </div>
  );
}
