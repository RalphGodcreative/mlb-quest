// Loading player data and picking lineups, shared by the terminal game and simulator.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePlayerFile } from '../../src/data/validate';
import type { Batter, Pitcher, PlayerFile, Team } from '../../src/engine/types';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../src/data');

/** The game's active data if the build made it, otherwise the sample players. */
export function loadPlayers(): PlayerFile {
  const active = join(DATA_DIR, 'active-players.json');
  const file = existsSync(active) ? active : join(DATA_DIR, 'sample-players.json');
  return parsePlayerFile(JSON.parse(readFileSync(file, 'utf8')));
}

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

/** Default lineup: the 5 batters and 3 pitchers with the most stars (file order breaks ties). */
export function defaultLineup(file: PlayerFile, team: string): Team {
  const { batters, pitchers } = teamPlayers(file, team);
  const byStars = <T extends { stars: number }>(list: T[]) =>
    list.map((p, i) => ({ p, i })).sort((a, b) => b.p.stars - a.p.stars || a.i - b.i).map((x) => x.p);
  return { batters: byStars(batters).slice(0, 5), pitchers: byStars(pitchers).slice(0, 3) };
}
