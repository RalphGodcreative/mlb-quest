import { MotionConfig } from 'motion/react';
import { useState } from 'react';
import type { PlayerFile } from '../engine/types';
import { StoreContext, useGame } from './context';
import { FinalScreen } from './FinalScreen';
import { FlipScreen } from './FlipScreen';
import { PickScreen } from './PickScreen';
import { SetupScreen } from './SetupScreen';
import { createGameStore } from './store';

function CurrentScreen() {
  const screen = useGame((s) => s.screen);
  const duel = useGame((s) => s.game?.duel ?? 0);
  if (screen === 'pick') return <PickScreen key={duel} />;
  if (screen === 'flip') return <FlipScreen key={duel} />;
  if (screen === 'final') return <FinalScreen />;
  return <SetupScreen />;
}

/** `random` gives match seeds; tests pass a fixed one. */
export function App({ file, random }: { file: PlayerFile; random?: () => number }) {
  const [store] = useState(() => createGameStore(file, random));
  return (
    <StoreContext.Provider value={store}>
      {/* With reduced motion on, rows only fade (TECH_SPEC section 8). */}
      <MotionConfig reducedMotion="user">
        <CurrentScreen />
      </MotionConfig>
    </StoreContext.Provider>
  );
}
