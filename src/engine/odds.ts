// Stats to odds (BATTLE_SPEC section 6).
import { CONFIG } from './config';
import { applyBeforeRoll } from './powers';
import { nextFloat, type RngState } from './rng';
import {
  OUTCOMES,
  type Batter,
  type Hand,
  type LeagueKey,
  type LeagueRates,
  type Outcome,
  type Pitcher,
  type PowerCode,
  type Rates,
} from './types';

/** The side the batter hits from. A switch hitter bats opposite the pitcher's hand. */
export function battingSide(batter: Batter, pitcher: Pitcher): Hand {
  if (batter.bats === 'S') return pitcher.throws === 'L' ? 'R' : 'L';
  return batter.bats;
}

export type DuelRates = { batter: Rates; pitcher: Rates; league: Rates };

/** Step 2: pick the right rates for this pairing. */
export function pickRates(batter: Batter, pitcher: Pitcher, league: LeagueRates): DuelRates {
  const side = battingSide(batter, pitcher);
  const key: LeagueKey = `${side}v${pitcher.throws}`;
  return {
    batter: batter.vs[pitcher.throws].rates,
    pitcher: pitcher.vs[side].rates,
    league: league[key],
  };
}

export type OddsOptions = {
  tired?: boolean;
  /** A before-roll superpower in effect (Moonshot, Strikeout Pitch). */
  power?: PowerCode | null;
  statExaggeration?: number;
};

function exaggerate(rate: number, league: number, power: number): number {
  if (power === 1 || league <= 0) return rate;
  return league * Math.pow(rate / league, power);
}

export function normalize(values: Rates): Rates {
  let total = 0;
  for (const o of OUTCOMES) total += values[o];
  if (!(total > 0)) throw new Error('ODDS_ZERO_TOTAL');
  const out = {} as Rates;
  for (const o of OUTCOMES) out[o] = values[o] / total;
  return out;
}

/** Step 3: combine batter, pitcher and league rates into final odds that total 1. */
export function combineOdds(rates: DuelRates, options: OddsOptions = {}): Rates {
  const power = options.statExaggeration ?? CONFIG.statExaggeration;
  let values = {} as Rates;
  for (const o of OUTCOMES) {
    const l = rates.league[o];
    if (l <= 0) {
      values[o] = 0;
      continue;
    }
    const b = exaggerate(rates.batter[o], l, power);
    const p = exaggerate(rates.pitcher[o], l, power);
    values[o] = (b * p) / l;
  }
  if (options.tired) {
    for (const [o, mult] of Object.entries(CONFIG.tired) as [Outcome, number][]) {
      values[o] *= mult;
    }
  }
  values = applyBeforeRoll(values, options.power ?? null);
  return normalize(values);
}

/** Pick one result from odds that total 1. */
export function rollOutcome(odds: Rates, rng: RngState): [Outcome, RngState] {
  const [r, next] = nextFloat(rng);
  let cumulative = 0;
  let last: Outcome = 'FO';
  for (const o of OUTCOMES) {
    if (odds[o] <= 0) continue;
    cumulative += odds[o];
    last = o;
    if (r < cumulative) return [o, next];
  }
  return [last, next]; // floating-point remainder
}
