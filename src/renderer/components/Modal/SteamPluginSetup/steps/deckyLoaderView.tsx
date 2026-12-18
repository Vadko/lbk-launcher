import { DownloadIcon, ExternalLinkIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import type { SteamPluginSetupSource } from '../../../../store/useSteamPluginSetupStore';
import { openDeckySite } from '../../../../utils/steamPluginHost';
import type { LoaderFailure } from '../deckySetupMachine';
import {
  OfferDismissButtons,
  SetupButton,
  SetupCloseButton,
  SetupFooter,
  SetupProgress,
  SetupText,
  type SetupView,
} from '../SetupParts';
import { closeFooter, setupView } from './setupView';

const RETRYABLE: ReadonlySet<LoaderFailure> = new Set([
  'not-installed',
  'not-running',
  'not-updated',
  'download-failed',
]);

type LoaderMode = 'install' | 'repair' | 'update';

export type LoaderStage =
  | { kind: 'offer'; mode: LoaderMode; gameMode: boolean }
  // Decky's installer lists other options when it finds a Decky Loader.
  | { kind: 'installing'; overExisting: boolean }
  | { kind: 'failed'; reason: LoaderFailure };

const OFFER_TEXT: Record<LoaderMode, () => string[]> = {
  install: () => [
    t('deckyLoader.offerIntro'),
    t('deckyLoader.offerBenefits'),
    t('deckyLoader.offerWithout'),
    t('deckyLoader.offerInstaller'),
    t('deckyLoader.offerCaveat'),
  ],
  repair: () => [t('deckyLoader.repair')],
  update: () => [t('deckyLoader.update'), t('deckyLoader.updateInstaller')],
};

const GAME_MODE_TEXT: Record<LoaderMode, () => string> = {
  install: () => t('deckyLoader.gameMode'),
  repair: () => t('deckyLoader.gameMode'),
  update: () => t('deckyLoader.gameModeUpdate'),
};

export const deckySiteButton = (primary: boolean): React.ReactNode => (
  <SetupButton
    tone={primary ? 'primary' : 'secondary'}
    onClick={openDeckySite}
    gamepad={primary ? 'confirm' : undefined}
    icon={<ExternalLinkIcon size={16} />}
  >
    {t('deckyLoader.whatIs')}
  </SetupButton>
);

interface DeckyLoaderViewProps {
  stage: LoaderStage;
  source: SteamPluginSetupSource;
  onInstall: () => void;
  onDecline: () => void;
  onClose: () => void;
}

export function deckyLoaderView({
  stage,
  source,
  onInstall,
  onDecline,
  onClose,
}: DeckyLoaderViewProps): SetupView {
  const installButton = (label: string) => (
    <SetupButton
      tone="primary"
      onClick={onInstall}
      gamepad="confirm"
      icon={<DownloadIcon size={16} />}
    >
      {label}
    </SetupButton>
  );

  switch (stage.kind) {
    case 'offer': {
      const offer = OFFER_TEXT[stage.mode]();
      return setupView(
        t('deckySetup.title'),
        <SetupText
          paragraphs={stage.gameMode ? [...offer, GAME_MODE_TEXT[stage.mode]()] : offer}
        />,
        <SetupFooter>
          {!stage.gameMode && installButton(t(`deckyLoader.${stage.mode}Action`))}
          {deckySiteButton(stage.gameMode)}
          <OfferDismissButtons
            source={source}
            onClose={onClose}
            onDecline={stage.mode === 'update' ? undefined : onDecline}
          />
        </SetupFooter>
      );
    }
    case 'installing':
      return setupView(
        t('deckySetup.title'),
        <SetupProgress
          text={
            stage.overExisting
              ? t('deckyLoader.installingOver')
              : t('deckyLoader.installing')
          }
          percent={null}
        />,
        closeFooter(onClose)
      );
    case 'failed': {
      const retry = RETRYABLE.has(stage.reason);
      return setupView(
        t('deckySetup.title'),
        <SetupText
          paragraphs={[
            stage.reason === 'game-mode'
              ? t('deckyLoader.gameMode')
              : t(`deckyLoader.failure.${stage.reason}`),
          ]}
        />,
        <SetupFooter>
          {retry && installButton(t('common.tryAgain'))}
          {deckySiteButton(!retry)}
          <SetupCloseButton onClose={onClose} />
        </SetupFooter>
      );
    }
  }
}
