import { describe, expect, it } from 'vitest';
import {
  battingSideOf,
  decideWinner,
  duelOdds,
  EngineError,
  legalCards,
  scoreResult,
  submitChoice,
  TOTAL_DUELS,
} from './battle';
import { applyAfterRoll } from './powers';
import { L1_BOTS, playOut, player, SAMPLE, startMatch } from './test-helpers';
import type { Batter, GameState, Outcome, Pitcher, Side } from './types';

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

/** Play one duel with fixed cards. */
function duel(s: GameState, bat: string, pitch: string, batPower = false, pitchPower = false): GameState {
  const batSide = battingSideOf(s.duel);
  const pitchSide: Side = batSide === 'attacker' ? 'defender' : 'attacker';
  s = submitChoice(s, batSide, { cardId: bat, usePower: batPower });
  return submitChoice(s, pitchSide, { cardId: pitch, usePower: pitchPower });
}

describe('scoring and rallies', () => {
  it('matches the worked example: 1B, HR, FO, BB, K = 9 points', () => {
    let rally = false;
    let total = 0;
    for (const r of ['1B', 'HR', 'FO', 'BB', 'K'] as Outcome[]) {
      const s = scoreResult(rally, r);
      total += s.points;
      rally = s.rally;
    }
    expect(total).toBe(9);
  });

  it('starts rallies without a bonus, ends them on GO and K, keeps them on FO', () => {
    expect(scoreResult(false, '2B')).toEqual({ points: 3, rally: true, bonus: false });
    expect(scoreResult(true, '2B')).toEqual({ points: 4, rally: true, bonus: true });
    expect(scoreResult(true, 'FO')).toEqual({ points: 0, rally: true, bonus: false });
    expect(scoreResult(true, 'GO')).toEqual({ points: 0, rally: false, bonus: false });
    expect(scoreResult(true, 'K')).toEqual({ points: -1, rally: false, bonus: false });
    expect(scoreResult(false, 'HBP')).toEqual({ points: 1, rally: true, bonus: false });
  });

  it('ends the rally when the sides switch', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let s = startMatch(seed);
      let bots = L1_BOTS(seed);
      while (s.duel < TOTAL_DUELS) {
        ({ state: s, bots } = playOut(s, bots, s.duel + 1));
        if (s.duel % 5 === 0) expect(s.rally).toBe(false);
      }
      for (const r of s.log) if (r.duel % 5 === 0) expect(r.rallyBonus).toBe(false);
    }
  });
});

describe('match structure', () => {
  it('has 2 rounds of 4 halves of 5 duels, attacker batting first', () => {
    const { state } = playOut(startMatch(1), L1_BOTS(1));
    expect(state.log).toHaveLength(20);
    const sides = state.log.map((r) => r.battingSide[0]).join('');
    expect(sides).toBe('aaaaaddddd'.repeat(2));
    expect(state.log.map((r) => r.round)).toEqual([...Array(10).fill(0), ...Array(10).fill(1)]);
  });

  it('bats each batter exactly once per round', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { state } = playOut(startMatch(seed), L1_BOTS(seed));
      for (const round of [0, 1]) {
        for (const side of ['attacker', 'defender'] as const) {
          const ids = state.log.filter((r) => r.round === round && r.battingSide === side).map((r) => r.batterId);
          expect(new Set(ids).size).toBe(5);
          expect([...ids].sort()).toEqual(state.teams[side].batters.map((b) => b.id).sort());
        }
      }
    }
  });

  it('refuses a batter who already batted this round, and an unknown card', () => {
    let s = duel(startMatch(1), 'har-b1', 'pin-p1');
    expect(() => submitChoice(s, 'attacker', { cardId: 'har-b1', usePower: false })).toThrow(EngineError);
    expect(() => submitChoice(s, 'attacker', { cardId: 'har-p1', usePower: false })).toThrow('ILLEGAL_CARD');
    s = submitChoice(s, 'attacker', { cardId: 'har-b2', usePower: false });
    expect(() => submitChoice(s, 'attacker', { cardId: 'har-b3', usePower: false })).toThrow('ALREADY_CHOSEN');
  });

  it('lets any pitcher pitch any duel, several in a row', () => {
    let s = startMatch(3);
    const batters = ['har-b1', 'har-b2', 'har-b3', 'har-b4', 'har-b5'];
    for (const b of batters) s = duel(s, b, 'pin-p3');
    expect(s.log.every((r) => r.pitcherId === 'pin-p3')).toBe(true);
  });

  it('gives ties to the defender', () => {
    expect(decideWinner({ attacker: 4, defender: 4 })).toBe('defender');
    expect(decideWinner({ attacker: -2, defender: -2 })).toBe('defender');
    expect(decideWinner({ attacker: 5, defender: 4 })).toBe('attacker');
    expect(decideWinner({ attacker: 3, defender: 4 })).toBe('defender');
    let ties = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const { state } = playOut(startMatch(seed), L1_BOTS(seed));
      expect(state.winner).toBe(decideWinner(state.scores));
      if (state.scores.attacker === state.scores.defender) {
        ties++;
        expect(state.winner).toBe('defender');
      }
    }
    expect(ties).toBeGreaterThan(0);
  });

  it('refuses moves after the match is over', () => {
    const { state } = playOut(startMatch(2), L1_BOTS(2));
    expect(state.winner).not.toBeNull();
    expect(legalCards(state, 'attacker')).toEqual([]);
    expect(() => submitChoice(state, 'attacker', { cardId: 'har-b1', usePower: false })).toThrow('MATCH_OVER');
  });

  it('never changes its input', () => {
    let s = deepFreeze(startMatch(9));
    let bots = L1_BOTS(9);
    while (s.duel < TOTAL_DUELS) {
      const r = playOut(s, bots, s.duel + 1);
      s = deepFreeze(r.state);
      bots = r.bots;
    }
    expect(s.winner).not.toBeNull();
  });
});

