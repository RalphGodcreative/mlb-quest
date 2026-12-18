import { MotionConfig } from 'motion/react';
import { useState } from 'react';
import type { PlayerFile } from '../engine/types';
import { StoreContext, useGame } from './context';
import { AttackScreen } from './campaign/AttackScreen';
import { CampaignSetupScreen } from './campaign/CampaignSetupScreen';
import { MapScreen } from './campaign/MapScreen';
import { MarketScreen, RosterScreen } from './campaign/MarketScreen';
import { ReportScreen } from './campaign/ReportScreen';
import { VictoryScreen } from './campaign/VictoryScreen';
import { FinalScreen } from './FinalScreen';
import { FlipScreen } from './FlipScreen';
import { MenuScreen } from './MenuScreen';
import { PickScreen } from './PickScreen';
import { SetupScreen } from './SetupScreen';
import { createGameStore, type GameStoreApi } from './store';

function CurrentScreen() {
  const screen = useGame((s) => s.screen);
  const duel = useGame((s) => s.game?.duel ?? 0);
  if (screen === 'pick') return <PickScreen key={duel} />;
  if (screen === 'flip') return <FlipScreen key={duel} />;
  if (screen === 'final') return <FinalScreen />;
  if (screen === 'setup') return <SetupScreen />;
  if (screen === 'campaignSetup') return <CampaignSetupScreen />;
  if (screen === 'map') return <MapScreen />;
  if (screen === 'attack') return <AttackScreen />;
  if (screen === 'report') return <ReportScreen />;
  if (screen === 'market') return <MarketScreen />;
  if (screen === 'roster') return <RosterScreen />;
  if (screen === 'victory') return <VictoryScreen />;
  return <MenuScreen />;
}

/** `random` gives match seeds; tests pass a fixed one, or a ready-made store. */
export function App({ file, random, store: given }: { file: PlayerFile; random?: () => number; store?: GameStoreApi }) {
  const [store] = useState(() => given ?? createGameStore(file, random));
  return (
    <StoreContext.Provider value={store}>
      {/* With reduced motion on, rows only fade (TECH_SPEC section 8). */}
      <MotionConfig reducedMotion="user">
        <CurrentScreen />
      </MotionConfig>
    </StoreContext.Provider>
  );
}
