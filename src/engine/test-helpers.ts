// Helpers shared by the engine tests. Tests always use the sample players.
import sample from '../data/sample-players.json';
import { parsePlayerFile } from '../data/validate';
import { chooseCard, viewFor, type AiLevel } from './ai';
import { isOver, newMatch, submitChoice } from './battle';
import type { RngState } from './rng';
import type { Batter, GameState, Pitcher, PlayerFile, Side, Team } from './types';

export const SAMPLE: PlayerFile = parsePlayerFile(sample);

export function player<T extends Batter | Pitcher>(id: string): T {
  const p = SAMPLE.players.find((x) => x.id === id);
  if (!p) throw new Error(`no sample player ${id}`);
  return structuredClone(p) as T;
}

/** The first 5 batters and 3 pitchers of a sample team. */
export function sampleTeam(team: string): Team {
  const mine = SAMPLE.players.filter((p) => p.team === team);
  return {
    batters: mine.filter((p): p is Batter => p.kind === 'batter').slice(0, 5),
    pitchers: mine.filter((p): p is Pitcher => p.kind === 'pitcher').slice(0, 3),
  };
}

export function startMatch(seed: number, attacker = 'HAR', defender = 'PIN'): GameState {
  return newMatch({ seed, league: SAMPLE.league, attacker: sampleTeam(attacker), defender: sampleTeam(defender) });
}

export type Bots = Record<Side, { level: AiLevel; rng: RngState }>;

/** Let two computer opponents play until the match ends or `untilDuel` is reached. */
export function playOut(state: GameState, bots: Bots, untilDuel = 20): { state: GameState; bots: Bots } {
  let s = state;
  const b = structuredClone(bots);
  while (!isOver(s) && s.duel < untilDuel) {
    for (const side of ['attacker', 'defender'] as const) {
      const d = chooseCard(b[side].level, viewFor(s, side), b[side].rng);
      b[side].rng = d.rng;
      s = submitChoice(s, side, d.choice);
    }
  }
  return { state: s, bots: b };
}

export const L1_BOTS = (seed: number): Bots => ({
  attacker: { level: 1, rng: seed * 7 + 1 },
  defender: { level: 1, rng: seed * 13 + 2 },
});

/** Freezes an object and everything inside it, to prove the engine never changes its inputs. */
export function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

/**
 * A made-up file with the 30 MLB team codes, built from the sample players, for campaign tests.
 * Each team gets 13 batters and 15 pitchers with stars spread 1-5.
 */
export function campaignFile(teams: readonly string[]): PlayerFile {
  const batters = SAMPLE.players.filter((p): p is Batter => p.kind === 'batter');
  const pitchers = SAMPLE.players.filter((p): p is Pitcher => p.kind === 'pitcher');
  const starsFor = (i: number) => ([1, 2, 2, 3, 3, 3, 4, 5, 1, 2, 3, 4, 2, 3, 1] as const)[i % 15]!;
  const players: (Batter | Pitcher)[] = [];
  for (const team of teams) {
    for (let i = 0; i < 13; i++) {
      const b = structuredClone(batters[i % batters.length]!);
      players.push({ ...b, id: `${team}-b${i}`, team, stars: starsFor(i + team.length), power: undefined });
    }
    for (let i = 0; i < 15; i++) {
      const p = structuredClone(pitchers[i % pitchers.length]!);
      players.push({ ...p, id: `${team}-p${i}`, team, stars: starsFor(i + 3 * team.length), power: undefined });
    }
  }
  for (const p of players) if (p.power === undefined) delete p.power;
  return { ...SAMPLE, source: 'mlb', players };
}
