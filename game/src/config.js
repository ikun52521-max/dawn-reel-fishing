// config.js — everything tunable about Dawn Reel: the lake, its fish, the
// gear in the shop, and how a day of fishing is scored. All names are our own.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WATER_TOP = 300; // y where the water surface starts
export const DAY_LENGTH_SEC = 240; // one fishing day, dawn to dusk
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 18;

// The three spots. Depth and current shape which fish show up and how hard
// the fight is; each spot has its own look on the water.
export const SPOTS = [
  {
    id: 'reedy',
    name: 'Reedy Bank',
    blurb: 'Shallow and weedy. Easy bites, smaller fish.',
    depth: 1,
    current: 0.2,
    tint: '#3f7d5a',
    fish: ['bluegill', 'perch', 'crappie'],
  },
  {
    id: 'lilies',
    name: 'Lily Pads',
    blurb: 'Shade under the pads. Bass cruise the edges.',
    depth: 2,
    current: 0.4,
    tint: '#2e6b4f',
    fish: ['perch', 'crappie', 'bass', 'catfish'],
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    blurb: 'Cold, deep water. The old ones live down here.',
    depth: 3,
    current: 0.7,
    tint: '#274b63',
    fish: ['bass', 'catfish', 'pike', 'sturgeon'],
  },
];

// Species: size range, base value per kilo, how bold they are, how hard they
// fight, which hours they feed, and the colour the water shows them as.
export const SPECIES = {
  bluegill: {
    name: 'Bluegill', minKg: 0.1, maxKg: 0.4, valuePerKg: 6,
    boldness: 0.9, fight: 0.25, stamina: 20, depthMin: 0.15, depthMax: 0.5,
    hours: [6, 18], body: '#7a9e4b', belly: '#d8c26a', pattern: 'gill',
  },
  perch: {
    name: 'Yellow Perch', minKg: 0.2, maxKg: 0.8, valuePerKg: 9,
    boldness: 0.75, fight: 0.35, stamina: 28, depthMin: 0.2, depthMax: 0.6,
    hours: [6, 18], body: '#b5a642', belly: '#e8dcc0', pattern: 'bars',
  },
  crappie: {
    name: 'Black Crappie', minKg: 0.3, maxKg: 1.1, valuePerKg: 11,
    boldness: 0.7, fight: 0.4, stamina: 32, depthMin: 0.25, depthMax: 0.65,
    hours: [6, 12], body: '#5d6b52', belly: '#c9c2a4', pattern: 'speckle',
  },
  bass: {
    name: 'Largemouth Bass', minKg: 0.8, maxKg: 3.4, valuePerKg: 16,
    boldness: 0.55, fight: 0.7, stamina: 55, depthMin: 0.3, depthMax: 0.8,
    hours: [6, 10], body: '#4a7a3f', belly: '#e3d9b0', pattern: 'stripe',
  },
  catfish: {
    name: 'Channel Catfish', minKg: 1.2, maxKg: 5.0, valuePerKg: 14,
    boldness: 0.6, fight: 0.8, stamina: 70, depthMin: 0.5, depthMax: 1.0,
    hours: [15, 18], body: '#5a5a66', belly: '#cfc8b8', pattern: 'whisker',
  },
  pike: {
    name: 'Northern Pike', minKg: 1.5, maxKg: 6.5, valuePerKg: 18,
    boldness: 0.45, fight: 0.9, stamina: 85, depthMin: 0.4, depthMax: 0.9,
    hours: [6, 9], body: '#3f6b3a', belly: '#d9cf9a', pattern: 'spots',
  },
  sturgeon: {
    name: 'Lake Sturgeon', minKg: 4.0, maxKg: 14.0, valuePerKg: 22,
    boldness: 0.25, fight: 1.0, stamina: 130, depthMin: 0.7, depthMax: 1.0,
    hours: [6, 8], body: '#6b6257', belly: '#b8ab8a', pattern: 'scutes',
  },
};

// The shop. Rods raise the tension ceiling and reel speed, lines raise the
// snap limit, lures pull in particular species, bait is spent per cast.
export const RODS = [
  { name: 'Willow Cane', price: 0, tensionMax: 62, reel: 26, desc: 'Your grandfather\u2019s cane rod. It bends a lot.' },
  { name: 'Fibreglass Rod', price: 25, tensionMax: 74, reel: 34, desc: 'Stiffer blank, quicker reel. Fewer lost fish.' },
  { name: 'Carbon Spinning Rod', price: 70, tensionMax: 88, reel: 46, desc: 'Light, fast, honest. The channel fish fear it.' },
];
export const LINES = [
  { name: 'Cotton Line', price: 0, snap: 100, desc: 'Snaps if you bully it.' },
  { name: 'Braided Line', price: 30, snap: 130, desc: 'Thirty percent stronger. Forgives a hard pull.' },
  { name: 'Fluorocarbon Line', price: 60, snap: 165, desc: 'Nearly invisible. Shy fish bite sooner.' },
];
export const LURES = [
  { name: 'Bread & Worms', price: 0, bonus: {}, desc: 'What you started with. Everything nibbles.' },
  { name: 'Spinner', price: 15, bonus: { perch: 1.6, bass: 1.4, pike: 1.5 }, desc: 'Flash draws perch, bass and pike.' },
  { name: 'Frog Topwater', price: 20, bonus: { bass: 2.0, pike: 1.3 }, desc: 'Bass cannot leave a frog alone at dawn.' },
  { name: 'Stink Bait', price: 18, bonus: { catfish: 2.2, sturgeon: 1.4 }, desc: 'Smells awful. Catfish love it.' },
];
export const BAIT_PRICE = 2; // per worm, bought in the shop
export const START_MONEY = 12;
export const START_BAIT = 6;
