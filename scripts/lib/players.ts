// Loading player data and picking lineups, shared by the terminal game and simulator.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePlayerFile } from '../../src/data/validate';
import type { PlayerFile } from '../../src/engine/types';
import { DATA_DIR } from './paths';

export { defaultLineup, teamCodes, teamPlayers } from '../../src/engine/lineup';

/** The game's active data if the build made it, otherwise the sample players. */
export function loadPlayers(): PlayerFile {
  const active = join(DATA_DIR, 'active-players.json');
  const file = existsSync(active) ? active : join(DATA_DIR, 'sample-players.json');
  return parsePlayerFile(JSON.parse(readFileSync(file, 'utf8')));
}
