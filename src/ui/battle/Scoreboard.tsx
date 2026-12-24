// The LED scoreboard on top of both battle screens (SCREEN_SPEC section 2.1).
import { CONFIG } from '../../engine/config';
import { battingSideOf, otherSide, roundOf } from '../../engine/battle';
import type { GameState, Side } from '../../engine/types';
import { useText } from '../context';
import { PowerTag } from '../parts';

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
      <div className="tags">
        <PowerTag side={you} game={game} you={you} />
        <PowerTag side={cpu} game={game} you={you} />
      </div>
    </header>
  );
}
