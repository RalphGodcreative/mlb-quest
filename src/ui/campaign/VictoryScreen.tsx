// Victory (SCREEN_SPEC section 6).
import { useGame, useText } from '../context';

export function VictoryScreen() {
  const t = useText();
  const campaign = useGame((s) => s.campaign)!;
  const openMenu = useGame((s) => s.openMenu);
  return (
    <div className="screen">
      <header className="scorebar final-bar">
        <p className="title-sub">{t.campaign.mapHeading}</p>
        <h1 className="winner">{t.campaign.victory}</h1>
        <p className="title-sub">{t.campaign.victoryStats(campaign.battles, campaign.coins)}</p>
      </header>
      <main className="content">
        <footer className="footer">
          <p>{t.notAffiliated}</p>
        </footer>
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" onClick={openMenu}>
          {t.campaign.newCampaign}
        </button>
      </div>
    </div>
  );
}
