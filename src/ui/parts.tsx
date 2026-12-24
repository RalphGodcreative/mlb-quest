// Small pieces shared by the screens.
import type { Batter, GameState, Pitcher, Side } from '../engine/types';
import { useText } from './context';
import { fmtRate, powerStatus } from './describe';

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

/** One side's superpower status, for the battle scoreboard. */
export function PowerTag({ side, game, you }: { side: Side; game: GameState; you: Side }) {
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
