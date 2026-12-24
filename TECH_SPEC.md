# Tech Spec

Version 5, 2026-12-24. Covers how the game is built, tested and published. Battle rules are in `BATTLE_SPEC.md`, and campaign rules in `CONQUEST_SPEC.md`. If this spec disagrees with either about a game rule, the game spec wins.

**Changed from version 4:** step 7 redesigns the battle screens as the Diamond Board (`SCREEN_SPEC.md` version 4). After it, steps are no longer numbered: improvements and features come one at a time, then Firebase (section 10).

**Changed from version 3:** the campaign (step 6) adds engine files, screens, tests and a simulator mode.

**Changed from version 2:** the first version is in English only. Traditional Chinese comes later.

**Changed from version 1:** the build now fetches real MLB stats and saves them into the published game. Made-up players are only a backup.

Items marked **[default]** were not explicitly decided and can be changed.

## 1. Scope

**First version**

- Single-player, in the browser, on desktop and phone
- Hosted on GitHub Pages
- English only. All screen text still goes through `i18n`, so Traditional Chinese can be added later without changing the screens
- Real MLB players, fetched and saved during the build
- No server, accounts or saved games

**Later, not now:** Traditional Chinese (`zh-TW`) with a language switch, Firebase sign-in, saved games, online matches.

## 2. Stack

| Part | Choice |
|---|---|
| Language | TypeScript, strict mode |
| Build tool | Vite |
| Screens | React |
| Card animation | Motion |
| Fonts | Fontsource packages (Bebas Neue, Barlow, Barlow Condensed), bundled with the site so no font server is contacted |
| Map | SVG |
| Game state | Zustand |
| Tests | Vitest; Testing Library for React and jsdom for screen tests |
| Running scripts | tsx |
| Package manager | npm **[default]** |
| Hosting | GitHub Pages, published by GitHub Actions |

Use current stable versions and commit the lockfile. Ask before adding any other library.

## 3. Project layout

```
BATTLE_SPEC.md
TECH_SPEC.md
src/
  engine/        game rules only
    config.ts    every tunable number
    rng.ts       seeded random generator
    odds.ts      stats to odds
    battle.ts    match flow, scoring, rallies, energy
    powers.ts    superpowers
    ai.ts        computer opponent
    lineup.ts    teams, default lineups, player strength
    map.ts       campaign regions, cities and borders
    campaign.ts  the campaign (CONQUEST_SPEC)
    preview.ts   odds preview while choosing
    types.ts
  data/
    sample-players.json    made-up players, committed
    players.json           real players, made by the build, NOT committed
    active-players.json    the copy the game uses, made by the build, NOT committed
  ui/            screens and components
    main.tsx     entry: loads active-players.json
    App.tsx      picks the current screen
    store.ts     Zustand store: start menu, quick match and campaign
    describe.ts  pure helpers that turn engine data into display values
    parts.tsx    shared pieces: stars, energy, splits, power tags
    pickers.tsx  tile choices and lineup lists, shared by setup screens
    MenuScreen.tsx, SetupScreen.tsx, PickScreen.tsx, FlipScreen.tsx, FinalScreen.tsx
    battle/      the Diamond Board: scoreboard, field, field layout, battle.css
    campaign/    campaign screens (SCREEN_SPEC section 6) and the map layout
    styles.css   the Broadcast look (SCREEN_SPEC)
  i18n/          en.ts (zh-TW.ts later)
scripts/
  fetch-players.ts
  prepare-data.ts
  simulate.ts
  play-terminal.ts
.github/workflows/
  deploy.yml
```

## 4. Architecture rules

1. **`engine` never imports from `ui`**, React, Zustand or the browser. It must run in the browser, the terminal and the simulator.
2. **The engine is pure.** An action takes the current state and returns a new one. It does not change its input.
3. **No `Math.random()` or dates in the engine.** All randomness uses the seeded generator, and its current state is stored in the game state.
4. **Game state is one plain object** that can be turned into JSON and back with nothing lost. No classes, functions, Maps or Sets.
5. **Game state has a `version` number**, starting at 1.
6. **The computer opponent gets a limited view** of the state. The human's face-down card and attached superpower must not be in it.
7. **The engine returns result codes**, such as `HR`, never display text. The `ui` translates them.

