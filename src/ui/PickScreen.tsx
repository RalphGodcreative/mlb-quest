// Battle screen, picking a card (SCREEN_SPEC section 2): the Diamond Board.
// Covers both batting and pitching turns.
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { canUsePower, legalCards, otherSide, roleOf } from '../engine/battle';
import { previewDuel, type PreviewRow } from '../engine/preview';
import type { GameState, Side } from '../engine/types';
import { BackCard, EmptySlot, Field, FieldCard, SplitLine } from './battle/Field';
import { Scoreboard } from './battle/Scoreboard';
import { useGame, useText } from './context';
import { sideNames, signedDecimal } from './describe';
import { EnergyBars, Stars, useRoleLine } from './parts';

function Bullpen({ game, cpu, rows, attach }: { game: GameState; cpu: Side; rows: PreviewRow[] | null; attach: boolean }) {
  const t = useText();
  const roleLine = useRoleLine();
  const cards = legalCards(game, cpu);
  const batting = roleOf(game, cpu) === 'batting';
  // The number that counts: the batting side's expected points. When you pitch, lower is better for you.
  const value = (r: PreviewRow) => (attach && r.withPower ? r.withPower : r.plain).expected;
  const youBat = !batting;
  const best = rows && rows.length > 1 ? (youBat ? Math.max : Math.min)(...rows.map(value)) : null;
  return (
    <section className="bt-pen" aria-labelledby="pen-label">
      <div className="bt-pen-head">
        <h2 id="pen-label" className="bt-label">
          {batting ? t.cpuBatters : t.cpuPitchers}
        </h2>
        <span className="bt-choosing">
          <span className="dot" aria-hidden="true">
            ●
          </span>{' '}
          {t.choosing}
        </span>
      </div>
      {rows && <p className="bt-pen-note">{youBat ? t.previewYouBat : t.previewYouPitch}</p>}
      <ul className="bt-pen-cards">
        {cards.map((c, i) => {
          const r = rows?.find((x) => x.opponent.id === c.id) ?? null;
          const isBest = r !== null && best !== null && value(r) === best;
          return (
            <motion.li
              key={c.id}
              className={isBest ? 'bt-chip best' : 'bt-chip'}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
            >
              <span className="bt-chip-name">{c.name.en}</span>
              <span className="bt-chip-sub">
                {roleLine(c)} <Stars n={c.stars} />
              </span>
              {c.kind === 'pitcher' && <EnergyBars left={game.energy[cpu][c.id] ?? 0} max={c.energy} />}
              {c.power && c.stars === 5 && <span className="bt-power">◆ {t.powers[c.power]}</span>}
              {r && (
                <span className="bt-chip-pts">
                  <span className="visually-hidden">{t.previewHeading}: </span>
                  <span className="num">{signedDecimal(r.plain.expected)}</span>
                  {r.withPower && (
                    <span className="pw">
                      {t.previewPower} {signedDecimal(r.withPower.expected)}
                    </span>
                  )}
                  {isBest && <span className="bt-best">{t.board.best}</span>}
                  {r.plain.tired && <span className="bt-tired">{t.tired}</span>}
                </span>
              )}
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

export function PickScreen() {
  const t = useText();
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
  const rows = useMemo(() => (selected ? previewDuel(game, you, selected) : null), [game, you, selected]);

  const select = (id: string) => {
    setSelectedId(id);
    setAttach(false);
  };

  const yourSpot = selected ? (
    <motion.div key={selected.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <FieldCard card={selected} who={`${t.you} · ${batting ? t.bats : t.pitches}`} edge="yellow" split={<SplitLine card={selected} hands={['L', 'R']} />}>
        {attach && powerAllowed && <span className="bt-power">◆ {t.powers[selected.power!]}</span>}
      </FieldCard>
    </motion.div>
  ) : (
    <EmptySlot label={t.pickACard} />
  );
  const theirSpot = <BackCard label={t.choosing} />;

  return (
    <div className="screen bt bt-pick">
      <Scoreboard game={game} you={you} names={sideNames(settings)} duel={game.duel} />
      <main className="bt-content">
        <Bullpen game={game} cpu={cpu} rows={rows} attach={attach && powerAllowed} />
        <Field plate={batting ? yourSpot : theirSpot} mound={batting ? theirSpot : yourSpot} rally={game.rally} />
      </main>
      {/* The hand sits in the bottom bar, next to the button, so it never scrolls away. */}
      <div className="action-bar bt-action">
        <section className="bt-hand" aria-labelledby="hand-label">
          <h2 id="hand-label" className="bt-label">
            {batting ? t.yourBatters : t.yourPitchers}
          </h2>
          <ul className="bt-hand-cards">
            {mine.map((c, i) => {
              const on = c.id === selectedId;
              return (
                <motion.li key={c.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.05 }}>
                  <button type="button" className={on ? 'bt-card on' : 'bt-card'} aria-pressed={on} onClick={() => select(c.id)}>
                    <span className="bt-card-pos">{c.kind === 'batter' ? c.position : c.role}</span>
                    <Stars n={c.stars} />
                    <span className="bt-card-name">{c.name.en}</span>
                    <span className="bt-card-hand">{c.kind === 'batter' ? t.handBats(c.bats) : t.handThrows(c.throws)}</span>
                    {c.kind === 'pitcher' && <EnergyBars left={game.energy[you][c.id] ?? 0} max={c.energy} />}
                    {c.power && c.stars === 5 && <span className="bt-power">◆ {t.powers[c.power]}</span>}
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </section>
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
