import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { type PartId, slotOf } from '../utils/snowmanParts';
import { type SnowmanProgress, sanitizeProgress } from '../utils/snowmanProgress';
import { electronStorage } from './electronStorage';

export interface SnowmanDropState {
  partId: PartId;
  // The page the drop belongs to; another page drops it
  path: string;
}

interface SnowmanStore extends SnowmanProgress {
  pending: SnowmanDropState | null;
  isOpen: boolean;
  isRulesOpen: boolean;
  collect: (partId: PartId, today: string) => void;
  equip: (partId: PartId) => void;
  setPending: (pending: SnowmanDropState | null) => void;
  openModal: () => void;
  closeModal: () => void;
  openRules: () => void;
  closeRules: () => void;
}

export const useSnowmanStore = create<SnowmanStore>()(
  persist(
    (set) => ({
      found: [],
      equipped: {},
      lastFoundDay: null,
      pending: null,
      isOpen: false,
      isRulesOpen: false,

      collect: (partId, today) =>
        set((state) => {
          if (state.found.includes(partId)) {
            return {};
          }
          const slot = slotOf(partId);
          return {
            found: [...state.found, partId],
            equipped: state.equipped[slot]
              ? state.equipped
              : { ...state.equipped, [slot]: partId },
            lastFoundDay: today,
          };
        }),
      equip: (partId) =>
        set((state) =>
          state.found.includes(partId)
            ? { equipped: { ...state.equipped, [slotOf(partId)]: partId } }
            : {}
        ),
      setPending: (pending) => set({ pending }),
      openModal: () => set({ isOpen: true }),
      closeModal: () => set({ isOpen: false, isRulesOpen: false }),
      openRules: () => set({ isRulesOpen: true }),
      closeRules: () => set({ isRulesOpen: false }),
    }),
    {
      name: 'snowman-storage',
      storage: createJSONStorage(() => electronStorage),
      partialize: ({ found, equipped, lastFoundDay }) => ({
        found,
        equipped,
        lastFoundDay,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizeProgress(persisted) }),
    }
  )
);