Rules 3 to 5 are what make saved games and online play easy to add later.

## 5. Player data

### Format

Real and made-up players use the same format. Opponent hand is `L` or `R`.

```ts
type Outcome = 'K' | 'BB' | 'HBP' | '1B' | '2B' | '3B' | 'HR' | 'GO' | 'FO';
type Rates = Record<Outcome, number>; // fractions that total 1
type Split = { pa: number; avg: number | null; ops: number | null; rates: Rates };

type PlayerBase = {
  id: string;
  name: { en: string; zh?: string };
  team: string;
  stars: 1 | 2 | 3 | 4 | 5;
  power?: string; // superpower code, 5-star players only
  vs: { L: Split; R: Split };
};

type Batter = PlayerBase & { kind: 'batter'; position: string; bats: 'L' | 'R' | 'S' };
type Pitcher = PlayerBase & { kind: 'pitcher'; role: 'SP' | 'RP'; throws: 'L' | 'R'; energy: 2 | 3 | 4 | 5 };

type PlayerFile = {
  version: 1;
  source: 'sample' | 'mlb';
  season: number | null;
  fetchedAt: string | null; // ISO date and time
  league: Record<'LvL' | 'LvR' | 'RvL' | 'RvR', Rates>; // batter side v pitcher hand
  players: (Batter | Pitcher)[];
};
```

`avg` and `ops` are real values for display. `rates` are the steadied values from section 6 of the battle spec.

A two-way player gets two cards, one batter and one pitcher, with different ids. **[default]**

### Fetching during the build

The build gets the stats once and saves them into the game. **The game never contacts MLB while someone is playing.**

`prepare-data.ts` runs automatically before every build:

1. If `players.json` is for the right season and less than 30 days old, use it.
2. Otherwise, run the fetch script and save a new `players.json`.
3. If the fetch or its checks fail, keep the last good `players.json` for that season.
4. If there is no good file at all, use `sample-players.json` and print a clear warning.
5. Copy the chosen file to `active-players.json`, which Vite includes in the website.

The 30-day rule stops every small code change from downloading everything again. A forced refresh skips it.

`npm run dev` follows steps 3 to 5 only, so starting the game locally never triggers a download. Tests always use `sample-players.json`. Campaign tests copy the sample players into a made-up file with the 30 MLB team codes.

The game shows the season and the date the stats were fetched, or "Sample players" if the backup is in use.

### Fetch script

1. Download season stats, left/right splits and current teams from the MLB Stats API (`https://statsapi.mlb.com`). It needs no key.
2. Combine players who had more than one team.
3. Calculate rates, stars, energy and superpowers.
4. Check the data.
5. Replace `players.json` only if every check passes.

**Before writing the script**, make a few small test requests and confirm the endpoints, especially for left/right splits and groundouts and flyouts. The API has no official public guide, so do not assume field names.

Other requirements:

- Pause between requests, stop after a few failed retries, and keep downloads in a git-ignored cache folder.
- The season is one setting, `DATA_SEASON`, starting at 2026. Change it by hand after each season ends.
- Write our own code. Do not copy other projects' scripts.

Checks before saving:

- Every set of nine rates totals 1
- Every player has both splits, a hand and a valid team
- Every player id is unique
- Every team has at least 5 batters and 3 pitchers
- The number of players is within a sensible range

### Data and branding

- MLB's notice allows only individual, non-commercial, non-bulk use without written permission: http://gdx.mlb.com/components/copyright.txt
- The published game will contain real names, AVG, OPS and rates based on real stats. Include only players and fields the game uses, and no other raw stats.
- Do not commit `players.json`. A committed file stays in the git history even after it is deleted.
- A `DATA_SOURCE=sample` setting builds the game with made-up players only, so real data can be removed from the site quickly.
- Do not use MLB or team logos, or player photos.
- Show "Not affiliated with or endorsed by MLB" in the game.

