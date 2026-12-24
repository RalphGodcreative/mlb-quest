import '@fontsource/bebas-neue/400.css';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/bungee/400.css';
import './styles.css';
import './battle/battle.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { parsePlayerFile } from '../data/validate';
import type { PlayerFile } from '../engine/types';
import { en } from '../i18n/en';
import { App } from './App';

// active-players.json is made by the build. A glob (rather than an import) keeps
// the type check working before the file exists, for example in a fresh clone.
const files = import.meta.glob<unknown>('../data/active-players.json', { eager: true, import: 'default' });
const raw = Object.values(files)[0];

document.title = en.title;
const root = createRoot(document.getElementById('root')!);

let file: PlayerFile | null = null;
if (raw) {
  try {
    file = parsePlayerFile(raw);
  } catch (e) {
    console.error('Bad player data', e);
  }
}

root.render(
  <StrictMode>{file ? <App file={file} /> : <p className="data-missing">{en.dataMissing}</p>}</StrictMode>,
);
