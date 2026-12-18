// Campaign map (SCREEN_SPEC section 6): who owns what, and which cities you can attack.
import { useState, type KeyboardEvent } from 'react';
import { attackableCities, bestLineup } from '../../engine/campaign';
import { BORDERS, CITIES } from '../../engine/map';
import { useGame, useText } from '../context';
import { MAP_POS, MAP_VIEWBOX } from './map-layout';
import { CampaignBar } from './parts';

export function MapScreen() {
  const t = useText();
  const file = useGame((s) => s.file);
  const campaign = useGame((s) => s.campaign)!;
  const target = useGame((s) => s.target);
  const chooseTarget = useGame((s) => s.chooseTarget);
  const show = useGame((s) => s.show);
  const quit = useGame((s) => s.quitCampaign);
  const [confirmQuit, setConfirmQuit] = useState(false);

  const inReach = attackableCities(campaign);
  const avgStars = (city: string) => {
    const l = bestLineup(file, campaign.cities[city]!);
    const all = [...l.batters, ...l.pitchers];
    return (all.reduce((s, p) => s + p.stars, 0) / all.length).toFixed(1);
  };
  const onKey = (city: string) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      chooseTarget(city);
    }
  };
  const v = MAP_VIEWBOX;

  return (
    <div className="screen">
      <CampaignBar title={t.campaign.mapHeading}>
        <span className="bar-links">
          <button type="button" className="bar-link" onClick={() => show('market')}>
            {t.campaign.market}
          </button>
          <button type="button" className="bar-link" onClick={() => show('roster')}>
            {t.campaign.roster}
          </button>
        </span>
      </CampaignBar>
      <main className="content">
        <svg className="map" viewBox={`${v.x} ${v.y} ${v.width} ${v.height}`} role="group" aria-label={t.campaign.mapLabel}>
          {BORDERS.map(([a, b]) => (
            <line key={`${a}-${b}`} className="map-border" x1={MAP_POS[a]!.x} y1={MAP_POS[a]!.y} x2={MAP_POS[b]!.x} y2={MAP_POS[b]!.y} />
          ))}
          {CITIES.map((c) => {
            const { x, y } = MAP_POS[c.id]!;
            const owner = campaign.owner[c.id]!;
            const can = inReach.includes(c.id);
            const cls = ['map-city', owner === 'you' ? 'mine' : 'cpu', can ? 'reach' : '', target === c.id ? 'picked' : ''].join(' ');
            return (
              <g
                key={c.id}
                className={cls}
                role={can ? 'button' : 'img'}
                tabIndex={can ? 0 : undefined}
                aria-pressed={can ? target === c.id : undefined}
                aria-label={t.campaign.cityLabel(t.cities[c.id]!, owner, can)}
                onClick={can ? () => chooseTarget(c.id) : undefined}
                onKeyDown={can ? onKey(c.id) : undefined}
              >
                <circle className="map-hit" cx={x} cy={y} r={20} />
                {can && <circle className="map-ring" cx={x} cy={y} r={14} />}
                <circle className="map-dot" cx={x} cy={y} r={9} />
                <text className="map-code" x={x} y={y + 24} textAnchor="middle" aria-hidden="true">
                  {c.id}
                </text>
              </g>
            );
          })}
        </svg>

        <section aria-labelledby="reach-label">
          <h2 id="reach-label" className="section-label">
            {t.campaign.inReach}
          </h2>
          <ul className="rows">
            {inReach.map((city) => (
              <li key={city}>
                <button
                  type="button"
                  className={target === city ? 'row row-btn selected' : 'row row-btn'}
                  aria-pressed={target === city}
                  onClick={() => chooseTarget(city)}
                >
                  <span className="row-main">
                    <span className="row-name">{t.cities[city]}</span>
                    <span className="row-sub">{t.regions[CITIES.find((c) => c.id === city)!.region]}</span>
                  </span>
                  <span className="row-side row-sub">{t.campaign.avgStars(avgStars(city))}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <button type="button" className="link-btn quit" onClick={() => (confirmQuit ? quit() : setConfirmQuit(true))}>
          {confirmQuit ? t.campaign.quitConfirm : t.campaign.quit}
        </button>
        <footer className="footer">
          <p>{t.notAffiliated}</p>
        </footer>
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" disabled={!target} onClick={() => show('attack')}>
          {target ? t.campaign.attack(t.cities[target]!) : t.campaign.pickTarget}
        </button>
      </div>
    </div>
  );
}
