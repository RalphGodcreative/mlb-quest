import { describe, expect, it } from 'vitest';
import sample from '../src/data/sample-players.json';
import { parsePlayerFile } from '../src/data/validate';
import { scaledRates, testTeam } from './lib/synthetic';
import { parseArgs, simulate } from './simulate';
import { OUTCOMES } from '../src/engine/types';

describe('simulator', () => {
  it('prints every section of the balance report', () => {
    const lines: string[] = [];
    simulate({ n: 40, level: 1, seed: 1, file: parsePlayerFile(sample) }, (l) => lines.push(l));
    const text = lines.join('\n');
    for (const heading of ['1. Baseline', '2. Team strength', '3. Superpowers', '4. Energy', '5. Teams in the game data']) {
      expect(text).toContain(heading);
    }
    for (const power of ['Moonshot', 'Never Miss', 'Free Pass', 'Extra Gear', 'Strikeout Pitch', 'Pinpoint', 'Lockdown', 'Iron Arm']) {
      expect(text).toContain(power);
    }
    expect(text).toMatch(/Average score: attacker -?\d+\.\d\d/);
    expect(text).toMatch(/Done in/);
  });

  it('reads its options', () => {
    expect(parseArgs([])).toEqual({ n: 10_000, level: 1, seed: 1 });
    expect(parseArgs(['--n', '500', '--level', '2', '--seed', '9'])).toEqual({ n: 500, level: 2, seed: 9 });
    expect(() => parseArgs(['--level', '3'])).toThrow(/Usage/);
  });

  it('makes test teams whose rates total 1 and get better with quality', () => {
    for (const q of [0.8, 1, 1.45]) {
      expect(OUTCOMES.reduce((a, o) => a + scaledRates(q)[o], 0)).toBeCloseTo(1, 12);
    }
    expect(scaledRates(1.45).HR).toBeGreaterThan(scaledRates(1).HR);
    expect(scaledRates(1.45).K).toBeLessThan(scaledRates(1).K);
    const t = testTeam('good', { star: 'elite', power: 'IRON_ARM' });
    expect(t.pitchers[0]!.power).toBe('IRON_ARM');
    expect(t.batters[0]!.power).toBeUndefined();
    expect(t.pitchers.map((p) => p.energy)).toEqual([4, 4, 2]);
  });
});
