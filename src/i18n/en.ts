// English text. Every language file must provide every message: a missing one
// fails the type check (TECH_SPEC section 8).
import type { Outcome, PowerCode, Side } from '../engine/types';

export type Messages = {
  title: string;
  dataSeason: (season: number, fetchedDate: string) => string;
  dataSample: string;
  dataMissing: string;
  playerCount: (players: number) => string;
  notAffiliated: string;

  results: Record<Outcome, string>;
  powers: Record<PowerCode, string>;
  powerEffects: Record<PowerCode, string>;
  sides: Record<Side, string>;

  setup: {
    heading: string;
    yourSide: string;
    sideHelp: Record<Side, string>;
    level: string;
    levels: Record<1 | 2, string>;
    yourTeam: string;
    cpuTeam: string;
    lineup: string;
    batters: (picked: number, needed: number) => string;
    pitchers: (picked: number, needed: number) => string;
    resetLineup: string;
    rules: string;
    start: string;
  };

  you: string;
  cpu: string;
  roundBox: (round: number, duel: number, perHalf: number) => string;
  rallyOn: string;
  powerReady: (who: string, power: string) => string;
  powerSpent: (who: string) => string;
  powerNone: (who: string) => string;
  choosing: string;
  chosen: string;
  cpuPitchers: string;
  cpuBatters: string;
  yourBatters: string;
  yourPitchers: string;
  energy: (left: number, max: number) => string;
  energyShort: string;
  handBats: (hand: string) => string;
  handThrows: (hand: string) => string;
  youBat: string;
  youPitch: string;
  stars: (n: number) => string;
  vsLeft: string;
  vsRight: string;
  avg: string;
  ops: string;
  noStat: string;
  previewHeading: string;
  previewYouBat: string;
  previewYouPitch: string;
  previewPower: string;
  tired: string;
  attach: (power: string, effect: string) => string;
  playFaceDown: string;
  pickACard: string;

  flipHeading: (duel: number) => string;
  bats: string;
  pitches: string;
  powerUsed: (power: string) => string;
  powersCancel: string;
  finalOdds: string;
  rolledTag: string;
  resultTag: string;
  pointsFor: (who: string) => string;
  rallyBonusPart: string;
  rallyStarts: string;
  rallyGoesOn: string;
  rallyEnds: string;
  rallyUnchanged: string;
  sidesSwitch: string;
  nextDuel: string;
  seeFinal: string;

  finalHeading: string;
  youWin: string;
  cpuWins: string;
  defenderWinsTies: string;
  roundCol: (round: number) => string;
  total: string;
  team: string;
  versus: string;
  duelList: string;
  duelLine: (duel: number) => string;
  playAgain: string;
};

export const en: Messages = {
  title: 'MLB Quest',
  dataSeason: (season, date) => `MLB ${season} season · stats fetched ${date}`,
  dataSample: 'Sample players (made up)',
  dataMissing: 'No player data. Run "npm run build" or "npm run dev".',
  playerCount: (n) => `${n.toLocaleString('en-US')} players`,
  notAffiliated: 'Not affiliated with or endorsed by MLB.',

  results: {
    K: 'Strikeout',
    BB: 'Walk',
    HBP: 'Hit by pitch',
    '1B': 'Single',
    '2B': 'Double',
    '3B': 'Triple',
    HR: 'Home run',
    GO: 'Groundout',
    FO: 'Flyout',
  },
  powers: {
    MOONSHOT: 'Moonshot',
    NEVER_MISS: 'Never Miss',
    FREE_PASS: 'Free Pass',
    EXTRA_GEAR: 'Extra Gear',
    STRIKEOUT_PITCH: 'Strikeout Pitch',
    PINPOINT: 'Pinpoint',
    LOCKDOWN: 'Lockdown',
    IRON_ARM: 'Iron Arm',
  },
  powerEffects: {
    MOONSHOT: 'home run chance x3',
    NEVER_MISS: 'a strikeout becomes a single',
    FREE_PASS: 'a groundout or flyout becomes a walk',
    EXTRA_GEAR: 'single to double, double to triple',
    STRIKEOUT_PITCH: 'strikeout chance x2',
    PINPOINT: 'the batter uses league-average rates',
    LOCKDOWN: 'a double, triple or home run becomes a single',
    IRON_ARM: 'regain 3 energy',
  },
  sides: { attacker: 'Attacker', defender: 'Defender' },

  setup: {
    heading: 'New match',
    yourSide: 'Your side',
    sideHelp: { attacker: 'Bats first', defender: 'Wins ties' },
    level: 'Computer',
    levels: { 1: 'Level 1 · random', 2: 'Level 2 · smart' },
    yourTeam: 'Your team',
    cpuTeam: 'Computer team',
    lineup: 'Your lineup',
    batters: (n, need) => `Batters ${n}/${need}`,
    pitchers: (n, need) => `Pitchers ${n}/${need}`,
    resetLineup: 'Most stars',
    rules: '2 rounds, 20 duels. Each batter bats once per round. Higher score wins; the defender wins ties.',
    start: 'Play ball',
  },

  you: 'You',
  cpu: 'CPU',
  roundBox: (r, d, per) => `R${r} · DUEL ${d}/${per}`,
  rallyOn: 'Rally on · +1 if on base',
  powerReady: (who, power) => `${who}: ${power}`,
  powerSpent: (who) => `${who}: power used`,
  powerNone: (who) => `${who}: no power`,
  choosing: 'Choosing',
  chosen: 'Card down',
  cpuPitchers: 'Computer pitchers',
  cpuBatters: 'Computer batters still to bat',
  yourBatters: 'Your batters',
  yourPitchers: 'Your pitchers',
  energy: (left, max) => `Energy ${left} of ${max}`,
  energyShort: 'Energy',
  handBats: (h) => `bats ${h}`,
  handThrows: (h) => `throws ${h}`,
  youBat: 'you bat',
  youPitch: 'you pitch',
  stars: (n) => `${n} star${n === 1 ? '' : 's'}`,
  vsLeft: 'v L',
  vsRight: 'v R',
  avg: 'AVG',
  ops: 'OPS',
  noStat: '—',
  previewHeading: 'Expected points',
  previewYouBat: 'Your expected points against each pitcher',
  previewYouPitch: 'Their expected points against you (lower is better)',
  previewPower: '+Power',
  tired: 'Tired',
  attach: (power, effect) => `Attach ${power} (${effect})`,
  playFaceDown: 'Play face down',
  pickACard: 'Pick a card',

  flipHeading: (d) => `Duel ${d} · flip`,
  bats: 'Bats',
  pitches: 'Pitches',
  powerUsed: (p) => `${p} used`,
  powersCancel: 'Both superpowers cancel',
  finalOdds: 'Final odds',
  rolledTag: 'Rolled',
  resultTag: 'Result',
  pointsFor: (who) => `for ${who}`,
  rallyBonusPart: 'rally +1',
  rallyStarts: 'rally starts',
  rallyGoesOn: 'rally goes on',
  rallyEnds: 'rally ends',
  rallyUnchanged: 'rally unchanged',
  sidesSwitch: 'sides switch',
  nextDuel: 'Next duel',
  seeFinal: 'Final score',

  finalHeading: 'Final',
  youWin: 'You win',
  cpuWins: 'Computer wins',
  defenderWinsTies: 'Tied score: the defender wins ties.',
  roundCol: (r) => `R${r}`,
  total: 'Total',
  team: 'Team',
  versus: 'v',
  duelList: 'Duel by duel',
  duelLine: (d) => `${d}`,
  playAgain: 'Play again',
};
