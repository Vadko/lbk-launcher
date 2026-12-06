import { t } from '@/shared/i18n/i18n';
import { useSettingsStore } from '../../store/useSettingsStore';
import { trackEvent } from '../../utils/analytics';
import { SettingItem } from './SettingItem';

export function RecommendationsSetting() {
  const showRecommendations = useSettingsStore((state) => state.showRecommendations);
  const toggleRecommendations = useSettingsStore((state) => state.toggleRecommendations);

  return (
    <SettingItem
      id="recommendations"
      title={t('settings.recommendations.title')}
      description={t('settings.recommendations.description')}
      enabled={showRecommendations}
      onChange={() => {
        trackEvent('Toggle recommendations', { Enabled: !showRecommendations });
        toggleRecommendations();
      }}
    />
  );
}
