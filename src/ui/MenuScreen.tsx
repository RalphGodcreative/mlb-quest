// Start menu (SCREEN_SPEC section 6): campaign or quick match.
import { useGame, useText } from './context';
import { dataLabel } from './data-label';

export function MenuScreen() {
  const t = useText();
  const file = useGame((s) => s.file);
  const canCampaign = useGame((s) => s.canCampaign);
  const openCampaignSetup = useGame((s) => s.openCampaignSetup);
  const openQuick = useGame((s) => s.openQuick);
  return (
    <div className="screen">
      <header className="scorebar">
        <h1 className="title">{t.title}</h1>
      </header>
      <main className="content">
        <div className="menu-tiles">
          <button type="button" className="choice-btn menu-tile" disabled={!canCampaign} onClick={openCampaignSetup}>
            <span className="choice-main">{t.menu.campaign}</span>
            <span className="choice-help">{canCampaign ? t.menu.campaignHelp : t.menu.campaignNeedsData}</span>
          </button>
          <button type="button" className="choice-btn menu-tile" onClick={openQuick}>
            <span className="choice-main">{t.menu.quick}</span>
            <span className="choice-help">{t.menu.quickHelp}</span>
          </button>
        </div>
        <footer className="footer">
          <p>{dataLabel(file, t)}</p>
          <p>{t.notAffiliated}</p>
        </footer>
      </main>
    </div>
  );
}
