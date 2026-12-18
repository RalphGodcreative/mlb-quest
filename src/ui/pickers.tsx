// Choosers shared by the match setup and the campaign screens.
import type { Batter, Pitcher } from '../engine/types';
import { EnergyBars, Splits, Stars, useRoleLine } from './parts';

export function Choice<T extends string | number>({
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

export function PickList<T extends Batter | Pitcher>({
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
