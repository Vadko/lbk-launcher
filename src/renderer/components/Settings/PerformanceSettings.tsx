import { useEffect, useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { isHardwareWeak, useSettingsStore } from '../../store/useSettingsStore';
import { SettingItem } from './SettingItem';

export function PerformanceSettings() {
  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);
  const toggleAnimations = useSettingsStore((state) => state.toggleAnimations);
  const liquidGlassEnabled = useSettingsStore((state) => state.liquidGlassEnabled);
  const toggleLiquidGlass = useSettingsStore((state) => state.toggleLiquidGlass);
  const [isLiquidGlassSupported, setIsLiquidGlassSupported] = useState(false);

  useEffect(() => {
    window.liquidGlassAPI?.isSupported().then((supported) => {
      setIsLiquidGlassSupported(supported);
    });
  }, []);

  const handleToggleLiquidGlass = async () => {
    const newValue = !liquidGlassEnabled;
    toggleLiquidGlass();
    await window.liquidGlassAPI?.toggle(newValue);
  };

  return (
    <>
      <SettingItem
        id="performance-mode"
        title={t('settings.performance.title')}
        description={
          isHardwareWeak
            ? t('settings.performance.weakHardware')
            : t('settings.performance.description')
        }
        enabled={!animationsEnabled}
        onChange={toggleAnimations}
        disabled={isHardwareWeak}
      />
      {isLiquidGlassSupported && (
        <SettingItem
          id="liquid-glass"
          title={t('settings.liquidGlass.title')}
          description={
            isHardwareWeak
              ? t('settings.liquidGlass.weakHardware')
              : t('settings.liquidGlass.description')
          }
          enabled={liquidGlassEnabled}
          onChange={handleToggleLiquidGlass}
          disabled={isHardwareWeak}
        />
      )}
    </>
  );
}
