import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.stubGlobal('window', {});

const { useSnowmanStore } = await import('./useSnowmanStore');
const store = () => useSnowmanStore.getState();

describe('useSnowmanStore', () => {
  beforeEach(() => {
    useSnowmanStore.setState({
      found: [],
      equipped: {},
      lastFoundDay: null,
      pending: null,
    });
  });

  it('equips a part found for an empty slot and records the day', () => {
    store().collect('hat_santa', '2026-12-21');
    expect(store().found).toEqual(['hat_santa']);
    expect(store().equipped.hat).toBe('hat_santa');
    expect(store().lastFoundDay).toBe('2026-12-21');
  });

  it('keeps the worn part when another variant of its slot is found', () => {
    store().collect('hat_santa', '2026-12-21');
    store().collect('hat_bucket', '2026-12-22');
    expect(store().found).toEqual(['hat_santa', 'hat_bucket']);
    expect(store().equipped.hat).toBe('hat_santa');
  });

  it('does not add a part twice', () => {
    store().collect('hat_santa', '2026-12-21');
    store().collect('hat_santa', '2026-12-22');
    expect(store().found).toEqual(['hat_santa']);
    expect(store().lastFoundDay).toBe('2026-12-21');
  });

  it.each([
    ['a found part', 'hat_bucket', 'hat_bucket'],
    ['a part not found yet', 'hat_wreath', 'hat_santa'],
  ] as const)('equip: %s', (_label, partId, worn) => {
    store().collect('hat_santa', '2026-12-21');
    store().collect('hat_bucket', '2026-12-22');
    store().equip(partId);
    expect(store().equipped.hat).toBe(worn);
  });
});
