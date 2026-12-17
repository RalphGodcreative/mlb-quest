// Chooses the player data for the game (TECH_SPEC section 5) and copies it to
// active-players.json.
//   build: use players.json if it is for DATA_SEASON and under 30 days old,
//          otherwise fetch; on failure keep the last good file, else use the sample.
//   dev:   never fetch; use a good players.json for the season, else the sample.
//   force: always fetch (npm run fetch-players); on failure keep the last good file.
// DATA_SOURCE=sample always uses the sample players.
import { appendFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkPlayerFile, parsePlayerFile } from '../src/data/validate';
import { CONFIG } from '../src/engine/config';
import type { PlayerFile } from '../src/engine/types';
import { fetchPlayerFile } from './lib/fetch';
import { DATA_DIR } from './lib/paths';

export type Mode = 'build' | 'dev' | 'force';

export type PrepareOptions = {
  mode: Mode;
  dataDir?: string;
  /** Value of DATA_SOURCE: undefined or 'mlb' for real data, 'sample' for made-up players. */
  dataSource?: string;
  season?: number;
  now?: Date;
  /** Downloads and builds a fresh file; throws on failure. */
  fetchFresh?: () => Promise<PlayerFile>;
  log?: (line: string) => void;
};

export type PrepareResult = {
  /** Which data the game now uses. */
  used: 'sample' | 'saved' | 'fetched';
  /** True when new stats were fetched and saved to players.json. */
  fetched: boolean;
  file: PlayerFile;
  warnings: string[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

function writeJson(path: string, data: unknown): void {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(data) + '\n');
  renameSync(tmp, path); // replace in one step, so a crash never leaves half a file
}

/** The saved players.json, if it passes every check and is for the season. */
function readSaved(path: string, season: number, warn: (w: string) => void): PlayerFile | null {
  if (!existsSync(path)) return null;
  try {
    const data: unknown = JSON.parse(readFileSync(path, 'utf8'));
    const errors = checkPlayerFile(data);
    if (errors.length > 0) {
      warn(`Ignoring players.json: it fails ${errors.length} check(s), e.g. ${errors[0]}`);
      return null;
    }
    const file = data as PlayerFile;
    if (file.source !== 'mlb' || file.season !== season) {
      warn(`Ignoring players.json: it is for season ${file.season}, not ${season}.`);
      return null;
    }
    return file;
  } catch (e) {
    warn(`Ignoring players.json: ${e instanceof Error ? e.message : e}`);
    return null;
  }
}

export async function prepareData(o: PrepareOptions): Promise<PrepareResult> {
  const dataDir = o.dataDir ?? DATA_DIR;
  const season = o.season ?? CONFIG.dataBuild.season;
  const now = o.now ?? new Date();
  const log = o.log ?? (() => {});
  const warnings: string[] = [];
  const warn = (w: string) => {
    warnings.push(w);
    log(`WARNING: ${w}`);
  };
  const savedPath = join(dataDir, 'players.json');
  const activePath = join(dataDir, 'active-players.json');
  const sample = () => parsePlayerFile(JSON.parse(readFileSync(join(dataDir, 'sample-players.json'), 'utf8')));

  const finish = (file: PlayerFile, used: PrepareResult['used'], fetched: boolean): PrepareResult => {
    writeJson(activePath, file);
    const what = file.source === 'sample' ? 'sample players' : `MLB ${file.season} stats fetched ${file.fetchedAt}`;
    log(`Game data: ${what} (${file.players.length} players) -> active-players.json`);
    return { used, fetched, file, warnings };
  };

  if (o.dataSource !== undefined && o.dataSource !== '' && o.dataSource !== 'mlb' && o.dataSource !== 'sample') {
    throw new Error(`DATA_SOURCE must be "sample" or "mlb", not "${o.dataSource}"`);
  }
  if (o.dataSource === 'sample') {
    log('DATA_SOURCE=sample: using the made-up sample players.');
    return finish(sample(), 'sample', false);
  }

  const saved = readSaved(savedPath, season, warn);

  if (o.mode === 'dev') {
    if (saved) return finish(saved, 'saved', false);
    warn('No good players.json for this season: using the sample players. Run "npm run fetch-players" for real data.');
    return finish(sample(), 'sample', false);
  }

  if (o.mode === 'build' && saved) {
    const ageDays = (now.getTime() - Date.parse(saved.fetchedAt!)) / DAY_MS;
    if (ageDays >= 0 && ageDays < CONFIG.dataBuild.maxAgeDays) {
      log(`players.json is ${ageDays.toFixed(1)} days old: no download needed.`);
      return finish(saved, 'saved', false);
    }
    log(`players.json is ${ageDays.toFixed(1)} days old: fetching new stats.`);
  }

  const fetchFresh =
    o.fetchFresh ?? (() => fetchPlayerFile({ season, now, log }));
  try {
    const fresh = await fetchFresh();
    const errors = checkPlayerFile(fresh);
    if (errors.length > 0) throw new Error(`fetched data fails ${errors.length} check(s), e.g. ${errors[0]}`);
    if (fresh.season !== season) throw new Error(`fetched season ${fresh.season}, expected ${season}`);
    writeJson(savedPath, fresh);
    log('Saved new players.json.');
    return finish(fresh, 'fetched', true);
  } catch (e) {
    warn(`Could not fetch new stats: ${e instanceof Error ? e.message : e}`);
    if (saved) {
      warn('Keeping the last good players.json.');
      return finish(saved, 'saved', false);
    }
    warn('NO REAL PLAYER DATA: the game will use the made-up sample players.');
    return finish(sample(), 'sample', false);
  }
}

/** Command-line entry, shared with fetch-players. */
/** Lines for GitHub Actions step outputs: whether new stats were fetched, and what the site uses. */
export function githubOutputs(result: PrepareResult): string {
  return `fetched=${result.fetched}\nused=${result.used}\n`;
}

/**
 * Command-line entry, shared with fetch-players. FORCE_REFRESH=true turns a build
 * into a forced refresh (the deploy workflow's "Refresh player data" option).
 */
export async function runPrepareData(mode: Mode): Promise<void> {
  const forced = mode === 'build' && process.env.FORCE_REFRESH === 'true';
  try {
    const result = await prepareData({
      mode: forced ? 'force' : mode,
      dataSource: process.env.DATA_SOURCE,
      log: (l) => console.log(l),
    });
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, githubOutputs(result));
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const mode: Mode = args.includes('--force') ? 'force' : args.includes('--dev') ? 'dev' : 'build';
  await runPrepareData(mode);
}
