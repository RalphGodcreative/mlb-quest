// Play one battle in the terminal against the computer.
//   npm run play
// The text here is English and lives in this script (TECH_SPEC section 8).
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { chooseCard, expectedPoints, viewFor, type AiLevel } from '../src/engine/ai';
import {
  battingSideOf,
  canUsePower,
  duelOdds,
  EngineError,
  isOver,
  legalCards,
  newMatch,
  otherSide,
  roleOf,
  roundOf,
  submitChoice,
  TOTAL_DUELS,
} from '../src/engine/battle';
import { POWER_TIMING } from '../src/engine/powers';
import type { Batter, DuelRecord, GameState, Outcome, Pitcher, PlayerFile, PowerCode, Side, Team } from '../src/engine/types';
import { defaultLineup, loadPlayers, teamCodes, teamPlayers } from './lib/players';

export type TerminalIO = {
  ask(prompt: string): Promise<string>;
  print(line?: string): void;
};

const RESULT_NAMES: Record<Outcome, string> = {
  K: 'Strikeout',
  BB: 'Walk',
  HBP: 'Hit by pitch',
  '1B': 'Single',
  '2B': 'Double',
  '3B': 'Triple',
  HR: 'HOME RUN',
  GO: 'Groundout',
  FO: 'Flyout',
};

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

const POWER_EFFECTS: Record<PowerCode, string> = {
  MOONSHOT: 'home run chance x3',
  NEVER_MISS: 'a strikeout becomes a single',
  FREE_PASS: 'a groundout or flyout becomes a walk',
  EXTRA_GEAR: 'single -> double, double -> triple',
  STRIKEOUT_PITCH: 'strikeout chance x2',
  PINPOINT: 'batter uses league-average rates',
  LOCKDOWN: 'a double, triple or home run becomes a single',
  IRON_ARM: 'regain 3 energy',
};

/** Last name, keeping suffixes: "Jazz Chisholm Jr." -> "Chisholm Jr.". */
export function shortName(full: string): string {
  const parts = full.split(' ');
  const suffix = /^(jr\.?|sr\.?|ii|iii|iv|v)$/i;
  if (parts.length > 2 && suffix.test(parts[parts.length - 1]!)) return parts.slice(-2).join(' ');
  return parts[parts.length - 1]!;
}

const stars = (n: number) => '*'.repeat(n).padEnd(5, '.');
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const rate3 = (x: number | null) => (x === null ? ' -- ' : x.toFixed(3).replace(/^0/, ''));
const signed = (x: number) => `${x >= 0 ? '+' : ''}${x}`;

function cardLine(card: Batter | Pitcher, energy?: number): string {
  const name = card.name.en.padEnd(18);
  const info =
    card.kind === 'batter'
      ? `${card.position.padEnd(3)} bats ${card.bats}`
      : `${card.role}  throws ${card.throws}  energy ${energy ?? card.energy}/${card.energy}`;
  const splits = `vs L ${rate3(card.vs.L.avg)}/${rate3(card.vs.L.ops)}  vs R ${rate3(card.vs.R.avg)}/${rate3(card.vs.R.ops)}`;
  const power = card.power ? `  [${POWER_NAMES[card.power]}]` : '';
  return `${name} ${stars(card.stars)}  ${info.padEnd(30)} ${splits}${power}`;
}

function halfLabel(duel: number, you: Side): string {
  const round = roundOf(duel) + 1;
  const bat = battingSideOf(duel);
  const inHalf = (duel % 5) + 1;
  return `Round ${round}, ${duel % 10 < 5 ? 'first' : 'second'} half, duel ${inHalf} of 5 - ${bat === you ? 'you bat' : 'you pitch'}`;
}

