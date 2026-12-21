import type { TranslationRequest } from '@/shared/translation-requests-types';

// The fundraiser lives on the linked translation, so a request without one has nothing to support yet
export const isFundraising = ({
  stage,
  translation,
}: Pick<TranslationRequest, 'stage' | 'translation'>): boolean =>
  stage === 'fundraising' && translation !== null;
