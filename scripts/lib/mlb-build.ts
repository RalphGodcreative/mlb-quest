// Turns MLB Stats API responses into a PlayerFile (BATTLE_SPEC sections 5, 6, 8, 9).
// Pure: no network or file access, so it can be tested on saved responses.
import { CONFIG } from '../../src/engine/config';
import {
  OUTCOMES,
  type Batter,
  type BatterPower,
  type Hand,
  type LeagueKey,
  type LeagueRates,
  type Outcome,
  type Pitcher,
  type PitcherPower,
  type PlayerFile,
  type Rates,
  type Split,
  type Stars,
} from '../../src/engine/types';

// ---- The parts of the API responses we use ----

export type ApiStat = {
  plateAppearances?: number;
  battersFaced?: number;
  hits?: number;
  doubles?: number;
  triples?: number;
  homeRuns?: number;
  baseOnBalls?: number;
  hitByPitch?: number;
  strikeOuts?: number;
  catchersInterference?: number;
  groundOuts?: number;
  airOuts?: number;
  avg?: string;
  ops?: string;
  gamesPitched?: number;
  gamesStarted?: number;
};

export type ApiRow = {
  player: { id: number; fullName: string };
  team?: { id: number; name?: string };
  position?: { abbreviation?: string };
  split?: { code: string };
  stat: ApiStat;
};

export type ApiStatsResponse = { stats: { splits: ApiRow[] }[] };
export type ApiPerson = { id: number; batSide?: { code: string }; pitchHand?: { code: string } };
export type ApiTeam = { id: number; abbreviation: string; name: string };

export type RawData = {
  season: number;
  fetchedAt: string;
  teams: ApiTeam[];
  hitting: ApiRow[];
  pitching: ApiRow[];
  hittingSplits: ApiRow[];
  pitchingSplits: ApiRow[];
  people: ApiPerson[];
};

// ---- Counting the nine results ----

export type Counts = Rates; // counts of each result; they total the PA used

const zero = (): Counts => Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Counts;

/**
 * Counts each result for one stat line. Outs that are not strikeouts are divided
 * between GO and FO by the line's own groundout share (or `fallbackGoShare` when
 * it has none). Catcher's interference is left out of the plate appearances.
 */
export function countResults(stat: ApiStat, fallbackGoShare: number): { counts: Counts; pa: number } {
  const pa = (stat.plateAppearances ?? stat.battersFaced ?? 0) - (stat.catchersInterference ?? 0);
  const h = stat.hits ?? 0;
  const d = stat.doubles ?? 0;
  const t = stat.triples ?? 0;
  const hr = stat.homeRuns ?? 0;
  const c = zero();
  c.K = stat.strikeOuts ?? 0;
  c.BB = stat.baseOnBalls ?? 0;
  c.HBP = stat.hitByPitch ?? 0;
  c['1B'] = Math.max(0, h - d - t - hr);
  c['2B'] = d;
  c['3B'] = t;
  c.HR = hr;
  const reached = c.K + c.BB + c.HBP + c['1B'] + c['2B'] + c['3B'] + c.HR;
  const outs = Math.max(0, pa - reached);
  const go = stat.groundOuts ?? 0;
  const ao = stat.airOuts ?? 0;
  const share = go + ao > 0 ? go / (go + ao) : fallbackGoShare;
  c.GO = outs * share;
  c.FO = outs - c.GO;
  return { counts: c, pa: reached + outs };
}

function add(a: Counts, b: Counts): Counts {
  const out = zero();
  for (const o of OUTCOMES) out[o] = a[o] + b[o];
  return out;
}

function toRates(c: Counts): Rates {
  const total = OUTCOMES.reduce((s, o) => s + c[o], 0);
  const out = zero();
  for (const o of OUTCOMES) out[o] = total > 0 ? c[o] / total : 0;
  return out;
}

/** Steadying (BATTLE_SPEC section 6, step 1.3): (count + weight x prior) / (PA + weight). */
export function steady(counts: Counts, pa: number, prior: Rates, weight: number): Rates {
  const out = zero();
  for (const o of OUTCOMES) out[o] = (counts[o] + weight * prior[o]) / (pa + weight);
  return out;
}

// ---- League rates ----

/**
 * League rates for each pairing of batter side and pitcher hand, from the pitchers'
 * splits: a pitcher's `vl` split is every plate appearance against left-handed
 * batters, including switch hitters batting left.
 */
