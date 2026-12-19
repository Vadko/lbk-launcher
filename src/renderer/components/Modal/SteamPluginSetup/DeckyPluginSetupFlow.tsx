import { useMachine } from '@xstate/react';
import { Save } from 'lucide';
import { useEffect } from 'react';
import { fromPromise } from 'xstate';
import { useActionPhase } from '@/renderer/hooks/useActionPhase';
import { useSteamPluginHost } from '@/renderer/hooks/useSteamPluginHost';
import { useSettingsStore } from '@/renderer/store/useSettingsStore';
import { useSteamPluginSetupStore } from '@/renderer/store/useSteamPluginSetupStore';
import { t } from '@/shared/i18n/i18n';
import { AppActionIcon } from '../../ui/AppActionIcon';
import { deckySetupMachine } from './deckySetupMachine';
import {
  SetupButton,
  SetupCloseButton,
  SetupDoneButton,
  SetupFrame,
  SetupProgress,
  type SetupView,
} from './SetupParts';
import { deckyLoaderView, type LoaderStage } from './steps/deckyLoaderView';
import { deckyPluginView } from './steps/deckyPluginView';
import { resultView } from './steps/setupView';

export function DeckyPluginSetupFlow() {
  const close = useSteamPluginSetupStore((s) => s.close);
  const source = useSteamPluginSetupStore((s) => s.source);
  const declineOffer = useSettingsStore((s) => s.declineDeckyPluginOffer);
  const state = useSteamPluginHost(true);
  const {
    phase: requestPhase,
    isPending: isRequesting,
    run: runRequest,
  } = useActionPhase();
  const { phase: savePhase, isPending: isSaving, run: runSave } = useActionPhase();
  const [snapshot, send] = useMachine(
    deckySetupMachine.provide({
      actors: {
        request: fromPromise(() =>
          runRequest(() => window.electronAPI.requestDeckyPluginInstall(), {
            isSuccess: (r) => r.success,
          })
        ),
        saveZip: fromPromise(() =>
          runSave(() => window.electronAPI.saveDeckyPluginZip(), {
            isSuccess: (r) => r.success,
          })
        ),
      },
    }),
    { input: { host: state } }
  );

  useEffect(() => {
    send({ type: 'HOST_STATE', state });
  }, [send, state]);

  const handleDecline = () => {
    declineOffer();
    close();
  };

  const loaderView = (stage: LoaderStage) =>
    deckyLoaderView({
      stage,
      source,
      onInstall: () => send({ type: 'INSTALL_LOADER' }),
      onDecline: handleDecline,
      onClose: close,
    });
  // The machine's host: every push plus the refresh reply, which may land before the push it answers
  const { host, loaderInstalled, loaderFailure, showSaveZip, savedMessage } =
    snapshot.context;
  const saveZipButton = (primary: boolean) => (
    <SetupButton
      tone={primary ? 'primary' : 'secondary'}
      onClick={() => send({ type: 'SAVE_ZIP' })}
      busy={isSaving}
      gamepad={primary ? 'confirm' : undefined}
      icon={<AppActionIcon phase={savePhase} icon={Save} size={16} inheritColor />}
    >
      {t('deckySetup.saveZip')}
    </SetupButton>
  );

  const stepView = (): SetupView => {
    switch (snapshot.value.flow) {
      case 'intro':
      case 'requesting':
      case 'refreshingHost': {
        const loader = host?.deckyLoader;
        const outdated = host?.decky?.loaderOutdated === true;
        if (loader && (!host?.decky?.installed || loader.repair || outdated)) {
          return loaderView({
            kind: 'offer',
            mode: loader.repair ? 'repair' : outdated ? 'update' : 'install',
            gameMode: loader.blockedBy === 'game-mode',
          });
        }
        return deckyPluginView({
          state: host,
          source,
          loaderInstalled,
          requestPhase,
          isRequesting,
          onRequest: () => send({ type: 'REQUEST' }),
          onDecline: handleDecline,
          onClose: close,
        });
      }
      case 'loaderInstalling':
      case 'loaderRunning':
        return loaderView({
          kind: 'installing',
          overExisting: host?.decky?.installed === true,
        });
      case 'loaderFailed':
        return loaderView({ kind: 'failed', reason: loaderFailure });
      case 'waiting':
        return resultView({
          title: t('deckySetup.title'),
          body: <SetupProgress text={t('deckySetup.waiting')} percent={null} />,
          note: savedMessage,
          buttons: (
            <>
              {showSaveZip && saveZipButton(false)}
              <SetupCloseButton onClose={close} />
            </>
          ),
        });
      case 'fallback':
        return resultView({
          title: t('deckySetup.title'),
          paragraphs: [t('deckySetup.fallback')],
          note: savedMessage,
          buttons: (
            <>
              {saveZipButton(true)}
              <SetupCloseButton onClose={close} />
            </>
          ),
        });
      case 'done':
        return resultView({
          title: t('deckySetup.title'),
          paragraphs: [t('deckySetup.done')],
          buttons: <SetupDoneButton onClose={close} />,
        });
    }
  };

  return <SetupFrame view={stepView()} onClose={close} />;
}
