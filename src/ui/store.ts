// Screen state for one match against the computer.
import { createStore } from 'zustand/vanilla';
import { chooseCard, viewFor, type AiLevel } from '../engine/ai';
import { isOver, newMatch, otherSide, submitChoice } from '../engine/battle';
import type { RngState } from '../engine/rng';
import type { Choice, GameState, PlayerFile, Side, Team } from '../engine/types';

export type Screen = 'setup' | 'pick' | 'flip' | 'final';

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
  screen: Screen;
  settings: MatchSettings | null;
  game: GameState | null;
  /** The state just before the last duel was resolved, for the flip screen. */
  before: GameState | null;
  cpuRng: RngState;
  start(settings: MatchSettings): void;
  play(choice: Choice): void;
  next(): void;
  newMatch(): void;
};

/** `random` gives the match seed. The engine itself never uses Math.random. */
export function createGameStore(file: PlayerFile, random: () => number = Math.random) {
  return createStore<GameStore>()((set, get) => ({
    file,
    screen: 'setup',
    settings: null,
    game: null,
    before: null,
    cpuRng: 0,

    start(settings) {
      const seed = Math.floor(random() * 2 ** 31);
      const game = newMatch({
        seed,
        league: file.league,
        attacker: settings.you === 'attacker' ? settings.yourLineup : settings.cpuLineup,
        defender: settings.you === 'defender' ? settings.yourLineup : settings.cpuLineup,
      });
      // The computer keeps its own generator, separate from the match's.
      const cpuRng = (seed * 2654435761 + 12345) >>> 0;
      set({ screen: 'pick', settings, game, before: null, cpuRng });
    },

    play(choice) {
      const { game, settings, cpuRng } = get();
      if (!game || !settings || get().screen !== 'pick') return;
      const cpu = otherSide(settings.you);
      let s = submitChoice(game, settings.you, choice);
      // The computer decides from its limited view, which never holds your face-down card.
      const decision = chooseCard(settings.level, viewFor(s, cpu), cpuRng);
      s = submitChoice(s, cpu, decision.choice);
      set({ game: s, before: game, cpuRng: decision.rng, screen: 'flip' });
    },

    next() {
      const { game } = get();
      if (!game) return;
      set({ screen: isOver(game) ? 'final' : 'pick' });
    },

    newMatch() {
      set({ screen: 'setup', game: null, before: null });
    },
  }));
}

export type GameStoreApi = ReturnType<typeof createGameStore>;
