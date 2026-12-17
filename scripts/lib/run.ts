// Computer-vs-computer matches for the simulator.
import { chooseCard, viewFor, type AiLevel } from '../../src/engine/ai';
import { isOver, newMatch, submitChoice } from '../../src/engine/battle';
import type { GameState, LeagueRates, Side, Team } from '../../src/engine/types';

export function playAiMatch(
  seed: number,
  league: LeagueRates,
  attacker: Team,
  defender: Team,
  levels: Record<Side, AiLevel>,
): GameState {
  let state = newMatch({ seed, league, attacker, defender });
  // Each computer player has its own generator, seeded from the match seed.
  const rng: Record<Side, number> = { attacker: (seed * 2654435761) >>> 0, defender: (seed * 40503 + 977) >>> 0 };
  while (!isOver(state)) {
    for (const side of ['attacker', 'defender'] as const) {
      const d = chooseCard(levels[side], viewFor(state, side), rng[side]);
      rng[side] = d.rng;
      state = submitChoice(state, side, d.choice);
    }
  }
  return state;
}

export type Tally = { matches: number; attackerWins: number; ties: number; attackerPoints: number; defenderPoints: number };

export function runMatches(
  n: number,
  seed: number,
  league: LeagueRates,
  attacker: Team,
  defender: Team,
  levels: Record<Side, AiLevel>,
): Tally {
  const t: Tally = { matches: 0, attackerWins: 0, ties: 0, attackerPoints: 0, defenderPoints: 0 };
  for (let i = 0; i < n; i++) {
    const s = playAiMatch(seed + i, league, attacker, defender, levels);
    t.matches++;
    if (s.winner === 'attacker') t.attackerWins++;
    if (s.scores.attacker === s.scores.defender) t.ties++;
    t.attackerPoints += s.scores.attacker;
    t.defenderPoints += s.scores.defender;
  }
  return t;
}
