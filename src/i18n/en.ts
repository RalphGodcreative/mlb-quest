// English text. Every language file must provide every message: a missing one
// fails the type check (TECH_SPEC section 8).

export type Messages = {
  title: string;
  dataSeason: (season: number, fetchedDate: string) => string;
  dataSample: string;
  dataMissing: string;
  playerCount: (players: number) => string;
  comingSoon: string;
  notAffiliated: string;
};

export const en: Messages = {
  title: 'MLB Quest',
  dataSeason: (season, date) => `MLB ${season} season · stats fetched ${date}`,
  dataSample: 'Sample players (made up)',
  dataMissing: 'No player data. Run "npm run build" or "npm run dev".',
  playerCount: (n) => `${n.toLocaleString('en-US')} players`,
  comingSoon: 'The battle screen is coming soon.',
  notAffiliated: 'Not affiliated with or endorsed by MLB.',
};
