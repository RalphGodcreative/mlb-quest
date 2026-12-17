import { describe, expect, it } from 'vitest';
import sample from './sample-players.json';
import { checkPlayerFile } from './validate';

const clone = () => structuredClone(sample) as unknown as { players: Record<string, any>[]; [k: string]: any };

describe('player data checks', () => {
  it('passes the sample file', () => {
    expect(checkPlayerFile(sample)).toEqual([]);
  });

  it('has a 5-star player for every superpower', () => {
    const powers = sample.players.map((p) => ('power' in p ? p.power : undefined)).filter(Boolean);
    expect(new Set(powers).size).toBe(8);
  });

  it('rejects rates that do not total 1', () => {
    const f = clone();
    f.players[0]!.vs.L.rates.K += 0.01;
    expect(checkPlayerFile(f).join()).toMatch(/rates total/);
  });

  it('rejects duplicate ids, missing splits and hands', () => {
    const f = clone();
    f.players[1]!.id = f.players[0]!.id;
    delete f.players[2]!.vs.R;
    delete f.players[3]!.bats;
    const errors = checkPlayerFile(f).join('\n');
    expect(errors).toMatch(/duplicate id/);
    expect(errors).toMatch(/vs R: split missing/);
    expect(errors).toMatch(/bats invalid/);
  });

  it('rejects teams with too few batters or pitchers', () => {
    const f = clone();
    f.players = f.players.filter((p) => !(p.team === 'HAR' && p.kind === 'pitcher' && p.id !== 'har-p1'));
    expect(checkPlayerFile(f).join()).toMatch(/team HAR: only 1 pitchers/);
  });

  it('rejects a power on a player without 5 stars, or on the wrong kind', () => {
    const f = clone();
    f.players.find((p) => p.id === 'har-b2')!.power = 'MOONSHOT';
    f.players.find((p) => p.id === 'har-p1')!.power = 'MOONSHOT';
    const errors = checkPlayerFile(f).join('\n');
    expect(errors).toMatch(/har-b2: power without 5 stars/);
    expect(errors).toMatch(/har-p1: batter power on pitcher/);
  });

  it('rejects a player count outside the sensible range', () => {
    const f = clone();
    f.source = 'mlb';
    expect(checkPlayerFile(f).join()).toMatch(/player count/);
  });
});
