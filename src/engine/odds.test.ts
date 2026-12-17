import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { battingSide, combineOdds, pickRates, rollOutcome } from './odds';
import { nextInt } from './rng';
import { player, SAMPLE } from './test-helpers';
import { OUTCOMES, type Batter, type Pitcher, type Rates } from './types';
import { duelOdds } from './battle';

const pct = (r: Record<string, number>): Rates => {
  const out = {} as Rates;
  for (const o of OUTCOMES) out[o] = r[o]! / 100;
  return out;
};
const total = (r: Rates) => OUTCOMES.reduce((a, o) => a + r[o], 0);

describe('odds', () => {
  it('matches the worked example (Slugger v Ace)', () => {
    const slugger = pct({ K: 24, BB: 14, HBP: 1, '1B': 12.5, '2B': 5, '3B': 0.3, HR: 7, GO: 15, FO: 21.2 });
    const ace = pct({ K: 32, BB: 5.5, HBP: 0.8, '1B': 12, '2B': 3.7, '3B': 0.3, HR: 2.2, GO: 23, FO: 20.5 });
    const odds = combineOdds({ batter: slugger, pitcher: ace, league: CONFIG.placeholderLeague });
    const expected = { K: 35.4, BB: 9.7, HBP: 0.8, '1B': 10.9, '2B': 4.2, '3B': 0.2, HR: 5.2, GO: 14.6, FO: 19.1 };
    for (const o of OUTCOMES) expect(Math.round(odds[o] * 1000) / 10).toBe(expected[o]);
  });

  it('always totals 100%, with every power and tired state', () => {
    const batters = SAMPLE.players.filter((p): p is Batter => p.kind === 'batter');
    const pitchers = SAMPLE.players.filter((p): p is Pitcher => p.kind === 'pitcher');
    const powers = [null, 'MOONSHOT', 'STRIKEOUT_PITCH', 'PINPOINT', 'IRON_ARM'] as const;
    for (const b of batters) {
      for (const p of pitchers) {
        for (const power of powers) {
          for (const energy of [0, 1]) {
            const isBat = power === 'MOONSHOT';
            const { odds } = duelOdds({
              league: SAMPLE.league,
              batter: b,
              pitcher: p,
              pitcherEnergy: energy,
              batterPower: isBat ? power : null,
              pitcherPower: isBat ? null : power,
            });
            expect(total(odds)).toBeCloseTo(1, 12);
            for (const o of OUTCOMES) expect(odds[o]).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });

  it('does not change when stars change', () => {
    const b = player<Batter>('har-b2');
    const p = player<Pitcher>('pin-p2');
    const before = combineOdds(pickRates(b, p, SAMPLE.league));
    const after = combineOdds(pickRates({ ...b, stars: 5 }, { ...p, stars: 1 }, SAMPLE.league));
    expect(after).toEqual(before);
  });

  it('picks rates by hand, with switch hitters batting opposite the pitcher', () => {
    const lefty = player<Batter>('har-b1'); // bats L
    const switcher = player<Batter>('har-b4'); // bats S
    const rhp = player<Pitcher>('pin-p2'); // throws R
    const lhp = player<Pitcher>('pin-p1'); // throws L
    expect(battingSide(switcher, rhp)).toBe('L');
    expect(battingSide(switcher, lhp)).toBe('R');
    const league = { ...SAMPLE.league, LvR: { ...SAMPLE.league.LvR, K: 0.5 } };
    const r = pickRates(lefty, rhp, league);
    expect(r.batter).toBe(lefty.vs.R.rates);
    expect(r.pitcher).toBe(rhp.vs.L.rates);
    expect(r.league.K).toBe(0.5);
  });

  it('applies the tired adjustment and before-roll powers to values before dividing', () => {
    const L = CONFIG.placeholderLeague;
    const rates = { batter: L, pitcher: L, league: L };
    const tired = combineOdds(rates, { tired: true });
    const raw = { ...L, K: L.K * 0.8, BB: L.BB * 1.25, HBP: L.HBP * 1.25, HR: L.HR * 1.25 };
    const sum = total(raw);
    for (const o of OUTCOMES) expect(tired[o]).toBeCloseTo(raw[o] / sum, 12);

    const moon = combineOdds(rates, { power: 'MOONSHOT' });
    expect(moon.HR).toBeCloseTo((L.HR * 3) / (1 + L.HR * 2), 12);
    const kp = combineOdds(rates, { power: 'STRIKEOUT_PITCH' });
    expect(kp.K).toBeCloseTo((L.K * 2) / (1 + L.K), 12);
  });

  it('statExaggeration widens distance from league average', () => {
    const L = CONFIG.placeholderLeague;
    const b = pct({ K: 15, BB: 10, HBP: 1, '1B': 15, '2B': 5, '3B': 0.5, HR: 5, GO: 24.5, FO: 24 });
    const one = combineOdds({ batter: b, pitcher: L, league: L }, { statExaggeration: 1 });
    const more = combineOdds({ batter: b, pitcher: L, league: L }, { statExaggeration: 1.5 });
    expect(more.HR).toBeGreaterThan(one.HR);
    expect(more.K).toBeLessThan(one.K);
  });

  it('rolls results in proportion to the odds', () => {
    const odds = CONFIG.placeholderLeague;
    const counts = Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Rates;
    let rng = 12345;
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const [o, next] = rollOutcome(odds, rng);
      counts[o]++;
      rng = next;
    }
    for (const o of OUTCOMES) expect(counts[o] / n).toBeCloseTo(odds[o], 2);
    // nextInt stays in range
    const [k] = nextInt(99, 3);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(k).toBeLessThan(3);
  });
});
