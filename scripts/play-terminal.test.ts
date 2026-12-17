import { describe, expect, it } from 'vitest';
import sample from '../src/data/sample-players.json';
import { parsePlayerFile } from '../src/data/validate';
import { playTerminal, type TerminalIO } from './play-terminal';

const SAMPLE = parsePlayerFile(sample);

/** Answers prompts from a script; card prompts get `cardAnswer(turn)`. */
function scriptedIO(setup: string[], cardAnswers: (turn: number) => string, powerAnswer = 'n') {
  const out: string[] = [];
  const queue = [...setup];
  let turn = 0;
  const io: TerminalIO = {
    async ask(prompt) {
      out.push(prompt);
      if (prompt === '> ') return cardAnswers(turn++);
      if (prompt.startsWith('Attach')) return powerAnswer;
      if (queue.length === 0) throw new Error(`unexpected prompt: ${prompt}`);
      return queue.shift()!;
    },
    print(line = '') {
      out.push(line);
    },
  };
  return { io, out };
}

describe('terminal game', () => {
  it('plays a full match from start to finish', async () => {
    // attacker, level 2, HAR v PIN, seed 42, default lineup; always play card 1
    const { io, out } = scriptedIO(['a', '2', 'HAR', 'PIN', '42', 'n'], () => '1');
    const result = await playTerminal(io, SAMPLE);
    expect(result).not.toBeNull();
    expect(result!.state.log).toHaveLength(20);
    expect(result!.state.winner).not.toBeNull();
    const text = out.join('\n');
    expect(text).toMatch(/Not affiliated with or endorsed by MLB/);
    expect(text).toMatch(/Sample players/);
    expect(text).toMatch(/FINAL/);
    expect(out.filter((l) => l.startsWith('RESULT:'))).toHaveLength(20);
  });

  it('is the same match for the same seed and inputs', async () => {
    const run = async () => {
      const { io } = scriptedIO(['d', '1', 'RIV', 'SUM', '7', 'n'], (t) => String((t % 3) + 1), 'y');
      return (await playTerminal(io, SAMPLE))!.state;
    };
    expect(await run()).toEqual(await run());
  });

  it('shows previews, the opponent cards, rejects bad input, and lets you use a power', async () => {
    const answers = ['p 1', 'o', 'zzz', '9', '1'];
    const { io, out } = scriptedIO(['', '', '', '', '5', ''], (t) => answers[t] ?? '1', 'y');
    const result = await playTerminal(io, SAMPLE);
    const text = out.join('\n');
    expect(text).toMatch(/Preview: .* against each card/);
    expect(text).toMatch(/\+power/); // HAR's first batter has Moonshot
    expect(text).toMatch(/Computer pitchers:/);
    expect(text).toMatch(/Enter a card number/);
    expect(result!.state.log[0]!.powers.attacker).toBe('MOONSHOT');
    expect(result!.state.powerSpent.attacker).toBe(true);
  });

  it('lets you pick your own lineup', async () => {
    const { io } = scriptedIO(['a', '1', 'SUM', 'HAR', '3', 'y', '6 5 4 3 2', '4 3 2'], () => '1');
    const result = await playTerminal(io, SAMPLE);
    expect(result!.state.teams.attacker.batters.map((b) => b.id)).toEqual(['sum-b6', 'sum-b5', 'sum-b4', 'sum-b3', 'sum-b2']);
    expect(result!.state.teams.attacker.pitchers.map((p) => p.id)).toEqual(['sum-p4', 'sum-p3', 'sum-p2']);
  });

  it('quits when asked', async () => {
    const { io, out } = scriptedIO(['', '', '', '', '1', ''], () => 'q');
    expect(await playTerminal(io, SAMPLE)).toBeNull();
    expect(out).toContain('Match abandoned.');
  });
});