function printBoard(io: TerminalIO, s: GameState, you: Side): void {
  const cpu = otherSide(you);
  const energy = (side: Side) =>
    s.teams[side].pitchers.map((p) => `${shortName(p.name.en)} ${s.energy[side][p.id]}`).join(', ');
  const power = (side: Side) => {
    const holder = [...s.teams[side].batters, ...s.teams[side].pitchers].find((p) => p.power);
    if (!holder) return 'none';
    return s.powerSpent[side] ? 'spent' : `${POWER_NAMES[holder.power!]} ready`;
  };
  io.print('');
  io.print('='.repeat(72));
  io.print(`${halfLabel(s.duel, you)}   (duel ${s.duel + 1} of ${TOTAL_DUELS})`);
  io.print(`Score: You ${s.scores[you]}  Computer ${s.scores[cpu]}   Rally: ${s.rally ? 'ON (+1 if the batter reaches base)' : 'off'}`);
  io.print(`Your energy: ${energy(you)}   Superpower: ${power(you)}`);
  io.print(`CPU energy:  ${energy(cpu)}   Superpower: ${power(cpu)}`);
  const bat = battingSideOf(s.duel);
  const unused = legalCards(s, bat).map((b) => shortName(b.name.en)).join(', ');
  io.print(`${bat === you ? 'Your' : 'CPU'} batters still to bat this round: ${unused}`);
}

function previewLines(s: GameState, you: Side, card: Batter | Pitcher): string[] {
  const cpu = otherSide(you);
  const batting = roleOf(s, you) === 'batting';
  const lines = [`Preview: ${card.name.en} against each card the computer could play`];
  lines.push(`  ${'Opponent'.padEnd(22)} ${'Exp. pts'.padStart(8)}  ${'K'.padStart(6)} ${'BB'.padStart(6)} ${'1B'.padStart(6)} ${'XBH'.padStart(6)} ${'HR'.padStart(6)} ${'Out'.padStart(6)}`);
  const usePower = canUsePower(s, you, card);
  for (const other of legalCards(s, cpu)) {
    const batter = (batting ? card : other) as Batter;
    const pitcher = (batting ? other : card) as Pitcher;
    const pitchSide = batting ? cpu : you;
    const variants: [string, PowerCode | null][] = [['', null]];
    if (usePower) variants.push([' +power', card.power!]);
    for (const [label, power] of variants) {
      const { odds } = duelOdds({
        league: s.league,
        batter,
        pitcher,
        pitcherEnergy: s.energy[pitchSide][pitcher.id] ?? 0,
        batterPower: batting ? power : null,
        pitcherPower: batting ? null : power,
      });
      const after = power && POWER_TIMING[power] === 'afterRoll' ? power : null;
      const exp = expectedPoints(odds, s.rally, after);
      const name = (other.name.en + label).padEnd(22);
      const cells = [odds.K, odds.BB + odds.HBP, odds['1B'], odds['2B'] + odds['3B'], odds.HR, odds.GO + odds.FO]
        .map((x) => pct(x).padStart(6))
        .join(' ');
      lines.push(`  ${name} ${exp.toFixed(2).padStart(8)}  ${cells}`);
    }
  }
  lines.push('  Exp. pts = average points for the batting side. Odds include before-roll effects;');
  lines.push('  "+power" rows also count after-roll effects in Exp. pts.');
  return lines;
}

function flipLines(s: GameState, r: DuelRecord, you: Side): string[] {
  const batTeam = s.teams[r.battingSide];
  const pitchTeam = s.teams[otherSide(r.battingSide)];
  const batter = batTeam.batters.find((b) => b.id === r.batterId)!;
  const pitcher = pitchTeam.pitchers.find((p) => p.id === r.pitcherId)!;
  const who = (side: Side) => (side === you ? 'You' : 'CPU');
  const lines = ['', '--- FLIP ---'];
  lines.push(`${who(r.battingSide)} bat: ${batter.name.en}   v   ${who(otherSide(r.battingSide))} pitch: ${pitcher.name.en}${r.tired ? ' (TIRED)' : ''}`);
  const used = (['attacker', 'defender'] as const).filter((side) => r.powers[side]);
  for (const side of used) lines.push(`${who(side)} used ${POWER_NAMES[r.powers[side]!]}: ${POWER_EFFECTS[r.powers[side]!]}`);
  if (r.cancelled) lines.push('Both superpowers cancel each other out. Both are spent.');
  const o = r.odds;
  lines.push(
    `Odds: K ${pct(o.K)}  BB ${pct(o.BB)}  HBP ${pct(o.HBP)}  1B ${pct(o['1B'])}  2B ${pct(o['2B'])}  3B ${pct(o['3B'])}  HR ${pct(o.HR)}  GO ${pct(o.GO)}  FO ${pct(o.FO)}`,
  );
  if (r.rolled !== r.result) lines.push(`Rolled: ${RESULT_NAMES[r.rolled]} -> changed by superpower to ${RESULT_NAMES[r.result]}`);
  const bonus = r.rallyBonus ? ' (includes +1 rally bonus)' : '';
  lines.push(`RESULT: ${RESULT_NAMES[r.result]}   ${signed(r.points)} point${Math.abs(r.points) === 1 ? '' : 's'} for ${who(r.battingSide)}${bonus}`);
  return lines;
}

