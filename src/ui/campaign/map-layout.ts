// Where each city's dot is drawn: a schematic map, close to real geography but spread out
// so the dots don't overlap on a phone. Units are the SVG viewBox below.
export const MAP_VIEWBOX = { x: -12, y: 8, width: 424, height: 286 };

export const MAP_POS: Record<string, { x: number; y: number }> = {
  SEA: { x: 30, y: 30 },
  SF: { x: 22, y: 120 },
  LA: { x: 45, y: 200 },
  PHX: { x: 108, y: 220 },
  DEN: { x: 130, y: 122 },
  MIN: { x: 200, y: 40 },
  KC: { x: 202, y: 128 },
  DAL: { x: 190, y: 205 },
  HOU: { x: 232, y: 252 },
  STL: { x: 252, y: 140 },
  MIL: { x: 250, y: 55 },
  CHI: { x: 282, y: 92 },
  DET: { x: 322, y: 55 },
  CLE: { x: 340, y: 102 },
  ATL: { x: 302, y: 206 },
  MIA: { x: 360, y: 262 },
  WAS: { x: 368, y: 160 },
  PHI: { x: 382, y: 124 },
  NYC: { x: 386, y: 84 },
  BOS: { x: 390, y: 40 },
};
