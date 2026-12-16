// TWIN TIDES — the sixteen coves, their light, and what the tide moved in each.
// Every cove is data: a palette (the hour of day), a landmark, a seed, and how
// many differences hide in it. The same seed always hides the same differences,
// so a cove can be replayed, screenshotted and tested deterministically.

export const PALETTES = {
  dawn:  { sky: ['#2e4a7a', '#7d7fb0', '#e8a37c', '#f7cf9a'], sun: '#ffe3ae', sunY: 0.34, sea: ['#3d6e8f', '#2b5878', '#1d425f'], foam: '#f3e2c8', sand: ['#e6c391', '#cfa06e'], rock: '#5b5468', rockHi: '#8a7d8f', hill: '#46536e', hillFar: '#6b7392', leaf: '#3f5c4c' },
  noon:  { sky: ['#2f7fc4', '#63b3e0', '#a8dcf2', '#d9f2f7'], sun: '#fff3c4', sunY: 0.12, sea: ['#2aa5b8', '#17809c', '#0f5f7d'], foam: '#ffffff', sand: ['#f2dcab', '#e0bf85'], rock: '#6d6a72', rockHi: '#9b968f', hill: '#3e6b5a', hillFar: '#6f9a8a', leaf: '#2e6b46' },
  gold:  { sky: ['#3a4a86', '#8a6aa8', '#e07a5f', '#f6bd7a'], sun: '#ffd98a', sunY: 0.36, sea: ['#38618a', '#2a4d75', '#1d3757'], foam: '#fbe3c2', sand: ['#e9bd84', '#c9965f'], rock: '#554a63', rockHi: '#85708a', hill: '#3d4468', hillFar: '#665f8a', leaf: '#37503f' },
  dusk:  { sky: ['#1d2a5e', '#4a3f7d', '#a4507a', '#e8845f'], sun: '#ffb37a', sunY: 0.40, sea: ['#2c4a78', '#213a63', '#16294a'], foam: '#f0c9b8', sand: ['#c99a72', '#a67a56'], rock: '#403856', rockHi: '#655a7d', hill: '#2c2f55', hillFar: '#4c4470', leaf: '#2a4038' },
  mist:  { sky: ['#7d97a8', '#a3bcc4', '#c8dcd8', '#e6efe8'], sun: '#f4f0da', sunY: 0.18, sea: ['#5f8a94', '#4a7280', '#375a68'], foam: '#eef4ee', sand: ['#dcc7a2', '#bfa67f'], rock: '#5d666e', rockHi: '#8b959a', hill: '#4c645e', hillFar: '#7d968e', leaf: '#3c5a4a' },
  storm: { sky: ['#232c42', '#3a4763', '#5a6a82', '#7d8ca0'], sun: '#c8d2dc', sunY: 0.14, sea: ['#2e4a63', '#223a52', '#17293d'], foam: '#dbe7ee', sand: ['#b49a78', '#8f775c'], rock: '#363c4e', rockHi: '#5a637a', hill: '#2a3247', hillFar: '#454f66', leaf: '#26382f' },
  night: { sky: ['#0a1230', '#16224d', '#24356b', '#33477f'], sun: '#eef2ff', sunY: 0.14, sea: ['#1a3260', '#13264c', '#0c1a38'], foam: '#b9cbe8', sand: ['#8d7c66', '#6d5f4e'], rock: '#262c47', rockHi: '#454e73', hill: '#171f3d', hillFar: '#263058', leaf: '#1a2c26' },
  coral: { sky: ['#2773b8', '#5db4d8', '#9fe0e2', '#d2f4e4'], sun: '#fff0b8', sunY: 0.15, sea: ['#1fb8a6', '#12909a', '#0b6a7d'], foam: '#ffffff', sand: ['#f6e3b4', '#e8c88d'], rock: '#7a6a63', rockHi: '#a89484', hill: '#2f7052', hillFar: '#63a07c', leaf: '#1f6b3e' },
};

