import { create } from 'zustand';

interface TwitchPopupStore {
  closedGameIds: string[];
  close: (gameId: string) => void;
}

// Session only: a language switch remounts GamePage, and a popup the player closed must stay closed
export const useTwitchPopupStore = create<TwitchPopupStore>((set) => ({
  closedGameIds: [],
  close: (gameId) =>
    set((state) =>
      state.closedGameIds.includes(gameId)
        ? state
        : { closedGameIds: [...state.closedGameIds, gameId] }
    ),
}));
