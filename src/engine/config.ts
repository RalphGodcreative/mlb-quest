// Every tunable number for the battle (BATTLE_SPEC sections 5-9), the campaign (CONQUEST_SPEC) and data checks.
import type { Outcome, Rates } from './types';

const PLACEHOLDER_RATES: Rates = {
  K: 0.22,
  BB: 0.08,
  HBP: 0.01,
  '1B': 0.14,
  '2B': 0.045,
  '3B': 0.005,
  HR: 0.03,
  GO: 0.24,
  FO: 0.23,
};

export const CONFIG = {
  match: {
    rounds: 2,
    halvesPerRound: 2,
    duelsPerHalf: 5,
    battersPerTeam: 5,
    pitchersPerTeam: 3,
  },

  /** Section 7. */
  points: { K: -1, BB: 1, HBP: 1, '1B': 2, '2B': 3, '3B': 4, HR: 5, GO: 0, FO: 0 } satisfies Record<Outcome, number>,
  rally: {
    bonus: 1,
    /** Results that start or continue a rally. */
    reachesBase: ['BB', 'HBP', '1B', '2B', '3B', 'HR'] as readonly Outcome[],
    /** Results that end a rally. Others (FO) leave it unchanged. */
    ends: ['GO', 'K'] as readonly Outcome[],
  },

  /** Section 6. Power applied to each player's rate / league rate. 1 = real stats. */
  statExaggeration: 1.0,
  /** Placeholder league rates, used for all four pairings until real data exists. */
  placeholderLeague: PLACEHOLDER_RATES,
  /** Steadying weights for small samples (used when building player data). */
  steadying: { overallWeight: 100, splitWeight: 200 },

  /** Section 5. Share of players per star rating, from 5 stars down to 1. */
  starShares: { 5: 0.05, 4: 0.15, 3: 0.3, 2: 0.3, 1: 0.2 },

  /** Section 8. Minimum batters faced per appearance for each energy level. */
  energyThresholds: [
    { minBattersFaced: 24, energy: 5 },
    { minBattersFaced: 20, energy: 4 },
    { minBattersFaced: 8, energy: 3 },
    { minBattersFaced: 0, energy: 2 },
  ],
  energyPerDuel: 1,
  tired: { K: 0.8, BB: 1.25, HBP: 1.25, HR: 1.25 } as Partial<Record<Outcome, number>>,

  /** Section 9. */
  powers: {
    moonshotHrMultiplier: 3,
    strikeoutPitchKMultiplier: 2,
    ironArmEnergy: 3,
  },

  /** Computer opponent. */
  ai: {
    /** Softmax temperature in points; higher = more random. */
    level2Temperature: 0.05,
    /** Level 2 uses its superpower when it adds more than this many expected points,
     *  or for any gain at that card's last chance in the match. */
    level2PowerGain: 0.4,
    /** Level 1 attaches its superpower with this chance when allowed. */
    level1PowerChance: 0.2,
  },

  /** Campaign (CONQUEST_SPEC). */
  campaign: {
    /** Section 3. Each city's team size. */
    cityBatters: 8,
    cityPitchers: 5,
    /** Section 4. */
    startCoins: 0,
    /** Section 6. */
    winCoins: 10,
    marginBonusPerPoint: 1,
    marginBonusMax: 10,
    lossCoins: 5,
    /** Section 7. Market price by stars. */
    prices: { 1: 5, 2: 10, 3: 20, 4: 35, 5: 60 },
    /** Section 10. */
    rosterMax: 26,
  },

  /**
   * Made-up test teams for the balance report (BATTLE_SPEC section 10).
   * Quality 1 = league average. A batter's rates are scaled by quality^exponent
   * for each result, then divided by the total; a pitcher uses 1 / quality.
   */
  simulation: {
    quality: { weak: 0.8, average: 1, good: 1.2, elite: 1.45 },
    exponents: { K: -1, BB: 1, HBP: 0, '1B': 0.5, '2B': 1, '3B': 1, HR: 1.5, GO: 0, FO: 0 } satisfies Record<Outcome, number>,
    /** Energy of the three pitchers on a test team: two regular starters and a reliever. */
    energies: [4, 4, 2],
    /** Same team, 3 energy short. */
    shortEnergies: [3, 2, 2],
    defaultMatches: 10_000,
    /** Campaign report: campaigns per run, and battles before a campaign counts as stuck. */
    defaultCampaigns: 20,
    campaignMaxBattles: 300,
  },

  /** Building real player data (TECH_SPEC section 5). */
  dataBuild: {
    /** DATA_SEASON. Change by hand after each season ends. */
    season: 2026,
    /** A saved players.json younger than this is used without fetching. */
    maxAgeDays: 30,
    /** Minimum sample for a card. */
    minBatterPA: 100,
    minPitcherBF: 100,
    /** A pitcher who started at least this share of his games is an SP. */
    starterShare: 0.5,
    apiBase: 'https://statsapi.mlb.com/api/v1',
    /** Player ids per handedness request. */
    peoplePerRequest: 150,
    pauseMs: 750,
    maxRetries: 3,
    retryDelayMs: 2000,
    timeoutMs: 60_000,
  },

  /** Player data checks (TECH_SPEC section 5). */
  data: {
    rateTolerance: 1e-6,
    minBattersPerTeam: 5,
    minPitchersPerTeam: 3,
    playerCount: {
      sample: { min: 16, max: 500 },
      mlb: { min: 300, max: 2000 },
    },
  },
} as const;

export type Config = typeof CONFIG;
