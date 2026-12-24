// Battle screen, flip and result (SCREEN_SPEC section 3): both cards face up on the field,
// the ball's flight, the LED result board and the final odds.
import { motion } from 'motion/react';
import { CONFIG } from '../engine/config';
import { isOver, otherSide } from '../engine/battle';
import { OUTCOMES, type Side } from '../engine/types';
import { Field, FieldCard, SplitLine } from './battle/Field';
import { Scoreboard } from './battle/Scoreboard';
import { useGame, useText } from './context';
import { pct, rallyChange, sideNames, signed } from './describe';

export function FlipScreen() {
  const t = useText();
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
  const batterSide = batter.bats === 'S' ? (pitcher.throws === 'L' ? 'R' : 'L') : batter.bats;

  const powerNote = (side: Side) => {
    const p = r.powers[side];
    if (!p) return null;
    return <span className="bt-power">◆ {r.cancelled ? t.powersCancel : t.powerUsed(t.powers[p])}</span>;
  };

  // The card of whoever was waiting face down turns over; with reduced motion Motion keeps only the fade.
  const flipIn = (side: Side) =>
    side === you
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.3 } }
      : { initial: { opacity: 0, rotateY: 90 }, animate: { opacity: 1, rotateY: 0 }, transition: { duration: 0.5, ease: 'easeOut' as const } };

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

  const plate = (
    <motion.div style={{ transformPerspective: 600 }} {...flipIn(batSide)}>
      <FieldCard card={batter} who={`${who(batSide)} · ${t.bats}`} edge="yellow" split={<SplitLine card={batter} hands={[pitcher.throws]} />}>
        {powerNote(batSide)}
      </FieldCard>
    </motion.div>
  );
  const mound = (
    <motion.div style={{ transformPerspective: 600 }} {...flipIn(pitchSide)}>
      <FieldCard card={pitcher} who={`${who(pitchSide)} · ${t.pitches}`} edge="navy" split={<SplitLine card={pitcher} hands={[batterSide]} />}>
        {powerNote(pitchSide)}
        {r.tired && <span className="bt-tired">{t.tired}</span>}
      </FieldCard>
    </motion.div>
  );

  return (
    <div className="screen bt">
      <Scoreboard game={game} you={you} names={sideNames(settings)} duel={r.duel} />
      <main className="bt-content">
        <h2 className="bt-label">{t.flipHeading(r.duel + 1)}</h2>
        {/* After the duel, so a rally the result started or kept shows on first base. */}
        <Field plate={plate} mound={mound} rally={game.rally} result={r.result} />

        <motion.section
          className="bt-led"
          aria-live="polite"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.9 }}
        >
          <div className="bt-led-main">
            {r.rolled !== r.result && afterPower && (
              <p className="bt-led-chain">
                {t.results[r.rolled]} → {t.powers[afterPower]} →
              </p>
            )}
            <p className="bt-led-word">{t.results[r.result]}</p>
            <p className="bt-led-break">{breakdown.join(' · ')}</p>
          </div>
          <p className="bt-led-pts">
            <span className="points">{signed(r.points)}</span> <span className="bt-led-for">{t.pointsFor(who(batSide))}</span>
          </p>
        </motion.section>

        <section aria-labelledby="odds-label">
          <h2 id="odds-label" className="bt-label">
            {t.finalOdds}
          </h2>
          <ul className="bt-odds">
            {OUTCOMES.map((o) => {
              const tags = [o === r.rolled && t.rolledTag, o === r.result && t.resultTag].filter(Boolean) as string[];
              return (
                <li key={o} className={o === r.result ? 'bt-odd hit' : 'bt-odd'}>
                  <span className="bt-odd-name">
                    {t.results[o]}
                    {tags.map((tag) => (
                      <span key={tag} className="bt-odd-tag">
                        {tag}
                      </span>
                    ))}
                  </span>
                  <span className="bt-odd-bar" aria-hidden="true">
                    <span style={{ width: `${(r.odds[o] / maxOdds) * 100}%` }} />
                  </span>
                  <span className="bt-odd-pct">{pct(r.odds[o])}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
      <div className="action-bar bt-action">
        <button type="button" className="main-btn" onClick={next} autoFocus>
          {isOver(game) ? t.seeFinal : t.nextDuel}
        </button>
      </div>
    </div>
  );
}
