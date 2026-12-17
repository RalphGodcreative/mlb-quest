// Seeded random generator (mulberry32). The state is a single 32-bit integer,
// so it can live inside the JSON game state. Functions never mutate anything:
// each returns the value and the next state.

export type RngState = number;

export function seedRng(seed: number): RngState {
  return seed >>> 0;
}

/** A float in [0, 1) and the next state. */
export function nextFloat(state: RngState): [number, RngState] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** An integer in [0, n) and the next state. */
export function nextInt(state: RngState, n: number): [number, RngState] {
  const [f, s] = nextFloat(state);
  return [Math.floor(f * n), s];
}
