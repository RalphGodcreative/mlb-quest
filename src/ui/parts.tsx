// Small pieces shared by the screens.
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { CONFIG } from '../engine/config';
import { battingSideOf, otherSide, roundOf } from '../engine/battle';
import type { Batter, GameState, Pitcher, Side } from '../engine/types';
import { useText } from './context';
import { fmtRate, powerStatus } from './describe';

/** Rows slide in one after another (SCREEN_SPEC section 4). Reduced motion keeps only the fade. */
export function SlideIn({ index, children, className }: { index: number; children: ReactNode; className?: string }) {
  return (
    <motion.li
      className={className}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08, ease: 'easeOut' }}
    >
      {children}
    </motion.li>
  );
}

export function Stars({ n }: { n: number }) {
  const t = useText();
  return (
    <span className="stars" role="img" aria-label={t.stars(n)}>
      {'★'.repeat(n)}
      <span className="stars-off">{'★'.repeat(5 - n)}</span>
    </span>
  );
}

export function EnergyBars({ left, max }: { left: number; max: number }) {
  const t = useText();
  return (
    <span className="energy" role="img" aria-label={t.energy(left, max)}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < left ? 'bar on' : 'bar'} />
      ))}
    </span>
  );
}

/** "SS · bats L" or "SP · throws R". */
export function useRoleLine(): (card: Batter | Pitcher) => string {
  const t = useText();
  return (card) => (card.kind === 'batter' ? `${card.position} · ${t.handBats(card.bats)}` : `${card.role} · ${t.handThrows(card.throws)}`);
}

export function Splits({ card }: { card: Batter | Pitcher }) {
  const t = useText();
  const cell = (hand: 'L' | 'R') => {
    const s = card.vs[hand];
    return (
      <span className="split">
        <span className="split-label">{hand === 'L' ? t.vsLeft : t.vsRight}</span> {fmtRate(s.avg) ?? t.noStat}/
        {fmtRate(s.ops) ?? t.noStat}
      </span>
    );
  };
  return (
    <span className="splits" title={`${t.avg}/${t.ops}`}>
      {cell('L')} {cell('R')}
    </span>
  );
}

function PowerTag({ side, game, you }: { side: Side; game: GameState; you: Side }) {
  const t = useText();
  const who = side === you ? t.you : t.cpu;
  const st = powerStatus(game.teams[side], game.powerSpent[side]);
  const text =
    st.kind === 'ready'
      ? t.powerReady(who, st.powers.map((p) => t.powers[p]).join(' / '))
      : st.kind === 'spent'
        ? t.powerSpent(who)
        : t.powerNone(who);
  return <span className={`tag ${st.kind === 'ready' ? 'tag-power' : 'tag-muted'}`}>{text}</span>;
}

export function ScoreBar({ game, you, names, duel }: { game: GameState; you: Side; names: Record<Side, string>; duel: number }) {
  const t = useText();
  const cpu = otherSide(you);
  const d = Math.min(duel, CONFIG.match.rounds * CONFIG.match.halvesPerRound * CONFIG.match.duelsPerHalf - 1);
  const youBat = battingSideOf(d) === you;
  const per = CONFIG.match.duelsPerHalf;
  return (
    <header className="scorebar">
      <div className="score-row">
        <div className="score-cell you">
          <span className="score-team">
            {names[you]} <span className="score-who">{t.you}</span>
          </span>
          <span className="score-num">{game.scores[you]}</span>
        </div>
        <div className="score-cell cpu">
          <span className="score-team">
            {names[cpu]} <span className="score-who">{t.cpu}</span>
          </span>
          <span className="score-num">{game.scores[cpu]}</span>
        </div>
        <div className="round-box" aria-label={`${t.roundBox(roundOf(d) + 1, (d % per) + 1, per)}, ${youBat ? t.youBat : t.youPitch}`}>
          <span aria-hidden="true">{youBat ? '▲' : '▼'}</span> {t.roundBox(roundOf(d) + 1, (d % per) + 1, per)}
        </div>
      </div>
      <div className="tags">
        {game.rally && <span className="tag tag-rally">{t.rallyOn}</span>}
        <PowerTag side={you} game={game} you={you} />
        <PowerTag side={cpu} game={game} you={you} />
      </div>
    </header>
  );
}
