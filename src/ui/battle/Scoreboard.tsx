// The LED scoreboard on top of both battle screens (SCREEN_SPEC section 2.1).
import { motion } from 'motion/react';
import { CONFIG } from '../../engine/config';
import { battingSideOf, otherSide, roundOf } from '../../engine/battle';
import type { GameState, Side } from '../../engine/types';
import { useText } from '../context';
import { rallyStreak } from '../describe';
import { PowerTag } from '../parts';

/** The rally as an "on fire" streak (SCREEN_SPEC section 2.1), shown only while a rally is on. */
function RallyStreak({ game, you }: { game: GameState; you: Side }) {
  const t = useText();
  const n = rallyStreak(game.log, game.rally);
  if (n === 0) return null;
  const mine = game.log[game.log.length - 1]!.battingSide === you;
  return (
    <motion.p className={mine ? 'bt-fire' : 'bt-fire cpu'} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <svg className="bt-flame" width="18" height="22" viewBox="0 0 18 22" aria-hidden="true">
        <path d="M9 1 C10 6 16 8 16 14 A7 7 0 0 1 2 14 C2 10 5 9 5 5 C7 7 7 9 8 10 C9 7 8 4 9 1 Z" fill="#FFC83D" />
        <path d="M9 11 C10 14 12 14 12 16.5 A3 3 0 0 1 6 16.5 C6 15 8 14 9 11 Z" fill="#fff" />
      </svg>
      <span className="bt-fire-word">{t.board.onFire}</span>
      <span>
        {mine ? t.board.yourRally : t.board.cpuRally}{' '}
        <motion.span key={n} className="bt-fire-n" initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ duration: 0.35 }}>
          {t.board.streak(n)}
        </motion.span>
      </span>
      <span className="bt-fire-bonus">{t.board.ifOnBase}</span>
    </motion.p>
  );
}

const pad = (n: number) => (n >= 0 && n < 10 ? `0${n}` : `${n}`).replace('-', '\u2212');

export function Scoreboard({ game, you, names, duel }: { game: GameState; you: Side; names: Record<Side, string>; duel: number }) {
  const t = useText();
  const cpu = otherSide(you);
  const per = CONFIG.match.duelsPerHalf;
  const d = Math.min(duel, CONFIG.match.rounds * CONFIG.match.halvesPerRound * per - 1);
  const youBat = battingSideOf(d) === you;
  const inHalf = d % per;
  const round = roundOf(d) + 1;
  return (
    <header className="bt-board">
      <div className="bt-board-row">
        <div className="bt-side">
          <span className="bt-team">
            {names[you]} · {t.you}
          </span>
          <span className="bt-score you">{pad(game.scores[you])}</span>
        </div>
        <div className="bt-inning" aria-label={`${t.roundBox(round, inHalf + 1, per)}, ${youBat ? t.youBat : t.youPitch}`}>
          <span className="bt-round" aria-hidden="true">
            {youBat ? '▲' : '▼'} {t.board.round(round)}
          </span>
          <span className="bt-dots" aria-hidden="true">
            {Array.from({ length: per }, (_, i) => (
              <span key={i} className={i < inHalf ? 'done' : i === inHalf ? 'now' : ''} />
            ))}
          </span>
          <span className="bt-duel" aria-hidden="true">
            {t.board.duel(inHalf + 1, per)}
          </span>
        </div>
        <div className="bt-side cpu">
          <span className="bt-team">
            {t.cpu} · {names[cpu]}
          </span>
          <span className="bt-score cpu">{pad(game.scores[cpu])}</span>
        </div>
      </div>
      <RallyStreak game={game} you={you} />
      <div className="tags">
        <PowerTag side={you} game={game} you={you} />
        <PowerTag side={cpu} game={game} you={you} />
      </div>
    </header>
  );
}
