import { describe, expect, it } from 'vitest';
import { checkPlayerFile } from '../../src/data/validate';
import { CONFIG } from '../../src/engine/config';
import { OUTCOMES, type Rates } from '../../src/engine/types';
import {
  buildPlayerFile,
  countResults,
  energyFor,
  leagueRates,
  opsFromRates,
  percentile,
  pickPower,
  starsForRank,
  steady,
} from './mlb-build';
import { rawFixture, statLine } from './test-fixtures';

const total = (r: Rates) => OUTCOMES.reduce((a, o) => a + r[o], 0);

describe('counting results', () => {
  it('puts every plate appearance in one of the nine results', () => {
    const { counts, pa } = countResults(
      {
        plateAppearances: 100,
        hits: 25,
        doubles: 5,
        triples: 1,
        homeRuns: 4,
        baseOnBalls: 10,
        hitByPitch: 1,
        strikeOuts: 20,
        catchersInterference: 1,
        groundOuts: 24,
        airOuts: 16,
      },
      0.5,
    );
    expect(pa).toBe(99); // catcher's interference left out
    expect(counts).toEqual({ K: 20, BB: 10, HBP: 1, '1B': 15, '2B': 5, '3B': 1, HR: 4, GO: 43 * 0.6, FO: 43 * 0.4 });
    expect(total(counts)).toBeCloseTo(99, 10);
  });

  it('uses the league groundout share when a line has no GO/AO data', () => {
    const { counts } = countResults({ battersFaced: 10, strikeOuts: 2, hits: 0 }, 0.45);
    expect(counts.GO).toBeCloseTo(8 * 0.45, 12);
    expect(counts.FO).toBeCloseTo(8 * 0.55, 12);
  });

  it('steadies small samples toward the prior', () => {
    const prior = CONFIG.placeholderLeague;
    const { counts, pa } = countResults({ plateAppearances: 99, hits: 0, strikeOuts: 20, baseOnBalls: 0 }, 0.5);
    const r = steady(counts, pa, prior, 100);
    expect(r.K).toBeCloseTo((20 + 100 * 0.22) / 199, 12);
    expect(total(r)).toBeCloseTo(1, 12);
    // No plate appearances: exactly the prior.
    const empty = steady(Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Rates, 0, prior, 200);
    for (const o of OUTCOMES) expect(empty[o]).toBeCloseTo(prior[o], 12);
  });
});

describe('league rates', () => {
  it('sorts pitcher splits into batter side v pitcher hand', () => {
    const raw = rawFixture();
    const league = leagueRates(raw.pitchingSplits, (id) => (id % 2 ? 'L' : 'R'));
    for (const k of ['LvL', 'LvR', 'RvL', 'RvR'] as const) expect(total(league.pairings[k])).toBeCloseTo(1, 12);
    // vl rows (K 24%) feed L-batter keys; vr rows (K 22%) feed R-batter keys.
    expect(league.pairings.LvL.K).toBeGreaterThan(league.pairings.RvL.K);
    expect(league.pairings.LvR.K).toBeGreaterThan(league.pairings.RvR.K);
  });
});

