import { describe, expect, it } from 'vitest';
import { EngineError, TOTAL_DUELS } from './battle';
import {
  attackableCities,
  battleCoins,
  bestLineup,
  buy,
  canRelease,
  canStartCampaign,
  closeFreeOffer,
  finishAttack,
  isVictory,
  newCampaign,
  playerById,
  price,
  recruitFree,
  release,
  splitIds,
  startAttack,
  updateBattle,
  type CampaignState,
} from './campaign';
import { CONFIG } from './config';
import { compareStrength, ratesOps } from './lineup';
import { CITIES, neighbors, REGION_IDS, REGION_TEAMS } from './map';
import { campaignFile, deepFreeze, L1_BOTS, playOut, SAMPLE } from './test-helpers';
import type { DuelRecord, GameState, PlayerFile } from './types';

const FILE: PlayerFile = campaignFile(REGION_IDS.flatMap((r) => REGION_TEAMS[r]));
const C = CONFIG.campaign;

const start = (seed = 1, startCity = 'SEA') => newCampaign({ file: FILE, seed, level: 1, startCity });

const allIds = (s: CampaignState) => [
  ...Object.values(s.cities).flatMap((q) => [...q.batters, ...q.pitchers]),
  ...Object.values(s.reserves).flatMap((q) => [...q.batters, ...q.pitchers]),
  ...s.roster,
  ...s.market,
];

function expectEngineError(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(EngineError);
    expect((e as EngineError).code).toBe(code);
    return;
  }
  throw new Error(`expected ${code}`);
}

/** Starts an attack with your best lineup. */
function attack(s: CampaignState, city: string): CampaignState {
  return startAttack(s, FILE, city, bestLineup(FILE, splitIds(FILE, s.roster)));
}

/** Ends the current battle with the given scores; `hrOff` pitchers gave up a home run to you. */
function endBattle(s: CampaignState, you: number, them: number, hrOff: string[] = [], hrByThem: string[] = []): CampaignState {
  const match = s.battle!.match;
  const record = (battingSide: 'attacker' | 'defender', pitcherId: string): DuelRecord => ({
    ...({} as DuelRecord),
    battingSide,
    batterId: 'x',
    pitcherId,
    result: 'HR',
    rolled: 'HR',
  });
  const done: GameState = {
    ...match,
    duel: TOTAL_DUELS,
    scores: { attacker: you, defender: them },
    winner: you > them ? 'attacker' : 'defender',
    log: [...hrOff.map((p) => record('attacker', p)), ...hrByThem.map((p) => record('defender', p))],
  };
  return finishAttack(updateBattle(s, done, s.battle!.cpuRng), FILE);
}

