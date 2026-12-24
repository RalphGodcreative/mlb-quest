// English text. Every language file must provide every message: a missing one
// fails the type check (TECH_SPEC section 8).
import type { RegionId } from '../engine/map';
import type { Outcome, PowerCode, Side } from '../engine/types';

export type Messages = {
  title: string;
  dataSeason: (season: number, fetchedDate: string) => string;
  dataSample: string;
  dataMissing: string;
  playerCount: (players: number) => string;
  notAffiliated: string;

  results: Record<Outcome, string>;
  powers: Record<PowerCode, string>;
  powerEffects: Record<PowerCode, string>;
  sides: Record<Side, string>;

  setup: {
    heading: string;
    yourSide: string;
    sideHelp: Record<Side, string>;
    level: string;
    levels: Record<1 | 2, string>;
    yourTeam: string;
    cpuTeam: string;
    lineup: string;
    batters: (picked: number, needed: number) => string;
    pitchers: (picked: number, needed: number) => string;
    resetLineup: string;
    rules: string;
    start: string;
  };

  you: string;
  cpu: string;
  roundBox: (round: number, duel: number, perHalf: number) => string;
  rallyOn: string;
  powerReady: (who: string, power: string) => string;
  powerSpent: (who: string) => string;
  powerNone: (who: string) => string;
  choosing: string;
  chosen: string;
  cpuPitchers: string;
  cpuBatters: string;
  yourBatters: string;
  yourPitchers: string;
  energy: (left: number, max: number) => string;
  energyShort: string;
  handBats: (hand: string) => string;
  handThrows: (hand: string) => string;
  youBat: string;
  youPitch: string;
  stars: (n: number) => string;
  vsLeft: string;
  vsRight: string;
  avg: string;
  ops: string;
  noStat: string;
  previewHeading: string;
  previewYouBat: string;
  previewYouPitch: string;
  previewPower: string;
  tired: string;
  attach: (power: string, effect: string) => string;
  playFaceDown: string;
  pickACard: string;

  board: {
    round: (round: number) => string;
    duel: (duel: number, perHalf: number) => string;
    field: string;
    plate: string;
    mound: string;
    onFire: string;
    yourRally: string;
    cpuRally: string;
    streak: (n: number) => string;
    ifOnBase: string;
    faceDown: string;
    best: string;
    lowerBetter: string;
    flight: Record<Outcome, string>;
    landing: Record<Outcome, string>;
  };

  flipHeading: (duel: number) => string;
  bats: string;
  pitches: string;
  powerUsed: (power: string) => string;
  powersCancel: string;
  finalOdds: string;
  rolledTag: string;
  resultTag: string;
  pointsFor: (who: string) => string;
  rallyBonusPart: string;
  rallyStarts: string;
  rallyGoesOn: string;
  rallyEnds: string;
  rallyUnchanged: string;
  sidesSwitch: string;
  nextDuel: string;
  seeFinal: string;

  finalHeading: string;
  youWin: string;
  cpuWins: string;
  defenderWinsTies: string;
  roundCol: (round: number) => string;
  total: string;
  team: string;
  versus: string;
  duelList: string;
  duelLine: (duel: number) => string;
  playAgain: string;
  continue: string;

  menu: {
    link: string;
    campaign: string;
    campaignHelp: string;
    campaignNeedsData: string;
    quick: string;
    quickHelp: string;
  };
  cities: Record<string, string>;
  regions: Record<RegionId, string>;
  campaign: {
    coins: (n: number) => string;
    citiesOwned: (owned: number, total: number) => string;
    rosterCount: (n: number, max: number) => string;
    setupHeading: string;
    startCity: string;
    rules: string;
    start: string;
    mapHeading: string;
    mapLabel: string;
    cityLabel: (city: string, owner: 'you' | 'cpu', canAttack: boolean) => string;
    citiesTaken: (owned: number, total: number) => string;
    rosterSize: (n: number, max: number) => string;
    inReach: string;
    reachCount: (n: number) => string;
    tapCity: string;
    attackFrom: (cities: string[]) => string;
    previousCity: string;
    nextCity: string;
    bestBatter: string;
    bestPitcher: string;
    avgStars: (stars: string) => string;
    average: string;
    market: string;
    roster: string;
    quit: string;
    quitConfirm: string;
    attack: (city: string) => string;
    pickTarget: string;
    attackHeading: (city: string) => string;
    cityLineup: (city: string) => string;
    backToMap: string;
    taken: (city: string) => string;
    holds: (city: string) => string;
    coinsWin: (total: number, bonus: number) => string;
    coinsLoss: (lost: number) => string;
    grew: (n: number) => string;
    freeRecruits: string;
    freeHelp: string;
    take: string;
    tookIt: string;
    marketHeading: string;
    marketEmpty: string;
    price: (n: number) => string;
    buy: string;
    cantAfford: string;
    rosterFull: string;
    rosterHeading: string;
    release: string;
    keepMinimum: string;
    victory: string;
    victoryStats: (battles: number, coins: number) => string;
    newCampaign: string;
  };
};

