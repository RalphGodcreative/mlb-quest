// Match flow, scoring, rallies and energy (BATTLE_SPEC sections 3, 4, 7, 8, 9).
// Every action takes a state and returns a new one; inputs are never changed.
import { CONFIG } from './config';
import { combineOdds, pickRates, rollOutcome } from './odds';
import { applyAfterRoll, isBatterPower, isPitcherPower, POWER_TIMING } from './powers';
import { seedRng } from './rng';
import type {
  Batter,
  Choice,
  DuelRecord,
  GameState,
  LeagueRates,
  Outcome,
  Pitcher,
  PowerCode,
  Rates,
  Side,
  Team,
} from './types';

export class EngineError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'EngineError';
  }
}

const M = CONFIG.match;
export const DUELS_PER_ROUND = M.halvesPerRound * M.duelsPerHalf;
export const TOTAL_DUELS = M.rounds * DUELS_PER_ROUND;

export function otherSide(side: Side): Side {
  return side === 'attacker' ? 'defender' : 'attacker';
}

/** Round (0-based) of a duel index. */
export function roundOf(duel: number): number {
  return Math.floor(duel / DUELS_PER_ROUND);
}

/** The attacker bats in the first half of each round. */
export function battingSideOf(duel: number): Side {
  const half = Math.floor((duel % DUELS_PER_ROUND) / M.duelsPerHalf);
  return half === 0 ? 'attacker' : 'defender';
}

export function isOver(state: GameState): boolean {
  return state.duel >= TOTAL_DUELS;
}

/** Higher score wins. The defender wins ties. */
export function decideWinner(scores: Record<Side, number>): Side {
  return scores.attacker > scores.defender ? 'attacker' : 'defender';
}

/** Points and the new rally flag for one result. */
export function scoreResult(rally: boolean, result: Outcome): { points: number; rally: boolean; bonus: boolean } {
  const reaches = CONFIG.rally.reachesBase.includes(result);
  const bonus = reaches && rally;
  const points = CONFIG.points[result] + (bonus ? CONFIG.rally.bonus : 0);
  let nextRally = rally;
  if (reaches) nextRally = true;
  else if (CONFIG.rally.ends.includes(result)) nextRally = false;
  return { points, rally: nextRally, bonus };
}

// ---- Setup ----

function checkTeam(team: Team): void {
  if (team.batters.length !== M.battersPerTeam) throw new EngineError('TEAM_BATTER_COUNT');
  if (team.pitchers.length !== M.pitchersPerTeam) throw new EngineError('TEAM_PITCHER_COUNT');
  const ids = [...team.batters, ...team.pitchers].map((p) => p.id);
  if (new Set(ids).size !== ids.length) throw new EngineError('TEAM_DUPLICATE_PLAYER');
  if (team.batters.some((b) => b.kind !== 'batter')) throw new EngineError('TEAM_NOT_BATTER');
  if (team.pitchers.some((p) => p.kind !== 'pitcher')) throw new EngineError('TEAM_NOT_PITCHER');
}

export type NewMatchInput = {
  seed: number;
  league: LeagueRates;
  attacker: Team;
  defender: Team;
};

export function newMatch(input: NewMatchInput): GameState {
  checkTeam(input.attacker);
  checkTeam(input.defender);
  const teams = structuredClone({ attacker: input.attacker, defender: input.defender });
  const energyOf = (t: Team) => Object.fromEntries(t.pitchers.map((p) => [p.id, p.energy]));
  return {
    version: 1,
    rng: seedRng(input.seed),
    league: structuredClone(input.league),
    teams,
    scores: { attacker: 0, defender: 0 },
    duel: 0,
    rally: false,
    energy: { attacker: energyOf(teams.attacker), defender: energyOf(teams.defender) },
    usedBatters: { attacker: [], defender: [] },
    powerSpent: { attacker: false, defender: false },
    pending: { attacker: null, defender: null },
    log: [],
    winner: null,
  };
}

// ---- Legal choices ----

/** The parts of the state needed to know what a side may play. Works on the AI's view too. */
export type ChoiceContext = Pick<GameState, 'teams' | 'duel' | 'usedBatters' | 'powerSpent'>;

export function roleOf(ctx: Pick<GameState, 'duel'>, side: Side): 'batting' | 'pitching' {
  return battingSideOf(ctx.duel) === side ? 'batting' : 'pitching';
}

/** Cards the side may play in the current duel. */
export function legalCards(ctx: ChoiceContext, side: Side): (Batter | Pitcher)[] {
  if (ctx.duel >= TOTAL_DUELS) return [];
  const team = ctx.teams[side];
  if (roleOf(ctx, side) === 'batting') {
    const used = ctx.usedBatters[side];
    return team.batters.filter((b) => !used.includes(b.id));
  }
  return team.pitchers;
}

/** Whether the side may attach its superpower to this card. */
export function canUsePower(ctx: ChoiceContext, side: Side, card: Batter | Pitcher): boolean {
  if (ctx.powerSpent[side] || !card.power || card.stars !== 5) return false;
  return card.kind === 'batter' ? isBatterPower(card.power) : isPitcherPower(card.power);
}

