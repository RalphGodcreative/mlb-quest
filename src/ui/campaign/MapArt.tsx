// The drawn parts of the campaign map (SCREEN_SPEC section 6). Decoration only: every city's
// name, owner and state is in the labels that MapScreen puts on top.
import { COAST } from './map-layout';
import { LANDMARKS } from './landmarks';

const MOUNTAINS = [
  [92, 92, 1],
  [104, 142, 0.9],
  [86, 178, 0.9],
  [92, 262, 0.9],
  [150, 268, 0.8],
] as const;
const TREES = [
  [76, 128],
  [130, 52],
  [146, 64],
  [312, 290],
  [324, 306],
  [258, 312],
  [246, 330],
  [300, 236],
] as const;
const WAVES = [
  [8, 420],
  [44, 446],
  [270, 446],
  [150, 440],
  [362, 330],
] as const;

/** Land, rivers, lakes, mountains, trees and a sailboat. The sea is the page behind it. */
export function Scenery() {
  return (
    <>
      <defs>
        <linearGradient id="map-land" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e8cf95" />
          <stop offset=".55" stopColor="#c5d793" />
          <stop offset="1" stopColor="#a6cd86" />
        </linearGradient>
        <clipPath id="map-coast">
          <path d={COAST} />
        </clipPath>
        <clipPath id="map-badge">
          <circle r="18" />
        </clipPath>
      </defs>
      <path d={COAST} fill="#7cc0dc" stroke="#7cc0dc" strokeWidth="14" strokeLinejoin="round" opacity=".55" />
      <path d={COAST} transform="translate(3 9)" fill="#1b587e" />
      <path d={COAST} transform="translate(0 5)" fill="#a98b62" />
      <path d={COAST} fill="url(#map-land)" />
      <g clipPath="url(#map-coast)">
        <path d="M218 84C232 130 222 170 232 214C240 262 236 320 262 432" stroke="#4fa5cc" strokeWidth="4" fill="none" />
        <path
          d="M272 40Q284 78 276 124Q268 100 266 74Q262 56 272 40ZM284 52Q306 60 326 58Q338 72 330 84Q312 70 284 66Z"
          fill="#4fa5cc"
        />
      </g>
      {MOUNTAINS.map(([x, y, s]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-16 10L-4 -12L5 4L10 -4L19 10Z" fill="#a98b62" />
          <path d="M-4 -12L5 4L3 10H-2Z" fill="#866a45" />
          <path d="M-4 -12L-8 -4.5L-5 -6L-3 -3L0 -5Z" fill="#fff" />
        </g>
      ))}
      {TREES.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path d="M0 -9L6 4H-6Z" fill="#4c9457" />
          <path d="M0 -9L6 4H0Z" fill="#35793f" />
          <rect x="-1" y="4" width="2" height="3" fill="#7a4b2a" />
        </g>
      ))}
      {WAVES.map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y}q4 -4 8 0t8 0t8 0`} stroke="#bfe3f2" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      ))}
      <g transform="translate(110 428)">
        <path d="M-13 4H13L8 11H-9Z" fill="#8a4b22" />
        <path d="M0 -18V4M0 -17L12 1H0Z" fill="#fff" stroke="#8a4b22" strokeWidth="1" />
        <path d="M-2 -13L-10 1H-2Z" fill="#d7263d" />
      </g>
    </>
  );
}

export type CityLook = 'mine' | 'reach' | 'far';

/** A city's landmark in a round badge, ringed by owner. Needs Scenery's clip path. */
export function CityBadge({ city, x, y, look, picked }: { city: string; x: number; y: number; look: CityLook; picked: boolean }) {
  return (
    <g transform={`translate(${x} ${y - 5})`} className={`badge ${look}`}>
      <circle cx="1.5" cy="3" r="21" fill="#0b1f3a" opacity=".3" />
      <circle r="20" fill="#cfeaf7" />
      <g clipPath="url(#map-badge)">{LANDMARKS[city]}</g>
      {look === 'far' && <circle r="19" className="badge-shade" />}
      <circle r="19.5" className="badge-ring" />
      {picked && <circle r="24.5" className="badge-picked" />}
    </g>
  );
}

/** The target banner's large landmark, or a baseball while no city is picked. */
export function BannerArt({ city }: { city: string | null }) {
  return (
    <svg className="banner-art" viewBox="-23 -23 46 46" aria-hidden="true">
      <defs>
        <clipPath id="banner-clip">
          <circle r="20.5" />
        </clipPath>
      </defs>
      {city ? (
        <>
          <circle r="22.5" fill="#fff" />
          <circle r="20.5" fill="#cfeaf7" />
          <g clipPath="url(#banner-clip)">{LANDMARKS[city]}</g>
        </>
      ) : (
        <g transform="rotate(-20)" stroke="#d7263d" fill="none">
          <circle r="20" fill="#fff" stroke="none" />
          <path d="M-14.4 -13.2Q-6 0 -14.4 13.2M14.4 -13.2Q6 0 14.4 13.2" strokeWidth="1.8" />
          <path d="M-14.4 -13.2Q-6 0 -14.4 13.2M14.4 -13.2Q6 0 14.4 13.2" strokeWidth="5.2" strokeDasharray="1.4 3.2" />
        </g>
      )}
    </svg>
  );
}
