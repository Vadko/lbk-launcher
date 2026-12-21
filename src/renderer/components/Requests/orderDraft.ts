import { A, D } from '@mobily/ts-belt';
import type { TranslationRequestInput } from '@/shared/translation-requests-types';
import { isStoreLink, STORE_LINK_MAX_LENGTH } from './isStoreLink';

export type OrderField = keyof TranslationRequestInput;

// In the order of the form, so the first wrong field takes the focus
export const EMPTY_ORDER_DRAFT: TranslationRequestInput = {
  name: '',
  storeUrl: '',
  email: '',
};

const FIELDS = D.keys(EMPTY_ORDER_DRAFT);

export const MAX_LENGTH: Record<OrderField, number> = {
  name: 200,
  storeUrl: STORE_LINK_MAX_LENGTH,
  email: 254,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const IS_VALID: Record<OrderField, (text: string) => boolean> = {
  name: (text) => text !== '',
  storeUrl: (text) => text === '' || isStoreLink(text),
  email: (text) => text === '' || EMAIL.test(text),
};

export const trimmedDraft = (draft: TranslationRequestInput): TranslationRequestInput =>
  D.map(draft, (text) => text.trim());

export function invalidOrderFields(
  draft: TranslationRequestInput
): readonly OrderField[] {
  const trimmed = trimmedDraft(draft);
  return A.filter(FIELDS, (field) => !IS_VALID[field](trimmed[field]));
}
