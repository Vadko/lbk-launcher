import { create } from 'zustand';
import { isFestiveSeason } from '../utils/festiveSeason';

interface FestiveSeasonStore {
  inSeason: boolean;
  refresh: () => void;
}

export const useFestiveSeasonStore = create<FestiveSeasonStore>((set) => ({
  inSeason: isFestiveSeason(new Date()),
  refresh: () => set({ inSeason: isFestiveSeason(new Date()) }),
}));
