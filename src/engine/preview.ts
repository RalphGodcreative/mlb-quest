// Odds preview while choosing (BATTLE_SPEC section 4): a card against each card the opponent could play.
import { expectedPoints } from './ai';
import { canUsePower, duelOdds, legalCards, otherSide, roleOf, type ChoiceContext } from './battle';
import { POWER_TIMING } from './powers';
import type { Batter, GameState, Pitcher, PowerCode, Rates, Side } from './types';

export type PreviewContext = ChoiceContext & Pick<GameState, 'energy' | 'league' | 'rally'>;

export type PreviewLine = {
  odds: Rates;
  /** Average points for the batting side, after any after-roll superpower. */
  expected: number;
  tired: boolean;
};

export type PreviewRow = {
  opponent: Batter | Pitcher;
  plain: PreviewLine;
  /** With this card's superpower attached, when allowed. */
  withPower: PreviewLine | null;
};

/** How `card` does against each card the other side could play, with and without its superpower. */
export function previewDuel(ctx: PreviewContext, side: Side, card: Batter | Pitcher): PreviewRow[] {
  const them = otherSide(side);
  const batting = roleOf(ctx, side) === 'batting';
  const pitchSide = batting ? them : side;
  const power = canUsePower(ctx, side, card) ? card.power! : null;

  const line = (other: Batter | Pitcher, p: PowerCode | null): PreviewLine => {
    const batter = (batting ? card : other) as Batter;
    const pitcher = (batting ? other : card) as Pitcher;
    const { odds, tired } = duelOdds({
      league: ctx.league,
      batter,
      pitcher,
      pitcherEnergy: ctx.energy[pitchSide][pitcher.id] ?? 0,
      batterPower: batting ? p : null,
      pitcherPower: batting ? null : p,
    });
    const after = p && POWER_TIMING[p] === 'afterRoll' ? p : null;
    return { odds, expected: expectedPoints(odds, ctx.rally, after), tired };
  };

  return legalCards(ctx, them).map((other) => ({
    opponent: other,
    plain: line(other, null),
    withPower: power ? line(other, power) : null,
  }));
}
