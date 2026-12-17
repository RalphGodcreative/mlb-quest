import type { Messages } from '../i18n/en';
import type { PlayerFile } from '../engine/types';

/** "MLB 2026 season · stats fetched 2026-12-17", or the sample-players label. */
export function dataLabel(file: Pick<PlayerFile, 'source' | 'season' | 'fetchedAt'> | undefined, t: Messages): string {
  if (!file) return t.dataMissing;
  if (file.source === 'sample' || file.season === null || file.fetchedAt === null) return t.dataSample;
  return t.dataSeason(file.season, file.fetchedAt.slice(0, 10));
}
