import { describe, expect, it, vi } from 'vitest';
import { createLibrarySettings } from './library-settings';

function memoryStorage(initial?: string) {
  const items = new Map<string, string>();
  if (initial !== undefined) {
    items.set('lbk-bridge-library', initial);
  }
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

describe('library settings', () => {
  it.each<[string, string | undefined, boolean, boolean]>([
    ['nothing saved', undefined, true, false],
    ['broken JSON', '{', true, false],
    ['a wrong type', '{"shown":"no","listOpen":true}', true, false],
    ['saved values', '{"shown":false,"listOpen":true}', false, true],
  ])('starts from %s', (_case, saved, shown, listOpen) => {
    const settings = createLibrarySettings(memoryStorage(saved));
    expect([settings.shown(), settings.listOpen()]).toEqual([shown, listOpen]);
  });

  it('keeps changes for the next start and tells the listeners', () => {
    const storage = memoryStorage();
    const settings = createLibrarySettings(storage);
    const onChange = vi.fn();
    const unsubscribe = settings.subscribe(onChange);
    settings.setShown(false);
    settings.toggleList();
    unsubscribe();
    settings.toggleList();
    settings.toggleList();
    expect(onChange).toHaveBeenCalledTimes(2);
    const next = createLibrarySettings(storage);
    expect([next.shown(), next.listOpen()]).toEqual([false, true]);
  });

  it.each<[string, Parameters<typeof createLibrarySettings>[0]]>([
    ['without a storage', undefined],
    [
      'with a storage that refuses',
      {
        getItem: () => {
          throw new Error('denied');
        },
        setItem: () => {
          throw new Error('full');
        },
      },
    ],
  ])('still switches %s', (_case, storage) => {
    const settings = createLibrarySettings(storage);
    settings.setShown(false);
    expect(settings.shown()).toBe(false);
  });

  it.each<[string, string | undefined, boolean, boolean]>([
    ['nothing saved', undefined, true, true],
    [
      'settings saved before the page existed',
      '{"shown":false,"listOpen":true}',
      false,
      true,
    ],
    [
      'the page switched off',
      '{"shown":true,"listOpen":false,"lbkPage":false}',
      true,
      false,
    ],
  ])('reads both switches from %s', (_case, saved, shown, lbkPage) => {
    const settings = createLibrarySettings(memoryStorage(saved));
    expect([settings.shown(), settings.lbkPage()]).toEqual([shown, lbkPage]);
  });

  it('switches the page without touching the translations', () => {
    const storage = memoryStorage();
    createLibrarySettings(storage).setLbkPage(false);
    const next = createLibrarySettings(storage);
    expect([next.shown(), next.lbkPage()]).toEqual([true, false]);
  });
});
