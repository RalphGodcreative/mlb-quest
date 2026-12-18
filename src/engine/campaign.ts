// The campaign (CONQUEST_SPEC): dealing city teams, attacking, coins, the market,
// free recruits and computer cities that grow. Every action takes a state and
// returns a new one; inputs are never changed. The state holds player ids only.
import type { AiLevel } from './ai';
import { EngineError, isOver, newMatch } from './battle';
import { CONFIG } from './config';
import { byStars, compareStrength } from './lineup';
import { CITIES, neighbors, REGION_IDS, regionOfTeam, type RegionId } from './map';
import { nextInt, seedRng, type RngState } from './rng';
import type { Batter, GameState, Pitcher, Player, PlayerFile, Team } from './types';

const C = CONFIG.campaign;

export type Owner = 'you' | 'cpu';
export type Squad = { batters: string[]; pitchers: string[] };

export type CampaignBattle = {
  city: string;
  match: GameState;
  /** The computer opponent's own generator for this battle. */
  cpuRng: RngState;
};

export type BattleReport = {
  city: string;
  won: boolean;
  /** Your score minus the city's. */
  margin: number;
  /** Coins gained (positive) or lost (negative). */
  coins: number;
  /** City pitchers who gave up a home run to you in a win (section 8). */
  freePitchers: string[];
  /** Computer cities that swapped a player in this growth step (section 9). */
  grew: string[];
};

export type CampaignState = {
  version: 1;
  /** Seeded generator state. */
  rng: RngState;
  level: AiLevel;
  startCity: string;
  owner: Record<string, Owner>;
  /** Players of each computer city. Empty for cities you own. */
  cities: Record<string, Squad>;
  reserves: Record<RegionId, Squad>;
  roster: string[];
  market: string[];
  coins: number;
  /** Battles played, won or lost. Also the growth step count. */
  battles: number;
  /** Pitchers you may still take from the market for free, after the last win. */
  freeOffer: string[];
  battle: CampaignBattle | null;
  lastReport: BattleReport | null;
};

// ---- Player lookup ----

type Index = { byId: Record<string, Player>; order: Record<string, number> };
const indexCache = new WeakMap<PlayerFile, Index>();

function indexOf(file: PlayerFile): Index {
  let idx = indexCache.get(file);
  if (!idx) {
    idx = { byId: {}, order: {} };
    file.players.forEach((p, i) => {
      idx!.byId[p.id] = p;
      idx!.order[p.id] = i;
    });
    indexCache.set(file, idx);
  }
  return idx;
}

export function playerById(file: PlayerFile, id: string): Player {
  const p = indexOf(file).byId[id];
  if (!p) throw new EngineError('UNKNOWN_PLAYER');
  return p;
}

/** Positive when `a` is better: stars, then OPS, then earlier in the file (section 9). */
function compareIds(file: PlayerFile, a: string, b: string): number {
  const { order } = indexOf(file);
  return compareStrength(playerById(file, a), playerById(file, b)) || order[b]! - order[a]!;
}

export function squadPlayers(file: PlayerFile, squad: Squad): { batters: Batter[]; pitchers: Pitcher[] } {
  return {
    batters: squad.batters.map((id) => playerById(file, id) as Batter),
    pitchers: squad.pitchers.map((id) => playerById(file, id) as Pitcher),
  };
}

/** Splits a list of ids into batters and pitchers, keeping order. */
export function splitIds(file: PlayerFile, ids: string[]): Squad {
  return {
    batters: ids.filter((id) => playerById(file, id).kind === 'batter'),
    pitchers: ids.filter((id) => playerById(file, id).kind === 'pitcher'),
  };
}

/** The 5 batters and 3 pitchers with the most stars, ties in list order. */
export function bestLineup(file: PlayerFile, squad: Squad): Team {
  const { batters, pitchers } = squadPlayers(file, squad);
  return {
    batters: byStars(batters).slice(0, CONFIG.match.battersPerTeam),
    pitchers: byStars(pitchers).slice(0, CONFIG.match.pitchersPerTeam),
  };
}

// ---- Starting (sections 3 and 4) ----

