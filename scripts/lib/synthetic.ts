// Made-up test teams for the balance report: every player is a scaled copy of
// the league average, with no left/right splits (BATTLE_SPEC section 10).
import { CONFIG } from '../../src/engine/config';
import { normalize } from '../../src/engine/odds';
import { isBatterPower } from '../../src/engine/powers';
import {
  OUTCOMES,
  type Batter,
  type LeagueRates,
  type Pitcher,
  type PowerCode,
  type Rates,
  type Team,
} from '../../src/engine/types';

const SIM = CONFIG.simulation;
export const TEST_LEAGUE_RATES: Rates = CONFIG.placeholderLeague;
export const TEST_LEAGUE: LeagueRates = {
  LvL: TEST_LEAGUE_RATES,
  LvR: TEST_LEAGUE_RATES,
  RvL: TEST_LEAGUE_RATES,
  RvR: TEST_LEAGUE_RATES,
};

export type Tier = keyof typeof SIM.quality;

/** League rates scaled toward better (quality > 1) or worse results for the batter. */
export function scaledRates(quality: number): Rates {
  const out = {} as Rates;
  for (const o of OUTCOMES) out[o] = TEST_LEAGUE_RATES[o] * Math.pow(quality, SIM.exponents[o]);
  return normalize(out);
}

function split(rates: Rates) {
  return { pa: 500, avg: null, ops: null, rates };
}

export function testBatter(id: string, tier: Tier, power?: PowerCode): Batter {
  const rates = scaledRates(SIM.quality[tier]);
  return {
    id,
    kind: 'batter',
    name: { en: id },
    team: 'TEST',
    position: 'DH',
    bats: 'R',
    stars: power ? 5 : 3,
    ...(power ? { power } : {}),
    vs: { L: split(rates), R: split(rates) },
  };
}

export function testPitcher(id: string, tier: Tier, energy: number, power?: PowerCode): Pitcher {
  const rates = scaledRates(1 / SIM.quality[tier]);
  return {
    id,
    kind: 'pitcher',
    name: { en: id },
    team: 'TEST',
    role: energy >= 4 ? 'SP' : 'RP',
    throws: 'R',
    energy: energy as Pitcher['energy'],
    stars: power ? 5 : 3,
    ...(power ? { power } : {}),
    vs: { L: split(rates), R: split(rates) },
  };
}

export type TeamOptions = {
  /** Tier of the first batter and first pitcher (default: same as the team). */
  star?: Tier;
  /** Superpower given to the first batter or first pitcher, by its kind. */
  power?: PowerCode | null;
  energies?: readonly number[];
};

/** Five batters and three pitchers of one tier. */
export function testTeam(tier: Tier, options: TeamOptions = {}): Team {
  const energies = options.energies ?? SIM.energies;
  const star = options.star ?? tier;
  const power = options.power ?? null;
  const batterPower = power && isBatterPower(power) ? power : undefined;
  const pitcherPower = power && !batterPower ? power : undefined;
  return {
    batters: [0, 1, 2, 3, 4].map((i) => testBatter(`b${i + 1}`, i === 0 ? star : tier, i === 0 ? batterPower : undefined)),
    pitchers: [0, 1, 2].map((i) =>
      testPitcher(`p${i + 1}`, i === 0 ? star : tier, energies[i]!, i === 0 ? pitcherPower : undefined),
    ),
  };
}
