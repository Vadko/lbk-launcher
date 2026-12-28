import { FileTextIcon } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import type { Game } from '@/shared/types';
import { useSteamBridgeStatus } from '../../hooks/useSteamBridgeStatus';
import { useWorkshopInstallsStore } from '../../store/useWorkshopInstallsStore';
import { achievementsOptionState } from '../../utils/installOptions';
import { Button } from '../ui/Button';
import { AchievementsOption } from './InstallOptions/AchievementsOption';
import { Modal } from './Modal';

interface WorkshopInstallDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  game: Game;
}

export function WorkshopInstallDialog({
  isOpen,
  onClose,
  onConfirm,
  game,
}: WorkshopInstallDialogProps) {
  const declined = useWorkshopInstallsStore(
    (state) => game.id in state.achievementsDeclined
  );
  const setAchievementsWanted = useWorkshopInstallsStore(
    (state) => state.setAchievementsWanted
  );
  const [checked, setChecked] = useState(!declined);
  const { status } = useSteamBridgeStatus(isOpen);
  const badge = status?.achievements ?? null;
  const option = achievementsOptionState({
    hasArchive: true,
    installed: false,
    checked,
    isReinstall: false,
    badge,
  });

  const handleConfirm = () => {
    // A box the player could not toggle keeps the choice it had: the strings wait for the plugin.
    if (option.canToggle) {
      setAchievementsWanted(game.id, checked);
    }
    onConfirm();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('installOptions.installTitle')}>
      <div className="flex flex-col gap-6">
        <p className="text-text-muted">
          {t('installOptions.installIntro', { name: game.name })}
        </p>

        <div className="bg-glass rounded-xl p-3 border border-border flex items-start gap-2 text-sm">
          <FileTextIcon size={16} className="text-color-accent shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-text-main">
              {t('workshopInstall.steamTitle')}
            </p>
            <p className="text-text-muted mt-1">
              {t('workshopInstall.steamDescription')}
            </p>
          </div>
        </div>

        <AchievementsOption
          game={game}
          hasArchive
          installed={false}
          badge={badge}
          option={option}
          onToggle={setChecked}
        />

        <div className="flex gap-3">
          <Button
            variant="secondary_simple"
            onClick={onClose}
            data-gamepad-cancel
            data-gamepad-modal-item
            className="flex-1"
          >
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleConfirm}
            variant="gradient"
            data-gamepad-confirm
            data-gamepad-modal-item
            className="flex-1"
          >
            {t('installOptions.confirm')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
