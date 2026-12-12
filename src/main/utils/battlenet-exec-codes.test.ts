import { describe, expect, it } from 'vitest';
import { battleNetExecCode } from './battlenet-exec-codes';

describe('battleNetExecCode', () => {
  it('maps product codes to their case-sensitive exec codes', () => {
    expect(battleNetExecCode({ uid: 's1', productCode: 's1' })).toBe('S1');
    expect(battleNetExecCode({ uid: 'fenris', productCode: 'fenris' })).toBe('Fen');
    expect(battleNetExecCode({ uid: 'hs_beta', productCode: 'hsb' })).toBe('WTCG');
    expect(battleNetExecCode({ uid: 'wow', productCode: 'wow' })).toBe('WoW');
  });

  it('maps the uids that differ from their product code', () => {
    expect(battleNetExecCode({ uid: 'diablo3', productCode: null })).toBe('D3');
    expect(battleNetExecCode({ uid: 'prometheus', productCode: null })).toBe('Pro');
    expect(battleNetExecCode({ uid: 'hs_beta', productCode: null })).toBe('WTCG');
    expect(battleNetExecCode({ uid: 'heroes', productCode: null })).toBe('Hero');
    expect(battleNetExecCode({ uid: 'lazarus', productCode: null })).toBe('LAZR');
  });

  it('strips a locale suffix from a registry uid, but not other suffixes', () => {
    expect(battleNetExecCode({ uid: 'diablo3_enUS', productCode: null })).toBe('D3');
    expect(battleNetExecCode({ uid: 'wow_enus', productCode: null })).toBe('WoW');
    expect(battleNetExecCode({ uid: 'wow_classic', productCode: null })).toBeNull();
  });

  it('falls back to the uid when the product code is unknown', () => {
    expect(battleNetExecCode({ uid: 'lazarus', productCode: 'lazr' })).toBe('LAZR');
  });

  it('knows no code for a product outside the table', () => {
    expect(battleNetExecCode({ uid: 'aqua', productCode: 'aqua' })).toBeNull();
    expect(battleNetExecCode({ uid: 'agent', productCode: null })).toBeNull();
  });
});
