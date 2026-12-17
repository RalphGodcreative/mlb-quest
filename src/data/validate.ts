// Checks for player data files (TECH_SPEC section 5). Used for the sample file
// now and for fetched MLB data in step 3. Pure: no file or network access.
import { CONFIG } from '../engine/config';
import { isBatterPower, isPitcherPower } from '../engine/powers';
import { OUTCOMES, type PlayerFile, type PowerCode } from '../engine/types';

const LEAGUE_KEYS = ['LvL', 'LvR', 'RvL', 'RvR'] as const;
const POWERS: readonly string[] = [
  'MOONSHOT', 'NEVER_MISS', 'FREE_PASS', 'EXTRA_GEAR',
  'STRIKEOUT_PITCH', 'PINPOINT', 'LOCKDOWN', 'IRON_ARM',
] satisfies PowerCode[];

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

function checkRates(rates: unknown, where: string, errors: string[]): void {
  if (!isObj(rates)) {
    errors.push(`${where}: rates missing`);
    return;
  }
  let total = 0;
  for (const o of OUTCOMES) {
    const v = rates[o];
    if (!isNum(v) || v < 0 || v > 1) {
      errors.push(`${where}: rate ${o} invalid`);
      return;
    }
    total += v;
  }
  if (Math.abs(total - 1) > CONFIG.data.rateTolerance) errors.push(`${where}: rates total ${total}, not 1`);
}

function checkSplit(split: unknown, where: string, errors: string[]): void {
  if (!isObj(split)) {
    errors.push(`${where}: split missing`);
    return;
  }
  if (!isNum(split.pa) || split.pa < 0) errors.push(`${where}: pa invalid`);
  for (const k of ['avg', 'ops'] as const) {
    if (split[k] !== null && !isNum(split[k])) errors.push(`${where}: ${k} invalid`);
  }
  checkRates(split.rates, where, errors);
}

/** Returns a list of problems. An empty list means the file passes every check. */
export function checkPlayerFile(data: unknown): string[] {
  const errors: string[] = [];
  if (!isObj(data)) return ['file is not an object'];
  if (data.version !== 1) errors.push('version must be 1');
  if (data.source !== 'sample' && data.source !== 'mlb') return [...errors, 'source must be sample or mlb'];
  if (data.season !== null && !isNum(data.season)) errors.push('season invalid');
  if (data.fetchedAt !== null && (typeof data.fetchedAt !== 'string' || Number.isNaN(Date.parse(data.fetchedAt)))) {
    errors.push('fetchedAt invalid');
  }

  if (!isObj(data.league)) errors.push('league missing');
  else for (const k of LEAGUE_KEYS) checkRates(data.league[k], `league ${k}`, errors);

  if (!Array.isArray(data.players)) return [...errors, 'players missing'];
  const range = CONFIG.data.playerCount[data.source];
  if (data.players.length < range.min || data.players.length > range.max) {
    errors.push(`player count ${data.players.length} outside ${range.min}-${range.max}`);
  }

  const ids = new Set<string>();
  const roster = new Map<string, { batters: number; pitchers: number }>();
  data.players.forEach((p: unknown, i: number) => {
    if (!isObj(p)) {
      errors.push(`player #${i}: not an object`);
      return;
    }
    const where = typeof p.id === 'string' && p.id ? `player ${p.id}` : `player #${i}`;
    if (typeof p.id !== 'string' || !p.id) errors.push(`${where}: id missing`);
    else if (ids.has(p.id)) errors.push(`${where}: duplicate id`);
    else ids.add(p.id);

    if (!isObj(p.name) || typeof p.name.en !== 'string' || !p.name.en) errors.push(`${where}: name missing`);
    if (typeof p.team !== 'string' || !p.team) errors.push(`${where}: team missing`);
    if (![1, 2, 3, 4, 5].includes(p.stars as number)) errors.push(`${where}: stars invalid`);

    if (p.power !== undefined) {
      if (typeof p.power !== 'string' || !POWERS.includes(p.power)) errors.push(`${where}: unknown power`);
      else if (p.stars !== 5) errors.push(`${where}: power without 5 stars`);
      else if (p.kind === 'batter' && !isBatterPower(p.power as PowerCode)) errors.push(`${where}: pitcher power on batter`);
      else if (p.kind === 'pitcher' && !isPitcherPower(p.power as PowerCode)) errors.push(`${where}: batter power on pitcher`);
    }

    if (!isObj(p.vs)) errors.push(`${where}: splits missing`);
    else {
      checkSplit(p.vs.L, `${where} vs L`, errors);
      checkSplit(p.vs.R, `${where} vs R`, errors);
    }

    const counts = roster.get(String(p.team)) ?? { batters: 0, pitchers: 0 };
    if (p.kind === 'batter') {
      if (!['L', 'R', 'S'].includes(p.bats as string)) errors.push(`${where}: bats invalid`);
      if (typeof p.position !== 'string' || !p.position) errors.push(`${where}: position missing`);
      counts.batters++;
    } else if (p.kind === 'pitcher') {
      if (!['L', 'R'].includes(p.throws as string)) errors.push(`${where}: throws invalid`);
      if (p.role !== 'SP' && p.role !== 'RP') errors.push(`${where}: role invalid`);
      if (![2, 3, 4, 5].includes(p.energy as number)) errors.push(`${where}: energy invalid`);
      counts.pitchers++;
    } else {
      errors.push(`${where}: kind invalid`);
    }
    roster.set(String(p.team), counts);
  });

  for (const [team, c] of roster) {
    if (c.batters < CONFIG.data.minBattersPerTeam) errors.push(`team ${team}: only ${c.batters} batters`);
    if (c.pitchers < CONFIG.data.minPitchersPerTeam) errors.push(`team ${team}: only ${c.pitchers} pitchers`);
  }
  return errors;
}

/** Checks a file and returns it typed, or throws listing the problems. */
export function parsePlayerFile(data: unknown): PlayerFile {
  const errors = checkPlayerFile(data);
  if (errors.length > 0) throw new Error(`Invalid player file:\n${errors.join('\n')}`);
  return data as PlayerFile;
}