function shuffle<T>(list: T[], rng: RngState): [T[], RngState] {
  const out = [...list];
  let r = rng;
  for (let i = out.length - 1; i > 0; i--) {
    const [j, next] = nextInt(r, i + 1);
    r = next;
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return [out, r];
}

/**
 * Deals players to the region's cities and its reserve (seat index = city count) in snake
 * order, skipping cities that are full. Leftovers go to the reserve.
 */
function snakeDeal(ids: string[], cityCount: number, perCity: number): { cities: string[][]; reserve: string[] } {
  const seats = cityCount + 1;
  const cities: string[][] = Array.from({ length: cityCount }, () => []);
  const reserve: string[] = [];
  let i = 0;
  let pass = 0;
  while (i < ids.length && cities.some((c) => c.length < perCity)) {
    const order = Array.from({ length: seats }, (_, k) => (pass % 2 === 0 ? k : seats - 1 - k));
    for (const seat of order) {
      if (i >= ids.length) break;
      if (seat === cityCount) reserve.push(ids[i++]!);
      else if (cities[seat]!.length < perCity) cities[seat]!.push(ids[i++]!);
    }
    pass++;
  }
  if (cities.some((c) => c.length < perCity)) throw new EngineError('NOT_ENOUGH_PLAYERS');
  reserve.push(...ids.slice(i));
  return { cities, reserve };
}

export type NewCampaignInput = { file: PlayerFile; seed: number; level: AiLevel; startCity: string };

export function newCampaign(input: NewCampaignInput): CampaignState {
  const { file, level, startCity } = input;
  if (!CITIES.some((c) => c.id === startCity)) throw new EngineError('UNKNOWN_CITY');
  let rng = seedRng(input.seed);
  const cities: Record<string, Squad> = {};
  const reserves = {} as Record<RegionId, Squad>;

  for (const region of REGION_IDS) {
    const regionCities = CITIES.filter((c) => c.region === region);
    const pool = file.players.filter((p) => regionOfTeam(p.team) === region);
    const deal = (kind: Player['kind'], perCity: number) => {
      const [shuffled, next] = shuffle(
        pool.filter((p) => p.kind === kind),
        rng,
      );
      rng = next;
      // byStars keeps the shuffled order within each star level, so ties are broken by the seed.
      return snakeDeal(
        byStars(shuffled).map((p) => p.id),
        regionCities.length,
        perCity,
      );
    };
    const b = deal('batter', C.cityBatters);
    const p = deal('pitcher', C.cityPitchers);
    regionCities.forEach((c, i) => (cities[c.id] = { batters: b.cities[i]!, pitchers: p.cities[i]! }));
    reserves[region] = { batters: b.reserve, pitchers: p.reserve };
  }

  const home = cities[startCity]!;
  const owner = Object.fromEntries(CITIES.map((c) => [c.id, c.id === startCity ? 'you' : 'cpu'])) as Record<string, Owner>;
  return {
    version: 1,
    rng,
    level,
    startCity,
    owner,
    cities: { ...cities, [startCity]: { batters: [], pitchers: [] } },
    reserves,
    roster: [...home.batters, ...home.pitchers],
    market: [],
    coins: C.startCoins,
    battles: 0,
    freeOffer: [],
    battle: null,
    lastReport: null,
  };
}

/** False when the data can't fill every city, e.g. with the sample players. */
export function canStartCampaign(file: PlayerFile): boolean {
  try {
    newCampaign({ file, seed: 1, level: 1, startCity: CITIES[0]!.id });
    return true;
  } catch (e) {
    if (e instanceof EngineError && e.code === 'NOT_ENOUGH_PLAYERS') return false;
    throw e;
  }
}

// ---- The map ----

export function attackableCities(state: CampaignState): string[] {
  return CITIES.filter((c) => state.owner[c.id] === 'cpu' && neighbors(c.id).some((n) => state.owner[n] === 'you')).map(
    (c) => c.id,
  );
}

export function isVictory(state: CampaignState): boolean {
  return CITIES.every((c) => state.owner[c.id] === 'you');
}

// ---- Attacking (section 5) ----

export function startAttack(state: CampaignState, file: PlayerFile, city: string, lineup: Team): CampaignState {
  if (state.battle) throw new EngineError('BATTLE_IN_PROGRESS');
  if (!attackableCities(state).includes(city)) throw new EngineError('CITY_NOT_ATTACKABLE');
  const ids = [...lineup.batters, ...lineup.pitchers].map((p) => p.id);
  if (ids.some((id) => !state.roster.includes(id))) throw new EngineError('NOT_ON_ROSTER');
  // Use the players as they are in the file, not whatever copies the caller passed.
  const attacker: Team = {
    batters: lineup.batters.map((p) => playerById(file, p.id) as Batter),
    pitchers: lineup.pitchers.map((p) => playerById(file, p.id) as Pitcher),
  };
  const [matchSeed, r1] = nextInt(state.rng, 2 ** 31);
  const [cpuSeed, r2] = nextInt(r1, 2 ** 31);
  const match = newMatch({ seed: matchSeed, league: file.league, attacker, defender: bestLineup(file, state.cities[city]!) });
  return { ...state, rng: r2, freeOffer: [], battle: { city, match, cpuRng: cpuSeed } };
}

/** Stores the battle's progress after a duel. */
export function updateBattle(state: CampaignState, match: GameState, cpuRng: RngState): CampaignState {
  if (!state.battle) throw new EngineError('NO_BATTLE');
  return { ...state, battle: { ...state.battle, match, cpuRng } };
}

/** Coins for a battle (section 6). */
export function battleCoins(won: boolean, margin: number): number {
  if (!won) return -C.lossCoins;
  return C.winCoins + Math.min(Math.max(margin, 0) * C.marginBonusPerPoint, C.marginBonusMax);
}

/** Ends a finished battle: ownership, coins, market, free recruits and growth. */
export function finishAttack(state: CampaignState, file: PlayerFile): CampaignState {
  const battle = state.battle;
  if (!battle) throw new EngineError('NO_BATTLE');
  if (!isOver(battle.match)) throw new EngineError('BATTLE_NOT_OVER');
  const { match, city } = battle;
  const won = match.winner === 'attacker';
  const margin = match.scores.attacker - match.scores.defender;
  const coins = battleCoins(won, margin);

  let next: CampaignState = {
    ...state,
    battle: null,
    coins: Math.max(0, state.coins + coins),
    battles: state.battles + 1,
  };
  let freePitchers: string[] = [];
  if (won) {
    const squad = state.cities[city]!;
    const cityIds = [...squad.batters, ...squad.pitchers];
    freePitchers = [
      ...new Set(
        match.log
          .filter((d) => d.battingSide === 'attacker' && d.result === 'HR' && squad.pitchers.includes(d.pitcherId))
          .map((d) => d.pitcherId),
      ),
    ];
    next = {
      ...next,
      owner: { ...next.owner, [city]: 'you' },
      cities: { ...next.cities, [city]: { batters: [], pitchers: [] } },
      market: [...next.market, ...cityIds],
    };
  }
  next = { ...next, freeOffer: freePitchers };
  const grown = grow(next, file);
  return {
    ...grown.state,
    lastReport: { city, won, margin, coins: next.coins - state.coins, freePitchers, grew: grown.grew },
  };
}

// ---- Computer cities grow (section 9) ----

function grow(state: CampaignState, file: PlayerFile): { state: CampaignState; grew: string[] } {
  const kind: keyof Squad = state.battles % 2 === 1 ? 'batters' : 'pitchers';
  const cities = { ...state.cities };
  const reserves = { ...state.reserves };
  const grew: string[] = [];
  for (const c of CITIES) {
    if (state.owner[c.id] !== 'cpu') continue;
    const squad = cities[c.id]!;
    const reserve = reserves[c.region];
    if (squad[kind].length === 0 || reserve[kind].length === 0) continue;
    const weakest = squad[kind].reduce((w, id) => (compareIds(file, id, w) < 0 ? id : w));
    const best = reserve[kind].reduce((b, id) => (compareIds(file, id, b) > 0 ? id : b));
    if (compareIds(file, best, weakest) <= 0) continue;
    cities[c.id] = { ...squad, [kind]: squad[kind].map((id) => (id === weakest ? best : id)) };
    reserves[c.region] = { ...reserve, [kind]: reserve[kind].map((id) => (id === best ? weakest : id)) };
    grew.push(c.id);
  }
  return { state: { ...state, cities, reserves }, grew };
}

// ---- The market and roster (sections 7, 8 and 10) ----

export function price(file: PlayerFile, id: string): number {
  return C.prices[playerById(file, id).stars];
}

function noBattle(state: CampaignState): void {
  if (state.battle) throw new EngineError('BATTLE_IN_PROGRESS');
}

function roomOnRoster(state: CampaignState): void {
  if (state.roster.length >= C.rosterMax) throw new EngineError('ROSTER_FULL');
}

export function buy(state: CampaignState, file: PlayerFile, id: string): CampaignState {
  noBattle(state);
  if (!state.market.includes(id)) throw new EngineError('NOT_IN_MARKET');
  roomOnRoster(state);
  const cost = price(file, id);
  if (state.coins < cost) throw new EngineError('NOT_ENOUGH_COINS');
  return {
    ...state,
    coins: state.coins - cost,
    roster: [...state.roster, id],
    market: state.market.filter((x) => x !== id),
    freeOffer: state.freeOffer.filter((x) => x !== id),
  };
}

export function recruitFree(state: CampaignState, id: string): CampaignState {
  noBattle(state);
  if (!state.freeOffer.includes(id) || !state.market.includes(id)) throw new EngineError('NOT_FREE');
  roomOnRoster(state);
  return {
    ...state,
    roster: [...state.roster, id],
    market: state.market.filter((x) => x !== id),
    freeOffer: state.freeOffer.filter((x) => x !== id),
  };
}

/** Pitchers not taken stay in the market at the normal price. */
export function closeFreeOffer(state: CampaignState): CampaignState {
  return { ...state, freeOffer: [] };
}

export function canRelease(state: CampaignState, file: PlayerFile, id: string): boolean {
  if (state.battle || !state.roster.includes(id)) return false;
  const left = splitIds(
    file,
    state.roster.filter((x) => x !== id),
  );
  return left.batters.length >= CONFIG.match.battersPerTeam && left.pitchers.length >= CONFIG.match.pitchersPerTeam;
}

export function release(state: CampaignState, file: PlayerFile, id: string): CampaignState {
  noBattle(state);
  if (!state.roster.includes(id)) throw new EngineError('NOT_ON_ROSTER');
  if (!canRelease(state, file, id)) throw new EngineError('ROSTER_TOO_SMALL');
  return { ...state, roster: state.roster.filter((x) => x !== id), market: [...state.market, id] };
}
