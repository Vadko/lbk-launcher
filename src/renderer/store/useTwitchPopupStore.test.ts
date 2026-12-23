import { expect, it } from 'vitest';
import { useTwitchPopupStore } from './useTwitchPopupStore';

it('closes every translation of the game once', () => {
  useTwitchPopupStore.getState().close(['g1', 'g1', 'g2']);
  useTwitchPopupStore.getState().close(['g2', 'g3']);

  expect(useTwitchPopupStore.getState().closedGameIds).toEqual(['g1', 'g2', 'g3']);
});
