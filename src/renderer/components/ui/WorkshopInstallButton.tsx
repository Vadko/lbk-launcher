import { Download, Trash2 } from 'lucide';
import { ExternalLinkIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '@/shared/i18n/i18n';
import { workshopPageUrl } from '@/shared/steam-urls';
import type { Game } from '@/shared/types';
import { useActionPhase } from '../../hooks/useActionPhase';
import { useStore } from '../../store/useStore';
import { useWorkshopInstallsStore } from '../../store/useWorkshopInstallsStore';
import { WorkshopInstallDialog } from '../Modal/WorkshopInstallDialog';
import { AppActionIcon } from './AppActionIcon';
import { Button } from './Button';
import { Tooltip } from './Tooltip';

interface WorkshopInstallButtonProps {
  game: Game;
  // An element outside the sticky actions bar: a dialog inside the bar would stack over the plugin setup it opens
  dialogHost: HTMLElement | null;
  isGameInstalledOnSystem: boolean;
  isOnline: boolean;
  isTombstoned: boolean;
}

export function WorkshopInstallButton({
  game,
  dialogHost,
  isGameInstalledOnSystem,
  isOnline,
  isTombstoned,
}: WorkshopInstallButtonProps) {
  const gameId = game.id;
  const workshopId = game.workshop_id ?? '';
  const steamAppId = game.steam_app_id;
  // The plugin delivers achievements only to the native Steam, which is the copy detection reports as Steam
  const offersAchievements = useStore(
    (state) =>
      !!game.achievements_archive_path &&
      state.detectedGames.get(game.id)?.platform === 'steam'
  );
  const [showInstallDialog, setShowInstallDialog] = useState(false);
  const installed = useWorkshopInstallsStore((s) => Boolean(s.installedAt[gameId]));
  const pending = useWorkshopInstallsStore((s) => s.pending[gameId]);
  const reconcile = useWorkshopInstallsStore((s) => s.reconcile);
  const install = useWorkshopInstallsStore((s) => s.install);
  const remove = useWorkshopInstallsStore((s) => s.remove);
  const installAction = useActionPhase();
  const removeAction = useActionPhase();

  useEffect(() => {
    if (steamAppId) {
      void reconcile(gameId, steamAppId, workshopId);
    }
  }, [gameId, steamAppId, workshopId, reconcile]);

  const installPhase =
    pending && pending !== 'removing' ? 'pending' : installAction.phase;
  const removePhase = pending === 'removing' ? 'pending' : removeAction.phase;
  const isPending = Boolean(pending) || installAction.isPending || removeAction.isPending;

  const handleInstall = async () => {
    if (isPending) {
      return;
    }
    const ok = await installAction.attempt(
      () => install({ gameId, appId: steamAppId, workshopId }),
      { isSuccess: (ok) => ok, label: 'WorkshopInstallButton.install' }
    );
    if (ok) {
      installAction.reset();
    }
  };

  const handleRemove = async () => {
    if (isPending) {
      return;
    }
    const ok = await removeAction.attempt(
      () => remove({ gameId, appId: steamAppId, workshopId }),
      { isSuccess: (ok) => ok, label: 'WorkshopInstallButton.remove' }
    );
    if (ok) {
      removeAction.reset();
    }
  };

  const hint = isTombstoned
    ? t('workshopButton.tombstoned')
    : !isOnline
      ? t('workshopButton.offline')
      : !isGameInstalledOnSystem
        ? t('workshopButton.gameNotInstalled')
        : pending === 'downloading'
          ? t('workshopButton.progressInSteam')
          : null;

  return (
    <>
      {!installed && (
        <Tooltip content={hint}>
          <Button
            variant="primary"
            width="narrow"
            icon={
              <AppActionIcon
                phase={installPhase}
                icon={Download}
                size={20}
                inheritColor
              />
            }
            onClick={() =>
              offersAchievements ? setShowInstallDialog(true) : void handleInstall()
            }
            aria-busy={installPhase === 'pending'}
            disabled={!isOnline || isTombstoned || !isGameInstalledOnSystem || isPending}
            className="aria-busy:cursor-wait"
            data-gamepad-primary-action
            data-gamepad-action
          >
            {t('workshopButton.install')}
          </Button>
        </Tooltip>
      )}
      <Button
        variant="secondary"
        icon={<ExternalLinkIcon size={20} />}
        width="narrow"
        onClick={() =>
          void window.electronAPI.openAppLink('steam', workshopPageUrl(workshopId))
        }
        title={t('workshopButton.openPageTitle')}
        data-gamepad-action
      >
        {t('workshopButton.openPage')}
      </Button>
      {installed && (
        <Button
          variant="secondary"
          width="narrow"
          icon={<AppActionIcon phase={removePhase} icon={Trash2} size={20} />}
          onClick={() => void handleRemove()}
          aria-busy={removePhase === 'pending'}
          disabled={isPending}
          className="aria-busy:cursor-wait"
          title={t('workshopButton.unsubscribeTitle')}
          data-gamepad-action
        />
      )}
      {offersAchievements &&
        dialogHost &&
        createPortal(
          <WorkshopInstallDialog
            isOpen={showInstallDialog}
            onClose={() => setShowInstallDialog(false)}
            onConfirm={() => {
              setShowInstallDialog(false);
              void handleInstall();
            }}
            game={game}
          />,
          dialogHost
        )}
    </>
  );
}
