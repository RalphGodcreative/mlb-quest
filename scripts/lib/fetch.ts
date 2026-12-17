// Download one season, build the players and check them (TECH_SPEC section 5).
import { join } from 'node:path';
import { checkPlayerFile } from '../../src/data/validate';
import type { PlayerFile } from '../../src/engine/types';
import { downloadSeason, Downloader, type Fetcher } from './mlb-api';
import { buildPlayerFile } from './mlb-build';
import { ROOT } from './paths';

export type FetchOptions = {
  season: number;
  now: Date;
  fetcher?: Fetcher;
  cacheDir?: string;
  log?: (line: string) => void;
  pauseMs?: number;
  retryDelayMs?: number;
};

/** Download and build one season. Throws if the download fails or any check fails. */
export async function fetchPlayerFile(o: FetchOptions): Promise<PlayerFile> {
  const log = o.log ?? (() => {});
  const dl = new Downloader({
    fetcher: o.fetcher,
    cacheDir: o.cacheDir ?? join(ROOT, '.cache', 'mlb'),
    log,
    pauseMs: o.pauseMs,
    retryDelayMs: o.retryDelayMs,
  });
  const raw = await downloadSeason(o.season, dl, o.now, log);
  const notes: string[] = [];
  const file = buildPlayerFile(raw, notes);
  for (const n of notes) log(`  ${n}`);
  const errors = checkPlayerFile(file);
  if (errors.length > 0) {
    throw new Error(`Fetched data failed ${errors.length} check(s):\n  ${errors.slice(0, 20).join('\n  ')}`);
  }
  const batters = file.players.filter((p) => p.kind === 'batter').length;
  log(`Built ${batters} batters and ${file.players.length - batters} pitchers from ${dl.requests} requests.`);
  return file;
}

