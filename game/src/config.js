// Lantern & Lens — scene catalogue.
// Every scene is drawn twice from the same procedural recipe; the right-hand
// panel flips exactly the details listed in `diffs`. Coordinates live in
// panel space: 600 x 540, origin at the panel's top-left corner.

export const VIEW = { w: 1280, h: 720 };
export const PANEL = { w: 600, h: 540, y: 92, leftX: 24, rightX: 656 };
export const LEVEL_TIME = 240; // seconds on the clock per scene
export const HINTS_PER_LEVEL = 3;

export const SCENES = [
  {
    id: 'garden',
    name: 'Moonlit Garden',
    sub: 'Scene 1 · the quiet hour',
    accent: '#ffd97a',
    diffs: [
      { id: 'moon',    x: 492, y: 84,  r: 44, label: 'the moon changed phase' },
      { id: 'comet',   x: 150, y: 66,  r: 40, label: 'a comet appeared' },
      { id: 'owl',     x: 96,  y: 196, r: 38, label: 'the owl opened its eyes' },
      { id: 'lantern', x: 300, y: 210, r: 36, label: 'a lantern changed colour' },
      { id: 'cat',     x: 430, y: 428, r: 40, label: 'the cat lost its scarf' },
      { id: 'shroom',  x: 150, y: 470, r: 38, label: 'mushroom spots moved' },
      { id: 'flowers', x: 520, y: 492, r: 40, label: 'the flower patch bloomed pink' },
      { id: 'fountain',x: 300, y: 392, r: 42, label: 'the fountain spray changed' },
    ],
  },
  {
    id: 'market',
    name: 'Floating Market',
    sub: 'Scene 2 · dawn on the canal',
    accent: '#ffb37a',
    diffs: [
      { id: 'sail',    x: 150, y: 190, r: 44, label: 'the sail stripes changed' },
      { id: 'bulb',    x: 392, y: 108, r: 34, label: 'a string bulb went out' },
      { id: 'umbrella',x: 470, y: 238, r: 44, label: 'the umbrella changed colour' },
      { id: 'fruit',   x: 330, y: 368, r: 40, label: 'the fruit crate changed' },
      { id: 'sign',    x: 84,  y: 330, r: 38, label: 'the shop sign changed symbol' },
      { id: 'birds',   x: 520, y: 84,  r: 40, label: 'an extra bird joined' },
      { id: 'awning',  x: 470, y: 330, r: 42, label: 'the awning stripes flipped' },
      { id: 'barrel',  x: 191, y: 360, r: 38, label: 'a barrel appeared' },
      { id: 'reflection', x: 420, y: 486, r: 42, label: 'the sun reflection moved' },
    ],
  },
  {
    id: 'observatory',
    name: 'Observatory Hill',
    sub: 'Scene 3 · charting the deep',
    accent: '#9ad7ff',
    diffs: [
      { id: 'dome',    x: 300, y: 150, r: 46, label: 'the dome slit opened' },
      { id: 'scope',   x: 408, y: 208, r: 42, label: 'the telescope tilted' },
      { id: 'planet',  x: 500, y: 92,  r: 44, label: 'the planet gained a ring' },
      { id: 'constellation', x: 120, y: 110, r: 44, label: 'a star joined the constellation' },
      { id: 'window',  x: 238, y: 300, r: 36, label: 'a window went dark' },
      { id: 'satellite', x: 452, y: 300, r: 40, label: 'the satellite drifted' },
      { id: 'comet2',  x: 170, y: 230, r: 40, label: 'a comet crossed' },
      { id: 'signpost',x: 96,  y: 448, r: 38, label: 'the signpost arrow flipped' },
      { id: 'fence',   x: 500, y: 470, r: 40, label: 'a fence post vanished' },
      { id: 'lantern3',x: 330, y: 452, r: 36, label: 'the path lantern changed colour' },
    ],
  },
];

export const TOTAL_DIFFS = SCENES.reduce((n, s) => n + s.diffs.length, 0);

// Deterministic RNG so both panels share identical decoration, and so a
// ?seed= link always deals the same garden.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
