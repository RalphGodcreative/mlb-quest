// Balance report: plays many computer-vs-computer matches (BATTLE_SPEC sections 10 and 12).
//   npm run simulate -- [--n 10000] [--level 1|2] [--seed 1]
// Campaign report (CONQUEST_SPEC): a computer player plays whole campaigns.
//   npm run simulate -- --campaign [--n 20] [--level 1|2] [--seed 1]
import { pathToFileURL } from 'node:url';
import type { AiLevel } from '../src/engine/ai';
import { CONFIG } from '../src/engine/config';
import { BATTER_POWERS, PITCHER_POWERS, type PlayerFile, type PowerCode, type Side } from '../src/engine/types';
import { defaultLineup, loadPlayers, teamCodes } from './lib/players';
import { CAMPAIGN_START_CITIES, runCampaign } from './lib/campaign-bot';
import { runMatches } from './lib/run';
import { TEST_LEAGUE, testTeam, type Tier } from './lib/synthetic';

/** `file` is the player data for section 5; by default the game's active data. */
export type SimOptions = { n: number; level: AiLevel; seed: number; file?: PlayerFile; campaign?: boolean };

const POWER_NAMES: Record<PowerCode, string> = {
  MOONSHOT: 'Moonshot',
  NEVER_MISS: 'Never Miss',
  FREE_PASS: 'Free Pass',
  EXTRA_GEAR: 'Extra Gear',
  STRIKEOUT_PITCH: 'Strikeout Pitch',
  PINPOINT: 'Pinpoint',
  LOCKDOWN: 'Lockdown',
  IRON_ARM: 'Iron Arm',
};