// name, hour, landmark, seed, differences. Difficulty climbs in three sets,
// then the King Tide boss cove closes the voyage.
export const COVES = [
  ['Gullwing Cove',    'noon',  'lighthouse', 1103, 8],
  ['Bucket Bay',       'coral', 'pier',       2217, 8],
  ['Amberstrand',      'gold',  'village',    3301, 8],
  ['Mistfall Reach',   'mist',  'arch',       4419, 8],
  ['Kiteweather Cove', 'noon',  'windmill',   5527, 8],
  ['Lantern Head',     'gold',  'lighthouse', 6637, 10],
  ['The Salt Stairs',  'dawn',  'village',    7741, 10],
  ['Crabapple Shore',  'coral', 'pier',       8851, 10],
  ['Widow\'s Arch',    'dusk',  'arch',       9967, 10],
  ['Millrace Bay',     'mist',  'windmill',   11071, 10],
  ['Stormglass Cove',  'storm', 'lighthouse', 12181, 12],
  ['Moonpool Strand',  'night', 'village',    13291, 12],
  ['The Drowned Pier', 'dusk',  'pier',       14407, 12],
  ['Serpent Arch',     'storm', 'arch',       15517, 12],
  ['Last Light Cove',  'dusk',  'lighthouse', 16627, 12],
  ['THE KING TIDE',    'night', 'lighthouse', 17737, 18],
].map(([name, hour, landmark, seed, count], i) => ({ i, name, hour, landmark, seed, count, boss: i === 15 }));

export const TOTAL_DIFFERENCES = COVES.reduce((s, c) => s + c.count, 0); // 168

// A small seeded generator: same seed, same cove, every machine, every run.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where a tide can plausibly leave its fingerprints, in panel fractions.
// Sky things drift, sea things float, beach things get carried, buried or
// washed in. Slots keep clear of both waterlines so nothing hides underwater.
const SLOTS = [
  [0.17, 0.22, 'kite'],    [0.64, 0.17, 'balloon'], [0.44, 0.13, 'gulls'],
  [0.27, 0.49, 'sailboat'],[0.55, 0.53, 'buoy'],    [0.74, 0.47, 'rowboat'],
  [0.44, 0.47, 'dolphin'], [0.10, 0.52, 'buoy'],
  [0.15, 0.83, 'umbrella'],[0.30, 0.91, 'bucket'],  [0.45, 0.85, 'starfish'],
  [0.60, 0.89, 'crate'],   [0.75, 0.84, 'lantern'], [0.88, 0.91, 'crab'],
  [0.52, 0.95, 'shell'],   [0.07, 0.94, 'anchor'],  [0.68, 0.96, 'barrel'],
  [0.37, 0.80, 'towel'],   [0.83, 0.79, 'signpost'],[0.22, 0.97, 'shell'],
];

// What the incoming tide does to a thing. Every difference is one of these,
// and the hunt reads the same way in every cove: compare, do not guess.
export const TIDE_VERBS = ['moved', 'recoloured', 'washed away', 'turned over', 'washed in'];

// The differences of one cove: deterministic, non-overlapping, and each one
// carries both of its states so the painter never invents anything.
export function differencesFor(cove) {
  const r = rng(cove.seed);
  const order = SLOTS.map((s, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // Always keep the story balanced: something in the sky, the sea and the sand.
  const picked = [];
  const take = (test) => { const k = order.find((i) => !picked.includes(i) && test(SLOTS[i])); if (k !== undefined) picked.push(k); };
  take((s) => s[1] < 0.2); take((s) => s[1] > 0.4 && s[1] < 0.6); take((s) => s[1] > 0.75);
  for (const i of order) { if (picked.length >= cove.count) break; if (!picked.includes(i)) picked.push(i); }
  const hues = ['#e2492f', '#f2a51a', '#1f9d8a', '#3a6fd8', '#c94f8c', '#f4ead2'];
  return picked.slice(0, cove.count).map((slot, n) => {
    const [x, y, kind] = SLOTS[slot];
    const verb = TIDE_VERBS[Math.floor(r() * TIDE_VERBS.length)];
    const hue = Math.floor(r() * hues.length);
    return {
      id: n, kind, verb,
      x: x + (r() - 0.5) * 0.045, y: y + (r() - 0.5) * 0.02,
      dx: (r() > 0.5 ? 1 : -1) * (0.055 + r() * 0.03),
      colour: hues[hue], colour2: hues[(hue + 2 + Math.floor(r() * 3)) % hues.length],
      scale: 1.06 + r() * 0.16, seed: Math.floor(r() * 1e9),
    };
  });
}

export const MODES = [
  { id: 'voyage', name: 'VOYAGE', line: 'Sixteen coves, dawn to King Tide', timed: false, hints: 3 },
  { id: 'rising', name: 'RISING TIDE', line: 'Find them before the water does', timed: true, hints: 2 },
  { id: 'zen', name: 'ZEN SHORE', line: 'No clock, lantern always lit', timed: false, hints: 99 },
  { id: 'daily', name: 'DAILY TIDE', line: 'One cove a day, same for everyone', timed: true, hints: 3 },
];

// The daily cove: chosen by the calendar, identical on every machine.
export function dailyCove(date = new Date()) {
  const key = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  return COVES[Math.floor(rng(key)() * 15)];
}
