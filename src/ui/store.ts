// Screen state: the start menu, a quick match against the computer, and the campaign.
import { createStore } from 'zustand/vanilla';
import { chooseCard, viewFor, type AiLevel } from '../engine/ai';
import { isOver, newMatch, otherSide, submitChoice } from '../engine/battle';
import {
  buy,
  canStartCampaign,
  closeFreeOffer,
  finishAttack,
  isVictory,
  newCampaign,
  recruitFree,
  release,
  startAttack,
  updateBattle,
  type CampaignState,
} from '../engine/campaign';
import type { RngState } from '../engine/rng';
import type { Choice, GameState, PlayerFile, Side, Team } from '../engine/types';

export type Screen =
  | 'menu'
  | 'setup'
  | 'pick'
  | 'flip'
  | 'final'
  | 'campaignSetup'
  | 'map'
  | 'attack'
  | 'report'
  | 'market'
  | 'roster'
  | 'victory';

export type MatchSettings = {
  you: Side;
  level: AiLevel;
  yourTeam: string;
  cpuTeam: string;
  yourLineup: Team;
  cpuLineup: Team;
};

export type GameStore = {
  file: PlayerFile;
  /** False with the sample players: the regions can't fill their cities. */
  canCampaign: boolean;
  mode: 'quick' | 'campaign';
  screen: Screen;
  settings: MatchSettings | null;
  game: GameState | null;
  /** The state just before the last duel was resolved, for the flip screen. */
  before: GameState | null;
  cpuRng: RngState;
  campaign: CampaignState | null;
  /** The city picked on the map. */
  target: string | null;

  // Quick match
  openMenu(): void;
  openQuick(): void;
  start(settings: MatchSettings): void;
  play(choice: Choice): void;
  next(): void;
  newMatch(): void;
  /** The final score's button: back to setup, or on to the campaign report. */
  afterFinal(): void;

  // Campaign
  openCampaignSetup(): void;
  startCampaign(level: AiLevel, startCity: string): void;
  /** Picks a city to attack, or null for none. */
  chooseTarget(city: string | null): void;
  show(screen: 'map' | 'attack' | 'market' | 'roster'): void;
  attack(lineup: Team): void;
  takeFree(id: string): void;
  leaveReport(): void;
  buyPlayer(id: string): void;
  releasePlayer(id: string): void;
  quitCampaign(): void;
};

/** `random` gives the match and campaign seeds. The engine itself never uses Math.random. */
export function createGameStore(file: PlayerFile, random: () => number = Math.random) {
  const newSeed = () => Math.floor(random() * 2 ** 31);
  return createStore<GameStore>()((set, get) => ({
    file,
    canCampaign: canStartCampaign(file),
    mode: 'quick',
    screen: 'menu',
    settings: null,
    game: null,
    before: null,
    cpuRng: 0,
    campaign: null,
    target: null,

    openMenu() {
      set({ screen: 'menu', mode: 'quick', game: null, before: null, campaign: null, target: null });
    },

    openQuick() {
      set({ screen: 'setup', mode: 'quick', campaign: null });
    },

    start(settings) {
      const seed = newSeed();
      const game = newMatch({
        seed,
        league: file.league,
        attacker: settings.you === 'attacker' ? settings.yourLineup : settings.cpuLineup,
        defender: settings.you === 'defender' ? settings.yourLineup : settings.cpuLineup,
      });
      // The computer keeps its own generator, separate from the match's.
      const cpuRng = (seed * 2654435761 + 12345) >>> 0;
      set({ screen: 'pick', mode: 'quick', settings, game, before: null, cpuRng });
    },

    play(choice) {
      const { game, settings, cpuRng, mode, campaign } = get();
      if (!game || !settings || get().screen !== 'pick') return;
      const cpu = otherSide(settings.you);
      let s = submitChoice(game, settings.you, choice);
      // The computer decides from its limited view, which never holds your face-down card.
      const decision = chooseCard(settings.level, viewFor(s, cpu), cpuRng);
      s = submitChoice(s, cpu, decision.choice);
      const nextCampaign = mode === 'campaign' && campaign ? updateBattle(campaign, s, decision.rng) : campaign;
      set({ game: s, before: game, cpuRng: decision.rng, screen: 'flip', campaign: nextCampaign });
    },

    next() {
      const { game, mode, campaign } = get();
      if (!game) return;
      if (!isOver(game)) return set({ screen: 'pick' });
      // The campaign takes the result as soon as the match ends.
      if (mode === 'campaign' && campaign?.battle) set({ campaign: finishAttack(campaign, file) });
      set({ screen: 'final' });
    },

    newMatch() {
      set({ screen: 'setup', game: null, before: null });
    },

    afterFinal() {
      if (get().mode === 'campaign') set({ screen: 'report', game: null, before: null });
      else get().newMatch();
    },

    openCampaignSetup() {
      if (!get().canCampaign) return;
      set({ screen: 'campaignSetup' });
    },

    startCampaign(level, startCity) {
      const campaign = newCampaign({ file, seed: newSeed(), level, startCity });
      set({ mode: 'campaign', campaign, target: null, screen: 'map', game: null, before: null });
    },

    chooseTarget(city) {
      set({ target: city });
    },

    show(screen) {
      if (screen === 'attack' && !get().target) return;
      set({ screen });
    },

    attack(lineup) {
      const { campaign, target } = get();
      if (!campaign || !target) return;
      const next = startAttack(campaign, file, target, lineup);
      const battle = next.battle!;
      set({
        campaign: next,
        screen: 'pick',
        settings: {
          you: 'attacker',
          level: next.level,
          yourTeam: next.startCity,
          cpuTeam: target,
          yourLineup: battle.match.teams.attacker,
          cpuLineup: battle.match.teams.defender,
        },
        game: battle.match,
        before: null,
        cpuRng: battle.cpuRng,
      });
    },

    takeFree(id) {
      const { campaign } = get();
      if (campaign) set({ campaign: recruitFree(campaign, id) });
    },

    leaveReport() {
      const { campaign } = get();
      if (!campaign) return;
      set({ campaign: closeFreeOffer(campaign), target: null, screen: isVictory(campaign) ? 'victory' : 'map' });
    },

    buyPlayer(id) {
      const { campaign } = get();
      if (campaign) set({ campaign: buy(campaign, file, id) });
    },

    releasePlayer(id) {
      const { campaign } = get();
      if (campaign) set({ campaign: release(campaign, file, id) });
    },

    quitCampaign() {
      get().openMenu();
    },
  }));
}

export type GameStoreApi = ReturnType<typeof createGameStore>;
