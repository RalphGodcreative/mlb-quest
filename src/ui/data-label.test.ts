import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { dataLabel } from './data-label';

describe('data label', () => {
  it('shows the season and fetch date for real data', () => {
    expect(dataLabel({ source: 'mlb', season: 2026, fetchedAt: '2026-12-17T15:38:55.876Z' }, en)).toBe(
      'MLB 2026 season · stats fetched 2026-12-17',
    );
  });

  it('says "Sample players" for the backup data', () => {
    expect(dataLabel({ source: 'sample', season: null, fetchedAt: null }, en)).toBe('Sample players (made up)');
  });

  it('explains when there is no data at all', () => {
    expect(dataLabel(undefined, en)).toMatch(/No player data/);
  });
});
