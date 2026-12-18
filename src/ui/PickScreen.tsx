// Battle screen, picking a card (SCREEN_SPEC section 2). Covers both batting and pitching turns.
import { useMemo, useState } from 'react';
import { canUsePower, legalCards, otherSide, roleOf } from '../engine/battle';
import { previewDuel } from '../engine/preview';
import type { Batter, GameState, Pitcher, Side } from '../engine/types';
import { useGame, useText } from './context';
import { sideNames, signedDecimal } from './describe';
import { EnergyBars, ScoreBar, SlideIn, Splits, Stars, useRoleLine } from './parts';

function OpponentStrip({ game, cpu }: { game: GameState; cpu: Side }) {
  const t = useText();
  const roleLine = useRoleLine();
  const cards = legalCards(game, cpu);
  const batting = roleOf(game, cpu) === 'batting';
  return (
    <section className="strip" aria-labelledby="strip-label">
      <div className="strip-head">
        <h2 id="strip-label" className="section-label">
          {batting ? t.cpuBatters : t.cpuPitchers}
        </h2>
        <span className="choosing">
          <span className="dot" aria-hidden="true">
            ●
          </span>{' '}
          {t.choosing}
        </span>
      </div>
      <ul className="strip-cards">
        {cards.map((c, i) => (
          <SlideIn key={c.id} index={i} className="strip-card">
            <span className="strip-name">{c.name.en}</span>
            <span className="row-sub">{roleLine(c)}</span>
            {c.kind === 'pitcher' && <EnergyBars left={game.energy[cpu][c.id] ?? 0} max={c.energy} />}
            {c.power && c.stars === 5 && <span className="power-label">{t.powers[c.power]}</span>}
          </SlideIn>
        ))}
      </ul>
    </section>
  );
}

function Preview({ game, you, card }: { game: GameState; you: Side; card: Batter | Pitcher }) {
  const t = useText();
  const rows = useMemo(() => previewDuel(game, you, card), [game, you, card]);
  const batting = roleOf(game, you) === 'batting';
  const hasPower = rows.some((r) => r.withPower);
  const max = Math.max(0.5, ...rows.flatMap((r) => [r.plain.expected, r.withPower?.expected ?? 0]));
  return (
    <div className="preview">
      <p className="preview-head">{batting ? t.previewYouBat : t.previewYouPitch}</p>
      <table className="preview-table">
        <thead>
          <tr>
            <th scope="col" className="visually-hidden">
              {batting ? t.cpuPitchers : t.cpuBatters}
            </th>
            <th scope="col">{t.previewHeading}</th>
            {hasPower && <th scope="col">{t.previewPower}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.opponent.id}>
              <th scope="row" className="preview-name">
                {r.opponent.name.en}
                {r.plain.tired && <span className="tag tag-muted">{t.tired}</span>}
              </th>
              <td>
                <span className="preview-cell">
                  <span className="pbar" aria-hidden="true">
                    <span style={{ width: `${(Math.max(0, r.plain.expected) / max) * 100}%` }} />
                  </span>
                  <span className="pnum">{signedDecimal(r.plain.expected)}</span>
                </span>
              </td>
              {hasPower && <td className="pnum">{r.withPower ? signedDecimal(r.withPower.expected) : ''}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PickScreen() {
  const t = useText();
  const roleLine = useRoleLine();
  const game = useGame((s) => s.game)!;
  const settings = useGame((s) => s.settings)!;
  const play = useGame((s) => s.play);
  const you = settings.you;
  const cpu = otherSide(you);
  const batting = roleOf(game, you) === 'batting';
  const mine = legalCards(game, you);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attach, setAttach] = useState(false);
  const selected = mine.find((c) => c.id === selectedId) ?? null;
  const powerAllowed = selected ? canUsePower(game, you, selected) : false;

  const select = (id: string) => {
    setSelectedId(id);
    setAttach(false);
  };

  return (
    <div className="screen">
      <ScoreBar game={game} you={you} names={sideNames(settings)} duel={game.duel} />
      <main className="content">
        <OpponentStrip game={game} cpu={cpu} />
        <section aria-labelledby="mine-label">
          <h2 id="mine-label" className="section-label">
            {batting ? t.yourBatters : t.yourPitchers}
          </h2>
          <ul className="rows">
            {mine.map((c, i) => {
              const on = c.id === selectedId;
              return (
                <SlideIn key={c.id} index={i}>
                  <button
                    type="button"
                    className={on ? 'row row-btn selected' : 'row row-btn'}
                    aria-pressed={on}
                    onClick={() => select(c.id)}
                  >
                    <span className="row-main">
                      <span className="row-name">{c.name.en}</span>
                      <span className="row-sub">
                        {roleLine(c)}
                        {c.power && c.stars === 5 && <span className="power-label">{t.powers[c.power]}</span>}
                      </span>
                    </span>
                    <span className="row-side">
                      <Stars n={c.stars} />
                      {c.kind === 'pitcher' ? <EnergyBars left={game.energy[you][c.id] ?? 0} max={c.energy} /> : null}
                      <Splits card={c} />
                    </span>
                  </button>
                  {on && <Preview game={game} you={you} card={c} />}
                </SlideIn>
              );
            })}
          </ul>
        </section>
      </main>
      <div className="action-bar">
        {selected && powerAllowed && (
          <label className="attach">
            <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
            <span>{t.attach(t.powers[selected.power!], t.powerEffects[selected.power!])}</span>
          </label>
        )}
        <button
          type="button"
          className="main-btn"
          disabled={!selected}
          onClick={() => selected && play({ cardId: selected.id, usePower: attach && powerAllowed })}
        >
          {selected ? t.playFaceDown : t.pickACard}
        </button>
      </div>
    </div>
  );
}