export function leagueRates(
  pitchingSplits: ApiRow[],
  throwsOf: (id: number) => Hand | undefined,
): { pairings: LeagueRates; overall: Rates; goShare: number } {
  const sums: Record<LeagueKey, Counts> = { LvL: zero(), LvR: zero(), RvL: zero(), RvR: zero() };
  let go = 0;
  let ao = 0;
  // First pass: league groundout share, used when a line has no GO/AO data.
  for (const row of pitchingSplits) {
    go += row.stat.groundOuts ?? 0;
    ao += row.stat.airOuts ?? 0;
  }
  const goShare = go + ao > 0 ? go / (go + ao) : 0.5;
  for (const row of pitchingSplits) {
    const hand = throwsOf(row.player.id);
    const side = row.split?.code === 'vl' ? 'L' : row.split?.code === 'vr' ? 'R' : undefined;
    if (!hand || !side) continue;
    const key: LeagueKey = `${side}v${hand}`;
    sums[key] = add(sums[key], countResults(row.stat, goShare).counts);
  }
  const all = Object.values(sums).reduce(add, zero());
  return {
    pairings: { LvL: toRates(sums.LvL), LvR: toRates(sums.LvR), RvL: toRates(sums.RvL), RvR: toRates(sums.RvR) },
    overall: toRates(all),
    goShare,
  };
}

// ---- Stars, energy, superpowers ----

const SHARES = CONFIG.starShares;

/** Stars by rank (index 0 = best) among n players: top 5% get 5 stars, and so on. */
export function starsForRank(index: number, n: number): Stars {
  const top5 = Math.round(n * SHARES[5]);
  const top4 = top5 + Math.round(n * SHARES[4]);
  const top3 = top4 + Math.round(n * SHARES[3]);
  const top2 = top3 + Math.round(n * SHARES[2]);
  if (index < top5) return 5;
  if (index < top4) return 4;
  if (index < top3) return 3;
  if (index < top2) return 2;
  return 1;
}

export function energyFor(battersFacedPerGame: number): Pitcher['energy'] {
  for (const t of CONFIG.energyThresholds) {
    if (battersFacedPerGame >= t.minBattersFaced) return t.energy as Pitcher['energy'];
  }
  return 2;
}

/** Share of the other values that `value` beats (1 = best). `higherIsBetter` sets the direction. */
export function percentile(value: number, all: number[], higherIsBetter: boolean): number {
  if (all.length <= 1) return 1;
  let beaten = 0;
  for (const v of all) if (higherIsBetter ? value > v : value < v) beaten++;
  return beaten / (all.length - 1);
}

type Standout<P> = { power: P; value: (x: Candidate) => number; higherIsBetter: boolean };

// In the order the spec lists them: ties go to the first.
const BATTER_STANDOUTS: Standout<BatterPower>[] = [
  { power: 'MOONSHOT', value: (x) => x.overall.HR, higherIsBetter: true },
  { power: 'NEVER_MISS', value: (x) => x.overall.K, higherIsBetter: false },
  { power: 'FREE_PASS', value: (x) => x.overall.BB, higherIsBetter: true },
  { power: 'EXTRA_GEAR', value: (x) => x.overall['2B'] + x.overall['3B'], higherIsBetter: true },
];
const PITCHER_STANDOUTS: Standout<PitcherPower>[] = [
  { power: 'STRIKEOUT_PITCH', value: (x) => x.overall.K, higherIsBetter: true },
  { power: 'PINPOINT', value: (x) => x.overall.BB, higherIsBetter: false },
  { power: 'LOCKDOWN', value: (x) => x.overall.HR, higherIsBetter: false },
  { power: 'IRON_ARM', value: (x) => x.bfPerGame, higherIsBetter: true },
];

export function pickPower<P>(player: Candidate, all: Candidate[], standouts: Standout<P>[]): P {
  let best = standouts[0]!;
  let bestPct = -1;
  for (const s of standouts) {
    const p = percentile(s.value(player), all.map(s.value), s.higherIsBetter);
    if (p > bestPct) {
      best = s;
      bestPct = p;
    }
  }
  return best.power;
}

// ---- Building players ----

type Candidate = {
  mlbId: number;
  name: string;
  team: string;
  /** OPS from the steadied overall rates, used to rank stars. */
  rankOps: number;
  overall: Rates;
  vs: { L: Split; R: Split };
  bfPerGame: number;
  hand: string;
  position: string;
  role: 'SP' | 'RP';
};

