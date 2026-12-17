// Computer opponent (BATTLE_SPEC section 12). It only ever sees a PlayerView,
// which never holds the opponent's face-down choice or the match's random state.
import {
  battingSideOf,
  canUsePower,
  duelOdds,
  roundOf,
  TOTAL_DUELS,
  legalCards,
  otherSide,
  roleOf,
  scoreResult,
  type ChoiceContext,
} from './battle';
import { CONFIG } from './config';
import { nextFloat, nextInt, type RngState } from './rng';
import { OUTCOMES, type Batter, type Choice, type GameState, type Pitcher, type PowerCode, type Rates, type Side } from './types';
import { applyAfterRoll, POWER_TIMING } from './powers';

export type PlayerView = Omit<GameState, 'pending' | 'rng'> & {
  side: Side;
  /** This side's own face-down choice, if made. */
  myChoice: Choice | null;
  /** Only whether the opponent has chosen, never what. */
  opponentHasChosen: boolean;
};

/**
 * The limited view one side is allowed to see. It leaves out the opponent's
 * face-down choice and the random state. It shares the open parts of the state
 * instead of copying them: the engine never changes its inputs, and the tests
 * play computer opponents on a frozen state to prove it.
 */
export function viewFor(state: GameState, side: Side): PlayerView {
  const { pending, rng: _rng, ...open } = state;
  const mine = pending[side];
  return {
    ...open,
    side,
    myChoice: mine ? { ...mine } : null,
    opponentHasChosen: pending[otherSide(side)] !== null,
  };
}

/** The AI keeps its own seeded generator, separate from the match's. */
export type AiDecision = { choice: Choice; rng: RngState };
export type AiLevel = 1 | 2;

export function chooseCard(level: AiLevel, view: PlayerView, rng: RngState): AiDecision {
  return level === 1 ? chooseLevel1(view, rng) : chooseLevel2(view, rng);
}

// ---- Level 1: random legal cards ----

export function chooseLevel1(view: PlayerView, rng: RngState): AiDecision {
  const cards = legalCards(view, view.side);
  if (cards.length === 0) throw new Error('NO_LEGAL_CARD');
  const [i, r1] = nextInt(rng, cards.length);
  const card = cards[i]!;
  let usePower = false;
  let r2 = r1;
  if (canUsePower(view, view.side, card)) {
    const [f, r] = nextFloat(r1);
    usePower = f < CONFIG.ai.level1PowerChance;
    r2 = r;
  }
  return { choice: { cardId: card.id, usePower }, rng: r2 };
}

// ---- Level 2: expected points against the opponent's likely choices ----

/** Expected points for the batting side, after any after-roll superpower. */
export function expectedPoints(odds: Rates, rally: boolean, afterRoll: PowerCode | null): number {
  let total = 0;
  for (const o of OUTCOMES) {
    total += odds[o] * scoreResult(rally, applyAfterRoll(o, afterRoll)).points;
  }
  return total;
}

function matchupPoints(
  view: PlayerView,
  batter: Batter,
  pitcher: Pitcher,
  pitchSide: Side,
  batterPower: PowerCode | null,
  pitcherPower: PowerCode | null,
): number {
  const { odds } = duelOdds({
    league: view.league,
    batter,
    pitcher,
    pitcherEnergy: view.energy[pitchSide][pitcher.id] ?? 0,
    batterPower,
    pitcherPower,
  });
  const after = [batterPower, pitcherPower].find((p) => p && POWER_TIMING[p] === 'afterRoll') ?? null;
  return expectedPoints(odds, view.rally, after);
}

type Option = { card: Batter | Pitcher; usePower: boolean; value: number };

/** True when this card cannot be played again later in the match, so an unused power would be wasted. */
function isLastChance(view: PlayerView, card: Batter | Pitcher): boolean {
  if (card.kind === 'batter') return roundOf(view.duel) === CONFIG.match.rounds - 1;
  for (let d = view.duel + 1; d < TOTAL_DUELS; d++) {
    if (battingSideOf(d) !== view.side) return false; // another pitching duel is still to come
  }
  return true;
}

export function chooseLevel2(view: PlayerView, rng: RngState): AiDecision {
  const me = view.side;
  const them = otherSide(me);
  const batting = roleOf(view, me) === 'batting';
  const mine = legalCards(view, me);
  const theirs = legalCards(view as ChoiceContext, them);
  if (mine.length === 0) throw new Error('NO_LEGAL_CARD');

  const options: Option[] = [];
  for (const card of mine) {
    // Average over the opponent's possible cards, assumed equally likely and without powers.
    const value = (power: PowerCode | null) => {
      let sum = 0;
      for (const other of theirs) {
        const pts = batting
          ? matchupPoints(view, card as Batter, other as Pitcher, them, power, null)
          : matchupPoints(view, other as Batter, card as Pitcher, me, null, power);
        sum += pts;
      }
      const avg = sum / theirs.length;
      return batting ? avg : -avg; // the pitching side wants fewer points
    };
    const base = value(null);
    options.push({ card, usePower: false, value: base });
    if (canUsePower(view, me, card)) {
      const withPower = value(card.power!);
      const gain = withPower - base;
      const threshold = isLastChance(view, card) ? 0 : CONFIG.ai.level2PowerGain;
      if (gain > threshold) {
        options.push({ card, usePower: true, value: withPower });
      }
    }
  }

  // Softmax so the choice can't be predicted exactly.
  const t = CONFIG.ai.level2Temperature;
  const best = Math.max(...options.map((o) => o.value));
  const weights = options.map((o) => Math.exp((o.value - best) / t));
  const total = weights.reduce((a, b) => a + b, 0);
  const [f, next] = nextFloat(rng);
  let pick = f * total;
  let chosen = options[options.length - 1]!;
  for (let i = 0; i < options.length; i++) {
    pick -= weights[i]!;
    if (pick < 0) {
      chosen = options[i]!;
      break;
    }
  }
  return { choice: { cardId: chosen.card.id, usePower: chosen.usePower }, rng: next };
}
