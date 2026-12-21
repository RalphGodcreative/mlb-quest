// @vitest-environment jsdom
// Plays the campaign through the screens, the way a person would.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { closeFreeOffer, newCampaign } from '../engine/campaign';
import { CONFIG } from '../engine/config';
import { CITIES, REGION_IDS, REGION_TEAMS } from '../engine/map';
import { campaignFile, SAMPLE } from '../engine/test-helpers';
import { en as t } from '../i18n/en';
import { App } from './App';
import { LANDMARKS } from './campaign/landmarks';
import { MAP_POS } from './campaign/map-layout';
import { createGameStore } from './store';

afterEach(cleanup);

const FILE = campaignFile(REGION_IDS.flatMap((r) => REGION_TEAMS[r]));
const fixed = (x: number) => () => x;
const button = (name: string | RegExp) => screen.getByRole('button', { name });

function startCampaign(city = 'SEA') {
  fireEvent.click(button(new RegExp(t.menu.campaign)));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: city } });
  fireEvent.click(button(t.campaign.start));
}

/** Plays every duel with the first card in the list, until the final score. */
function playBattle() {
  let duels = 0;
  while (!screen.queryByRole('button', { name: t.continue })) {
    const list = screen.getByRole('region', { name: new RegExp(`${t.yourBatters}|${t.yourPitchers}`) });
    fireEvent.click(within(list).getAllByRole('button')[0]!);
    fireEvent.click(button(t.playFaceDown));
    duels++;
    fireEvent.click(button(duels === 20 ? t.seeFinal : t.nextDuel));
    expect(duels).toBeLessThanOrEqual(20);
  }
  return duels;
}

