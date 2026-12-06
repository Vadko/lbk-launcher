import { t } from '@/shared/i18n/i18n';
import { useSettingsStore } from '../../store/useSettingsStore';
import { SettingItem } from './SettingItem';

type SettingsState = ReturnType<typeof useSettingsStore.getState>;
type FlagKey = {
  [K in keyof SettingsState]: SettingsState[K] extends boolean ? K : never;
}[keyof SettingsState];
type ToggleKey = {
  [K in keyof SettingsState]: SettingsState[K] extends () => void ? K : never;
}[keyof SettingsState];

// Each key is also the settings.<key> copy group of the row
const STORE_SETTINGS = {
  backup: { flag: 'createBackupBeforeInstall', toggle: 'toggleCreateBackup' },
  steamArtwork: { flag: 'steamCustomArtworkEnabled', toggle: 'toggleSteamCustomArtwork' },
  adultGames: { flag: 'showAdultGames', toggle: 'toggleShowAdultGames' },
  aiTranslations: { flag: 'hideAiTranslations', toggle: 'toggleHideAiTranslations' },
  notificationSounds: {
    flag: 'notificationSoundsEnabled',
    toggle: 'toggleNotificationSounds',
  },
  uiSounds: { flag: 'uiSoundsEnabled', toggle: 'toggleUiSounds' },
  productAnalytics: { flag: 'productAnalyticsEnabled', toggle: 'toggleProductAnalytics' },
  localizationAnalytics: {
    flag: 'localizationAnalyticsEnabled',
    toggle: 'toggleLocalizationAnalytics',
  },
  crashDiagnostics: { flag: 'crashDiagnosticsEnabled', toggle: 'toggleCrashDiagnostics' },
} as const satisfies Record<string, { flag: FlagKey; toggle: ToggleKey }>;

interface StoreSettingItemProps {
  setting: keyof typeof STORE_SETTINGS;
}

export function StoreSettingItem({ setting }: StoreSettingItemProps) {
  const { flag, toggle } = STORE_SETTINGS[setting];
  const enabled = useSettingsStore((state) => state[flag]);
  const onChange = useSettingsStore((state) => state[toggle]);

  return (
    <SettingItem
      id={setting}
      title={t(`settings.${setting}.title`)}
      description={t(`settings.${setting}.description`)}
      enabled={enabled}
      onChange={onChange}
    />
  );
}