// ---- Odds for a duel ----

export type DuelSetup = {
  league: LeagueRates;
  batter: Batter;
  pitcher: Pitcher;
  pitcherEnergy: number;
  /** Superpowers in effect after cancelling. */
  batterPower: PowerCode | null;
  pitcherPower: PowerCode | null;
};

export type DuelOdds = { odds: Rates; tired: boolean; pitcherEnergy: number };

/** Before-odds and before-roll steps: Iron Arm, Pinpoint, tired pitcher, Moonshot, Strikeout Pitch. */
export function duelOdds(setup: DuelSetup): DuelOdds {
  const { batter, pitcher, league, batterPower, pitcherPower } = setup;
  let energy = setup.pitcherEnergy;
  if (pitcherPower === 'IRON_ARM') {
    energy = Math.min(pitcher.energy, energy + CONFIG.powers.ironArmEnergy);
  }
  const rates = pickRates(batter, pitcher, league);
  if (pitcherPower === 'PINPOINT') rates.batter = rates.league;
  const tired = energy <= 0;
  const beforeRoll = [batterPower, pitcherPower].find((p) => p && POWER_TIMING[p] === 'beforeRoll') ?? null;
  return { odds: combineOdds(rates, { tired, power: beforeRoll }), tired, pitcherEnergy: energy };
}

// ---- Actions ----

/** Place a face-down card for one side. Resolves the duel once both sides have chosen. */
export function submitChoice(state: GameState, side: Side, choice: Choice): GameState {
  if (isOver(state)) throw new EngineError('MATCH_OVER');
  if (state.pending[side]) throw new EngineError('ALREADY_CHOSEN');
  const card = legalCards(state, side).find((c) => c.id === choice.cardId);
  if (!card) throw new EngineError('ILLEGAL_CARD');
  if (choice.usePower && !canUsePower(state, side, card)) throw new EngineError('POWER_NOT_ALLOWED');

  const next: GameState = {
    ...state,
    pending: { ...state.pending, [side]: { cardId: choice.cardId, usePower: choice.usePower } },
  };
  return next.pending.attacker && next.pending.defender ? resolveDuel(next) : next;
}

function resolveDuel(state: GameState): GameState {
  const batSide = battingSideOf(state.duel);
  const pitchSide = otherSide(batSide);
  const batChoice = state.pending[batSide]!;
  const pitchChoice = state.pending[pitchSide]!;
  const batter = state.teams[batSide].batters.find((b) => b.id === batChoice.cardId)!;
  const pitcher = state.teams[pitchSide].pitchers.find((p) => p.id === pitchChoice.cardId)!;

  // Flip and resolve superpowers.
  const batPower = batChoice.usePower ? batter.power ?? null : null;
  const pitchPower = pitchChoice.usePower ? pitcher.power ?? null : null;
  const cancelled = batPower !== null && pitchPower !== null;
  const activeBat = cancelled ? null : batPower;
  const activePitch = cancelled ? null : pitchPower;

  const { odds, tired, pitcherEnergy } = duelOdds({
    league: state.league,
    batter,
    pitcher,
    pitcherEnergy: state.energy[pitchSide][pitcher.id] ?? 0,
    batterPower: activeBat,
    pitcherPower: activePitch,
  });

  const [rolled, rng] = rollOutcome(odds, state.rng);
  const afterPower = [activeBat, activePitch].find((p) => p && POWER_TIMING[p] === 'afterRoll') ?? null;
  const result = applyAfterRoll(rolled, afterPower);
  const scored = scoreResult(state.rally, result);

  const record: DuelRecord = {
    duel: state.duel,
    round: roundOf(state.duel),
    battingSide: batSide,
    batterId: batter.id,
    pitcherId: pitcher.id,
    powers: { [batSide]: batPower, [pitchSide]: pitchPower } as Record<Side, PowerCode | null>,
    cancelled,
    tired,
    odds,
    rolled,
    result,
    points: scored.points,
    rallyBonus: scored.bonus,
  };

  const duel = state.duel + 1;
  const endOfHalf = duel % M.duelsPerHalf === 0;
  const endOfRound = duel % DUELS_PER_ROUND === 0;
  const scores = { ...state.scores, [batSide]: state.scores[batSide] + scored.points };

  return {
    ...state,
    rng,
    scores,
    duel,
    rally: endOfHalf ? false : scored.rally,
    energy: {
      ...state.energy,
      [pitchSide]: {
        ...state.energy[pitchSide],
        [pitcher.id]: Math.max(0, pitcherEnergy - CONFIG.energyPerDuel),
      },
    },
    usedBatters: endOfRound
      ? { attacker: [], defender: [] }
      : { ...state.usedBatters, [batSide]: [...state.usedBatters[batSide], batter.id] },
    powerSpent: {
      attacker: state.powerSpent.attacker || record.powers.attacker !== null,
      defender: state.powerSpent.defender || record.powers.defender !== null,
    },
    pending: { attacker: null, defender: null },
    log: [...state.log, record],
    winner: duel >= TOTAL_DUELS ? decideWinner(scores) : null,
  };
}
