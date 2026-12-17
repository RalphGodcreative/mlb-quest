import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PlayerFile } from '../src/engine/types';
import { fetchPlayerFile } from './lib/fetch';
import { Downloader } from './lib/mlb-api';
import { fakeApi, mlbFile, rawFixture } from './lib/test-fixtures';
import { DATA_DIR } from './lib/paths';
import { prepareData } from './prepare-data';

let dir: string;
const NOW = new Date('2026-12-17T12:00:00Z');
const saved = () => join(dir, 'players.json');
const active = () => JSON.parse(readFileSync(join(dir, 'active-players.json'), 'utf8')) as PlayerFile;
const writeSaved = (f: PlayerFile) => writeFileSync(saved(), JSON.stringify(f));
const noFetch = async (): Promise<PlayerFile> => {
  throw new Error('should not fetch');
};
const failFetch = async (): Promise<PlayerFile> => {
  throw new Error('network down');
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mlb-prepare-'));
  copyFileSync(join(DATA_DIR, 'sample-players.json'), join(dir, 'sample-players.json'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const run = (o: Partial<Parameters<typeof prepareData>[0]>) =>
  prepareData({ mode: 'build', dataDir: dir, now: NOW, season: 2026, fetchFresh: noFetch, ...o });

describe('prepare-data', () => {
  it('uses a saved file under 30 days old without fetching', async () => {
    writeSaved(mlbFile(2026, '2026-12-01T00:00:00Z'));
    const r = await run({});
    expect(r).toMatchObject({ used: 'saved', fetched: false });
    expect(active().source).toBe('mlb');
  });

  it('fetches when the saved file is 30 days old or more, and saves the new one', async () => {
    writeSaved(mlbFile(2026, '2026-11-01T00:00:00Z'));
    const fresh = mlbFile(2026, NOW.toISOString());
    const r = await run({ fetchFresh: async () => fresh });
    expect(r).toMatchObject({ used: 'fetched', fetched: true });
    expect(JSON.parse(readFileSync(saved(), 'utf8')).fetchedAt).toBe(NOW.toISOString());
    expect(active().fetchedAt).toBe(NOW.toISOString());
  });

  it('keeps the last good file when the fetch fails, and the build still finishes', async () => {
    const old = mlbFile(2026, '2026-10-01T00:00:00Z');
    writeSaved(old);
    const before = readFileSync(saved(), 'utf8');
    const r = await run({ fetchFresh: failFetch });
    expect(r.used).toBe('saved');
    expect(r.warnings.join()).toMatch(/network down/);
    expect(readFileSync(saved(), 'utf8')).toBe(before);
    expect(active().fetchedAt).toBe(old.fetchedAt);
  });

  it('never replaces the last good file with data that fails the checks', async () => {
    writeSaved(mlbFile(2026, '2026-10-01T00:00:00Z'));
    const before = readFileSync(saved(), 'utf8');
    const bad = mlbFile(2026, NOW.toISOString());
    bad.players[0]!.vs.L.rates.K += 0.5;
    const r = await run({ fetchFresh: async () => bad });
    expect(r.used).toBe('saved');
    expect(r.warnings.join()).toMatch(/check/);
    expect(readFileSync(saved(), 'utf8')).toBe(before);
  });

  it('falls back to the sample players with a clear warning when there is no good file', async () => {
    const r = await run({ fetchFresh: failFetch });
    expect(r.used).toBe('sample');
    expect(r.warnings.join()).toMatch(/NO REAL PLAYER DATA/);
    expect(existsSync(saved())).toBe(false);
    expect(active().source).toBe('sample');
  });

  it('ignores a saved file for another season', async () => {
    writeSaved(mlbFile(2025, '2026-12-10T00:00:00Z'));
    const r = await run({ fetchFresh: failFetch });
    expect(r.used).toBe('sample');
    expect(r.warnings.join()).toMatch(/season 2025/);
  });

  it('never fetches in dev mode', async () => {
    expect((await run({ mode: 'dev' })).used).toBe('sample');
    writeSaved(mlbFile(2026, '2026-01-01T00:00:00Z')); // old, but dev does not care
    expect((await run({ mode: 'dev' })).used).toBe('saved');
  });

  it('always fetches in force mode', async () => {
    writeSaved(mlbFile(2026, '2026-12-16T00:00:00Z'));
    const r = await run({ mode: 'force', fetchFresh: async () => mlbFile(2026, NOW.toISOString()) });
    expect(r.fetched).toBe(true);
  });

  it('uses only the sample players with DATA_SOURCE=sample', async () => {
    writeSaved(mlbFile(2026, '2026-12-16T00:00:00Z'));
    expect((await run({ dataSource: 'sample' })).used).toBe('sample');
    expect(active().source).toBe('sample');
    await expect(run({ dataSource: 'oops' })).rejects.toThrow(/DATA_SOURCE/);
  });
});

describe('fetching', () => {
  const ok = (body: unknown) => ({ ok: true, status: 200, text: async () => JSON.stringify(body) });

  it('downloads and builds from the API, then fails the checks for a too-small league', async () => {
    const api = fakeApi(rawFixture());
    const urls: string[] = [];
    await expect(
      fetchPlayerFile({
        season: 2026,
        now: NOW,
        cacheDir: join(dir, 'cache'),
        pauseMs: 0,
        fetcher: async (url) => {
          urls.push(url);
          return ok(api(url));
        },
      }),
    ).rejects.toThrow(/player count/);
    expect(urls.some((u) => u.includes('sitCodes=vl,vr') && u.includes('group=hitting'))).toBe(true);
    expect(urls.some((u) => u.includes('/people?personIds='))).toBe(true);
    expect(existsSync(join(dir, 'cache'))).toBe(true);
  });

  it('retries a failed request, then gives up after 3 attempts', async () => {
    let calls = 0;
    const flaky = new Downloader({
      cacheDir: join(dir, 'cache'),
      pauseMs: 0,
      retryDelayMs: 0,
      fetcher: async () => (++calls < 3 ? { ok: false, status: 503, text: async () => '' } : ok({ fine: true })),
    });
    expect(await flaky.getJson('/x')).toEqual({ fine: true });
    expect(calls).toBe(3);

    calls = 0;
    const broken = new Downloader({
      cacheDir: join(dir, 'cache'),
      pauseMs: 0,
      retryDelayMs: 0,
      fetcher: async () => {
        calls++;
        throw new Error('offline');
      },
    });
    await expect(broken.getJson('/x')).rejects.toThrow(/after 3 attempts.*offline/);
    expect(calls).toBe(3);
  });
});

describe('GitHub Actions outputs', () => {
  it('reports whether new stats were fetched', async () => {
    const { githubOutputs } = await import('./prepare-data');
    const fetched = await run({ fetchFresh: async () => mlbFile(2026, NOW.toISOString()) });
    expect(githubOutputs(fetched)).toBe('fetched=true\nused=fetched\n');
    const sampleOnly = await run({ dataSource: 'sample' });
    expect(githubOutputs(sampleOnly)).toBe('fetched=false\nused=sample\n');
  });
});
