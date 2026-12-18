// Market and roster (SCREEN_SPEC section 6): buy from cities you own, release your own players.
import { canRelease, playerById, price } from '../../engine/campaign';
import { CONFIG } from '../../engine/config';
import { useGame, useText } from '../context';
import { CampaignBar, PlayerRow, sortPlayers } from './parts';

function BackToMap() {
  const t = useText();
  const show = useGame((s) => s.show);
  return (
    <button type="button" className="bar-link" onClick={() => show('map')}>
      {t.campaign.backToMap}
    </button>
  );
}

export function MarketScreen() {
  const t = useText();
  const file = useGame((s) => s.file);
  const campaign = useGame((s) => s.campaign)!;
  const buyPlayer = useGame((s) => s.buyPlayer);
  const full = campaign.roster.length >= CONFIG.campaign.rosterMax;
  const players = sortPlayers(campaign.market.map((id) => playerById(file, id)));

  return (
    <div className="screen">
      <CampaignBar title={t.campaign.marketHeading}>
        <BackToMap />
      </CampaignBar>
      <main className="content">
        {players.length === 0 && <p className="note">{t.campaign.marketEmpty}</p>}
        <ul className="rows">
          {players.map((p) => {
            const cost = price(file, p.id);
            const why = full ? t.campaign.rosterFull : cost > campaign.coins ? t.campaign.cantAfford : undefined;
            return (
              <li key={p.id}>
                <PlayerRow
                  card={p}
                  note={why}
                  action={
                    <button
                      type="button"
                      className="small-btn"
                      disabled={why !== undefined}
                      aria-label={`${t.campaign.buy} ${p.name.en}, ${t.campaign.price(cost)}`}
                      onClick={() => buyPlayer(p.id)}
                    >
                      {t.campaign.buy} <span className="price">{cost}</span>
                    </button>
                  }
                />
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}

export function RosterScreen() {
  const t = useText();
  const file = useGame((s) => s.file);
  const campaign = useGame((s) => s.campaign)!;
  const releasePlayer = useGame((s) => s.releasePlayer);
  const players = sortPlayers(campaign.roster.map((id) => playerById(file, id)));

  return (
    <div className="screen">
      <CampaignBar title={t.campaign.rosterHeading}>
        <BackToMap />
      </CampaignBar>
      <main className="content">
        <ul className="rows">
          {players.map((p) => {
            const ok = canRelease(campaign, file, p.id);
            return (
              <li key={p.id}>
                <PlayerRow
                  card={p}
                  note={ok ? undefined : t.campaign.keepMinimum}
                  action={
                    <button
                      type="button"
                      className="small-btn"
                      disabled={!ok}
                      aria-label={`${t.campaign.release} ${p.name.en}`}
                      onClick={() => releasePlayer(p.id)}
                    >
                      {t.campaign.release}
                    </button>
                  }
                />
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
