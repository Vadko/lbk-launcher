import { describe, expect, it } from 'vitest';
import { EMPTY_ORDER_DRAFT, invalidOrderFields } from './orderDraft';

const DRAFT = { ...EMPTY_ORDER_DRAFT, gameName: 'Celeste' };

describe('invalidOrderFields', () => {
  it('takes a name alone', () => {
    expect(invalidOrderFields(DRAFT)).toEqual([]);
  });

  it('names every wrong field in the order of the form', () => {
    const draft = { gameName: '  ', storeUrl: 'foo:bar', email: 'me' };

    expect(invalidOrderFields(draft)).toEqual(['gameName', 'storeUrl', 'email']);
  });

  it.each([
    'https://store.steampowered.com/app/504230',
    'http://store.steampowered.com/app/504230',
    'store.steampowered.com/app/504230',
    '//store.steampowered.com/app/504230',
    ' www.gog.com/game/celeste ',
    'example.com:8080/game',
    '   ',
  ])('takes the store link %j', (storeUrl) => {
    expect(invalidOrderFields({ ...DRAFT, storeUrl })).toEqual([]);
  });

  it.each([
    'steam://run/504230',
    'foo:bar',
    'celeste',
    '504230',
    'two words.com',
    `https://example.com/${'a'.repeat(500)}`,
  ])('refuses the store link %j', (storeUrl) => {
    expect(invalidOrderFields({ ...DRAFT, storeUrl })).toEqual(['storeUrl']);
  });

  it.each([
    ['me@example.com', []],
    [' me@example.com ', []],
    ['me@example', ['email']],
    ['me example.com', ['email']],
  ])('checks the email %j', (email, invalid) => {
    expect(invalidOrderFields({ ...DRAFT, email })).toEqual(invalid);
  });
});
