// Match setup (SCREEN_SPEC section 5): side, computer level, both teams and your lineup.
import { useMemo, useState } from 'react';
import type { AiLevel } from '../engine/ai';
import { CONFIG } from '../engine/config';
import { byStars, defaultLineup, teamCodes, teamPlayers } from '../engine/lineup';
import type { Batter, Pitcher, Side } from '../engine/types';
import { useGame, useText } from './context';
import { dataLabel } from './data-label';
import { EnergyBars, Splits, Stars, useRoleLine } from './parts';

function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; help?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend className="section-label">{label}</legend>
      <div className="choice-row">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={o.value === value ? 'choice-btn on' : 'choice-btn'}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            <span className="choice-main">{o.label}</span>
            {o.help && <span className="choice-help">{o.help}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PickList<T extends Batter | Pitcher>({
  label,
  cards,
  picked,
  need,
  onToggle,
}: {
  label: string;
  cards: T[];
  picked: string[];
  need: number;
  onToggle: (id: string) => void;
}) {
  const roleLine = useRoleLine();
  const full = picked.length >= need;
  return (
    <section>
      <h3 className="section-label">{label}</h3>
      <ul className="rows">
        {cards.map((c) => {
          const on = picked.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                className={on ? 'row row-btn selected' : 'row row-btn'}
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => onToggle(c.id)}
              >
                <span className="row-main">
                  <span className="row-name">{c.name.en}</span>
                  <span className="row-sub">{roleLine(c)}</span>
                </span>
                <span className="row-side">
                  <Stars n={c.stars} />
                  {c.kind === 'pitcher' ? <EnergyBars left={c.energy} max={c.energy} /> : <Splits card={c} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SetupScreen() {
  const t = useText();
  const file = useGame((s) => s.file);
  const last = useGame((s) => s.settings);
  const start = useGame((s) => s.start);
  const codes = useMemo(() => teamCodes(file), [file]);

  const [you, setYou] = useState<Side>(last?.you ?? 'attacker');
  const [level, setLevel] = useState<AiLevel>(last?.level ?? 2);
  const [yourTeam, setYourTeam] = useState(last?.yourTeam ?? codes[0]!);
  const [cpuTeam, setCpuTeam] = useState(last?.cpuTeam ?? codes.find((c) => c !== codes[0]) ?? codes[0]!);
  const defaults = (team: string) => {
    const d = defaultLineup(file, team);
    return { batters: d.batters.map((b) => b.id), pitchers: d.pitchers.map((p) => p.id) };
  };
  const [picked, setPicked] = useState(() =>
    last ? { batters: last.yourLineup.batters.map((b) => b.id), pitchers: last.yourLineup.pitchers.map((p) => p.id) } : defaults(yourTeam),
  );

  const roster = useMemo(() => {
    const r = teamPlayers(file, yourTeam);
    return { batters: byStars(r.batters), pitchers: byStars(r.pitchers) };
  }, [file, yourTeam]);

  const needB = CONFIG.match.battersPerTeam;
  const needP = CONFIG.match.pitchersPerTeam;
  const ready = picked.batters.length === needB && picked.pitchers.length === needP;

  const toggle = (kind: 'batters' | 'pitchers', id: string) =>
    setPicked((p) => ({ ...p, [kind]: p[kind].includes(id) ? p[kind].filter((x) => x !== id) : [...p[kind], id] }));

  const changeTeam = (team: string) => {
    setYourTeam(team);
    setPicked(defaults(team));
  };

  const onStart = () => {
    if (!ready) return;
    start({
      you,
      level,
      yourTeam,
      cpuTeam,
      yourLineup: {
        batters: roster.batters.filter((b) => picked.batters.includes(b.id)),
        pitchers: roster.pitchers.filter((p) => picked.pitchers.includes(p.id)),
      },
      cpuLineup: defaultLineup(file, cpuTeam),
    });
  };

  return (
    <div className="screen">
      <header className="scorebar">
        <h1 className="title">{t.title}</h1>
        <p className="title-sub">{t.setup.heading}</p>
      </header>
      <main className="content">
        <Choice
          label={t.setup.yourSide}
          value={you}
          onChange={setYou}
          options={(['attacker', 'defender'] as const).map((s) => ({ value: s, label: t.sides[s], help: t.setup.sideHelp[s] }))}
        />
        <Choice
          label={t.setup.level}
          value={level}
          onChange={setLevel}
          options={([1, 2] as const).map((l) => ({ value: l, label: t.setup.levels[l] }))}
        />
        <div className="team-pickers">
          <label className="field">
            <span className="section-label">{t.setup.yourTeam}</span>
            <select value={yourTeam} onChange={(e) => changeTeam(e.target.value)}>
              {codes.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="section-label">{t.setup.cpuTeam}</span>
            <select value={cpuTeam} onChange={(e) => setCpuTeam(e.target.value)}>
              {codes.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="lineup-head">
          <h2 className="section-label">{t.setup.lineup}</h2>
          <button type="button" className="link-btn" onClick={() => setPicked(defaults(yourTeam))}>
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
        <p className="note">{t.setup.rules}</p>
        <footer className="footer">
          <p>{dataLabel(file, t)}</p>
          <p>{t.notAffiliated}</p>
        </footer>
      </main>
      <div className="action-bar">
        <button type="button" className="main-btn" disabled={!ready} onClick={onStart}>
          {t.setup.start}
        </button>
      </div>
    </div>
  );
}
