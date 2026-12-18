// Final score (SCREEN_SPEC section 5): score by round, winner, duel-by-duel list.
import { otherSide } from '../engine/battle';
import { CONFIG } from '../engine/config';
import type { Side } from '../engine/types';
import { useGame, useText } from './context';
import { roundScores, sideNames, signed } from './describe';

export function FinalScreen() {
  const t = useText();
  const game = useGame((s) => s.game)!;
  const settings = useGame((s) => s.settings)!;
  const afterFinal = useGame((s) => s.afterFinal);
  const mode = useGame((s) => s.mode);
  const you = settings.you;
  const cpu = otherSide(you);
  const names = sideNames(settings);
  const tie = game.scores.attacker === game.scores.defender;
  const who = (side: Side) => (side === you ? t.you : t.cpu);
  const find = (side: Side, id: string) =>
    [...game.teams[side].batters, ...game.teams[side].pitchers].find((p) => p.id === id)?.name.en ?? id;

  return (
    <div className="screen">
      <header className="scorebar final-bar">
        <p className="title-sub">{t.finalHeading}</p>
        <h1 className="winner">{game.winner === you ? t.youWin : t.cpuWins}</h1>
        {tie && <p className="title-sub">{t.defenderWinsTies}</p>}
      </header>
      <main className="content">
        <table className="linescore">
          <thead>
            <tr>
              <th scope="col">
                <span className="visually-hidden">{t.team}</span>
              </th>
              {Array.from({ length: CONFIG.match.rounds }, (_, i) => (
                <th scope="col" key={i}>
                  {t.roundCol(i + 1)}
                </th>
              ))}
              <th scope="col">{t.total}</th>
            </tr>
          </thead>
          <tbody>
            {[you, cpu].map((side) => (
              <tr key={side} className={game.winner === side ? 'won' : undefined}>
                <th scope="row">
                  {names[side]} <span className="score-who">{who(side)} · {t.sides[side]}</span>
                </th>
                {roundScores(game.log, side).map((n, i) => (
                  <td key={i}>{n}</td>
                ))}
                <td className="total">{game.scores[side]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="section-label">{t.duelList}</h2>
        <ol className="duel-list">
          {game.log.map((r) => (
            <li key={r.duel} className={r.battingSide === you ? 'duel you' : 'duel'}>
              <span className="duel-num">{t.duelLine(r.duel + 1)}</span>
              <span className="duel-who">
                <span className="row-sub">{who(r.battingSide)}</span> {find(r.battingSide, r.batterId)}
                <span className="row-sub"> {t.versus} </span>
                {find(otherSide(r.battingSide), r.pitcherId)}
              </span>
              <span className="duel-result">{t.results[r.result]}</span>
              <span className="duel-pts">{signed(r.points)}</span>
            </li>
          ))}
        </ol>
        <footer className="footer">
          <p>{t.notAffiliated}</p>
        </footer>
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" onClick={afterFinal}>
          {mode === 'campaign' ? t.continue : t.playAgain}
        </button>
      </div>
    </div>
  );
}