async function askChoice<T>(io: TerminalIO, prompt: string, parse: (answer: string) => T | undefined): Promise<T> {
  for (;;) {
    const answer = (await io.ask(prompt)).trim();
    const value = parse(answer);
    if (value !== undefined) return value;
    io.print('Sorry, that is not a valid answer.');
  }
}

async function pickLineup(io: TerminalIO, file: PlayerFile, team: string): Promise<Team> {
  const { batters, pitchers } = teamPlayers(file, team);
  const pick = async <T extends Batter | Pitcher>(list: T[], count: number, label: string): Promise<T[]> => {
    io.print(`${label} (pick ${count}):`);
    list.forEach((c, i) => io.print(`  ${String(i + 1).padStart(2)}) ${cardLine(c)}`));
    return askChoice(io, `Enter ${count} numbers separated by spaces: `, (a) => {
      const nums = a.split(/[\s,]+/).filter(Boolean).map(Number);
      if (nums.length !== count || new Set(nums).size !== count) return undefined;
      if (nums.some((x) => !Number.isInteger(x) || x < 1 || x > list.length)) return undefined;
      return nums.map((x) => list[x - 1]!);
    });
  };
  return { batters: await pick(batters, 5, 'Batters'), pitchers: await pick(pitchers, 3, 'Pitchers') };
}

export type PlayResult = { state: GameState; you: Side } | null;

