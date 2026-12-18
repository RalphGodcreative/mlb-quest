// Pieces shared by the campaign screens (SCREEN_SPEC section 6).
import type { ReactNode } from 'react';
import { CONFIG } from '../../engine/config';
import { CITIES } from '../../engine/map';
import type { Batter, Pitcher } from '../../engine/types';
import { useGame, useText } from '../context';
import { EnergyBars, Splits, Stars, useRoleLine } from '../parts';

/** Navy title bar with coins, cities owned and roster size. */
export function CampaignBar({ title, children }: { title: string; children?: ReactNode }) {
  const t = useText();
  const campaign = useGame((s) => s.campaign)!;
  const owned = CITIES.filter((c) => campaign.owner[c.id] === 'you').length;
  return (
    <header className="scorebar">
      <div className="bar-head">
        <h1 className="title">{title}</h1>
        {children}
      </div>
      <div className="tags">
        <span className="tag tag-power">{t.campaign.coins(campaign.coins)}</span>
        <span className="tag tag-muted">{t.campaign.citiesOwned(owned, CITIES.length)}</span>
        <span className="tag tag-muted">{t.campaign.rosterCount(campaign.roster.length, CONFIG.campaign.rosterMax)}</span>
      </div>
    </header>
  );
}

/** A player row with an action on the right (buy, release, take). */
export function PlayerRow({ card, note, action }: { card: Batter | Pitcher; note?: string; action?: ReactNode }) {
  const roleLine = useRoleLine();
  return (
    <div className="row player-row">
      <span className="row-main">
        <span className="row-name">{card.name.en}</span>
        <span className="row-sub">
          {roleLine(card)}
          {note && <> · {note}</>}
        </span>
        <span className="row-stats">
          <Stars n={card.stars} />
          {card.kind === 'pitcher' ? <EnergyBars left={card.energy} max={card.energy} /> : <Splits card={card} />}
        </span>
      </span>
      {action}
    </div>
  );
}

/** Batters first, then pitchers; each by stars, then name. */
export function sortPlayers<T extends Batter | Pitcher>(list: T[]): T[] {
  return [...list].sort(
    (a, b) => (a.kind === b.kind ? 0 : a.kind === 'batter' ? -1 : 1) || b.stars - a.stars || a.name.en.localeCompare(b.name.en),
  );
}
