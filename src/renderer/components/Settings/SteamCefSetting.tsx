import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { useSettingsStore } from '../../store/useSettingsStore';
import { SettingItem } from './SettingItem';

export function SteamCefSetting() {
  const steamCefDebuggingEnabled = useSettingsStore(
    (state) => state.steamCefDebuggingEnabled
  );
  const toggleSteamCefDebugging = useSettingsStore(
    (state) => state.toggleSteamCefDebugging
  );
  const [isToggling, setIsToggling] = useState(false);

  const handleToggle = async () => {
    if (isToggling) {
      return;
    }
    const newValue = !steamCefDebuggingEnabled;
    toggleSteamCefDebugging();

    setIsToggling(true);
    await window.electronAPI
      .setSteamCefDebugging(newValue)
      .catch((error: unknown) => {
        console.error('[Settings] Steam CEF debugging toggle failed:', error);
        toggleSteamCefDebugging();
      })
      .finally(() => setIsToggling(false));
  };

  return (
    <SettingItem
      id="steam-cef-debugging"
      title={t('settings.steamCef.title')}
      description={t('settings.steamCef.description')}
      enabled={steamCefDebuggingEnabled}
      onChange={handleToggle}
      disabled={isToggling}
    />
  );
}