const parseRate = (s: string | undefined): number | null => {
  if (s === undefined) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

function round(r: Rates): Rates {
  // 6 decimals keeps the file small; the last result absorbs rounding so the total stays 1.
  const out = zero();
  let sum = 0;
  for (const o of OUTCOMES.slice(0, -1)) {
    out[o] = Math.round(r[o] * 1e6) / 1e6;
    sum += out[o];
  }
  const last = OUTCOMES[OUTCOMES.length - 1] as Outcome;
  out[last] = Math.round((1 - sum) * 1e6) / 1e6;
  return out;
}

function candidates(
  rows: ApiRow[],
  splits: ApiRow[],
  kind: 'batter' | 'pitcher',
  league: { overall: Rates; goShare: number },
  teamCode: Map<number, string>,
  person: Map<number, ApiPerson>,
  notes: string[],
): Candidate[] {
  const minSample = kind === 'batter' ? CONFIG.dataBuild.minBatterPA : CONFIG.dataBuild.minPitcherBF;
  const splitRows = new Map<string, ApiRow>();
  for (const s of splits) if (s.split) splitRows.set(`${s.player.id}:${s.split.code}`, s);

  const out: Candidate[] = [];
  for (const row of rows) {
    const total = countResults(row.stat, league.goShare);
    if (total.pa < minSample) continue;
    const team = row.team ? teamCode.get(row.team.id) : undefined;
    const p = person.get(row.player.id);
    const hand = kind === 'batter' ? p?.batSide?.code : p?.pitchHand?.code;
    if (!team || !hand) {
      notes.push(`Skipped ${kind} ${row.player.fullName} (${row.player.id}): ${team ? 'no hand' : 'no MLB team'}`);
      continue;
    }
    const overall = steady(total.counts, total.pa, league.overall, CONFIG.steadying.overallWeight);
    const split = (code: 'vl' | 'vr'): Split => {
      const s = splitRows.get(`${row.player.id}:${code}`);
      const c = s ? countResults(s.stat, league.goShare) : { counts: zero(), pa: 0 };
      return {
        pa: Math.round(c.pa),
        avg: s ? parseRate(s.stat.avg) : null,
        ops: s ? parseRate(s.stat.ops) : null,
        rates: round(steady(c.counts, c.pa, overall, CONFIG.steadying.splitWeight)),
      };
    };
    const games = row.stat.gamesPitched ?? 0;
    out.push({
      mlbId: row.player.id,
      name: row.player.fullName,
      team,
      rankOps: opsFromRates(overall),
      overall,
      vs: { L: split('vl'), R: split('vr') },
      bfPerGame: games > 0 ? (row.stat.battersFaced ?? 0) / games : 0,
      hand,
      position: row.position?.abbreviation ?? (kind === 'batter' ? 'DH' : 'P'),
      role: games > 0 && (row.stat.gamesStarted ?? 0) / games >= CONFIG.dataBuild.starterShare ? 'SP' : 'RP',
    });
  }
  return out;
}

/**
 * OPS implied by a set of rates: on-base share plus total bases per at-bat
 * (at-bats = everything except walks and hit-by-pitch). Steadied rates keep a
 * hot small sample from outranking a full season.
 */
export function opsFromRates(r: Rates): number {
  const obp = r.BB + r.HBP + r['1B'] + r['2B'] + r['3B'] + r.HR;
  const ab = 1 - r.BB - r.HBP;
  const slg = ab > 0 ? (r['1B'] + 2 * r['2B'] + 3 * r['3B'] + 4 * r.HR) / ab : 0;
  return obp + slg;
}

/** Rank by steadied OPS (batters: highest first; pitchers: lowest allowed first). Ties by id, for a stable order. */
function ranked(list: Candidate[], highFirst: boolean): Candidate[] {
  return [...list].sort((a, b) => (highFirst ? b.rankOps - a.rankOps : a.rankOps - b.rankOps) || a.mlbId - b.mlbId);
}

/** `notes` collects players left out for missing data. */
export function buildPlayerFile(raw: RawData, notes: string[] = []): PlayerFile {
  const teamCode = new Map(raw.teams.map((t) => [t.id, t.abbreviation]));
  const person = new Map(raw.people.map((p) => [p.id, p]));
  const throwsOf = (id: number) => {
    const c = person.get(id)?.pitchHand?.code;
    return c === 'L' || c === 'R' ? c : undefined;
  };
  const league = leagueRates(raw.pitchingSplits, throwsOf);

  const batterCands = ranked(candidates(raw.hitting, raw.hittingSplits, 'batter', league, teamCode, person, notes), true);
  const pitcherCands = ranked(candidates(raw.pitching, raw.pitchingSplits, 'pitcher', league, teamCode, person, notes), false);

  const batters: Batter[] = batterCands.map((c, i) => {
    const stars = starsForRank(i, batterCands.length);
    return {
      id: `b${c.mlbId}`,
      kind: 'batter',
      name: { en: c.name },
      team: c.team,
      position: c.position,
      bats: c.hand as Batter['bats'],
      stars,
      ...(stars === 5 ? { power: pickPower(c, batterCands, BATTER_STANDOUTS) } : {}),
      vs: c.vs,
    };
  });
  const pitchers: Pitcher[] = pitcherCands.map((c, i) => {
    const stars = starsForRank(i, pitcherCands.length);
    return {
      id: `p${c.mlbId}`,
      kind: 'pitcher',
      name: { en: c.name },
      team: c.team,
      role: c.role,
      throws: c.hand as Hand,
      energy: energyFor(c.bfPerGame),
      stars,
      ...(stars === 5 ? { power: pickPower(c, pitcherCands, PITCHER_STANDOUTS) } : {}),
      vs: c.vs,
    };
  });

  const r = (x: Rates) => round(x);
  return {
    version: 1,
    source: 'mlb',
    season: raw.season,
    fetchedAt: raw.fetchedAt,
    league: { LvL: r(league.pairings.LvL), LvR: r(league.pairings.LvR), RvL: r(league.pairings.RvL), RvR: r(league.pairings.RvR) },
    players: [...batters, ...pitchers],
  };
}