describe('replays', () => {
  it('gives the same match for the same seed and choices', () => {
    const a = playOut(startMatch(42), L1_BOTS(42)).state;
    const b = playOut(startMatch(42), L1_BOTS(42)).state;
    expect(b).toEqual(a);
    const c = playOut(startMatch(43), L1_BOTS(42)).state;
    expect(c.log.map((r) => r.rolled)).not.toEqual(a.log.map((r) => r.rolled));
  });

  it('survives a JSON round trip mid-match', () => {
    for (const level of [1, 2] as const) {
      const bots = { attacker: { level, rng: 5 }, defender: { level, rng: 6 } };
      const mid = playOut(startMatch(77, 'RIV', 'SUM'), bots, 7);
      const copy = JSON.parse(JSON.stringify(mid.state)) as GameState;
      expect(copy).toEqual(mid.state);
      const a = playOut(mid.state, mid.bots).state;
      const b = playOut(copy, mid.bots).state;
      expect(b).toEqual(a);
      expect(a.winner).not.toBeNull();
    }
  });
});

describe('energy', () => {
  it('spends 1 per duel, never below 0, carries over, and tires at 0', () => {
    let s = startMatch(1, 'HAR', 'PIN'); // pin-p3 has 2 energy
    s = duel(s, 'har-b1', 'pin-p3');
    expect(s.energy.defender['pin-p3']).toBe(1);
    s = duel(s, 'har-b2', 'pin-p3');
    expect(s.energy.defender['pin-p3']).toBe(0);
    expect(s.log[1]!.tired).toBe(false);
    s = duel(s, 'har-b3', 'pin-p3');
    expect(s.energy.defender['pin-p3']).toBe(0);
    expect(s.log[2]!.tired).toBe(true);

    const fresh = duelOdds({
      league: SAMPLE.league,
      batter: player<Batter>('har-b3'),
      pitcher: player<Pitcher>('pin-p3'),
      pitcherEnergy: 0,
      batterPower: null,
      pitcherPower: null,
    });
    expect(s.log[2]!.odds).toEqual(fresh.odds);
    expect(fresh.tired).toBe(true);

    // Energy carries into round 2.
    s = duel(s, 'har-b4', 'pin-p1');
    s = duel(s, 'har-b5', 'pin-p1');
    for (const b of ['pin-b1', 'pin-b2', 'pin-b3', 'pin-b4', 'pin-b5']) s = duel(s, b, 'har-p2');
    expect(s.duel).toBe(10);
    expect(s.energy.defender['pin-p3']).toBe(0);
    expect(s.energy.defender['pin-p1']).toBe(2);
  });
});

