import { A } from '@mobily/ts-belt';
import { create } from 'zustand';

interface TwitchPopupStore {
  closedGameIds: string[];
  // Every translation of the game, so the card stays closed on their pages too
  close: (gameIds: string[]) => void;
}

// Session only: a language switch remounts GamePage, and a popup the player closed must stay closed
export const useTwitchPopupStore = create<TwitchPopupStore>((set) => ({
  closedGameIds: [],
  close: (gameIds) =>
    set((state) => ({
      closedGameIds: [...A.uniq([...state.closedGameIds, ...gameIds])],
    })),
}));
