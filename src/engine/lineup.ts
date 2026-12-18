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
