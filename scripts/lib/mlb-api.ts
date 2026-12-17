// Downloads from the MLB Stats API: pauses between requests, retries a few
// times, and saves each response in a git-ignored cache folder.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG } from '../../src/engine/config';
import type { ApiPerson, ApiRow, ApiStatsResponse, ApiTeam, RawData } from './mlb-build';

const D = CONFIG.dataBuild;

/** The parts of `fetch` we use, so tests can pass a fake. */
export type Fetcher = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

export type DownloadOptions = {
  fetcher?: Fetcher;
  cacheDir: string;
  log?: (line: string) => void;
  pauseMs?: number;
  retryDelayMs?: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class Downloader {
  private last = 0;
  private readonly fetcher: Fetcher;
  private readonly pauseMs: number;
  private readonly retryDelayMs: number;
  requests = 0;

  constructor(private readonly opts: DownloadOptions) {
    this.fetcher = opts.fetcher ?? ((url, init) => fetch(url, init));
    this.pauseMs = opts.pauseMs ?? D.pauseMs;
    this.retryDelayMs = opts.retryDelayMs ?? D.retryDelayMs;
    mkdirSync(opts.cacheDir, { recursive: true });
  }

  /** GET a JSON document. Every response is saved in the cache folder. */
  async getJson<T>(path: string): Promise<T> {
    const url = `${D.apiBase}${path}`;
    let lastError: unknown;
    for (let attempt = 1; attempt <= D.maxRetries; attempt++) {
      const wait = this.last + this.pauseMs - Date.now();
      if (wait > 0) await sleep(wait);
      this.last = Date.now();
      this.requests++;
      try {
        const res = await this.fetcher(url, { signal: AbortSignal.timeout(D.timeoutMs) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const data = JSON.parse(text) as T;
        writeFileSync(join(this.opts.cacheDir, `${createHash('sha1').update(url).digest('hex').slice(0, 16)}.json`), text);
        return data;
      } catch (e) {
        lastError = e;
        this.opts.log?.(`  request failed (attempt ${attempt} of ${D.maxRetries}): ${path} - ${e instanceof Error ? e.message : e}`);
        if (attempt < D.maxRetries) await sleep(this.retryDelayMs * attempt);
      }
    }
    throw new Error(`Download failed after ${D.maxRetries} attempts: ${path} (${lastError instanceof Error ? lastError.message : lastError})`);
  }
}

function rows(res: ApiStatsResponse): ApiRow[] {
  const first = res.stats?.[0];
  if (!first || !Array.isArray(first.splits)) throw new Error('Unexpected stats response: no splits');
  return first.splits;
}

/** Download everything the game needs for one season. */
export async function downloadSeason(season: number, dl: Downloader, now: Date, log: (l: string) => void = () => {}): Promise<RawData> {
  const stats = (type: string, group: string, extra = '') =>
    `/stats?stats=${type}&group=${group}&season=${season}&sportId=1&playerPool=All&limit=10000${extra}`;

  log('Downloading teams...');
  const teams = (await dl.getJson<{ teams: ApiTeam[] }>(`/teams?sportId=1&season=${season}`)).teams;
  log('Downloading season stats...');
  const hitting = rows(await dl.getJson<ApiStatsResponse>(stats('season', 'hitting')));
  const pitching = rows(await dl.getJson<ApiStatsResponse>(stats('season', 'pitching')));
  log('Downloading left/right splits...');
  const hittingSplits = rows(await dl.getJson<ApiStatsResponse>(stats('statSplits', 'hitting', '&sitCodes=vl,vr')));
  const pitchingSplits = rows(await dl.getJson<ApiStatsResponse>(stats('statSplits', 'pitching', '&sitCodes=vl,vr')));

  const ids = [...new Set([...hitting, ...pitching, ...pitchingSplits].map((r) => r.player.id))].sort((a, b) => a - b);
  log(`Downloading batting and throwing hands for ${ids.length} players...`);
  const people: ApiPerson[] = [];
  for (let i = 0; i < ids.length; i += D.peoplePerRequest) {
    const batch = ids.slice(i, i + D.peoplePerRequest).join(',');
    people.push(...(await dl.getJson<{ people: ApiPerson[] }>(`/people?personIds=${batch}`)).people);
  }

  return { season, fetchedAt: now.toISOString(), teams, hitting, pitching, hittingSplits, pitchingSplits, people };
}
