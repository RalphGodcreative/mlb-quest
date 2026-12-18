import { describe, expect, it } from 'vitest';
import { BORDERS, CITIES, neighbors, REGION_IDS, REGION_TEAMS, regionOfTeam } from './map';

const MLB_TEAMS = [
  'ATH', 'ATL', 'AZ', 'BAL', 'BOS', 'CHC', 'CIN', 'CLE', 'COL', 'CWS', 'DET', 'HOU', 'KC', 'LAA', 'LAD',
  'MIA', 'MIL', 'MIN', 'NYM', 'NYY', 'PHI', 'PIT', 'SD', 'SEA', 'SF', 'STL', 'TB', 'TEX', 'TOR', 'WSH',
];

describe('campaign map', () => {
  it('has 20 cities, 4 in each of 5 regions', () => {
    expect(CITIES).toHaveLength(20);
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(20);
    for (const r of REGION_IDS) expect(CITIES.filter((c) => c.region === r)).toHaveLength(4);
  });

  it('puts every MLB team in exactly one region', () => {
    const all = REGION_IDS.flatMap((r) => REGION_TEAMS[r]);
    expect([...all].sort()).toEqual(MLB_TEAMS);
    for (const t of MLB_TEAMS) expect(regionOfTeam(t)).not.toBeNull();
    expect(regionOfTeam('XXX')).toBeNull();
  });

  it('has borders between known cities, each listed once', () => {
    const ids = new Set(CITIES.map((c) => c.id));
    const keys = BORDERS.map(([a, b]) => [a, b].sort().join('-'));
    expect(new Set(keys).size).toBe(BORDERS.length);
    for (const [a, b] of BORDERS) {
      expect(ids.has(a) && ids.has(b) && a !== b).toBe(true);
      expect(neighbors(a)).toContain(b);
      expect(neighbors(b)).toContain(a);
    }
  });

  it('lets every city reach every other', () => {
    const seen = new Set([CITIES[0]!.id]);
    const queue = [CITIES[0]!.id];
    while (queue.length) for (const n of neighbors(queue.shift()!)) if (!seen.has(n)) seen.add(n), queue.push(n);
    expect(seen.size).toBe(20);
  });

  it('matches the border table in the spec for a few cities', () => {
    expect(neighbors('DEN').sort()).toEqual(['DAL', 'KC', 'MIN', 'PHX', 'SEA', 'SF']);
    expect(neighbors('MIA')).toEqual(['ATL']);
    expect(neighbors('BOS')).toEqual(['NYC']);
  });
});