describe('starting a campaign', () => {
  it('deals 8 batters and 5 pitchers to every computer city, and the start city to you', () => {
    const s = start();
    for (const c of CITIES) {
      if (c.id === 'SEA') {
        expect(s.owner[c.id]).toBe('you');
        expect(s.cities[c.id]).toEqual({ batters: [], pitchers: [] });
      } else {
        expect(s.owner[c.id]).toBe('cpu');
        expect(s.cities[c.id]!.batters).toHaveLength(C.cityBatters);
        expect(s.cities[c.id]!.pitchers).toHaveLength(C.cityPitchers);
      }
    }
    expect(s.roster).toHaveLength(C.cityBatters + C.cityPitchers);
    expect(s.coins).toBe(C.startCoins);
    expect(s.market).toEqual([]);
  });

  it('puts each region player in exactly one place, and only in his own region', () => {
    const s = start();
    const ids = allIds(s);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(FILE.players.length);
    for (const c of CITIES) {
      const q = s.cities[c.id]!;
      for (const id of [...q.batters, ...q.pitchers]) expect(REGION_TEAMS[c.region]).toContain(playerById(FILE, id).team);
    }
  });

  it('keeps cities in a region about equal and gives the reserve some of the best players', () => {
    const s = start(7);
    for (const r of REGION_IDS) {
      const cities = CITIES.filter((c) => c.region === r && s.owner[c.id] === 'cpu');
      const totals = cities.map((c) => s.cities[c.id]!.batters.reduce((t, id) => t + playerById(FILE, id).stars, 0));
      expect(Math.max(...totals) - Math.min(...totals)).toBeLessThanOrEqual(3);
      // The reserve is the 5th seat, so it gets a player at least as good as the region's 5th best.
      const ranked = FILE.players
        .filter((p) => p.kind === 'batter' && REGION_TEAMS[r].includes(p.team))
        .map((p) => p.stars)
        .sort((a, b) => b - a);
      const reserveBest = Math.max(...s.reserves[r].batters.map((id) => playerById(FILE, id).stars));
      expect(reserveBest).toBeGreaterThanOrEqual(ranked[4]!);
    }
  });

  it('is the same for the same seed and different for another', () => {
    expect(start(3)).toEqual(start(3));
    expect(start(3).cities).not.toEqual(start(4).cities);
  });

  it('survives a JSON round trip', () => {
    const s = attack(start(), 'SF');
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  it('cannot start with the sample players', () => {
    expect(canStartCampaign(SAMPLE)).toBe(false);
    expect(canStartCampaign(FILE)).toBe(true);
    expectEngineError(() => newCampaign({ file: SAMPLE, seed: 1, level: 1, startCity: 'SEA' }), 'NOT_ENOUGH_PLAYERS');
  });

  it('rejects an unknown city', () => {
    expectEngineError(() => start(1, 'XYZ'), 'UNKNOWN_CITY');
  });
});

describe('attacking', () => {
  it('only allows cities next to one you own', () => {
    const s = start();
    expect(attackableCities(s).sort()).toEqual(neighbors('SEA').sort());
    expectEngineError(() => attack(s, 'BOS'), 'CITY_NOT_ATTACKABLE');
  });

  it('only allows players on your roster', () => {
    const s = start();
    const lineup = bestLineup(FILE, s.cities['SF']!);
    expectEngineError(() => startAttack(s, FILE, 'SF', lineup), 'NOT_ON_ROSTER');
  });

  it('makes you the attacker against the city default lineup', () => {
    const s = attack(start(), 'SF');
    expect(s.battle!.city).toBe('SF');
    expect(s.battle!.match.teams.defender).toEqual(bestLineup(FILE, start().cities['SF']!));
    expectEngineError(() => attack(s, 'DEN'), 'BATTLE_IN_PROGRESS');
    expectEngineError(() => finishAttack(s, FILE), 'BATTLE_NOT_OVER');
  });

  it('plays a real battle to the end with computer players', () => {
    const s = attack(start(2), 'SF');
    const { state: match } = playOut(s.battle!.match, L1_BOTS(2));
    const done = finishAttack(updateBattle(s, match, s.battle!.cpuRng), FILE);
    expect(done.battle).toBeNull();
    expect(done.battles).toBe(1);
    expect(done.lastReport!.won).toBe(match.winner === 'attacker');
  });

  it('never changes its input', () => {
    const s = deepFreeze(start());
    const a = deepFreeze(attack(s, 'SF'));
    const w = deepFreeze(endBattle(a, 9, 3, [a.battle!.match.teams.defender.pitchers[0]!.id]));
    expect(() => buy(w, FILE, w.market.find((id) => !w.freeOffer.includes(id))!)).not.toThrow(TypeError);
    expect(() => recruitFree(w, w.freeOffer[0]!)).not.toThrow(TypeError);
    expect(() => release(w, FILE, w.roster[0]!)).not.toThrow(TypeError);
  });
});

describe('winning and losing', () => {
  it('a win takes the city, pays coins and moves its players to the market', () => {
    const before = attack(start(), 'SF');
    const cityPlayers = [...before.cities['SF']!.batters, ...before.cities['SF']!.pitchers];
    const s = endBattle(before, 9, 4);
    expect(s.owner['SF']).toBe('you');
    expect(s.coins).toBe(C.winCoins + 5);
    expect(s.market.sort()).toEqual(cityPlayers.sort());
    expect(attackableCities(s)).toContain('LA');
    expect(s.lastReport).toMatchObject({ city: 'SF', won: true, margin: 5, coins: 15 });
  });

  it('caps the margin bonus', () => {
    expect(battleCoins(true, 30)).toBe(C.winCoins + C.marginBonusMax);
    expect(battleCoins(true, 1)).toBe(C.winCoins + 1);
    expect(battleCoins(false, -3)).toBe(-C.lossCoins);
  });

  it('a loss costs coins but never below zero, and a tie is a loss', () => {
    let s = endBattle(attack(start(), 'SF'), 4, 4);
    expect(s.owner['SF']).toBe('cpu');
    expect(s.coins).toBe(0);
    expect(s.lastReport!.coins).toBe(0);
    s = endBattle(attack({ ...s, coins: 8 }, 'SF'), 2, 6);
    expect(s.coins).toBe(3);
    expect(s.lastReport!.coins).toBe(-5);
    expect(attackableCities(s)).toContain('SF');
  });

  it('offers free pitchers who gave up a home run to you, only after a win', () => {
    const a = attack(start(), 'SF');
    const [p1, p2] = a.battle!.match.teams.defender.pitchers.map((p) => p.id);
    const yours = a.battle!.match.teams.attacker.pitchers[0]!.id;
    const won = endBattle(a, 10, 2, [p1!, p1!, p2!], [yours]);
    expect(won.freeOffer.sort()).toEqual([p1, p2].sort());
    expect(won.lastReport!.freePitchers.sort()).toEqual([p1, p2].sort());

    const taken = recruitFree(won, p1!);
    expect(taken.roster).toContain(p1);
    expect(taken.market).not.toContain(p1);
    expect(taken.coins).toBe(won.coins);

    const closed = closeFreeOffer(taken);
    expect(closed.market).toContain(p2);
    expectEngineError(() => recruitFree(closed, p2!), 'NOT_FREE');

    const lost = endBattle(attack(start(), 'SF'), 1, 2, [p1!]);
    expect(lost.freeOffer).toEqual([]);
  });

  it('ends in victory when you own every city', () => {
    const s = start();
    expect(isVictory(s)).toBe(false);
    expect(isVictory({ ...s, owner: Object.fromEntries(CITIES.map((c) => [c.id, 'you'])) })).toBe(true);
  });
});

describe('computer cities grow', () => {
  const better = (a: string, b: string) => compareStrength(playerById(FILE, a), playerById(FILE, b)) > 0;

  it('after battle 1, each computer city swaps its weakest batter for a better reserve batter', () => {
    const before = attack(start(5), 'SF');
    const after = endBattle(before, 1, 3);
    expect(after.lastReport!.grew.length).toBeGreaterThan(0);
    for (const c of CITIES) {
      if (c.id === 'SEA') continue;
      const old = before.cities[c.id]!;
      const now = after.cities[c.id]!;
      expect(now.pitchers).toEqual(old.pitchers);
      expect(now.batters).toHaveLength(old.batters.length);
      const added = now.batters.filter((id) => !old.batters.includes(id));
      const removed = old.batters.filter((id) => !now.batters.includes(id));
      expect(added.length).toBe(after.lastReport!.grew.includes(c.id) ? 1 : 0);
      if (added.length) {
        expect(better(added[0]!, removed[0]!)).toBe(true);
        for (const id of old.batters) if (id !== removed[0]) expect(compareStrength(playerById(FILE, id), playerById(FILE, removed[0]!))).toBeGreaterThanOrEqual(0);
      }
    }
    const ids = allIds(after);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('battle 2 grows pitchers, and cities you own never change', () => {
    const one = endBattle(attack(start(5), 'SF'), 9, 3);
    const two = endBattle(attack(one, 'LA'), 1, 3);
    for (const c of CITIES) {
      if (one.owner[c.id] === 'you') {
        expect(two.cities[c.id]).toEqual({ batters: [], pitchers: [] });
        continue;
      }
      expect(two.cities[c.id]!.batters).toEqual(one.cities[c.id]!.batters);
    }
    expect(two.lastReport!.grew.some((id) => two.cities[id]!.pitchers.join() !== one.cities[id]!.pitchers.join())).toBe(true);
  });

  it('stops when the reserve has no one better', () => {
    let s = start(5);
    for (let i = 0; i < 80; i++) s = endBattle(attack(s, 'SF'), 0, 1);
    const last = endBattle(attack(s, 'SF'), 0, 1);
    expect(last.lastReport!.grew).toEqual([]);
  });
});

describe('market and roster', () => {
  const won = () => endBattle(attack(start(), 'SF'), 12, 0);

  it('buys at the star price', () => {
    const s = { ...won(), coins: 100 };
    const id = s.market[0]!;
    const b = buy(s, FILE, id);
    expect(b.coins).toBe(100 - C.prices[playerById(FILE, id).stars]);
    expect(price(FILE, id)).toBe(C.prices[playerById(FILE, id).stars]);
    expect(b.roster).toContain(id);
    expect(b.market).not.toContain(id);
  });

  it('refuses without enough coins, players not in the market, or a full roster', () => {
    const s = { ...won(), coins: 0 };
    expectEngineError(() => buy(s, FILE, s.market[0]!), 'NOT_ENOUGH_COINS');
    expectEngineError(() => buy({ ...s, coins: 100 }, FILE, s.roster[0]!), 'NOT_IN_MARKET');
    const pad = Array.from({ length: C.rosterMax - s.roster.length }, (_, i) => `pad${i}`);
    const full = { ...s, coins: 1000, roster: [...s.roster, ...pad] };
    expect(full.roster).toHaveLength(C.rosterMax);
    expectEngineError(() => buy(full, FILE, full.market[0]!), 'ROSTER_FULL');
  });

  it('releases to the market but keeps at least 5 batters and 3 pitchers', () => {
    let s = won();
    const id = s.roster[0]!;
    const r = release(s, FILE, id);
    expect(r.market).toContain(id);
    expect(r.roster).not.toContain(id);
    s = { ...s, roster: [...splitIds(FILE, s.roster).batters.slice(0, 5), ...splitIds(FILE, s.roster).pitchers.slice(0, 3)] };
    expect(canRelease(s, FILE, s.roster[0]!)).toBe(false);
    expectEngineError(() => release(s, FILE, s.roster[0]!), 'ROSTER_TOO_SMALL');
  });

  it('nothing can be bought or released during a battle', () => {
    const s = attack({ ...won(), coins: 100 }, 'LA');
    expectEngineError(() => buy(s, FILE, s.market[0]!), 'BATTLE_IN_PROGRESS');
    expectEngineError(() => release(s, FILE, s.roster[0]!), 'BATTLE_IN_PROGRESS');
  });
});

describe('player strength', () => {
  it('computes OPS from rates', () => {
    const b = playerById(FILE, FILE.players[0]!.id);
    const ops = ratesOps(b);
    expect(ops).toBeGreaterThan(0.3);
    expect(ops).toBeLessThan(1.5);
  });

  it('ranks stars first, then OPS the right way for each kind', () => {
    const [a, b] = FILE.players.filter((p) => p.kind === 'pitcher' && p.stars === 3);
    const lowOps = ratesOps(a!) < ratesOps(b!) ? a! : b!;
    const highOps = lowOps === a ? b! : a!;
    if (ratesOps(a!) !== ratesOps(b!)) expect(compareStrength(lowOps, highOps)).toBeGreaterThan(0);
    const five = FILE.players.find((p) => p.kind === 'pitcher' && p.stars === 5)!;
    expect(compareStrength(five, lowOps)).toBeGreaterThan(0);
  });
});
