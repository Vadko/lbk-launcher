import { isStoreLink } from './isStoreLink';

export interface OrderDraft {
  gameName: string;
  storeUrl: string;
  email: string;
}

export type OrderField = keyof OrderDraft;

export const EMPTY_ORDER_DRAFT: OrderDraft = { gameName: '', storeUrl: '', email: '' };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In the order of the form, so the first one takes the focus
const FIELDS: readonly OrderField[] = ['gameName', 'storeUrl', 'email'];

const IS_VALID: Record<OrderField, (text: string) => boolean> = {
  gameName: (text) => text !== '',
  storeUrl: (text) => text === '' || isStoreLink(text),
  email: (text) => text === '' || EMAIL.test(text),
};

export function invalidOrderFields(draft: OrderDraft): OrderField[] {
  return FIELDS.filter((field) => !IS_VALID[field](draft[field].trim()));
}
