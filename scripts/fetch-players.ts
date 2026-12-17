// npm run fetch-players: force a new download of player data (TECH_SPEC section 6),
// then prepare the game data exactly as the build does. The download and build
// code is in lib/fetch.ts.
import { runPrepareData } from './prepare-data';

await runPrepareData('force');
