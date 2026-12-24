// Where things are drawn on the battle field (SCREEN_SPEC section 2). Units are the SVG viewBox.
// These are drawing positions only: they never affect a result.
import type { Outcome } from '../../engine/types';

export const FIELD_SIZE = { width: 390, height: 330 };

export const SPOTS = {
  home: { x: 195, y: 300 },
  first: { x: 300, y: 195 },
  second: { x: 195, y: 90 },
  third: { x: 90, y: 195 },
  mound: { x: 195, y: 190 },
  /** The rally token, beside first base. */
  rally: { x: 336, y: 226 },
  /** Centers of the two cards. */
  plateCard: { x: 195, y: 282 },
  moundCard: { x: 195, y: 172 },
};

/**
 * Where the ball lands for each result, and how high it flies (0 = along the ground).
 * Strikeouts, walks and hit-by-pitches have no flight.
 */
export const FLIGHT: Record<Outcome, { x: number; y: number; lift: number } | null> = {
  K: null,
  BB: null,
  HBP: null,
  GO: { x: 112, y: 150, lift: 0 },
  FO: { x: 110, y: 66, lift: 90 },
  '1B': { x: 292, y: 108, lift: 40 },
  '2B': { x: 312, y: 60, lift: 110 },
  '3B': { x: 352, y: 128, lift: 80 },
  HR: { x: 258, y: 10, lift: 150 },
};

/** The SVG path from the plate to where the ball lands. */
export function flightPath(o: Outcome): string | null {
  const f = FLIGHT[o];
  if (!f) return null;
  const from = { x: SPOTS.home.x + 4, y: SPOTS.home.y - 14 };
  const cx = (from.x + f.x) / 2;
  const cy = Math.min(from.y, f.y) - f.lift;
  return `M${from.x} ${from.y} Q ${cx} ${cy} ${f.x} ${f.y}`;
}
