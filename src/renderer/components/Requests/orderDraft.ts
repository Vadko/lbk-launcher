export interface OrderDraft {
  gameName: string;
  storeUrl: string;
  email: string;
}

export const EMPTY_ORDER_DRAFT: OrderDraft = { gameName: '', storeUrl: '', email: '' };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function canSubmitOrder({ gameName, storeUrl, email }: OrderDraft): boolean {
  const url = storeUrl.trim();
  const address = email.trim();
  return (
    gameName.trim() !== '' &&
    (url === '' || URL.canParse(url)) &&
    (address === '' || EMAIL.test(address))
  );
}