export const en: Messages = {
  title: 'MLB Quest',
  dataSeason: (season, date) => `MLB ${season} season · stats fetched ${date}`,
  dataSample: 'Sample players (made up)',
  dataMissing: 'No player data. Run "npm run build" or "npm run dev".',
  playerCount: (n) => `${n.toLocaleString('en-US')} players`,
  notAffiliated: 'Not affiliated with or endorsed by MLB.',

  results: {
    K: 'Strikeout',
    BB: 'Walk',
    HBP: 'Hit by pitch',
    '1B': 'Single',
    '2B': 'Double',
    '3B': 'Triple',
    HR: 'Home run',
    GO: 'Groundout',
    FO: 'Flyout',
  },
  powers: {
    MOONSHOT: 'Moonshot',
    NEVER_MISS: 'Never Miss',
    FREE_PASS: 'Free Pass',
    EXTRA_GEAR: 'Extra Gear',
    STRIKEOUT_PITCH: 'Strikeout Pitch',
    PINPOINT: 'Pinpoint',
    LOCKDOWN: 'Lockdown',
    IRON_ARM: 'Iron Arm',
  },
  powerEffects: {
    MOONSHOT: 'home run chance x3',
    NEVER_MISS: 'a strikeout becomes a single',
    FREE_PASS: 'a groundout or flyout becomes a walk',
    EXTRA_GEAR: 'single to double, double to triple',
    STRIKEOUT_PITCH: 'strikeout chance x2',
    PINPOINT: 'the batter uses league-average rates',
    LOCKDOWN: 'a double, triple or home run becomes a single',
    IRON_ARM: 'regain 3 energy',
  },
  sides: { attacker: 'Attacker', defender: 'Defender' },

  setup: {
    heading: 'New match',
    yourSide: 'Your side',
    sideHelp: { attacker: 'Bats first', defender: 'Wins ties' },
    level: 'Computer',
    levels: { 1: 'Level 1 · random', 2: 'Level 2 · smart' },
    yourTeam: 'Your team',
    cpuTeam: 'Computer team',
    lineup: 'Your lineup',
    batters: (n, need) => `Batters ${n}/${need}`,
    pitchers: (n, need) => `Pitchers ${n}/${need}`,
    resetLineup: 'Most stars',
    rules: '2 rounds, 20 duels. Each batter bats once per round. Higher score wins; the defender wins ties.',
    start: 'Play ball',
  },

  you: 'You',
  cpu: 'CPU',
  roundBox: (r, d, per) => `R${r} · DUEL ${d}/${per}`,
  rallyOn: 'Rally on · +1 if on base',
  powerReady: (who, power) => `${who}: ${power}`,
  powerSpent: (who) => `${who}: power used`,
  powerNone: (who) => `${who}: no power`,
  choosing: 'Choosing',
  chosen: 'Card down',
  cpuPitchers: 'Computer pitchers',
  cpuBatters: 'Computer batters still to bat',
  yourBatters: 'Your batters',
  yourPitchers: 'Your pitchers',
  energy: (left, max) => `Energy ${left} of ${max}`,
  energyShort: 'Energy',
  handBats: (h) => `bats ${h}`,
  handThrows: (h) => `throws ${h}`,
  youBat: 'you bat',
  youPitch: 'you pitch',
  stars: (n) => `${n} star${n === 1 ? '' : 's'}`,
  vsLeft: 'v L',
  vsRight: 'v R',
  avg: 'AVG',
  ops: 'OPS',
  noStat: '—',
  previewHeading: 'Expected points',
  previewYouBat: 'Your expected points against each pitcher',
  previewYouPitch: 'Their expected points against you (lower is better)',
  previewPower: '+Power',
  tired: 'Tired',
  attach: (power, effect) => `Attach ${power} (${effect})`,
  playFaceDown: 'Play face down',
  pickACard: 'Pick a card',

  board: {
    round: (r) => `Round ${r}`,
    duel: (d, per) => `Duel ${d}/${per}`,
    field: 'The field',
    plate: 'Home plate',
    mound: 'The mound',
    onFire: 'On fire',
    yourRally: 'Your rally',
    cpuRally: 'CPU rally',
    streak: (n) => `\u00d7${n}`,
    ifOnBase: '+1 if on base',
    faceDown: 'Face down',
    best: 'Best',
    lowerBetter: 'lower is better',
    flight: {
      K: 'Strikeout: no ball in play',
      BB: 'Walk: the batter takes first',
      HBP: 'Hit by pitch: the batter takes first',
      '1B': 'Single: the ball drops in front of the outfield',
      '2B': 'Double: the ball lands in the gap',
      '3B': 'Triple: the ball rolls into the corner',
      HR: 'Home run: over the wall',
      GO: 'Groundout: on the ground to the infield',
      FO: 'Flyout: caught in the outfield',
    },
    landing: { K: 'K', BB: 'BB', HBP: 'HBP', '1B': '1B', '2B': '2B', '3B': '3B', HR: 'HR', GO: 'GO', FO: 'FO' },
  },

  flipHeading: (d) => `Duel ${d} · flip`,
  bats: 'Bats',
  pitches: 'Pitches',
  powerUsed: (p) => `${p} used`,
  powersCancel: 'Both superpowers cancel',
  finalOdds: 'Final odds',
  rolledTag: 'Rolled',
  resultTag: 'Result',
  pointsFor: (who) => `for ${who}`,
  rallyBonusPart: 'rally +1',
  rallyStarts: 'rally starts',
  rallyGoesOn: 'rally goes on',
  rallyEnds: 'rally ends',
  rallyUnchanged: 'rally unchanged',
  sidesSwitch: 'sides switch',
  nextDuel: 'Next duel',
  seeFinal: 'Final score',

  finalHeading: 'Final',
  youWin: 'You win',
  cpuWins: 'Computer wins',
  defenderWinsTies: 'Tied score: the defender wins ties.',
  roundCol: (r) => `R${r}`,
  total: 'Total',
  team: 'Team',
  versus: 'v',
  duelList: 'Duel by duel',
  duelLine: (d) => `${d}`,
  playAgain: 'Play again',
  continue: 'Continue',

  menu: {
    link: 'Menu',
    campaign: 'Campaign',
    campaignHelp: 'Take all 20 cities',
    campaignNeedsData: 'Needs real MLB data',
    quick: 'Quick match',
    quickHelp: 'One battle, any two teams',
  },
  cities: {
    BOS: 'Boston',
    NYC: 'New York',
    PHI: 'Philadelphia',
    WAS: 'Washington',
    ATL: 'Atlanta',
    MIA: 'Miami',
    HOU: 'Houston',
    DAL: 'Dallas',
    CHI: 'Chicago',
    DET: 'Detroit',
    CLE: 'Cleveland',
    MIL: 'Milwaukee',
    MIN: 'Minneapolis',
    STL: 'St. Louis',
    KC: 'Kansas City',
    DEN: 'Denver',
    SEA: 'Seattle',
    SF: 'San Francisco',
    LA: 'Los Angeles',
    PHX: 'Phoenix',
  },
  regions: {
    northeast: 'Northeast',
    south: 'South',
    greatLakes: 'Great Lakes',
    heartland: 'Heartland',
    west: 'West',
  },
  campaign: {
    coins: (n) => `${n} coins`,
    citiesOwned: (o, t) => `${o}/${t} cities`,
    rosterCount: (n, max) => `Roster ${n}/${max}`,
    setupHeading: 'New campaign',
    startCity: 'Starting city',
    rules: 'Attack cities next to yours. Wins earn coins to buy players from cities you take. Computer cities get stronger after every battle.',
    start: 'Start campaign',
    mapHeading: 'Campaign',
    mapLabel: 'Map of the 20 cities',
    cityLabel: (city, owner, can) => `${city}, ${owner === 'you' ? 'yours' : 'computer'}${can ? ', can attack' : ''}`,
    citiesTaken: (o, t) => `${o} of ${t} cities`,
    rosterSize: (n, max) => `${n}/${max}`,
    inReach: 'Cities in reach',
    reachCount: (n) => `${n} in reach`,
    tapCity: 'Tap a red city',
    // Two names fit in the banner; the map shows every route.
    attackFrom: (cities) => `From ${cities.slice(0, 2).join(', ')}${cities.length > 2 ? ` +${cities.length - 2}` : ''}`,
    previousCity: 'Previous city in reach',
    nextCity: 'Next city in reach',
    bestBatter: 'Best bat',
    bestPitcher: 'Best arm',
    avgStars: (s) => `${s}★`,
    average: 'average',
    market: 'Market',
    roster: 'Roster',
    quit: 'Quit campaign',
    quitConfirm: 'Tap again to quit',
    attack: (city) => `Attack ${city}`,
    pickTarget: 'Pick a city to attack',
    attackHeading: (city) => `Attack ${city}`,
    cityLineup: (city) => `${city} lineup`,
    backToMap: 'Map',
    taken: (city) => `${city} taken`,
    holds: (city) => `${city} holds`,
    coinsWin: (total, bonus) => `+${total} coins: win ${total - bonus}, margin bonus +${bonus}`,
    coinsLoss: (lost) => `−${lost} coins`,
    grew: (n) => `${n} computer cit${n === 1 ? 'y' : 'ies'} got stronger`,
    freeRecruits: 'Free recruits',
    freeHelp: 'These pitchers gave up a home run to you. Take any of them for free.',
    take: 'Take',
    tookIt: 'Taken',
    marketHeading: 'Market',
    marketEmpty: 'No players yet. Take a city to fill the market.',
    price: (n) => `${n} coins`,
    buy: 'Buy',
    cantAfford: 'Not enough coins',
    rosterFull: 'Roster full',
    rosterHeading: 'Roster',
    release: 'Release',
    keepMinimum: 'Keep 5 batters and 3 pitchers',
    victory: 'All 20 cities are yours',
    victoryStats: (b, c) => `${b} battles played · ${c} coins left`,
    newCampaign: 'New campaign',
  },
};