export async function playTerminal(io: TerminalIO, file: PlayerFile = loadPlayers()): Promise<PlayResult> {
  io.print('MLB Conquest - battle (terminal version)');
  io.print(file.source === 'sample' ? 'Sample players (made up)' : `MLB ${file.season} season, stats fetched ${file.fetchedAt?.slice(0, 10)}`);
  io.print('Not affiliated with or endorsed by MLB.');
  io.print('');

  const you = await askChoice(io, 'Play as (a)ttacker or (d)efender? [a] ', (a): Side | undefined =>
    a === '' || a === 'a' ? 'attacker' : a === 'd' ? 'defender' : undefined,
  );
  const level = await askChoice(io, 'Computer level, 1 (random) or 2 (smart)? [2] ', (a): AiLevel | undefined =>
    a === '' || a === '2' ? 2 : a === '1' ? 1 : undefined,
  );
  const codes = teamCodes(file);
  io.print(`Teams: ${codes.join(', ')}`);
  const team = (prompt: string, fallback: string) =>
    askChoice(io, `${prompt} [${fallback}] `, (a) => {
      const code = a === '' ? fallback : a.toUpperCase();
      return codes.includes(code) ? code : undefined;
    });
  const yourTeam = await team('Your team?', codes[0]!);
  const cpuTeam = await team('Computer team?', codes.find((c) => c !== yourTeam) ?? codes[0]!);
  const randomSeed = Math.floor(Math.random() * 1_000_000);
  const seed = await askChoice(io, `Seed? [${randomSeed}] `, (a) => {
    if (a === '') return randomSeed;
    const n = Number(a);
    return Number.isInteger(n) && n >= 0 ? n : undefined;
  });
  const custom = await askChoice(io, 'Pick your own lineup? (y/N) ', (a) =>
    a === '' || a === 'n' ? false : a === 'y' ? true : undefined,
  );
  const yourLineup = custom ? await pickLineup(io, file, yourTeam) : defaultLineup(file, yourTeam);
  const cpuLineup = defaultLineup(file, cpuTeam);

  const cpu = otherSide(you);
  let state = newMatch({
    seed,
    league: file.league,
    attacker: you === 'attacker' ? yourLineup : cpuLineup,
    defender: you === 'defender' ? yourLineup : cpuLineup,
  });
  let cpuRng = (seed * 2654435761 + 12345) >>> 0;
  io.print('');
  io.print(`Seed ${seed}. You are the ${you} (${yourTeam}) v computer level ${level} (${cpuTeam}).`);
  io.print('The attacker bats first. The defender wins ties.');

  while (!isOver(state)) {
    printBoard(io, state, you);
    const cards = legalCards(state, you);
    const batting = roleOf(state, you) === 'batting';
    io.print(batting ? 'Your batters:' : 'Your pitchers:');
    cards.forEach((c, i) => io.print(`  ${i + 1}) ${cardLine(c, c.kind === 'pitcher' ? state.energy[you][c.id] : undefined)}`));
    io.print('Enter a number to play that card, "p <number>" to preview its odds, "o" to see the computer\'s cards, or "q" to quit.');

    let card: Batter | Pitcher | undefined;
    while (!card) {
      const answer = (await io.ask('> ')).trim().toLowerCase();
      if (answer === 'q') {
        io.print('Match abandoned.');
        return null;
      }
      if (answer === 'o') {
        const theirs = legalCards(state, cpu);
        io.print(roleOf(state, cpu) === 'batting' ? 'Computer batters still to bat:' : 'Computer pitchers:');
        for (const c of theirs) io.print(`  ${cardLine(c, c.kind === 'pitcher' ? state.energy[cpu][c.id] : undefined)}`);
        continue;
      }
      const preview = /^p\s*(\d+)$/.exec(answer);
      if (preview) {
        const c = cards[Number(preview[1]) - 1];
        if (c) for (const line of previewLines(state, you, c)) io.print(line);
        else io.print('No card with that number.');
        continue;
      }
      const n = Number(answer);
      card = Number.isInteger(n) ? cards[n - 1] : undefined;
      if (!card) io.print('Enter a card number, "p <number>", "o" or "q".');
    }

    let usePower = false;
    if (canUsePower(state, you, card)) {
      const p = card.power!;
      usePower = await askChoice(io, `Attach ${POWER_NAMES[p]} (${POWER_EFFECTS[p]})? You can use one superpower per match. (y/N) `, (a) =>
        a === '' || a === 'n' ? false : a === 'y' ? true : undefined,
      );
    }

    try {
      state = submitChoice(state, you, { cardId: card.id, usePower });
      // The computer chooses from its limited view, which never shows your face-down card.
      const decision = chooseCard(level, viewFor(state, cpu), cpuRng);
      cpuRng = decision.rng;
      state = submitChoice(state, cpu, decision.choice);
    } catch (e) {
      if (e instanceof EngineError) {
        io.print(`Not allowed: ${e.code}`);
        continue;
      }
      throw e;
    }
    for (const line of flipLines(state, state.log[state.log.length - 1]!, you)) io.print(line);
  }

  io.print('');
  io.print('='.repeat(72));
  io.print('FINAL');
  for (const side of [you, cpu]) {
    const halves = [0, 1].map((round) =>
      state.log.filter((r) => r.round === round && r.battingSide === side).reduce((a, r) => a + r.points, 0),
    );
    io.print(`  ${side === you ? 'You     ' : 'Computer'}  round 1: ${String(halves[0]).padStart(3)}   round 2: ${String(halves[1]).padStart(3)}   total: ${state.scores[side]}`);
  }
  const tie = state.scores.attacker === state.scores.defender;
  io.print(state.winner === you ? 'You win!' : 'The computer wins.');
  if (tie) io.print('(Tied score: the defender wins ties.)');
  return { state, you };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Queue lines as they arrive, so typed and piped input both work.
  const rl = createInterface({ input: process.stdin });
  const lines: string[] = [];
  const waiting: ((line: string | null) => void)[] = [];
  let closed = false;
  rl.on('line', (line) => (waiting.length ? waiting.shift()!(line) : lines.push(line)));
  rl.on('close', () => {
    closed = true;
    while (waiting.length) waiting.shift()!(null);
  });
  const io: TerminalIO = {
    async ask(q) {
      process.stdout.write(q);
      const line = lines.length ? lines.shift()! : closed ? null : await new Promise<string | null>((r) => waiting.push(r));
      if (line === null) {
        console.log('\nInput ended.');
        process.exit(0);
      }
      if (!process.stdin.isTTY) console.log(line); // echo piped input
      return line;
    },
    print: (line = '') => console.log(line),
  };
  playTerminal(io)
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => rl.close());
}
