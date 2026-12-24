// @vitest-environment jsdom
// Plays whole matches through the screens, the way a person would.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { battingSideOf, scoreResult } from '../engine/battle';
import { CONFIG } from '../engine/config';
import { SAMPLE } from '../engine/test-helpers';
import { OUTCOMES } from '../engine/types';
import { en as t } from '../i18n/en';
import { App } from './App';

afterEach(cleanup);

const fixed = (x: number) => () => x;

function quickMatch() {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(t.menu.quick) }));
}

function yourCards() {
  return within(screen.getByRole('region', { name: new RegExp(`${t.yourBatters}|${t.yourPitchers}`) }));
}

/** Play every duel with the first card in the list; returns how many duels were played. */
function playToEnd(opts: { attachPower?: boolean } = {}): number {
  let duels = 0;
  const done = () => screen.queryByRole('button', { name: t.playAgain }) ?? screen.queryByRole('button', { name: t.continue });
  while (!done()) {
    const rows = yourCards().getAllByRole('button');
    fireEvent.click(rows[0]!);
    expect(rows[0]).toHaveProperty('ariaPressed', 'true');
    const attach = screen.queryByRole('checkbox');
    if (attach && opts.attachPower) fireEvent.click(attach);
    fireEvent.click(screen.getByRole('button', { name: t.playFaceDown }));
    duels++;
    expect(screen.getByText(t.finalOdds)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: duels === 20 ? t.seeFinal : t.nextDuel }));
    expect(duels).toBeLessThanOrEqual(20);
  }
  return duels;
}

describe('battle screens', () => {
  it('plays a full match as the attacker against level 2', () => {
    render(<App file={SAMPLE} random={fixed(0.42)} />);
    quickMatch();
    fireEvent.click(screen.getByRole('button', { name: t.setup.start }));
    expect(playToEnd({ attachPower: true })).toBe(20);

    // The final screen: a winner, and a line for each duel whose points add up to the totals.
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(new RegExp(`${t.youWin}|${t.cpuWins}`));
    expect(screen.getAllByRole('listitem').filter((li) => li.className.startsWith('duel'))).toHaveLength(20);
    const totals = [...document.querySelectorAll('.linescore .total')].map((td) => Number(td.textContent));
    const rounds = [...document.querySelectorAll('.linescore tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td:not(.total)')].reduce((a, td) => a + Number(td.textContent), 0),
    );
    expect(rounds).toEqual(totals);
  });

  it('plays a full match as the defender, then returns to setup', () => {
    render(<App file={SAMPLE} random={fixed(0.07)} />);
    quickMatch();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.sides.defender) }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.setup.levels[1]) }));
    fireEvent.click(screen.getByRole('button', { name: t.setup.start }));
    // The defender pitches first.
    expect(screen.getByRole('region', { name: t.yourPitchers })).toBeTruthy();
    expect(screen.getByRole('region', { name: t.cpuBatters })).toBeTruthy();
    expect(playToEnd()).toBe(20);
    fireEvent.click(screen.getByRole('button', { name: t.playAgain }));
    expect(screen.getByRole('button', { name: t.setup.start })).toBeTruthy();
  });

  it('needs exactly 5 batters and 3 pitchers to start', () => {
    render(<App file={SAMPLE} />);
    quickMatch();
    const start = screen.getByRole('button', { name: t.setup.start });
    const batters = within(screen.getByText(t.setup.batters(5, 5)).closest('section')!);
    const picked = batters.getAllByRole('button', { pressed: true });
    fireEvent.click(picked[0]!);
    expect(start).toHaveProperty('disabled', true);
    expect(screen.getByText(t.setup.batters(4, 5))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.setup.resetLineup }));
    expect(start).toHaveProperty('disabled', false);
  });

  it('shows the odds preview and the superpower checkbox only for a 5-star card', () => {
    render(<App file={SAMPLE} random={fixed(0.3)} />);
    quickMatch();
    fireEvent.click(screen.getByRole('button', { name: t.setup.start }));
    const rows = yourCards().getAllByRole('button');
    // HAR's first batter by stars is the 5-star Moonshot hitter.
    fireEvent.click(rows[0]!);
    expect(screen.getByText(t.previewYouBat)).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: new RegExp(t.powers.MOONSHOT) })).toBeTruthy();
    fireEvent.click(rows[1]!);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getAllByRole('img', { name: /Energy \d of \d/ }).length).toBeGreaterThan(0);
  });

  it('puts your card on the plate when you bat and on the mound when you pitch', () => {
    render(<App file={SAMPLE} random={fixed(0.3)} />);
    quickMatch();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.sides.defender) }));
    fireEvent.click(screen.getByRole('button', { name: t.setup.start }));
    const mound = () => within(screen.getByRole('group', { name: t.board.mound }));
    const plate = () => within(screen.getByRole('group', { name: t.board.plate }));
    // Defender pitches first: the computer's batter waits face down at the plate.
    expect(plate().getByText(t.choosing)).toBeTruthy();
    expect(mound().getByText(t.pickACard)).toBeTruthy();
    fireEvent.click(yourCards().getAllByRole('button')[0]!);
    expect(mound().getByText(`${t.you} · ${t.pitches}`)).toBeTruthy();
    // The preview marks the best matchup in words, not only by color.
    expect(within(screen.getByRole('region', { name: t.cpuBatters })).getAllByText(t.board.best).length).toBeGreaterThan(0);
  });

  it('draws each result on the field and shows the on-fire streak only while a rally is on', () => {
    render(<App file={SAMPLE} random={fixed(0.42)} />);
    quickMatch();
    fireEvent.click(screen.getByRole('button', { name: t.setup.start }));
    const byLabel = new Map(OUTCOMES.map((o) => [t.board.flight[o], o]));
    let seenRally = false;
    let rally = false;
    for (let duel = 0; duel < 20; duel++) {
      fireEvent.click(yourCards().getAllByRole('button')[0]!);
      fireEvent.click(screen.getByRole('button', { name: t.playFaceDown }));
      const field = within(screen.getByRole('region', { name: t.board.field }));
      const label = field.getByRole('img', { name: (n) => byLabel.has(n) }).getAttribute('aria-label')!;
      const result = byLabel.get(label);
      expect(result).toBeDefined();
      expect(screen.getByText(t.results[result!], { selector: '.bt-led-word' })).toBeTruthy();
      // The streak shows the rally after this duel: kept by a flyout, ended by an out or the end of a half.
      const halfEnds = (duel + 1) % CONFIG.match.duelsPerHalf === 0;
      rally = halfEnds ? false : scoreResult(rally, result!).rally;
      if (rally) seenRally = true;
      expect(screen.queryByText(t.board.onFire) !== null).toBe(rally);
      if (rally) {
        // You are the attacker, so you bat in the first half of each round.
        const owner = battingSideOf(duel) === 'attacker' ? t.board.yourRally : t.board.cpuRally;
        expect(document.querySelector('.bt-fire')!.textContent).toContain(owner);
      }
      // The field has no rally marker of its own.
      expect(field.queryByText(t.board.onFire)).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: duel === 19 ? t.seeFinal : t.nextDuel }));
    }
    expect(seenRally).toBe(true);
  });
});
