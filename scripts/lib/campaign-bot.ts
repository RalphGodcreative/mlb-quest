// A simple computer player for whole campaigns, used by the simulator to tune coins and growth.
import { chooseCard, viewFor, type AiLevel } from '../../src/engine/ai';
import { isOver, submitChoice } from '../../src/engine/battle';
import {
  attackableCities,
  bestLineup,
  buy,
  canRelease,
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
} from '../../src/engine/campaign';
import { CONFIG } from '../../src/engine/config';
import { compareStrength } from '../../src/engine/lineup';
import { CITIES } from '../../src/engine/map';
import type { GameState, PlayerFile } from '../../src/engine/types';

export type CampaignRun = {
  won: boolean;
  battles: number;
  wins: number;
  /** Win (1) or loss (0) for each battle, in order. */
  results: number[];
  coinsEarned: number;
  coinsSpent: number;
  freeRecruits: number;
};

const stars = (file: PlayerFile, ids: string[]) => ids.reduce((t, id) => t + playerById(file, id).stars, 0);

/** Takes free pitchers, then buys the best affordable player who would make the lineup. */
function shop(s: CampaignState, file: PlayerFile, run: CampaignRun): CampaignState {
  const makeRoom = (st: CampaignState): CampaignState | null => {
    if (st.roster.length < CONFIG.campaign.rosterMax) return st;
    const weakest = [...st.roster].filter((id) => canRelease(st, file, id)).sort((a, b) => compareStrength(playerById(file, a), playerById(file, b)))[0];
    return weakest ? release(st, file, weakest) : null;
  };
  for (const id of [...s.freeOffer]) {
    const room = makeRoom(s);
    if (!room) break;
    s = recruitFree(room, id);
    run.freeRecruits++;
  }
  for (;;) {
    const lineup = bestLineup(file, splitIds(file, s.roster));
    const worst = {
      batter: lineup.batters.reduce((w, p) => (compareStrength(p, w) < 0 ? p : w)),
      pitcher: lineup.pitchers.reduce((w, p) => (compareStrength(p, w) < 0 ? p : w)),
    };
    const pick = s.market
      .map((id) => playerById(file, id))
      .filter((p) => price(file, p.id) <= s.coins && p.stars > worst[p.kind].stars)
      .sort((a, b) => compareStrength(b, a))[0];
    if (!pick) return s;
    const room = makeRoom(s);
    if (!room) return s;
    run.coinsSpent += price(file, pick.id);
    s = buy(room, file, pick.id);
  }
}

function playBattle(s: CampaignState, level: AiLevel, botRng: number): { state: GameState; botRng: number; cpuRng: number } {
  let match = s.battle!.match;
  let cpuRng = s.battle!.cpuRng;
  let rng = botRng;
  while (!isOver(match)) {
    const you = chooseCard(level, viewFor(match, 'attacker'), rng);
    rng = you.rng;
    match = submitChoice(match, 'attacker', you.choice);
    const cpu = chooseCard(level, viewFor(match, 'defender'), cpuRng);
    cpuRng = cpu.rng;
    match = submitChoice(match, 'defender', cpu.choice);
  }
  return { state: match, botRng: rng, cpuRng };
}

export function runCampaign(file: PlayerFile, seed: number, level: AiLevel, startCity: string, maxBattles: number): CampaignRun {
  const run: CampaignRun = { won: false, battles: 0, wins: 0, results: [], coinsEarned: 0, coinsSpent: 0, freeRecruits: 0 };
  let s = newCampaign({ file, seed, level, startCity });
  let botRng = (seed * 2654435761) >>> 0;
  while (!isVictory(s) && s.battles < maxBattles) {
    // Attack the weakest city in reach.
    const target = attackableCities(s).sort((a, b) => {
      const ta = s.cities[a]!;
      const tb = s.cities[b]!;
      return stars(file, [...ta.batters, ...ta.pitchers]) - stars(file, [...tb.batters, ...tb.pitchers]);
    })[0]!;
    s = startAttack(s, file, target, bestLineup(file, splitIds(file, s.roster)));
    const played = playBattle(s, level, botRng);
    botRng = played.botRng;
    s = finishAttack(updateBattle(s, played.state, played.cpuRng), file);
    const report = s.lastReport!;
    run.results.push(report.won ? 1 : 0);
    if (report.won) run.wins++;
    if (report.coins > 0) run.coinsEarned += report.coins;
    s = shop(s, file, run);
  }
  run.battles = s.battles;
  run.won = isVictory(s);
  return run;
}

export const CAMPAIGN_START_CITIES = CITIES.map((c) => c.id);
