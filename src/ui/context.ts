import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import { en, type Messages } from '../i18n/en';
import type { GameStore, GameStoreApi } from './store';

export const StoreContext = createContext<GameStoreApi | null>(null);

export function useGame<T>(select: (s: GameStore) => T): T {
  const api = useContext(StoreContext);
  if (!api) throw new Error('useGame outside StoreContext');
  return useStore(api, select);
}

/** English only for now (TECH_SPEC section 1). */
export function useText(): Messages {
  return en;
}
