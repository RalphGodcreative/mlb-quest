// Pure helpers that turn engine data into what the screens show. No React here, so they are easy to test.
import { CONFIG } from '../engine/config';
import { scoreResult } from '../engine/battle';
import type { DuelRecord, PowerCode, Side, Team } from '../engine/types';

/** ".312" style, as on a baseball card. */
export function fmtRate(x: number | null): string | null {
  if (x === null || !Number.isFinite(x)) return null;
  const s = x.toFixed(3);
  return s.startsWith('0') ? s.slice(1) : s;
}

export function pct(x: number): string {
  return `${(x * 100).toFixed(1)}%`;
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `\u2212${Math.abs(n)}` : '0';
}

export function signedDecimal(n: number): string {
  const s = Math.abs(n).toFixed(2);
  return n < -0.005 ? `\u2212${s}` : s;
}

/** The superpowers a side could still use: its 5-star players' powers, unless already spent. */
export type PowerStatus = { kind: 'ready'; powers: PowerCode[] } | { kind: 'spent' } | { kind: 'none' };

export function powerStatus(team: Team, spent: boolean): PowerStatus {
  const powers = [...team.batters, ...team.pitchers]
    .filter((p) => p.stars === 5 && p.power)
    .map((p) => p.power!);
  if (powers.length === 0) return { kind: 'none' };
  if (spent) return { kind: 'spent' };
  return { kind: 'ready', powers: [...new Set(powers)] };
}

export type RallyChange = 'starts' | 'goesOn' | 'ends' | 'unchanged';

/** What the result did to the rally, and whether the sides switch after this duel. */
export function rallyChange(record: DuelRecord, rallyBefore: boolean): { change: RallyChange; switchSides: boolean } {
  const after = scoreResult(rallyBefore, record.result).rally;
  const change: RallyChange =
    !rallyBefore && after ? 'starts' : rallyBefore && after ? (CONFIG.rally.reachesBase.includes(record.result) ? 'goesOn' : 'unchanged') : rallyBefore && !after ? 'ends' : 'unchanged';
  return { change, switchSides: (record.duel + 1) % CONFIG.match.duelsPerHalf === 0 };
}

/**
 * How many times in a row the batting side has reached base in this rally (the "on fire" streak).
 * 0 when no rally is on. A flyout neither adds to it nor breaks it; an out that ends the rally,
 * or the end of a half, resets it. Display only: the rally bonus is always +1.
 */
export function rallyStreak(log: DuelRecord[], rally: boolean): number {
  if (!rally || log.length === 0) return 0;
  const half = Math.floor(log[log.length - 1]!.duel / CONFIG.match.duelsPerHalf);
  let n = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    const r = log[i]!;
    if (Math.floor(r.duel / CONFIG.match.duelsPerHalf) !== half || CONFIG.rally.ends.includes(r.result)) break;
    if (CONFIG.rally.reachesBase.includes(r.result)) n++;
  }
  return n;
}

/** Points a side scored in each round. */
export function roundScores(log: DuelRecord[], side: Side): number[] {
  return Array.from({ length: CONFIG.match.rounds }, (_, round) =>
    log.filter((r) => r.round === round && r.battingSide === side).reduce((a, r) => a + r.points, 0),
  );
}

/** Team code shown for each side. */
export function sideNames(settings: { you: Side; yourTeam: string; cpuTeam: string }): Record<Side, string> {
  return settings.you === 'attacker'
    ? { attacker: settings.yourTeam, defender: settings.cpuTeam }
    : { attacker: settings.cpuTeam, defender: settings.yourTeam };
}
