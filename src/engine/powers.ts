// Superpowers (BATTLE_SPEC section 9).
import { CONFIG } from './config';
import {
  BATTER_POWERS,
  PITCHER_POWERS,
  type BatterPower,
  type Outcome,
  type PitcherPower,
  type PowerCode,
  type Rates,
} from './types';

export type PowerTiming = 'beforeOdds' | 'beforeRoll' | 'afterRoll';

export const POWER_TIMING: Record<PowerCode, PowerTiming> = {
  MOONSHOT: 'beforeRoll',
  NEVER_MISS: 'afterRoll',
  FREE_PASS: 'afterRoll',
  EXTRA_GEAR: 'afterRoll',
  STRIKEOUT_PITCH: 'beforeRoll',
  PINPOINT: 'beforeOdds',
  LOCKDOWN: 'afterRoll',
  IRON_ARM: 'beforeOdds',
};

export function isBatterPower(code: PowerCode): code is BatterPower {
  return (BATTER_POWERS as readonly string[]).includes(code);
}

export function isPitcherPower(code: PowerCode): code is PitcherPower {
  return (PITCHER_POWERS as readonly string[]).includes(code);
}

/** Before-roll effects multiply values before they are divided by the total. */
export function applyBeforeRoll(values: Rates, power: PowerCode | null): Rates {
  if (power === 'MOONSHOT') return { ...values, HR: values.HR * CONFIG.powers.moonshotHrMultiplier };
  if (power === 'STRIKEOUT_PITCH') return { ...values, K: values.K * CONFIG.powers.strikeoutPitchKMultiplier };
  return values;
}

/** After-roll effects change the rolled result. */
export function applyAfterRoll(result: Outcome, power: PowerCode | null): Outcome {
  switch (power) {
    case 'NEVER_MISS':
      return result === 'K' ? '1B' : result;
    case 'FREE_PASS':
      // Only groundouts and flyouts; a strikeout stays a strikeout.
      return result === 'GO' || result === 'FO' ? 'BB' : result;
    case 'EXTRA_GEAR':
      if (result === '1B') return '2B';
      if (result === '2B') return '3B';
      return result;
    case 'LOCKDOWN':
      return result === '2B' || result === '3B' || result === 'HR' ? '1B' : result;
    default:
      return result;
  }
}
