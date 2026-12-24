// The field is the board (SCREEN_SPEC section 2.3): the batter's card sits on home plate,
// the pitcher's on the mound, and a rally token on first base.
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { Batter, Outcome, Pitcher } from '../../engine/types';
import { useText } from '../context';
import { fmtRate } from '../describe';
import { Stars, useRoleLine } from '../parts';
import { FIELD_SIZE, FLIGHT, flightPath, SPOTS } from './field-layout';

const W = FIELD_SIZE.width;
const H = FIELD_SIZE.height;
const at = (p: { x: number; y: number }) => ({ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` });

function Base({ x, y, on }: { x: number; y: number; on?: boolean }) {
  return <rect x={x - 8} y={y - 8} width="16" height="16" transform={`rotate(45 ${x} ${y})`} fill={on ? '#FFC83D' : '#fff'} />;
}

/** A card face on the field. */
export function FieldCard({ card, who, edge, split, children }: { card: Batter | Pitcher; who: string; edge: 'yellow' | 'navy'; split?: ReactNode; children?: ReactNode }) {
  const roleLine = useRoleLine();
  return (
    <div className={`bt-fcard ${edge}`}>
      <span className="bt-fcard-who">{who}</span>
      <span className="bt-fcard-name">{card.name.en}</span>
      <Stars n={card.stars} />
      <span className="bt-fcard-sub">{roleLine(card)}</span>
      {split}
      {children}
    </div>
  );
}

/** The other side's card, still face down. */
export function BackCard({ label }: { label: string }) {
  const t = useText();
  return (
    <div className="bt-back">
      <span className="bt-back-mark" aria-hidden="true">
        ?
      </span>
      <span className="bt-back-label">
        <span className="visually-hidden">{t.board.faceDown}: </span>
        {label}
      </span>
    </div>
  );
}

export function EmptySlot({ label }: { label: string }) {
  return <div className="bt-empty">{label}</div>;
}

/** "v L .294/.980" */
export function SplitLine({ card, hands }: { card: Batter | Pitcher; hands: ('L' | 'R')[] }) {
  const t = useText();
  return (
    <span className="bt-split">
      {hands.map((h) => (
        <span key={h}>
          {h === 'L' ? t.vsLeft : t.vsRight} {fmtRate(card.vs[h].avg) ?? t.noStat}/{fmtRate(card.vs[h].ops) ?? t.noStat}
        </span>
      ))}
    </span>
  );
}

export function Field({ plate, mound, rally, result }: { plate: ReactNode; mound: ReactNode; rally: boolean; result?: Outcome }) {
  const t = useText();
  const path = result ? flightPath(result) : null;
  const land = result ? FLIGHT[result] : null;
  const label = result ? t.board.flight[result] : t.board.field;
  return (
    <section className="bt-field" aria-label={t.board.field}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <rect width={W} height={H} fill="#2F7A3E" />
        {[0, 80, 160, 240].map((y) => (
          <rect key={y} y={y} width={W} height="40" fill="#2A7038" />
        ))}
        <path d={`M-10 64 Q ${W / 2} -6 ${W + 10} 64`} fill="none" stroke="#0B1F3A" strokeWidth="6" />
        <path d={`M195 322 L332 185 L195 48 L58 185 Z`} fill="#B5835A" />
        <path d={`M195 280 L290 185 L195 90 L100 185 Z`} fill="#33803F" />
        <circle cx={SPOTS.mound.x} cy={SPOTS.mound.y} r="30" fill="#B5835A" />
        <path d="M195 312 L20 137 M195 312 L370 137" stroke="#fff" strokeWidth="2" opacity="0.8" />
        <Base {...SPOTS.first} on={rally} />
        <Base {...SPOTS.second} />
        <Base {...SPOTS.third} />
        {path && (
          <motion.path
            d={path}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeDasharray="6 6"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5, ease: 'easeOut' }}
          />
        )}
        {land && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 1.2 }}>
            <circle cx={land.x} cy={land.y} r="15" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.7" />
            <circle cx={land.x} cy={land.y} r="7" fill="#fff" stroke="#D7263D" strokeWidth="2" />
          </motion.g>
        )}
      </svg>
      {land && result && (
        <motion.span
          className="bt-land"
          style={at({ x: land.x, y: land.y + 24 })}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 1.2 }}
        >
          {t.board.landing[result]}
        </motion.span>
      )}
      {rally && (
        <span className="bt-rally" style={at(SPOTS.rally)}>
          {t.board.rallyToken}
          <span className="visually-hidden">: {t.rallyOn}</span>
        </span>
      )}
      <div className="bt-spot" style={at(SPOTS.moundCard)} role="group" aria-label={t.board.mound}>
        {mound}
      </div>
      <div className="bt-spot" style={at(SPOTS.plateCard)} role="group" aria-label={t.board.plate}>
        {plate}
      </div>
    </section>
  );
}
