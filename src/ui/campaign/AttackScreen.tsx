// Attack lineup (SCREEN_SPEC section 6): the city's lineup, then yours from your roster.
import { useMemo, useState } from 'react';
import { bestLineup, splitIds, squadPlayers } from '../../engine/campaign';
import { CONFIG } from '../../engine/config';
import { byStars } from '../../engine/lineup';
import { useGame, useText } from '../context';
import { Stars, useRoleLine } from '../parts';
import { PickList } from '../pickers';
import { CampaignBar } from './parts';

export function AttackScreen() {
  const t = useText();
  const roleLine = useRoleLine();
  const file = useGame((s) => s.file);
  const campaign = useGame((s) => s.campaign)!;
  const target = useGame((s) => s.target)!;
  const show = useGame((s) => s.show);
  const attack = useGame((s) => s.attack);

  const city = t.cities[target]!;
  const theirs = useMemo(() => bestLineup(file, campaign.cities[target]!), [file, campaign, target]);
  const roster = useMemo(() => {
    const r = squadPlayers(file, splitIds(file, campaign.roster));
    return { batters: byStars(r.batters), pitchers: byStars(r.pitchers) };
  }, [file, campaign]);
  const defaults = () => {
    const d = bestLineup(file, splitIds(file, campaign.roster));
    return { batters: d.batters.map((b) => b.id), pitchers: d.pitchers.map((p) => p.id) };
  };
  const [picked, setPicked] = useState(defaults);

  const needB = CONFIG.match.battersPerTeam;
  const needP = CONFIG.match.pitchersPerTeam;
  const ready = picked.batters.length === needB && picked.pitchers.length === needP;
  const toggle = (kind: 'batters' | 'pitchers', id: string) =>
    setPicked((p) => ({ ...p, [kind]: p[kind].includes(id) ? p[kind].filter((x) => x !== id) : [...p[kind], id] }));
  const onStart = () => {
    if (!ready) return;
    attack({
      batters: roster.batters.filter((b) => picked.batters.includes(b.id)),
      pitchers: roster.pitchers.filter((p) => picked.pitchers.includes(p.id)),
    });
  };

  return (
    <div className="screen">
      <CampaignBar title={t.campaign.attackHeading(city)}>
        <button type="button" className="bar-link" onClick={() => show('map')}>
          {t.campaign.backToMap}
        </button>
      </CampaignBar>
      <main className="content">
        <section className="strip" aria-labelledby="their-lineup">
          <h2 id="their-lineup" className="section-label">
            {t.campaign.cityLineup(city)}
          </h2>
          <ul className="strip-cards">
            {[...theirs.batters, ...theirs.pitchers].map((c) => (
              <li key={c.id} className="strip-card">
                <span className="strip-name">{c.name.en}</span>
                <span className="row-sub">{roleLine(c)}</span>
                <Stars n={c.stars} />
              </li>
            ))}
          </ul>
        </section>
        <div className="lineup-head">
          <h2 className="section-label">{t.setup.lineup}</h2>
          <button type="button" className="link-btn" onClick={() => setPicked(defaults())}>
            {t.setup.resetLineup}
          </button>
        </div>
        <PickList
          label={t.setup.batters(picked.batters.length, needB)}
          cards={roster.batters}
          picked={picked.batters}
          need={needB}
          onToggle={(id) => toggle('batters', id)}
        />
        <PickList
          label={t.setup.pitchers(picked.pitchers.length, needP)}
          cards={roster.pitchers}
          picked={picked.pitchers}
          need={needP}
          onToggle={(id) => toggle('pitchers', id)}
        />
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" disabled={!ready} onClick={onStart}>
          {t.setup.start}
        </button>
      </div>
    </div>
  );
}
