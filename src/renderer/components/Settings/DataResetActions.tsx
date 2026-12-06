import { BrushCleaningIcon, Trash2Icon } from 'lucide-react';
import { useModalStore } from '@/renderer/store/useModalStore';
import { t } from '@/shared/i18n/i18n';
import { SettingsActionCard } from './SettingsActionCard';

export function DataResetActions() {
  const showModal = useModalStore((state) => state.showModal);

  const handleClearCacheOnly = () => {
    showModal({
      title: t('settings.clearCache.title'),
      message: t('settings.clearCache.confirmMessage'),
      type: 'info',
      actions: [
        {
          label: t('settings.clearCache.confirmAction'),
          variant: 'primary',
          onClick: () => window.api?.clearCacheOnly(),
        },
      ],
    });
  };

  const handleClearAllData = () => {
    showModal({
      title: t('settings.clearAll.title'),
      message: t('settings.clearAll.confirmMessage'),
      type: 'error',
      actions: [
        {
          label: t('settings.clearAll.confirmAction'),
          variant: 'danger',
          onClick: () => window.api?.clearAllData(),
        },
      ],
    });
  };

  return (
    <>
      <SettingsActionCard
        icon={<BrushCleaningIcon size={20} className="text-text-dark" />}
        iconClassName="bg-color-mixed"
        title={t('settings.clearCache.title')}
        description={t('settings.clearCache.description')}
        onClick={handleClearCacheOnly}
      />
      <SettingsActionCard
        icon={<Trash2Icon size={20} className="text-text-dark" />}
        iconClassName="bg-color-accent"
        title={t('settings.clearAll.title')}
        description={t('settings.clearAll.description')}
        onClick={handleClearAllData}
        isDanger
      />
    </>
  );
}
