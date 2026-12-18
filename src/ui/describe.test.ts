import { describe, expect, it } from 'vitest';
import type { DuelRecord, Outcome } from '../engine/types';
import { player, sampleTeam } from '../engine/test-helpers';
import { fmtRate, pct, powerStatus, rallyChange, roundScores, sideNames, signed } from './describe';

const rec = (duel: number, result: Outcome, extra: Partial<DuelRecord> = {}): DuelRecord =>
  ({ duel, round: duel < 10 ? 0 : 1, battingSide: 'attacker', result, rolled: result, points: 0, ...extra }) as DuelRecord;

describe('screen helpers', () => {
  it('formats stats like a baseball card', () => {
    expect(fmtRate(0.3124)).toBe('.312');
    expect(fmtRate(1.0456)).toBe('1.046');
    expect(fmtRate(null)).toBeNull();
    expect(pct(0.354)).toBe('35.4%');
    expect(signed(2)).toBe('+2');
    expect(signed(0)).toBe('0');
    expect(signed(-1)).toBe('\u22121');
  });

  it('describes what a result did to the rally', () => {
    expect(rallyChange(rec(0, '1B'), false).change).toBe('starts');
    expect(rallyChange(rec(1, 'HR'), true).change).toBe('goesOn');
    expect(rallyChange(rec(1, 'FO'), true).change).toBe('unchanged');
    expect(rallyChange(rec(1, 'GO'), true).change).toBe('ends');
    expect(rallyChange(rec(1, 'K'), false).change).toBe('unchanged');
  });

  it('says when the sides switch', () => {
    expect(rallyChange(rec(4, 'BB'), false).switchSides).toBe(true);
    expect(rallyChange(rec(3, 'BB'), false).switchSides).toBe(false);
    expect(rallyChange(rec(19, 'BB'), false).switchSides).toBe(true);
  });

  it('adds up each round for one side', () => {
    const log = [rec(0, 'HR', { points: 5 }), rec(5, 'BB', { points: 1, battingSide: 'defender' }), rec(10, 'K', { points: -1 })];
    expect(roundScores(log, 'attacker')).toEqual([5, -1]);
    expect(roundScores(log, 'defender')).toEqual([1, 0]);
  });

  it('reports superpower status', () => {
    const team = sampleTeam('HAR');
    expect(powerStatus(team, false)).toEqual({ kind: 'ready', powers: ['MOONSHOT', 'STRIKEOUT_PITCH'] });
    expect(powerStatus(team, true)).toEqual({ kind: 'spent' });
    const plain = { batters: [player('har-b2')], pitchers: [player('har-p2')] } as typeof team;
    expect(powerStatus(plain, false)).toEqual({ kind: 'none' });
  });

  it('names each side by team', () => {
    expect(sideNames({ you: 'defender', yourTeam: 'NYY', cpuTeam: 'BOS' })).toEqual({ attacker: 'BOS', defender: 'NYY' });
  });
});