## 6. Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the game locally |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks types |
| `npm run build` | Prepares player data, then builds the website |
| `npm run play` | Plays a battle in the terminal |
| `npm run simulate` | Runs 10,000 battles and prints the balance report |
| `npm run simulate -- --campaign` | Plays 20 whole campaigns with a computer player and prints the campaign report |
| `npm run fetch-players` | Forces a new download of player data |

## 7. GitHub setup

### Publishing

`deploy.yml` runs on every push to `main`, and by hand from the Actions tab with a **Refresh player data** option:

1. Install with `npm ci`
2. Type check and test
3. Restore the last good `players.json` from the GitHub Actions cache
4. Build, which fetches new stats if needed
5. If new stats were fetched and passed the checks, save them to the cache under a new key
6. Publish with GitHub's official Pages actions

If a type check or test fails, nothing is published. If only the MLB download fails, the build continues with the last good data.

GitHub may clear an unused cache. That is fine, because the next build fetches the stats again.

### One-time setup

- On a free GitHub account, Pages needs a public repo.
- In the repo's **Settings > Pages**, set the source to **GitHub Actions**.
- Set `base` in `vite.config.ts` to `/<repo-name>/`. If it is wrong, the page loads blank. The repo is `RalphGodcreative/mlb-quest`, so `base` is `/mlb-quest/` and the site is https://ralphgodcreative.github.io/mlb-quest/.

### `.gitignore` must include

```
node_modules
dist
.cache
src/data/players.json
src/data/active-players.json
.env*
```

## 8. Screens

The look and layout are in `SCREEN_SPEC.md`. These rules apply to every screen:

- Design for phones first, from 360 px wide, then widen for desktop.
- Cards must be playable by tap, mouse and keyboard.
- Do not rely on color alone to show results or rallies.
- Respect the device's reduced-motion setting by replacing card flips with a simple fade.
- All display text lives in `i18n`. A missing translation must fail the type check.
- When `zh-TW` is added: use the browser's language on first load. Chinese gets `zh-TW`, and everything else gets `en`. **[default]**
- The terminal version (`npm run play`) is a developer tool. Its text is English and lives in the script, not in `i18n`.

## 9. Tests

- **Engine:** every item in the battle spec's "Done when" list that can be automated
- **Same seed, same match:** replay a match and compare the final states
- **JSON round trip:** convert a mid-match state to JSON and back, finish both, and get the same result
- **Hidden cards:** the computer opponent's view never contains the human's current choice
- **Data:** the sample file passes the same checks as real data
- **Failed download:** a failed or bad fetch never replaces the last good file, and the build still finishes
- **Screens:** full matches as attacker and defender are played through the screens in jsdom, with the sample players
- **Campaign:** dealing, borders, coins, free recruits, growth, market and roster rules; the same seed gives the same campaign; a campaign survives a JSON round trip; the engine never changes its input
- **Campaign screens:** a battle from the map and back, buying and releasing, victory and quitting, in jsdom

## 10. Firebase, later

Do not install Firebase or write placeholder code for it yet. The expected plan:

- **Google sign-in** through Firebase Authentication
- **Firestore** stores each player's game state object, with its `version`
- Security rules limit each player to their own saves. The Firebase web config is visible in the browser, so these rules are the real protection.
- Online matches need a design that keeps each face-down choice secret until both players have chosen

## 11. Build order

| Step | Build | Done when |
|---|---|---|
| 1 | Project setup, engine, sample players, tests | All engine tests pass |
| 2 | Terminal version and simulator | You can play a full match, and the balance report runs |
| 3 | Fetch script and build-time data | The build saves real players, and a terminal match uses them |
| 4 | Publishing to GitHub Pages | A simple page is live and shows the season and fetch date |
| 5 | Battle screen | A full match with real players works on a phone |
| 6 | Conquest map and recruiting (`CONQUEST_SPEC.md`) | A full campaign can be played to victory on a phone |
| 7 | Battle screen v2: the Diamond Board (`SCREEN_SPEC.md` sections 2 to 4) | Full matches and a campaign battle play through the new screens on a phone |

The game is built. Steps are no longer numbered: from here the work is **improvements and new features**, each planned and reviewed on its own. **Firebase** (section 10) comes after them and needs its own plan first.