/** Spec section 10 results, for comparison. */
const SPEC_STRENGTH: Record<Exclude<Tier, 'average'>, number> = { good: 63, elite: 74, weak: 31 };
const SPEC_POWER: Record<PowerCode, number> = {
  FREE_PASS: 7.0,
  NEVER_MISS: 5.6,
  MOONSHOT: 2.7,
  STRIKEOUT_PITCH: 1.9,
  EXTRA_GEAR: 0.9,
  PINPOINT: 0.9,
  LOCKDOWN: 0.6,
  IRON_ARM: 0.6,
};

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const pts = (x: number) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}`;
const row = (cells: string[], widths: number[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 10)).join('  ');

/** Team A's win rate over n matches, half as attacker and half as defender, same seeds for any team A. */
function bothRoles(
  n: number,
  seed: number,
  a: ReturnType<typeof testTeam>,
  b: ReturnType<typeof testTeam>,
  levels: Record<Side, AiLevel>,
): { winRate: number } {
  const half = Math.max(1, Math.floor(n / 2));
  const asAtt = runMatches(half, seed, TEST_LEAGUE, a, b, levels);
  const asDef = runMatches(half, seed + 1_000_000, TEST_LEAGUE, b, a, levels);
  const wins = asAtt.attackerWins + (asDef.matches - asDef.attackerWins);
  return { winRate: wins / (asAtt.matches + asDef.matches) };
}

export function simulate(options: SimOptions, print: (line: string) => void): void {
  const { n, level, seed } = options;
  const levels = { attacker: level, defender: level };
  const started = Date.now();
  const margin = 1.96 * Math.sqrt(0.25 / n);

  print(`Balance report: ${n.toLocaleString('en-US')} matches per test, computer level ${level}, seed ${seed}`);
  print(`Win rates are accurate to about ±${(margin * 100).toFixed(1)} points.`);

  // 1. Baseline
  print('');
  print('1. Baseline: league-average attacker v league-average defender');
  const base = runMatches(n, seed, TEST_LEAGUE, testTeam('average'), testTeam('average'), levels);
  print(`   Average score: attacker ${(base.attackerPoints / n).toFixed(2)}, defender ${(base.defenderPoints / n).toFixed(2)}   (spec: about 5.5 each)`);
  print(`   Attacker wins ${pct(base.attackerWins / n)}   (spec: 47%)`);
  print(`   Ties ${pct(base.ties / n)}   (spec: about 6%)`);

  // 2. Team strength
  print('');
  print('2. Team strength: attacker tier v league-average defender');
  const w2 = [10, 14, 8];
  print('   ' + row(['Attacker', 'Attacker wins', 'Spec'], w2));
  for (const tier of ['good', 'elite', 'weak'] as const) {
    const t = runMatches(n, seed, TEST_LEAGUE, testTeam(tier), testTeam('average'), levels);
    print('   ' + row([tier, pct(t.attackerWins / n), `${SPEC_STRENGTH[tier]}%`], w2));
  }

  // 3. Superpowers
  print('');
  print('3. Superpowers: good team with one elite batter and one elite pitcher v a good team');
  print('   Added win chance with the superpower, compared with the same team without it.');
  print('   Each team plays half its matches as attacker and half as defender.');
  const w3 = [16, 12, 12, 10, 10];
  print('   ' + row(['Superpower', 'Without', 'With', 'Added', 'Spec'], w3));
  const opponent = testTeam('good');
  const without = bothRoles(n, seed, testTeam('good', { star: 'elite' }), opponent, levels);
  for (const power of [...BATTER_POWERS, ...PITCHER_POWERS]) {
    const withPower = bothRoles(n, seed, testTeam('good', { star: 'elite', power }), opponent, levels);
    print(
      '   ' +
        row(
          [POWER_NAMES[power], pct(without.winRate), pct(withPower.winRate), pts(withPower.winRate - without.winRate), `+${SPEC_POWER[power].toFixed(1)}`],
          w3,
        ),
    );
  }
  if (level === 1) {
    print('   Level 1 attaches a superpower at random (chance per allowed duel:');
    print(`   ${pct(CONFIG.ai.level1PowerChance)}), so some matches never use it. Use --level 2 for timed use.`);
  }

  // 4. Energy
  print('');
  print('4. Energy: league-average team with 3 energy too few v a full one');
  const full = bothRoles(n, seed, testTeam('average'), testTeam('average'), levels);
  const short = bothRoles(n, seed, testTeam('average', { energies: CONFIG.simulation.shortEnergies }), testTeam('average'), levels);
  print(`   Full energy (${CONFIG.simulation.energies.join('+')}) wins ${pct(full.winRate)}`);
  print(`   Short energy (${CONFIG.simulation.shortEnergies.join('+')}) wins ${pct(short.winRate)}`);
  print(`   Cost: ${pts(short.winRate - full.winRate)} points   (spec: about -2)`);

  // 5. Teams in the game's player data
  print('');
  const file = options.file ?? loadPlayers();
  const codes = teamCodes(file);
  const source = file.source === 'sample' ? 'sample players' : `MLB ${file.season}`;
  print(`5. Teams in the game data (${source}): attacker win rate, default lineups`);
  if (codes.length > 8) {
    print(`   Skipped: ${codes.length} teams is too many for a full table.`);
  } else {
    const perPair = Math.max(1, Math.floor(n / 10));
    print(`   ${perPair.toLocaleString('en-US')} matches per pair. Rows attack, columns defend.`);
    const w5 = [10, ...codes.map(() => 8)];
    print('   ' + row(['', ...codes], w5));
    for (const att of codes) {
      const cells = codes.map((def) => {
        const t = runMatches(perPair, seed, file.league, defaultLineup(file, att), defaultLineup(file, def), levels);
        return pct(t.attackerWins / t.matches);
      });
      print('   ' + row([att, ...cells], w5));
    }
  }

  print('');
  print(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
}

/** Whole campaigns with a computer player on your side (CONQUEST_SPEC). */
export function simulateCampaign(options: SimOptions, print: (line: string) => void): void {
  const { n, level, seed } = options;
  const started = Date.now();
  const file = options.file ?? loadPlayers();
  const max = CONFIG.simulation.campaignMaxBattles;
  print(`Campaign report: ${n} campaigns, computer level ${level} on both sides, seed ${seed}`);
  print('Your side attacks the weakest city in reach, takes every free pitcher, and buys');
  print('the best player it can afford who would make its lineup. Start cities take turns.');
  const runs = Array.from({ length: n }, (_, i) =>
    runCampaign(file, seed + i, level, CAMPAIGN_START_CITIES[i % CAMPAIGN_START_CITIES.length]!, max),
  );
  const won = runs.filter((r) => r.won);
  const battles = won.map((r) => r.battles).sort((a, b) => a - b);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  print('');
  print(`Campaigns won within ${max} battles: ${won.length} of ${n}`);
  if (battles.length) {
    print(`Battles to win: average ${avg(battles).toFixed(1)}, median ${battles[Math.floor(battles.length / 2)]}, fewest ${battles[0]}, most ${battles.at(-1)}`);
  }
  print(`Coins per campaign: earned ${avg(runs.map((r) => r.coinsEarned)).toFixed(0)}, spent ${avg(runs.map((r) => r.coinsSpent)).toFixed(0)}`);
  print(`Free recruits per campaign: ${avg(runs.map((r) => r.freeRecruits)).toFixed(1)}`);
  print('');
  print('Win rate by cities owned when attacking:');
  const buckets = [[1, 5], [6, 10], [11, 15], [16, 19]] as const;
  for (const [lo, hi] of buckets) {
    let played = 0;
    let wins = 0;
    for (const r of runs) {
      let owned = 1;
      for (const w of r.results) {
        if (owned >= lo && owned <= hi) {
          played++;
          wins += w;
        }
        owned += w;
      }
    }
    print(`   ${`${lo}-${hi}`.padEnd(6)} ${played ? pct(wins / played) : '-'.padEnd(5)}   (${played} battles)`);
  }
  print('');
  print(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
}

export function parseArgs(argv: string[]): SimOptions {
  const options: SimOptions = { n: CONFIG.simulation.defaultMatches, level: 1, seed: 1 };
  let nGiven = false;
  for (let i = 0; i < argv.length; i++) {
    const [flag, value] = [argv[i], argv[i + 1]];
    const num = Number(value);
    if (flag === '--campaign') {
      options.campaign = true;
      continue;
    }
    if (flag === '--n' && Number.isInteger(num) && num > 0) (options.n = num), (nGiven = true);
    else if (flag === '--level' && (num === 1 || num === 2)) options.level = num;
    else if (flag === '--seed' && Number.isInteger(num)) options.seed = num;
    else throw new Error(`Unknown or invalid option: ${flag} ${value ?? ''}\nUsage: npm run simulate -- [--campaign] [--n 10000] [--level 1|2] [--seed 1]`);
    i++;
  }
  if (options.campaign && !nGiven) options.n = CONFIG.simulation.defaultCampaigns;
  return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const options = parseArgs(process.argv.slice(2));
    (options.campaign ? simulateCampaign : simulate)(options, (line) => console.log(line));
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
