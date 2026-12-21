import { useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import type { TranslationRequest } from '@/shared/translation-requests-types';
import { Button } from '../ui/Button';
import { isFundraising } from './isFundraising';
import { openRequest } from './openRequest';

interface RequestOpenButtonProps {
  request: TranslationRequest;
  nameId: string;
}

export function RequestOpenButton({ request, nameId }: RequestOpenButtonProps) {
  const id = useId();
  const navigate = useNavigate();
  const fundraising = isFundraising(request);

  return (
    <Button
      id={id}
      // Every row has the same button, so its name adds the game
      aria-labelledby={`${id} ${nameId}`}
      variant={fundraising ? 'accent' : 'secondary_simple'}
      width="narrow"
      className="min-h-12! w-[150px] py-2! font-bold"
      data-gamepad-action
      onClick={() => void openRequest(request, navigate)}
    >
      {t(fundraising ? 'translationRequests.support' : 'translationRequests.details')}
    </Button>
  );
}
