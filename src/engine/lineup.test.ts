import { describe, expect, it } from 'vitest';
import { byStars, defaultLineup, teamCodes, teamPlayers } from './lineup';
import { SAMPLE } from './test-helpers';

describe('lineups', () => {
  it('lists each team once, sorted', () => {
    expect(teamCodes(SAMPLE)).toEqual(['HAR', 'PIN', 'RIV', 'SUM']);
  });

  it('default lineup is 5 batters and 3 pitchers with the most stars', () => {
    for (const code of teamCodes(SAMPLE)) {
      const all = teamPlayers(SAMPLE, code);
      const team = defaultLineup(SAMPLE, code);
      expect(team.batters).toHaveLength(5);
      expect(team.pitchers).toHaveLength(3);
      const minPicked = Math.min(...team.batters.map((b) => b.stars));
      const left = all.batters.filter((b) => !team.batters.includes(b));
      for (const b of left) expect(b.stars).toBeLessThanOrEqual(minPicked);
      const minPitcher = Math.min(...team.pitchers.map((p) => p.stars));
      for (const p of all.pitchers.filter((x) => !team.pitchers.includes(x))) expect(p.stars).toBeLessThanOrEqual(minPitcher);
    }
  });

  it('file order breaks star ties', () => {
    const list = [
      { id: 'a', stars: 3 },
      { id: 'b', stars: 5 },
      { id: 'c', stars: 3 },
    ];
    expect(byStars(list).map((x) => x.id)).toEqual(['b', 'a', 'c']);
  });
});
