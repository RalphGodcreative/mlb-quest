// Battle screen, flip and result (SCREEN_SPEC section 3).
import { motion } from 'motion/react';
import { CONFIG } from '../engine/config';
import { isOver, otherSide } from '../engine/battle';
import { OUTCOMES, type Batter, type Pitcher, type Side } from '../engine/types';
import { useGame, useText } from './context';
import { pct, rallyChange, sideNames, signed } from './describe';
import { ScoreBar, SlideIn, useRoleLine } from './parts';

export function FlipScreen() {
  const t = useText();
  const roleLine = useRoleLine();
  const game = useGame((s) => s.game)!;
  const before = useGame((s) => s.before)!;
  const settings = useGame((s) => s.settings)!;
  const next = useGame((s) => s.next);
  const you = settings.you;
  const r = game.log[game.log.length - 1]!;
  const batSide = r.battingSide;
  const pitchSide = otherSide(batSide);
  const batter = game.teams[batSide].batters.find((b) => b.id === r.batterId)!;
  const pitcher = game.teams[pitchSide].pitchers.find((p) => p.id === r.pitcherId)!;
  const who = (side: Side) => (side === you ? t.you : t.cpu);

  const powerNote = (side: Side) => {
    const p = r.powers[side];
    if (!p) return null;
    return <span className="tag tag-power">{r.cancelled ? t.powersCancel : t.powerUsed(t.powers[p])}</span>;
  };

  const matchupRow = (card: Batter | Pitcher, side: Side, label: string, edge: string, index: number) => (
    <SlideIn index={index} className={`row ${edge}`}>
      <span className="row-main">
        <span className="row-sub">
          {who(side)} · {label}
        </span>
        <span className="row-name">{card.name.en}</span>
        <span className="row-sub">{roleLine(card)}</span>
      </span>
      <span className="row-side">
        {powerNote(side)}
        {card.kind === 'pitcher' && r.tired && <span className="tag tag-muted">{t.tired}</span>}
      </span>
    </SlideIn>
  );

  const maxOdds = Math.max(...OUTCOMES.map((o) => r.odds[o]));
  const { change, switchSides } = rallyChange(r, before.rally);
  const afterPower = [r.powers[batSide], r.powers[pitchSide]].find((p) => p && !r.cancelled) ?? null;
  const breakdown = [`${t.results[r.result]} ${signed(CONFIG.points[r.result])}`];
  if (r.rallyBonus) breakdown.push(t.rallyBonusPart);
  if (change === 'starts') breakdown.push(t.rallyStarts);
  else if (change === 'goesOn') breakdown.push(t.rallyGoesOn);
  else if (change === 'ends') breakdown.push(t.rallyEnds);
  else if (before.rally) breakdown.push(t.rallyUnchanged);
  if (switchSides) breakdown.push(t.sidesSwitch);

  return (
    <div className="screen">
      <ScoreBar game={game} you={you} names={sideNames(settings)} duel={r.duel} />
      <main className="content">
        <h2 className="section-label">{t.flipHeading(r.duel + 1)}</h2>
        <ul className="rows">
          {matchupRow(batter, batSide, t.bats, 'edge-yellow', 0)}
          {matchupRow(pitcher, pitchSide, t.pitches, 'edge-navy', 1)}
        </ul>

        <section aria-labelledby="odds-label">
          <h2 id="odds-label" className="section-label">
            {t.finalOdds}
          </h2>
          <ul className="odds">
            {OUTCOMES.map((o) => {
              const tags = [o === r.rolled && t.rolledTag, o === r.result && t.resultTag].filter(Boolean);
              const hit = o === r.result;
              return (
                <li key={o} className={hit ? 'odds-row hit' : 'odds-row'}>
                  <span className="odds-name">
                    {t.results[o]}
                    {tags.map((tag) => (
                      <span key={String(tag)} className={tag === t.resultTag ? 'tag tag-result' : 'tag tag-rolled'}>
                        {tag}
                      </span>
                    ))}
                  </span>
                  <span className="obar" aria-hidden="true">
                    <span style={{ width: `${(r.odds[o] / maxOdds) * 100}%` }} />
                  </span>
                  <span className="odds-pct">{pct(r.odds[o])}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <motion.section
          className="result-panel"
          aria-live="polite"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          {r.rolled !== r.result && afterPower && (
            <p className="chain">
              {t.results[r.rolled]} → {t.powers[afterPower]} →
            </p>
          )}
          <p className="result-word">{t.results[r.result]}</p>
          <p className="result-points">
            <span className="points">{signed(r.points)}</span> {t.pointsFor(who(batSide))}
          </p>
          <p className="breakdown">{breakdown.join(' · ')}</p>
        </motion.section>
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" onClick={next} autoFocus>
          {isOver(game) ? t.seeFinal : t.nextDuel}
        </button>
      </div>
    </div>
  );
}