describe('stars, energy and superpowers', () => {
  it('gives stars by rank: top 5%, next 15%, 30%, 30%, bottom 20%', () => {
    const counts = [5, 4, 3, 2, 1].map((s) => Array.from({ length: 100 }, (_, i) => starsForRank(i, 100)).filter((x) => x === s).length);
    expect(counts).toEqual([5, 15, 30, 30, 20]);
  });

  it('ranks stars by OPS from steadied rates, so a hot small sample does not outrank a full season', () => {
    const L = CONFIG.placeholderLeague;
    // OPS from rates: OBP + total bases per at-bat.
    const r = { ...L };
    const obp = L.BB + L.HBP + L['1B'] + L['2B'] + L['3B'] + L.HR;
    const slg = (L['1B'] + 2 * L['2B'] + 3 * L['3B'] + 4 * L.HR) / (1 - L.BB - L.HBP);
    expect(opsFromRates(r)).toBeCloseTo(obp + slg, 12);

    const raw = rawFixture();
    // Player 1002: a 100-PA hot streak (real OPS 1.500). Player 1006: a strong full season.
    const hot = raw.hitting.find((x) => x.player.id === 1002)!;
    hot.stat = { ...statLine(100, 0.15, 0.08), ops: '1.500' };
    raw.hitting.find((x) => x.player.id === 1006)!.stat = { ...statLine(600, 0.15, 0.07), ops: '.950' };
    const file = buildPlayerFile(raw);
    const rank = (id: string) => file.players.filter((p) => p.kind === 'batter').findIndex((p) => p.id === id);
    expect(rank('b1006')).toBeLessThan(rank('b1002'));
  });

  it('sets energy from batters faced per appearance', () => {
    expect([7.9, 8, 19.9, 20, 23.9, 24, 30].map(energyFor)).toEqual([2, 3, 3, 4, 4, 5, 5]);
  });

  it('picks the stat a player ranks highest in, ties going to the first listed', () => {
    expect(percentile(5, [1, 2, 3, 5], true)).toBe(1);
    expect(percentile(1, [1, 2, 3, 5], false)).toBe(1);
    const mk = (hr: number, k: number) => ({ overall: { HR: hr, K: k } }) as never;
    const all = [mk(0.01, 0.3), mk(0.02, 0.2), mk(0.05, 0.1)];
    const standouts = [
      { power: 'HR', value: (x: { overall: Rates }) => x.overall.HR, higherIsBetter: true },
      { power: 'LOWK', value: (x: { overall: Rates }) => x.overall.K, higherIsBetter: false },
    ];
    expect(pickPower(all[2]!, all, standouts as never)).toBe('HR'); // best at both: first listed wins
    expect(pickPower(mk(0.015, 0.05), [...all, mk(0.015, 0.05)], standouts as never)).toBe('LOWK');
  });
});

describe('building the player file', () => {
  const notes: string[] = [];
  const file = buildPlayerFile(rawFixture(), notes);
  const ids = file.players.map((p) => p.id);

  it('uses MLB team codes and keeps only players with enough PA and a team', () => {
    expect(new Set(file.players.map((p) => p.team))).toEqual(new Set(['AAA', 'BBB']));
    expect(ids).not.toContain('b1099'); // 40 PA
    expect(ids).not.toContain('b1098'); // not an MLB team
    expect(notes.join()).toMatch(/1098.*no MLB team/);
  });

  it('gives a two-way player two cards with different ids', () => {
    expect(ids).toContain('b1006');
    expect(ids).toContain('p1006');
  });

  it('fills a missing split with his overall rates and blank AVG/OPS', () => {
    const p = file.players.find((x) => x.id === 'b1001')!;
    expect(p.vs.L.avg).toBeNull();
    expect(p.vs.L.pa).toBe(0);
    expect(p.vs.R.avg).not.toBeNull();
  });

  it('passes every data check except the player count, which needs a full league', () => {
    expect(checkPlayerFile(file)).toEqual([expect.stringMatching(/player count/)]);
    for (const p of file.players) for (const s of [p.vs.L, p.vs.R]) expect(total(s.rates)).toBeCloseTo(1, 9);
  });

  it('gives superpowers only to 5-star players, of the right kind', () => {
    for (const p of file.players) {
      if (p.power) expect(p.stars).toBe(5);
      if (p.stars === 5) expect(p.power).toBeDefined();
    }
    expect(file.players.filter((p) => p.stars === 5).length).toBeGreaterThan(0);
  });

  it('marks starters and relievers', () => {
    const roles = file.players.filter((p) => p.kind === 'pitcher').map((p) => (p as { role: string }).role);
    expect(new Set(roles)).toEqual(new Set(['SP', 'RP']));
  });
});
