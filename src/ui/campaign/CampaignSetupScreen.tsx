// Campaign setup (SCREEN_SPEC section 6): computer level and starting city.
import { useState } from 'react';
import type { AiLevel } from '../../engine/ai';
import { CITIES, REGION_IDS } from '../../engine/map';
import { useGame, useText } from '../context';
import { Choice } from '../pickers';

export function CampaignSetupScreen() {
  const t = useText();
  const startCampaign = useGame((s) => s.startCampaign);
  const openMenu = useGame((s) => s.openMenu);
  const [level, setLevel] = useState<AiLevel>(2);
  const [city, setCity] = useState(CITIES[0]!.id);

  return (
    <div className="screen">
      <header className="scorebar">
        <div className="bar-head">
          <h1 className="title">{t.title}</h1>
          <button type="button" className="bar-link" onClick={openMenu}>
            {t.menu.link}
          </button>
        </div>
        <p className="title-sub">{t.campaign.setupHeading}</p>
      </header>
      <main className="content">
        <Choice
          label={t.setup.level}
          value={level}
          onChange={setLevel}
          options={([1, 2] as const).map((l) => ({ value: l, label: t.setup.levels[l] }))}
        />
        <label className="field">
          <span className="section-label">{t.campaign.startCity}</span>
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            {REGION_IDS.map((r) => (
              <optgroup key={r} label={t.regions[r]}>
                {CITIES.filter((c) => c.region === r).map((c) => (
                  <option key={c.id} value={c.id}>
                    {t.cities[c.id]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="note">{t.campaign.rules}</p>
        <footer className="footer">
          <p>{t.notAffiliated}</p>
        </footer>
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" onClick={() => startCampaign(level, city)}>
          {t.campaign.start}
        </button>
      </div>
    </div>
  );
}
