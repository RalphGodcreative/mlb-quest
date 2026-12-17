/// <reference types="vite/client" />
// Step 4 placeholder page: shows which player data the site was built with.
import type { PlayerFile } from '../engine/types';
import { en } from '../i18n/en';
import { dataLabel } from './data-label';

// active-players.json is made by the build. A glob (rather than an import) keeps
// the type check working before the file exists, for example in a fresh clone.
const files = import.meta.glob<PlayerFile>('../data/active-players.json', { eager: true, import: 'default' });
const data = Object.values(files)[0];
const t = en;

document.title = t.title;
const text = (id: string, value: string) => {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
};
text('title', t.title);
text('data', dataLabel(data, t));
text('players', data ? t.playerCount(data.players.length) : '');
text('soon', t.comingSoon);
text('notice', t.notAffiliated);
