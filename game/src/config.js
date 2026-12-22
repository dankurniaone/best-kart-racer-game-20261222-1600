// Racers, drivers, items, cup points and circuits for Sunset Cayenne Grand Prix.
// Round 2 turns the single race into a three-track cup: pick a driver with
// real trade-offs, score points on every circuit, and lift the trophy.

export const RACERS = [
  { name: 'YOU', color: '#ffcf3f', dark: '#c78f12', helmet: '#ff5a3c', number: 7, skill: 1, crest: 'flame' },
  { name: 'Mango', color: '#ff7a1a', dark: '#b84d05', helmet: '#fff3d6', number: 3, skill: 0.905, crest: 'leaf' },
  { name: 'Pepper', color: '#e63b3b', dark: '#9c1f1f', helmet: '#2b2b3a', number: 9, skill: 0.918, crest: 'horns' },
  { name: 'Lime', color: '#58c94e', dark: '#2f7d29', helmet: '#ffcf3f', number: 5, skill: 0.888, crest: 'leaf' },
  { name: 'Lagoon', color: '#22b8cf', dark: '#0f7184', helmet: '#ffffff', number: 2, skill: 0.9, crest: 'wave' },
  { name: 'Plum', color: '#9b5de5', dark: '#5f3596', helmet: '#ffd6f2', number: 8, skill: 0.882, crest: 'star' },
  { name: 'Cocoa', color: '#a05a2c', dark: '#6b3a18', helmet: '#ffe8c9', number: 4, skill: 0.87, crest: 'ears' },
  { name: 'Pearl', color: '#f2ede4', dark: '#b8ab94', helmet: '#e63b7a', number: 6, skill: 0.895, crest: 'fin' },
];

// The driver you pick changes how the kart actually drives. Speed is top
// speed, accel is how fast you get there, drift is charge rate, luck
// weights the item roulette toward the strong end of the pool.
export const DRIVERS = [
  { name: 'Solana', title: 'Sun chaser', color: '#ffcf3f', dark: '#c78f12', helmet: '#ff5a3c', crest: 'flame', speed: 3, accel: 3, drift: 3, luck: 3 },
  { name: 'Brio', title: 'Drift artist', color: '#17c3b2', dark: '#0b7a6e', helmet: '#ffcf3f', crest: 'wave', speed: 2, accel: 3, drift: 5, luck: 2 },
  { name: 'Vex', title: 'Straight-line menace', color: '#3a6ff7', dark: '#1d3f96', helmet: '#ffd23f', crest: 'horns', speed: 5, accel: 2, drift: 2, luck: 2 },
  { name: 'Pippa', title: 'Crate whisperer', color: '#ff5d8f', dark: '#b02a57', helmet: '#ffffff', crest: 'ears', speed: 2, accel: 4, drift: 3, luck: 5 },
];

// Cup points by finishing place, first to eighth.
export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export const KART_PAINTS = [
  { name: 'Cayenne Yellow', color: '#ffcf3f', dark: '#c78f12', helmet: '#ff5a3c' },
  { name: 'Reef Teal', color: '#17c3b2', dark: '#0b7a6e', helmet: '#ffcf3f' },
  { name: 'Hibiscus Pink', color: '#ff5d8f', dark: '#b02a57', helmet: '#ffffff' },
  { name: 'Midnight Blue', color: '#3a6ff7', dark: '#1d3f96', helmet: '#ffd23f' },
];

export const ITEMS = {
  chili: { name: 'Chili Boost', icon: '🌶', blurb: 'A hot surge of speed.' },
  bubble: { name: 'Bubble Shield', icon: '🫧', blurb: 'Pops instead of you spinning.' },
  magnet: { name: 'Magnet Yank', icon: '🧲', blurb: 'Drags the kart ahead back.' },
  ink: { name: 'Ink Slick', icon: '🖤', blurb: 'Dropped behind you. Slippery.' },
  crown: { name: 'Comet Crown', icon: '👑', blurb: 'Fast, glowing, untouchable.' },
  comet: { name: 'Comet Chaser', icon: '☄', blurb: 'Homes in on the kart ahead. One spin.' },
};

export const TRACK_CHOICES = [
  {
    id: 'cayenne',
    name: 'Sunset Cayenne Circuit',
    short: 'Cayenne Circuit',
    tag: 'Palms, grandstands and one sneaky cut.',
    skyTop: '#2b1055', skyMid: '#b23a6d', skyLow: '#ff9a3d',
    groundA: '#e8b06a', groundB: '#dfa254',
    road: '#4a4a58', roadAlt: '#454552',
    rumbleA: '#e63b3b', rumbleB: '#fff6e8',
    sea: '#1d7f9e',
  },
  {
    id: 'dusk',
    name: 'Palm Dusk Loop',
    short: 'Palm Dusk Loop',
    tag: 'Tighter bends under a violet sky.',
    skyTop: '#160b36', skyMid: '#6d2b8f', skyLow: '#ff7a59',
    groundA: '#c98d5f', groundB: '#bd7f52',
    road: '#3f3f52', roadAlt: '#3a3a4a',
    rumbleA: '#22b8cf', rumbleB: '#fff6e8',
    sea: '#155e75',
  },
  {
    id: 'lagoon',
    name: 'Lagoon Night GP',
    short: 'Lagoon Night GP',
    tag: 'Rain, neon and a wet harbour straight.',
    skyTop: '#04122e', skyMid: '#0b2a5e', skyLow: '#14608a',
    groundA: '#173a4d', groundB: '#12303f',
    road: '#2c3448', roadAlt: '#272f42',
    rumbleA: '#17c3b2', rumbleB: '#eafcff',
    sea: '#0a4d68',
    night: true,
    rain: true,
  },
];