describe('superpowers', () => {
  it('cancels two powers in one duel, and spends both', () => {
    const s0 = startMatch(5, 'HAR', 'PIN');
    const s = duel(s0, 'har-b1', 'pin-p1', true, true); // Moonshot v Pinpoint
    const r = s.log[0]!;
    expect(r.cancelled).toBe(true);
    expect(r.powers).toEqual({ attacker: 'MOONSHOT', defender: 'PINPOINT' });
    expect(s.powerSpent).toEqual({ attacker: true, defender: true });
    const plain = duel(s0, 'har-b1', 'pin-p1').log[0]!;
    expect(r.odds).toEqual(plain.odds);
    expect(r.result).toBe(r.rolled);
    // Neither side may use a power again.
    expect(() => submitChoice(s, 'attacker', { cardId: 'har-b2', usePower: true })).toThrow('POWER_NOT_ALLOWED');
  });

  it('allows a power only with its own 5-star card, once per match', () => {
    const s0 = startMatch(5, 'HAR', 'PIN');
    expect(() => submitChoice(s0, 'attacker', { cardId: 'har-b2', usePower: true })).toThrow('POWER_NOT_ALLOWED');
    const s1 = duel(s0, 'har-b1', 'pin-p2', true);
    expect(s1.log[0]!.powers.attacker).toBe('MOONSHOT');
    expect(s1.powerSpent).toEqual({ attacker: true, defender: false });
    // The attacker's 5-star pitcher cannot use a power after the batter spent it.
    let s = s1;
    for (const b of ['har-b2', 'har-b3', 'har-b4', 'har-b5']) s = duel(s, b, 'pin-p2');
    expect(() => submitChoice(s, 'defender', { cardId: 'pin-b2', usePower: false })).not.toThrow();
    expect(() => submitChoice(s, 'attacker', { cardId: 'har-p1', usePower: true })).toThrow('POWER_NOT_ALLOWED');
  });

  it('applies Moonshot and Strikeout Pitch before the roll, and shows them in the odds', () => {
    const s0 = startMatch(5, 'HAR', 'PIN');
    const plain = duel(s0, 'har-b1', 'pin-p2').log[0]!.odds;
    const moon = duel(s0, 'har-b1', 'pin-p2', true).log[0]!.odds;
    expect(moon.HR).toBeGreaterThan(plain.HR * 2.5);
    const t0 = startMatch(5, 'PIN', 'HAR');
    const plainK = duel(t0, 'pin-b2', 'har-p1').log[0]!.odds;
    const kp = duel(t0, 'pin-b2', 'har-p1', false, true).log[0]!.odds;
    // K value doubles before dividing by the total: new K share = 2K / (1 + K).
    expect(kp.K).toBeCloseTo((2 * plainK.K) / (1 + plainK.K), 12);
  });

  it('Pinpoint makes the batter use league-average rates', () => {
    const s0 = startMatch(5, 'HAR', 'PIN');
    const r = duel(s0, 'har-b1', 'pin-p1', false, true).log[0]!;
    const b = player<Batter>('har-b1');
    const p = player<Pitcher>('pin-p1');
    const asLeague = duelOdds({
      league: SAMPLE.league,
      batter: { ...b, vs: { L: { ...b.vs.L, rates: SAMPLE.league.LvL }, R: { ...b.vs.R, rates: SAMPLE.league.LvL } } },
      pitcher: p,
      pitcherEnergy: 4,
      batterPower: null,
      pitcherPower: null,
    });
    expect(r.odds).toEqual(asLeague.odds);
  });

  it('Iron Arm regains 3 energy up to the starting energy, before the odds', () => {
    let s = startMatch(5, 'HAR', 'SUM'); // sum-p1 starts with 5
    for (const b of ['har-b1', 'har-b2', 'har-b3', 'har-b4', 'har-b5']) s = duel(s, b, 'sum-p1');
    expect(s.energy.defender['sum-p1']).toBe(0);
    for (const b of ['sum-b1', 'sum-b2', 'sum-b3', 'sum-b4', 'sum-b5']) s = duel(s, b, 'har-p2');
    s = duel(s, 'har-b1', 'sum-p1', false, true);
    const r = s.log[10]!;
    expect(r.powers.defender).toBe('IRON_ARM');
    expect(r.tired).toBe(false);
    expect(s.energy.defender['sum-p1']).toBe(2);

    // Capped at starting energy.
    let t = startMatch(5, 'HAR', 'SUM');
    t = duel(t, 'har-b1', 'sum-p1', false, true);
    expect(t.energy.defender['sum-p1']).toBe(4);
  });

  it('changes results after the roll', () => {
    const cases: [Parameters<typeof applyAfterRoll>[1], Outcome, Outcome][] = [
      ['NEVER_MISS', 'K', '1B'],
      ['NEVER_MISS', 'GO', 'GO'],
      ['FREE_PASS', 'GO', 'BB'],
      ['FREE_PASS', 'FO', 'BB'],
      ['FREE_PASS', 'K', 'K'],
      ['EXTRA_GEAR', '1B', '2B'],
      ['EXTRA_GEAR', '2B', '3B'],
      ['EXTRA_GEAR', 'HR', 'HR'],
      ['LOCKDOWN', '2B', '1B'],
      ['LOCKDOWN', '3B', '1B'],
      ['LOCKDOWN', 'HR', '1B'],
      ['LOCKDOWN', 'BB', 'BB'],
      [null, 'HR', 'HR'],
    ];
    for (const [power, from, to] of cases) expect(applyAfterRoll(from, power)).toBe(to);
  });

  it('scores the final result after an after-roll power', () => {
    // Find a seed where Free Pass turns an out into a walk.
    for (let seed = 1; seed < 200; seed++) {
      const s = duel(startMatch(seed, 'RIV', 'HAR'), 'riv-b1', 'har-p2', true);
      const r = s.log[0]!;
      if (r.rolled === 'GO' || r.rolled === 'FO') {
        expect(r.result).toBe('BB');
        expect(r.points).toBe(1);
        expect(s.rally).toBe(true);
        return;
      }
    }
    throw new Error('no out rolled');
  });
});
