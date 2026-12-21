// Campaign map (SCREEN_SPEC section 6): who owns what, and which cities you can attack.
import { useState } from 'react';
import { attackableCities, bestLineup } from '../../engine/campaign';
import { CONFIG } from '../../engine/config';
import { BORDERS, CITIES, neighbors } from '../../engine/map';
import type { Batter, Pitcher } from '../../engine/types';
import { useGame, useText } from '../context';
import { Stars } from '../parts';
import { BannerArt, CityBadge, Scenery, type CityLook } from './MapArt';
import { MAP_POS, MAP_SIZE } from './map-layout';

export function MapScreen() {
  const t = useText();
  const campaign = useGame((s) => s.campaign)!;
  const target = useGame((s) => s.target);
  const chooseTarget = useGame((s) => s.chooseTarget);
  const show = useGame((s) => s.show);
  const quit = useGame((s) => s.quitCampaign);
  const [confirmQuit, setConfirmQuit] = useState(false);

  const inReach = attackableCities(campaign);
  const mine = (city: string) => campaign.owner[city] === 'you';
  const owned = CITIES.filter((c) => mine(c.id)).length;
  const lookOf = (city: string): CityLook => (mine(city) ? 'mine' : inReach.includes(city) ? 'reach' : 'far');
  const step = (by: 1 | -1) => {
    const at = target ? inReach.indexOf(target) : by === 1 ? -1 : 0;
    chooseTarget(inReach[(at + by + inReach.length) % inReach.length]!);
  };

  const roads = BORDERS.map(([a, b]) => {
    const attack = (mine(a) && b === target) || (mine(b) && a === target);
    return { a, b, kind: attack ? 'attack' : mine(a) && mine(b) ? 'own' : 'plain' };
  });
  const roadLine = (a: string, b: string, className: string) => (
    <line key={`${className}-${a}-${b}`} className={className} x1={MAP_POS[a]!.x} y1={MAP_POS[a]!.y} x2={MAP_POS[b]!.x} y2={MAP_POS[b]!.y} />
  );

  return (
    <div className="screen map-screen">
      <header className="scorebar bar-head">
        <div>
          <h1 className="title">{t.campaign.mapHeading}</h1>
          <p className="map-progress">{t.campaign.citiesTaken(owned, CITIES.length)}</p>
        </div>
        <div className="bar-links">
          <button type="button" className="bar-tile" onClick={() => show('market')}>
            <span className="bar-tile-name">{t.campaign.market}</span> <span>{t.campaign.coins(campaign.coins)}</span>
          </button>
          <button type="button" className="bar-tile" onClick={() => show('roster')}>
            <span className="bar-tile-name">{t.campaign.roster}</span>{' '}
            <span>{t.campaign.rosterSize(campaign.roster.length, CONFIG.campaign.rosterMax)}</span>
          </button>
        </div>
      </header>

      <main className="map-main">
        <div className="map-sea">
          <div className="map" role="group" aria-label={t.campaign.mapLabel}>
            <svg viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`} aria-hidden="true">
              <Scenery />
              {roads.filter((r) => r.kind !== 'attack').map((r) => roadLine(r.a, r.b, `road ${r.kind}`))}
              {roads
                .filter((r) => r.kind === 'attack')
                .flatMap((r) => [roadLine(r.a, r.b, 'road attack-edge'), roadLine(r.a, r.b, 'road attack')])}
              {CITIES.map((c) => (
                <CityBadge key={c.id} city={c.id} {...MAP_POS[c.id]!} look={lookOf(c.id)} picked={target === c.id} />
              ))}
            </svg>
            {CITIES.map((c) => {
              const look = lookOf(c.id);
              const { x, y } = MAP_POS[c.id]!;
              const label = t.campaign.cityLabel(t.cities[c.id]!, campaign.owner[c.id]!, look === 'reach');
              const style = { left: `${(x / MAP_SIZE.width) * 100}%`, top: `${(y / MAP_SIZE.height) * 100}%` };
              const code = <span className="city-code">{c.id}</span>;
              return look === 'reach' ? (
                <button
                  key={c.id}
                  type="button"
                  className="city reach"
                  style={style}
                  aria-label={label}
                  aria-pressed={target === c.id}
                  onClick={() => chooseTarget(target === c.id ? null : c.id)}
                >
                  {code}
                </button>
              ) : (
                <span key={c.id} className={`city ${look}`} style={style} role="img" aria-label={label}>
                  {code}
                </span>
              );
            })}
          </div>
        </div>

        <section aria-label={t.campaign.inReach}>
          <div className="banner">
            <svg className="banner-hill" viewBox="0 0 390 104" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 104V86Q90 66 190 84T390 74V104Z" />
            </svg>
            <StepButton label={t.campaign.previousCity} path="M13 3L6 10L13 17" onClick={() => step(-1)} />
            <div className="banner-text" aria-live="polite">
              <p className={target && t.cities[target]!.length > 11 ? 'banner-name long' : 'banner-name'}>
                {target ? t.cities[target] : t.campaign.reachCount(inReach.length)}
              </p>
              {target ? (
                <>
                  <p>{t.regions[CITIES.find((c) => c.id === target)!.region]}</p>
                  <p>{t.campaign.attackFrom(neighbors(target).filter(mine).map((c) => t.cities[c]!))}</p>
                </>
              ) : (
                <p>{t.campaign.tapCity}</p>
              )}
            </div>
            <BannerArt city={target} />
            <StepButton label={t.campaign.nextCity} path="M7 3L14 10L7 17" onClick={() => step(1)} />
          </div>
          <div className="scout">{target && <Scouting city={target} />}</div>
        </section>
      </main>

      <div className="map-action">
        <button type="button" className="main-btn" disabled={!target} onClick={() => show('attack')}>
          {target ? t.campaign.attack(t.cities[target]!) : t.campaign.pickTarget}
        </button>
      </div>
      <footer className="footer map-footer">
        <button type="button" className="link-btn quit" onClick={() => (confirmQuit ? quit() : setConfirmQuit(true))}>
          {confirmQuit ? t.campaign.quitConfirm : t.campaign.quit}
        </button>
        <p>{t.notAffiliated}</p>
      </footer>
    </div>
  );
}

function StepButton({ label, path, onClick }: { label: string; path: string; onClick: () => void }) {
  return (
    <button type="button" className="step-btn" aria-label={label} onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  );
}

/** The city's best batter and pitcher, and its lineup's average stars. */
function Scouting({ city }: { city: string }) {
  const t = useText();
  const file = useGame((s) => s.file);
  const campaign = useGame((s) => s.campaign)!;
  const { batters, pitchers } = bestLineup(file, campaign.cities[city]!);
  const all = [...batters, ...pitchers];
  const avg = (all.reduce((s, p) => s + p.stars, 0) / all.length).toFixed(1);
  const line = (label: string, p: Batter | Pitcher) => (
    <p className="scout-line">
      <span className="scout-label">{label}</span>
      <span className="scout-name">{p.name.en}</span>
      <Stars n={p.stars} />
    </p>
  );
  return (
    <>
      <div className="scout-best">
        {line(t.campaign.bestBatter, batters[0]!)}
        {line(t.campaign.bestPitcher, pitchers[0]!)}
      </div>
      <p className="scout-avg">
        <span className="scout-num">{t.campaign.avgStars(avg)}</span> <span className="scout-label">{t.campaign.average}</span>
      </p>
    </>
  );
}