describe('campaign screens', () => {
  it('is disabled with the sample players', () => {
    render(<App file={SAMPLE} />);
    expect(button(new RegExp(t.menu.campaign))).toHaveProperty('disabled', true);
    expect(screen.getByText(t.menu.campaignNeedsData)).toBeTruthy();
  });

  it('plays a battle from the map and comes back to the map', () => {
    render(<App file={FILE} random={fixed(0.42)} />);
    startCampaign('SEA');

    // Seattle borders San Francisco, Denver and Minneapolis.
    const cityButton = (id: string) => screen.queryByRole('button', { name: t.campaign.cityLabel(t.cities[id]!, 'cpu', true) });
    expect(CITIES.filter((c) => cityButton(c.id)).map((c) => c.id).sort()).toEqual(['DEN', 'MIN', 'SF']);
    expect(screen.getByRole('img', { name: t.campaign.cityLabel(t.cities.BOS!, 'cpu', false) })).toBeTruthy();
    const banner = within(screen.getByRole('region', { name: t.campaign.inReach }));
    expect(banner.getByText(t.campaign.reachCount(3))).toBeTruthy();
    expect(button(t.campaign.pickTarget)).toHaveProperty('disabled', true);
    expect(screen.getByRole('img', { name: t.campaign.cityLabel(t.cities.SEA!, 'you', false) })).toBeTruthy();

    fireEvent.click(cityButton('SF')!);
    expect(banner.getByText(t.cities.SF!)).toBeTruthy();
    expect(banner.getByText(t.campaign.attackFrom([t.cities.SEA!]))).toBeTruthy();
    expect(banner.getByText(t.campaign.bestBatter)).toBeTruthy();
    fireEvent.click(button(t.campaign.attack(t.cities.SF!)));
    expect(screen.getByText(t.campaign.cityLineup(t.cities.SF!))).toBeTruthy();
    fireEvent.click(button(t.setup.start));

    expect(playBattle()).toBe(20);
    fireEvent.click(button(t.continue));

    // The report: taken or holds, and a coin line.
    const heading = screen.getByRole('heading', { level: 1 }).textContent;
    expect([t.campaign.taken(t.cities.SF!), t.campaign.holds(t.cities.SF!)]).toContain(heading);
    for (const take of screen.queryAllByRole('button', { name: t.campaign.take })) fireEvent.click(take);
    fireEvent.click(button(t.continue));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.campaign.mapHeading);
  });

  it('steps through the cities in reach, and a second tap clears the choice', () => {
    render(<App file={FILE} random={fixed(0.42)} />);
    startCampaign('SEA');
    const picked = () => CITIES.filter((c) => screen.queryByRole('button', { name: t.campaign.attack(t.cities[c.id]!) })).map((c) => c.id);

    // In map table order: Minneapolis, Denver, San Francisco, then around again.
    const seen = [1, 2, 3, 4].flatMap(() => {
      fireEvent.click(button(t.campaign.nextCity));
      return picked();
    });
    expect(seen).toEqual(['MIN', 'DEN', 'SF', 'MIN']);
    fireEvent.click(button(t.campaign.previousCity));
    expect(picked()).toEqual(['SF']);

    fireEvent.click(button(t.campaign.cityLabel(t.cities.SF!, 'cpu', true)));
    expect(button(t.campaign.pickTarget)).toHaveProperty('disabled', true);
    fireEvent.click(button(t.campaign.previousCity));
    expect(picked()).toEqual(['SF']);
  });

  it('has a place and a landmark for every city', () => {
    const cities = CITIES.map((c) => c.id).sort();
    expect(Object.keys(MAP_POS).sort()).toEqual(cities);
    expect(Object.keys(LANDMARKS).sort()).toEqual(cities);
  });

  it('buys from the market and releases from the roster', () => {
    const store = createGameStore(FILE, fixed(0.2));
    const base = newCampaign({ file: FILE, seed: 9, level: 1, startCity: 'SEA' });
    // You own San Francisco: its players are in the market.
    const sf = base.cities['SF']!;
    store.setState({
      mode: 'campaign',
      screen: 'map',
      campaign: closeFreeOffer({
        ...base,
        coins: 100,
        owner: { ...base.owner, SF: 'you' },
        cities: { ...base.cities, SF: { batters: [], pitchers: [] } },
        market: [...sf.batters, ...sf.pitchers],
      }),
    });
    render(<App file={FILE} store={store} />);

    fireEvent.click(button(new RegExp(`^${t.campaign.market}`)));
    const buys = screen.getAllByRole('button', { name: new RegExp(`^${t.campaign.buy} `) });
    expect(buys).toHaveLength(13);
    fireEvent.click(buys[0]!);
    expect(store.getState().campaign!.roster).toHaveLength(14);
    expect(store.getState().campaign!.coins).toBeLessThan(100);
    expect(screen.getAllByRole('button', { name: new RegExp(`^${t.campaign.buy} `) })).toHaveLength(12);
    expect(screen.getByText(t.campaign.rosterCount(14, CONFIG.campaign.rosterMax))).toBeTruthy();

    fireEvent.click(button(t.campaign.backToMap));
    fireEvent.click(button(new RegExp(`^${t.campaign.roster}`)));
    const releases = screen.getAllByRole('button', { name: new RegExp(`^${t.campaign.release} `) });
    expect(releases).toHaveLength(14);
    fireEvent.click(releases[0]!);
    expect(store.getState().campaign!.roster).toHaveLength(13);
  });

  it('shows victory after the last city, then goes back to the menu', () => {
    const store = createGameStore(FILE, fixed(0.2));
    const base = newCampaign({ file: FILE, seed: 9, level: 1, startCity: 'SEA' });
    store.setState({
      mode: 'campaign',
      screen: 'report',
      campaign: {
        ...base,
        battles: 25,
        owner: Object.fromEntries(CITIES.map((c) => [c.id, 'you'])),
        lastReport: { city: 'BOS', won: true, margin: 3, coins: 13, freePitchers: [], grew: [] },
      },
    });
    render(<App file={FILE} store={store} />);
    expect(screen.getByText(t.campaign.coinsWin(13, 3))).toBeTruthy();
    fireEvent.click(button(t.continue));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.campaign.victory);
    fireEvent.click(button(t.campaign.newCampaign));
    expect(button(new RegExp(t.menu.quick))).toBeTruthy();
  });

  it('asks a second tap before quitting', () => {
    render(<App file={FILE} random={fixed(0.42)} />);
    startCampaign();
    fireEvent.click(button(t.campaign.quit));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.campaign.mapHeading);
    fireEvent.click(button(t.campaign.quitConfirm));
    expect(button(new RegExp(t.menu.campaign))).toBeTruthy();
  });
});
