// The campaign map (CONQUEST_SPEC section 2): regions, cities and borders.
// Plain data; display names live in i18n, keyed by these ids.

export const REGION_IDS = ['northeast', 'south', 'greatLakes', 'heartland', 'west'] as const;
export type RegionId = (typeof REGION_IDS)[number];

/** MLB team codes whose players make up each region's pool. */
export const REGION_TEAMS: Record<RegionId, readonly string[]> = {
  northeast: ['BOS', 'NYY', 'NYM', 'PHI', 'WSH', 'BAL', 'PIT', 'TOR'],
  south: ['ATL', 'MIA', 'TB', 'HOU', 'TEX'],
  greatLakes: ['CHC', 'CWS', 'DET', 'CLE', 'MIL', 'CIN'],
  heartland: ['MIN', 'STL', 'KC', 'COL'],
  west: ['SEA', 'SF', 'ATH', 'LAD', 'LAA', 'SD', 'AZ'],
};

export type City = {
  id: string;
  region: RegionId;
};

/** In map table order (section 2), which is also the order cities grow in (section 9). */
export const CITIES: readonly City[] = [
  { id: 'BOS', region: 'northeast' },
  { id: 'NYC', region: 'northeast' },
  { id: 'PHI', region: 'northeast' },
  { id: 'WAS', region: 'northeast' },
  { id: 'ATL', region: 'south' },
  { id: 'MIA', region: 'south' },
  { id: 'HOU', region: 'south' },
  { id: 'DAL', region: 'south' },
  { id: 'CHI', region: 'greatLakes' },
  { id: 'DET', region: 'greatLakes' },
  { id: 'CLE', region: 'greatLakes' },
  { id: 'MIL', region: 'greatLakes' },
  { id: 'MIN', region: 'heartland' },
  { id: 'STL', region: 'heartland' },
  { id: 'KC', region: 'heartland' },
  { id: 'DEN', region: 'heartland' },
  { id: 'SEA', region: 'west' },
  { id: 'SF', region: 'west' },
  { id: 'LA', region: 'west' },
  { id: 'PHX', region: 'west' },
];

/** Each border once; borders go both ways. */
export const BORDERS: readonly (readonly [string, string])[] = [
  ['SEA', 'SF'],
  ['SEA', 'DEN'],
  ['SEA', 'MIN'],
  ['SF', 'LA'],
  ['SF', 'DEN'],
  ['LA', 'PHX'],
  ['PHX', 'DEN'],
  ['PHX', 'DAL'],
  ['DEN', 'MIN'],
  ['DEN', 'KC'],
  ['DEN', 'DAL'],
  ['MIN', 'KC'],
  ['MIN', 'MIL'],
  ['KC', 'STL'],
  ['KC', 'DAL'],
  ['DAL', 'HOU'],
  ['HOU', 'ATL'],
  ['STL', 'CHI'],
  ['STL', 'ATL'],
  ['MIL', 'CHI'],
  ['CHI', 'DET'],
  ['DET', 'CLE'],
  ['CLE', 'PHI'],
  ['CLE', 'WAS'],
  ['ATL', 'MIA'],
  ['ATL', 'WAS'],
  ['WAS', 'PHI'],
  ['PHI', 'NYC'],
  ['NYC', 'BOS'],
];

export function neighbors(city: string): string[] {
  return BORDERS.flatMap(([a, b]) => (a === city ? [b] : b === city ? [a] : []));
}

export function regionOfTeam(team: string): RegionId | null {
  return REGION_IDS.find((r) => REGION_TEAMS[r].includes(team)) ?? null;
}
