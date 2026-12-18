// Teams and lineups from a player file. Shared by the screens, the terminal game and the simulator.
import { CONFIG } from './config';
import type { Batter, Pitcher, PlayerFile, Team } from './types';

export function teamCodes(file: PlayerFile): string[] {
  return [...new Set(file.players.map((p) => p.team))].sort();
}

export function teamPlayers(file: PlayerFile, team: string): { batters: Batter[]; pitchers: Pitcher[] } {
  const mine = file.players.filter((p) => p.team === team);
  return {
    batters: mine.filter((p): p is Batter => p.kind === 'batter'),
    pitchers: mine.filter((p): p is Pitcher => p.kind === 'pitcher'),
  };
}

/** Players sorted by most stars; file order breaks ties. */
export function byStars<T extends { stars: number }>(list: T[]): T[] {
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.stars - a.p.stars || a.i - b.i)
    .map((x) => x.p);
}

/** Default lineup: the 5 batters and 3 pitchers with the most stars (file order breaks ties). */
export function defaultLineup(file: PlayerFile, team: string): Team {
  const { batters, pitchers } = teamPlayers(file, team);
  return {
    batters: byStars(batters).slice(0, CONFIG.match.battersPerTeam),
    pitchers: byStars(pitchers).slice(0, CONFIG.match.pitchersPerTeam),
  };
}

/**
 * OPS from a player's saved rates against both hands, weighted by plate appearances
 * (CONQUEST_SPEC section 9). For a pitcher it is the OPS he allows.
 */
export function ratesOps(player: Batter | Pitcher): number {
  const { L, R } = player.vs;
  const total = L.pa + R.pa;
  const wL = total > 0 ? L.pa / total : 0.5;
  const r = (k: keyof typeof L.rates) => wL * L.rates[k] + (1 - wL) * R.rates[k];
  const hits = r('1B') + r('2B') + r('3B') + r('HR');
  const obp = hits + r('BB') + r('HBP');
  const atBats = 1 - r('BB') - r('HBP');
  const slg = atBats > 0 ? (r('1B') + 2 * r('2B') + 3 * r('3B') + 4 * r('HR')) / atBats : 0;
  return obp + slg;
}

/** Positive when `a` is better than `b`: stars first, then OPS (higher for batters, lower for pitchers). */
export function compareStrength(a: Batter | Pitcher, b: Batter | Pitcher): number {
  if (a.stars !== b.stars) return a.stars - b.stars;
  const diff = ratesOps(a) - ratesOps(b);
  return a.kind === 'batter' ? diff : -diff;
}
