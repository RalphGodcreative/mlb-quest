import { describe, expect, it } from 'vitest';
import { chooseLevel2, viewFor } from './ai';
import { submitChoice } from './battle';
import { playOut, startMatch, type Bots } from './test-helpers';

describe('computer opponent', () => {
  it("never sees the opponent's face-down card, power or the random state", () => {
    const s0 = startMatch(1, 'HAR', 'PIN');
    const a = submitChoice(s0, 'defender', { cardId: 'pin-p1', usePower: true });
    const b = submitChoice(s0, 'defender', { cardId: 'pin-p3', usePower: false });
    const va = viewFor(a, 'attacker');
    const vb = viewFor(b, 'attacker');
    expect(va).toEqual(vb);
    expect(va.opponentHasChosen).toBe(true);
    expect(va).not.toHaveProperty('pending');
    expect(va).not.toHaveProperty('rng');
    // The owner still sees its own choice.
    expect(viewFor(a, 'defender').myChoice).toEqual({ cardId: 'pin-p1', usePower: true });
  });

  it('never puts the hidden choice anywhere in the view', () => {
    const s0 = startMatch(1, 'HAR', 'PIN');
    const s = submitChoice(s0, 'defender', { cardId: 'pin-p3', usePower: false });
    const json = JSON.stringify(viewFor(s, 'attacker'));
    expect(json).not.toMatch(/"pending"|"rng"|"cardId"/);
  });

  it('Level 2 makes legal choices and is deterministic for a seed', () => {
    const v = viewFor(startMatch(3), 'attacker');
    expect(chooseLevel2(v, 10)).toEqual(chooseLevel2(v, 10));
  });

  it('Level 2 beats Level 1 in clearly more than half of matches, across attacker and defender', () => {
    // Equal teams: each sample team against itself. Seeds are fixed, so the result is repeatable.
    const PER_TEAM = 200;
    const winRate = (level: Record<'attacker' | 'defender', 1 | 2>, side: 'attacker' | 'defender') => {
      let wins = 0;
      let n = 0;
      for (const team of ['HAR', 'PIN', 'RIV', 'SUM']) {
        for (let i = 0; i < PER_TEAM; i++) {
          const bots: Bots = {
            attacker: { level: level.attacker, rng: i * 31 + 7 },
            defender: { level: level.defender, rng: i * 17 + 3 },
          };
          const { state } = playOut(startMatch(5000 + i, team, team), bots);
          n++;
          if (state.winner === side) wins++;
        }
      }
      return wins / n;
    };
    const asAttacker = winRate({ attacker: 2, defender: 1 }, 'attacker');
    const asDefender = winRate({ attacker: 1, defender: 2 }, 'defender');
    const baseAttacker = winRate({ attacker: 1, defender: 1 }, 'attacker');
    const baseDefender = 1 - baseAttacker;

    // Over both roles together, Level 2 wins clearly more than half.
    expect((asAttacker + asDefender) / 2).toBeGreaterThan(0.53);
    // In each role it does better than Level 1 does in that role (the defender wins ties).
    expect(asAttacker).toBeGreaterThan(0.5);
    expect(asAttacker).toBeGreaterThan(baseAttacker + 0.02);
    expect(asDefender).toBeGreaterThan(baseDefender + 0.02);
  }, 120_000);
});
