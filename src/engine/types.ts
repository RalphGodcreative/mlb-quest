// Shared engine types. Everything here is plain data that survives JSON.

export const OUTCOMES = ['K', 'BB', 'HBP', '1B', '2B', '3B', 'HR', 'GO', 'FO'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export type Rates = Record<Outcome, number>; // fractions that total 1

export type Hand = 'L' | 'R';
export type LeagueKey = 'LvL' | 'LvR' | 'RvL' | 'RvR'; // batter side v pitcher hand
export type LeagueRates = Record<LeagueKey, Rates>;

export type Split = { pa: number; avg: number | null; ops: number | null; rates: Rates };

export const BATTER_POWERS = ['MOONSHOT', 'NEVER_MISS', 'FREE_PASS', 'EXTRA_GEAR'] as const;
export const PITCHER_POWERS = ['STRIKEOUT_PITCH', 'PINPOINT', 'LOCKDOWN', 'IRON_ARM'] as const;
export type BatterPower = (typeof BATTER_POWERS)[number];
export type PitcherPower = (typeof PITCHER_POWERS)[number];
export type PowerCode = BatterPower | PitcherPower;

export type Stars = 1 | 2 | 3 | 4 | 5;

export type PlayerBase = {
  id: string;
  name: { en: string; zh?: string };
  team: string;
  stars: Stars;
  power?: PowerCode; // 5-star players only
  vs: { L: Split; R: Split };
};

export type Batter = PlayerBase & { kind: 'batter'; position: string; bats: 'L' | 'R' | 'S' };
export type Pitcher = PlayerBase & {
  kind: 'pitcher';
  role: 'SP' | 'RP';
  throws: Hand;
  energy: 2 | 3 | 4 | 5;
};
export type Player = Batter | Pitcher;

export type PlayerFile = {
  version: 1;
  source: 'sample' | 'mlb';
  season: number | null;
  fetchedAt: string | null;
  league: LeagueRates;
  players: Player[];
};

// ---- Match state ----

export type Side = 'attacker' | 'defender';
export type Team = { batters: Batter[]; pitchers: Pitcher[] };

export type Choice = { cardId: string; usePower: boolean };

export type DuelRecord = {
  duel: number; // 0-19
  round: number; // 0-1
  battingSide: Side;
  batterId: string;
  pitcherId: string;
  /** Superpower revealed at the flip for each side, or null. */
  powers: Record<Side, PowerCode | null>;
  /** True when both sides used a superpower and they cancelled. */
  cancelled: boolean;
  tired: boolean;
  odds: Rates;
  rolled: Outcome;
  result: Outcome; // after any after-roll superpower
  points: number; // including rally bonus
  rallyBonus: boolean;
};

export type GameState = {
  version: 1;
  /** Seeded generator state. */
  rng: number;
  league: LeagueRates;
  teams: Record<Side, Team>;
  scores: Record<Side, number>;
  /** Index of the next duel, 0-20. 20 means the match is over. */
  duel: number;
  rally: boolean;
  /** Remaining energy, by side then pitcher id. */
  energy: Record<Side, Record<string, number>>;
  /** Batters that have batted this round. */
  usedBatters: Record<Side, string[]>;
  powerSpent: Record<Side, boolean>;
  /** Face-down choices for the current duel. Hidden from the opponent. */
  pending: Record<Side, Choice | null>;
  log: DuelRecord[];
  winner: Side | null;
};
