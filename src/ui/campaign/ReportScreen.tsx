// After the battle (SCREEN_SPEC section 6): city taken or not, coins, growth, free recruits.
import { playerById } from '../../engine/campaign';
import { CONFIG } from '../../engine/config';
import type { Pitcher } from '../../engine/types';
import { useGame, useText } from '../context';
import { CampaignBar, PlayerRow } from './parts';

export function ReportScreen() {
  const t = useText();
  const file = useGame((s) => s.file);
  const campaign = useGame((s) => s.campaign)!;
  const takeFree = useGame((s) => s.takeFree);
  const leave = useGame((s) => s.leaveReport);
  const report = campaign.lastReport!;
  const city = t.cities[report.city]!;
  const full = campaign.roster.length >= CONFIG.campaign.rosterMax;

  return (
    <div className="screen">
      <CampaignBar title={report.won ? t.campaign.taken(city) : t.campaign.holds(city)} />
      <main className="content">
        <ul className="report-lines">
          <li>
            {report.won
              ? t.campaign.coinsWin(report.coins, report.coins - CONFIG.campaign.winCoins)
              : t.campaign.coinsLoss(-report.coins)}
          </li>
          <li>{t.campaign.grew(report.grew.length)}</li>
        </ul>
        {report.freePitchers.length > 0 && (
          <section aria-labelledby="free-label">
            <h2 id="free-label" className="section-label">
              {t.campaign.freeRecruits}
            </h2>
            <p className="note">{t.campaign.freeHelp}</p>
            <ul className="rows">
              {report.freePitchers.map((id) => {
                const open = campaign.freeOffer.includes(id);
                return (
                  <li key={id}>
                    <PlayerRow
                      card={playerById(file, id) as Pitcher}
                      note={open && full ? t.campaign.rosterFull : undefined}
                      action={
                        <button type="button" className="small-btn" disabled={!open || full} onClick={() => takeFree(id)}>
                          {open ? t.campaign.take : t.campaign.tookIt}
                        </button>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" onClick={leave}>
          {t.continue}
        </button>
      </div>
    </div>
  );
}
