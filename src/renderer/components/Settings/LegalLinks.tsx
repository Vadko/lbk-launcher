import { FileTextIcon, ShieldIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { SettingsActionCard } from './SettingsActionCard';

interface LegalLinksProps {
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
}

export function LegalLinks({ onOpenTerms, onOpenPrivacy }: LegalLinksProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <SettingsActionCard
        icon={<FileTextIcon size={20} className="text-text-dark" />}
        iconClassName="bg-linear-to-br/srgb from-color-accent to-color-main"
        title={t('settings.legal.terms')}
        onClick={onOpenTerms}
      />
      <SettingsActionCard
        icon={<ShieldIcon size={20} className="text-white" />}
        iconClassName="bg-linear-to-br/srgb from-blue-500 to-blue-600"
        title={t('settings.legal.privacy')}
        onClick={onOpenPrivacy}
      />
    </div>
  );
}
