import { describe, expect, it } from 'vitest';
import { expectedPoints, viewFor } from './ai';
import { canUsePower, duelOdds, legalCards } from './battle';
import { previewDuel } from './preview';
import { OUTCOMES, type Batter, type Pitcher } from './types';
import { L1_BOTS, playOut, startMatch } from './test-helpers';

describe('odds preview', () => {
  it('has one row per card the opponent could play, matching the duel odds', () => {
    const s = startMatch(5);
    const batter = legalCards(s, 'attacker')[0] as Batter;
    const rows = previewDuel(s, 'attacker', batter);
    expect(rows.map((r) => r.opponent.id)).toEqual(legalCards(s, 'defender').map((c) => c.id));
    for (const row of rows) {
      const pitcher = row.opponent as Pitcher;
      const { odds } = duelOdds({
        league: s.league,
        batter,
        pitcher,
        pitcherEnergy: s.energy.defender[pitcher.id]!,
        batterPower: null,
        pitcherPower: null,
      });
      for (const o of OUTCOMES) expect(row.plain.odds[o]).toBeCloseTo(odds[o], 12);
      expect(row.plain.expected).toBeCloseTo(expectedPoints(odds, s.rally, null), 12);
    }
  });

  it('when pitching, rows are the opponent batters still to bat', () => {
    const { state } = playOut(startMatch(9), L1_BOTS(9), 7); // duel 7: defender bats
    const pitcher = legalCards(state, 'attacker')[0]!;
    const rows = previewDuel(state, 'attacker', pitcher);
    expect(rows.map((r) => r.opponent.id)).toEqual(legalCards(state, 'defender').map((c) => c.id));
    expect(rows.length).toBe(3);
  });

  it('adds a superpower line only when the power can be attached', () => {
    const s = startMatch(5);
    for (const card of legalCards(s, 'attacker')) {
      const rows = previewDuel(s, 'attacker', card);
      for (const r of rows) expect(r.withPower !== null).toBe(canUsePower(s, 'attacker', card));
    }
  });

  it('works on the limited view, without the hidden choice', () => {
    const s = startMatch(5);
    const view = viewFor(s, 'defender');
    const pitcher = legalCards(view, 'defender')[0]!;
    expect(previewDuel(view, 'defender', pitcher)).toHaveLength(5);
  });
});
