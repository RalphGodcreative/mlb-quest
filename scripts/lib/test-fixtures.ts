// Made-up MLB API responses and player files for the step 3 tests.
import sample from '../../src/data/sample-players.json';
import { parsePlayerFile } from '../../src/data/validate';
import type { PlayerFile } from '../../src/engine/types';
import type { ApiRow, ApiStat, RawData } from './mlb-build';

/** A plausible stat line with `pa` plate appearances. `k` shifts quality. */
export function statLine(pa: number, k = 0.22, hr = 0.03): ApiStat {
  const so = Math.round(pa * k);
  const bb = Math.round(pa * 0.08);
  const hbp = Math.round(pa * 0.01);
  const homers = Math.round(pa * hr);
  const doubles = Math.round(pa * 0.045);
  const triples = Math.round(pa * 0.005);
  const hits = Math.round(pa * 0.14) + doubles + triples + homers;
  const outs = pa - so - bb - hbp - hits;
  const ab = pa - bb - hbp;
  return {
    plateAppearances: pa,
    battersFaced: pa,
    hits,
    doubles,
    triples,
    homeRuns: homers,
    baseOnBalls: bb,
    hitByPitch: hbp,
    strikeOuts: so,
    catchersInterference: 0,
    groundOuts: Math.round(outs * 0.5),
    airOuts: outs - Math.round(outs * 0.5),
    avg: (hits / ab).toFixed(3).replace(/^0/, ''),
    ops: (0.6 + hr * 5 - k / 2).toFixed(3),
    gamesPitched: 20,
    gamesStarted: 10,
  };
}

const row = (id: number, team: number, stat: ApiStat, code?: string, pos = 'RF'): ApiRow => ({
  player: { id, fullName: `Player ${id}` },
  team: { id: team },
  position: { abbreviation: pos },
  ...(code ? { split: { code } } : {}),
  stat,
});

/**
 * Two teams of 6 batters and 4 pitchers. Player 1006 is two-way (batter and
 * pitcher). Batter 1001 has no split against left-handers. Batter 1099 has too
 * few PA, and 1098 plays for a team that is not in MLB.
 */
export function rawFixture(): RawData {
  const teams = [
    { id: 1, abbreviation: 'AAA', name: 'Team A' },
    { id: 2, abbreviation: 'BBB', name: 'Team B' },
  ];
  const hitting: ApiRow[] = [];
  const pitching: ApiRow[] = [];
  const hittingSplits: ApiRow[] = [];
  const pitchingSplits: ApiRow[] = [];
  for (const t of [1, 2]) {
    for (let i = 1; i <= 6; i++) {
      const id = t * 1000 + i;
      const s = statLine(300 + i * 10, 0.15 + i * 0.03, 0.01 + i * 0.006);
      hitting.push(row(id, t, s));
      if (id !== 1001) hittingSplits.push(row(id, t, statLine(100, 0.25), 'vl'));
      hittingSplits.push(row(id, t, statLine(200 + i * 10, 0.2), 'vr'));
    }
    for (let i = 6; i <= 9; i++) {
      const id = t * 1000 + i;
      pitching.push(row(id, t, { ...statLine(150 + i * 20, 0.2 + i * 0.01), gamesPitched: 10, gamesStarted: i % 2 ? 10 : 0 }, undefined, 'P'));
      pitchingSplits.push(row(id, t, statLine(60 + i * 10, 0.24), 'vl'));
      pitchingSplits.push(row(id, t, statLine(90 + i * 10, 0.22), 'vr'));
    }
  }
  hitting.push(row(1099, 1, statLine(40)));
  hitting.push(row(1098, 77, statLine(400)));

  const ids = [...new Set([...hitting, ...pitching].map((r) => r.player.id))];
  const people = ids.map((id) => ({
    id,
    batSide: { code: id % 3 === 0 ? 'S' : id % 2 ? 'L' : 'R' },
    pitchHand: { code: id % 2 ? 'L' : 'R' },
  }));
  return { season: 2026, fetchedAt: '2026-12-01T00:00:00.000Z', teams, hitting, pitching, hittingSplits, pitchingSplits, people };
}

/** A valid "mlb" player file: the sample players copied until there are enough. */
export function mlbFile(season = 2026, fetchedAt = '2026-12-01T00:00:00.000Z'): PlayerFile {
  const base = parsePlayerFile(sample);
  const players = [];
  for (let copy = 0; copy < 10; copy++) {
    for (const p of base.players) players.push({ ...structuredClone(p), id: `${p.id}-${copy}`, team: `${p.team}${copy}` });
  }
  return { ...base, source: 'mlb', season, fetchedAt, players };
}

/** Routes fake API requests to the fixture's responses. */
export function fakeApi(raw: RawData) {
  const stats = (splits: ApiRow[]) => ({ stats: [{ splits }] });
  return (url: string): unknown => {
    if (url.includes('/teams?')) return { teams: raw.teams };
    if (url.includes('/people?')) {
      const ids = new URL(url).searchParams.get('personIds')!.split(',').map(Number);
      return { people: raw.people.filter((p) => ids.includes(p.id)) };
    }
    const split = url.includes('statSplits');
    if (url.includes('group=hitting')) return stats(split ? raw.hittingSplits : raw.hitting);
    if (url.includes('group=pitching')) return stats(split ? raw.pitchingSplits : raw.pitching);
    throw new Error(`unexpected url ${url}`);
  };
}
