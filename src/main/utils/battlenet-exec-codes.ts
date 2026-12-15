import { A } from '@mobily/ts-belt';

// Product code -> Battle.net.exe --exec="launch <code>", case-sensitive; per Playnite, GOG Galaxy and Lutris
const EXEC_CODES: Readonly<Partial<Record<string, string>>> = {
  anbs: 'ANBS',
  auks: 'AUKS',
  d3: 'D3',
  fenris: 'Fen',
  fore: 'FORE',
  gryphon: 'GRY',
  hero: 'Hero',
  hsb: 'WTCG',
  lazarus: 'LAZR',
  odin: 'ODIN',
  osi: 'OSI',
  pro: 'Pro',
  rtro: 'RTRO',
  s1: 'S1',
  s2: 'S2',
  viper: 'VIPR',
  w1r: 'W1R',
  w2r: 'W2R',
  w3: 'W3',
  wlby: 'WLBY',
  wow: 'WoW',
  zeus: 'ZEUS',
};

// The uninstall entries carry only the uid, which for these games is not the product code
const UID_PRODUCT_CODES: Readonly<Partial<Record<string, string>>> = {
  diablo3: 'd3',
  heroes: 'hero',
  hs_beta: 'hsb',
  prometheus: 'pro',
};

// Uninstall entries may carry a locale-suffixed uid (diablo3_enus); explicit list, so wow_classic never becomes wow
const LOCALE_SUFFIX =
  /_(?:enus|engb|dede|eses|esmx|frfr|itit|jajp|kokr|plpl|ptbr|ptpt|ruru|thth|zhcn|zhtw)$/;

export function battleNetExecCode(product: {
  uid: string;
  productCode: string | null;
}): string | null {
  const uid = product.uid.toLowerCase().replace(LOCALE_SUFFIX, '');
  const ids = [product.productCode, UID_PRODUCT_CODES[uid], uid];
  return (
    A.filterMap(ids, (id) => (id ? EXEC_CODES[id.toLowerCase()] : undefined)).at(0) ??
    null
  );
}
