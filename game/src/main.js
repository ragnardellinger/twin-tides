// TWIN TIDES — a spot-the-difference game with a physical hook:
// the left picture is a cove at LOW TIDE, the right picture is the SAME cove
// after the tide came in. The waterline visibly rises between the two panels,
// and everything the tide moved, hid, recoloured or washed ashore is a
// difference to click. 18 coves, 224 differences, a 20-difference King Tide
// boss, and 4 modes (Voyage, Rising Tide, Zen, Daily Cove). All art is drawn
// in code on canvas; no network, no assets, keyboard + mouse.

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

// ---------- deterministic rng ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- the 18 coves ----------
const COVES = [
  { name: 'Ember Cove',      sky: ['#ffd9a0', '#ff9e7d'], sea: '#1f7a8c', deep: '#155e6e', sand: '#f2d5a0', hill: '#7a4a3a', sun: '#fff3c4', mark: 'lighthouse', accent: '#e4572e' },
  { name: 'Moonlit Lagoon',  sky: ['#1d2a5e', '#4a5fa5'], sea: '#1b4f72', deep: '#123a56', sand: '#cbb8d9', hill: '#2c3e6b', sun: '#f4f1de', mark: 'arch',       accent: '#f2cc8f' },
  { name: 'Palm Panic Bay',  sky: ['#aee9ff', '#e8fbff'], sea: '#12b5a5', deep: '#0b8577', sand: '#ffe9b8', hill: '#3d9970', sun: '#fff7ae', mark: 'palms',      accent: '#ff6b6b' },
  { name: 'Volcano Shore',   sky: ['#ffb59e', '#ffe3c2'], sea: '#2a6f97', deep: '#1d4e6b', sand: '#8d6e63', hill: '#5d4037', sun: '#fff3c4', mark: 'volcano',    accent: '#ff7043' },
  { name: 'Lantern Harbour', sky: ['#2b3a67', '#7d6ba8'], sea: '#274c77', deep: '#1a3554', sand: '#d9c6a5', hill: '#3a4a7a', sun: '#ffe8b3', mark: 'pier',       accent: '#ffb703' },
  { name: 'Glacier Sound',   sky: ['#cfefff', '#ffffff'], sea: '#3a86c8', deep: '#2a6296', sand: '#eaf6fb', hill: '#9fc7e8', sun: '#ffffff', mark: 'glacier',    accent: '#ef476f' },
  { name: 'Coral Court',     sky: ['#ffe5ec', '#fff6e5'], sea: '#00a8a8', deep: '#027a7a', sand: '#ffd6ba', hill: '#c86b98', sun: '#fff3c4', mark: 'coralarch',  accent: '#ff8fa3' },
  { name: 'Windmill Strand', sky: ['#bde0fe', '#fef9ef'], sea: '#4361ee', deep: '#3046b8', sand: '#f1fa8c', hill: '#6a994e', sun: '#fff7ae', mark: 'windmill',   accent: '#e63946' },
  { name: 'Pirate Rest',     sky: ['#f4a261', '#ffe8d6'], sea: '#264653', deep: '#17303b', sand: '#e9c46a', hill: '#606c38', sun: '#fff3c4', mark: 'wreck',      accent: '#bc4749' },
  { name: 'Pagoda Reach',    sky: ['#ffd6ff', '#e7c6ff'], sea: '#5e60ce', deep: '#4345a0', sand: '#f1e3d3', hill: '#7b5ea7', sun: '#fff0f6', mark: 'pagoda',     accent: '#ff5d8f' },
  { name: 'Dune Sea Mouth',  sky: ['#ffe29a', '#fff7dd'], sea: '#118ab2', deep: '#0b637f', sand: '#f4d58d', hill: '#dda15e', sun: '#ffffff', mark: 'dunes',      accent: '#d62828' },
  { name: 'Ferris Wharf',    sky: ['#90e0ef', '#caf0f8'], sea: '#0077b6', deep: '#005a8a', sand: '#ffe5b4', hill: '#48cae4', sun: '#fff7ae', mark: 'ferris',     accent: '#ff006e' },
  { name: 'Castle Tide',     sky: ['#cdb4db', '#ffc8dd'], sea: '#3a5a80', deep: '#2a4160', sand: '#e8dcc8', hill: '#6d6875', sun: '#fff3c4', mark: 'castle',     accent: '#b5838d' },
  { name: 'Mangrove Maze',   sky: ['#d8f3dc', '#fefae0'], sea: '#2d6a4f', deep: '#1e4a36', sand: '#d9c89e', hill: '#40916c', sun: '#fff7ae', mark: 'mangrove',   accent: '#f4a261' },
  { name: 'Aurora Inlet',    sky: ['#0b132b', '#1c2541'], sea: '#14536b', deep: '#0d3a4c', sand: '#b8c6db', hill: '#24365e', sun: '#e0fbfc', mark: 'cabin',      accent: '#80ffdb' },
  { name: 'Rainbow Reef',    sky: ['#a2d2ff', '#ffcfd2'], sea: '#06d6a0', deep: '#049873', sand: '#fef3c7', hill: '#7b6d8d', sun: '#ffffff', mark: 'rainbow',    accent: '#ef476f' },
  { name: 'Sunset Steps',    sky: ['#ff9770', '#ffd670'], sea: '#5a189a', deep: '#3f106d', sand: '#f2cc8f', hill: '#7f4f24', sun: '#fff3c4', mark: 'steps',      accent: '#ff70a6' },
  { name: 'KING TIDE',       sky: ['#3a0ca3', '#7209b7'], sea: '#0f4c81', deep: '#0a3559', sand: '#e0c097', hill: '#2b2d5c', sun: '#ffe66d', mark: 'lighthouse', accent: '#f72585', boss: true },
];
const BOSS_DIFFS = 20, COVE_DIFFS = 12;
const TOTAL_DIFFS = (COVES.length - 1) * COVE_DIFFS + BOSS_DIFFS; // 224

const SKY_KINDS = ['bird', 'kite', 'cloud', 'balloon', 'bird'];
const WATER_KINDS = ['boat', 'buoy', 'fish', 'turtle', 'sailboat', 'octopus', 'seahorse', 'boat'];
const SAND_KINDS = ['crab', 'shell', 'starfish', 'bucket', 'umbrella', 'chest', 'anchor', 'bottle'];
const SHORE_KINDS = ['lantern', 'flag', 'sign', 'tent', 'palm', 'rock'];
const PALETTE = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#4361ee', '#9b5de5', '#f15bb5', '#00bbf9', '#80b918', '#ff8500'];

// Build one cove: a list of objects (the low-tide truth) plus the mutations
// the tide applies for the high-tide picture.
function buildCove(index, seedSalt = 0) {
  const cove = COVES[index];
  const rnd = mulberry32(1000 + index * 7919 + seedSalt * 104729);
  const objects = [];
  const place = (kinds, zone) => {
    for (const kind of kinds) {
      let x = 0.5, y = zone[0];
      for (let t = 0; t < 16; t++) {
        x = 0.075 + rnd() * 0.85;
        y = zone[0] + rnd() * (zone[1] - zone[0]);
        if (objects.every(o => Math.hypot(o.x - x, (o.y - y) * 1.25) > 0.105)) break;
      }
      objects.push({
        kind, x, y,
        s: 0.8 + rnd() * 0.55,
        color: PALETTE[Math.floor(rnd() * PALETTE.length)],
        flip: rnd() < 0.5 ? -1 : 1,
        variant: Math.floor(rnd() * 3),
      });
    }
  };
  place(SKY_KINDS, [0.16, 0.31]);
  place(SHORE_KINDS, [0.34, 0.46]);
  place(WATER_KINDS, [0.52, 0.72]);
  place(SAND_KINDS, [0.80, 0.93]);

  const want = cove.boss ? BOSS_DIFFS : COVE_DIFFS;
  const order = objects.map((_, i) => i).sort(() => rnd() - 0.5);
  const types = ['vanished', 'recoloured', 'moved', 'grown', 'flipped', 'variant'];
  const diffs = [];
  for (let i = 0; i < want; i++) {
    const objIndex = order[i];
    const type = types[i % types.length];
    const o = objects[objIndex];
    const m = { ...o };
    if (type === 'vanished') m.gone = true;
    if (type === 'recoloured') m.color = PALETTE[(PALETTE.indexOf(o.color) + 3) % PALETTE.length];
    if (type === 'moved') { m.x = Math.min(0.92, Math.max(0.08, o.x + (o.x < 0.5 ? 0.13 : -0.13))); }
    if (type === 'grown') m.s = o.s * 1.65;
    if (type === 'flipped') m.flip = -o.flip;
    if (type === 'variant') m.variant = (o.variant + 1) % 3;
    diffs.push({ objIndex, type, left: { x: o.x, y: o.y }, right: { x: m.x, y: m.y }, mutated: m });
  }
  return { cove, objects, diffs };
}

// ---------- audio (tiny WebAudio blips) ----------
let audio = null;
function blip(freq, dur = 0.12, type = 'sine', gain = 0.08) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
const sfx = {
  found: () => { blip(880, 0.14); setTimeout(() => blip(1320, 0.18), 70); },
  miss: () => blip(180, 0.16, 'triangle', 0.06),
  win: () => [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => blip(f, 0.22), i * 110)),
  click: () => blip(520, 0.06, 'triangle', 0.04),
};

// ---------- object art (all vector, drawn in a 44px box at scale 1) ----------
function drawObject(c, o, px, py, unit) {
  const s = unit * o.s;
  c.save(); c.translate(px, py); c.scale(o.flip * s, s);
  c.lineWidth = 2.2 / Math.max(s, 0.001) * s; c.strokeStyle = 'rgba(20,30,45,0.55)';
  const col = o.color, v = o.variant;
  const circ = (x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.stroke(); };
  const tri = (x1, y1, x2, y2, x3, y3, fill) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
  const rect = (x, y, w, h, fill) => { c.beginPath(); c.rect(x, y, w, h); c.fillStyle = fill; c.fill(); c.stroke(); };
  switch (o.kind) {
    case 'bird': {
      c.strokeStyle = col; c.lineWidth = 3.4;
      c.beginPath(); c.arc(-8, 0, 8, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
      c.beginPath(); c.arc(8, 0, 8, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
      circ(0, 2, 3.4, col); break;
    }
    case 'kite': tri(0, -16, 11, 0, 0, 16, col); tri(0, -16, -11, 0, 0, 16, v ? '#ffffff' : col);
      c.strokeStyle = 'rgba(20,30,45,0.6)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(6, 24, 0, 30); c.stroke(); break;
    case 'cloud': c.fillStyle = v ? '#ffeef5' : '#ffffff';
      for (const [x, y, r] of [[-11, 3, 9], [0, -3, 12], [11, 3, 9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      rect(-16, 2, 32, 8, v ? '#ffeef5' : '#ffffff'); break;
    case 'balloon': circ(0, -6, 12, col); tri(-4, 4, 4, 4, 0, 10, col); rect(-4, 12, 8, 7, '#8d6e63');
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 5); c.stroke(); break;
    case 'boat': case 'sailboat': {
      tri(-16, 6, 16, 6, 10, 15, col); tri(-16, 6, -10, 15, 10, 15, col);
      rect(-1.5, -16, 3, 22, '#6d4c41');
      if (o.kind === 'sailboat') { tri(2, -16, 2, 4, 15, 4, '#ffffff'); tri(-2, -13, -2, 4, -12, 4, v ? col : '#ffe8b3'); }
      else { tri(2, -16, 2, -8, 12, -12, col); circ(-7, 1, 3.6, '#ffffff'); }
      break;
    }
    case 'buoy': tri(-8, 12, 8, 12, 4, -4, col); tri(-8, 12, -4, -4, 4, -4, '#ffffff');
      rect(-4, -10, 8, 7, col); circ(0, -13, 3.4, '#ffe66d'); break;
    case 'fish': c.beginPath(); c.ellipse(0, 0, 15, 8, 0, 0, 7); c.fillStyle = col; c.fill(); c.stroke();
      tri(-13, 0, -22, -8, -22, 8, col); circ(8, -2, 2.2, '#14202d');
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2.6;
      for (let i = 0; i <= v; i++) { c.beginPath(); c.moveTo(2 - i * 6, -7); c.lineTo(2 - i * 6, 7); c.stroke(); }
      break;
    case 'turtle': c.beginPath(); c.ellipse(0, 2, 15, 10, 0, Math.PI, 0); c.fillStyle = col; c.fill(); c.stroke();
      circ(16, 0, 5, '#7fb069'); circ(-4, -4, 4, 'rgba(255,255,255,0.55)'); circ(5, -6, 3, 'rgba(255,255,255,0.55)');
      tri(-10, 8, -16, 14, -4, 12, '#7fb069'); tri(8, 8, 14, 14, 16, 8, '#7fb069'); break;
    case 'octopus': c.beginPath(); c.arc(0, -2, 11, Math.PI, 0); c.fillStyle = col; c.fill(); c.stroke();
      c.strokeStyle = col; c.lineWidth = 4.4;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 5, 6); c.quadraticCurveTo(i * 7, 13, i * 5 + (i % 2 ? 4 : -4), 16); c.stroke(); }
      circ(-4, -4, 2, '#14202d'); circ(4, -4, 2, '#14202d'); break;
    case 'seahorse': c.strokeStyle = col; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(4, -12); c.quadraticCurveTo(-8, -4, -2, 4); c.quadraticCurveTo(4, 11, -4, 15); c.stroke();
      circ(6, -13, 5, col); tri(10, -14, 17, -11, 10, -9, col);
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(-4, 0, 5, 0, 7); c.fill(); break;
    case 'crab': c.beginPath(); c.ellipse(0, 2, 13, 9, 0, 0, 7); c.fillStyle = col; c.fill(); c.stroke();
      circ(-15, -6, 6, col); circ(15, -6, 6, col); circ(-4, -7, 2.4, '#14202d'); circ(4, -7, 2.4, '#14202d');
      c.strokeStyle = col; c.lineWidth = 3;
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(d * 10, 6 + i * 2); c.lineTo(d * 19, 10 + i * 3); c.stroke(); }
      break;
    case 'shell': c.beginPath(); c.arc(0, 6, 13, Math.PI, 0); c.fillStyle = col; c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2.2;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 7); c.lineTo(i * 6, -5 + Math.abs(i) * 2); c.stroke(); }
      break;
    case 'starfish': c.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 16, a = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.closePath(); c.fillStyle = col; c.fill(); c.stroke(); circ(0, 0, 3, 'rgba(255,255,255,0.8)'); break;
    case 'bucket': tri(-10, -8, 10, -8, 7, 13, col); tri(-10, -8, -7, 13, 7, 13, col);
      c.strokeStyle = '#6d4c41'; c.lineWidth = 2.6;
      c.beginPath(); c.arc(0, -8, 10, Math.PI, 0); c.stroke();
      if (v) circ(0, -9, 5, '#ffe9b8'); break;
    case 'umbrella': c.beginPath(); c.arc(0, 2, 17, Math.PI, 0); c.fillStyle = col; c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.beginPath(); c.moveTo(0, -15); c.lineTo(-8, 2); c.lineTo(0, 2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, -15); c.lineTo(8, 2); c.lineTo(16, 2); c.closePath(); c.fill();
      c.strokeStyle = '#6d4c41'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, -15); c.lineTo(0, 15); c.quadraticCurveTo(0, 19, 5, 17); c.stroke(); break;
    case 'chest': rect(-14, -4, 28, 15, '#8d6e63'); c.beginPath(); c.arc(0, -4, 14, Math.PI, 0);
      c.fillStyle = '#a1887f'; c.fill(); c.stroke(); rect(-3, -6, 6, 10, '#ffe66d');
      c.strokeStyle = col; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-14, 2); c.lineTo(14, 2); c.stroke(); break;
    case 'anchor': c.strokeStyle = col; c.lineWidth = 4.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 13); c.stroke();
      c.beginPath(); c.moveTo(-9, -3); c.lineTo(9, -3); c.stroke();
      c.beginPath(); c.arc(0, 4, 12, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      circ(0, -14, 4.4, 'none'); break;
    case 'bottle': rect(-5, -4, 10, 17, col); rect(-2.4, -13, 4.8, 9, col); rect(-3, -15, 6, 3.4, '#8d6e63');
      rect(-3.4, 0, 6.8, 7, '#fff8e1'); break;
    case 'lantern': rect(-7, -9, 14, 19, col); rect(-4, -6, 8, 13, '#ffe66d');
      tri(-9, -9, 9, -9, 0, -16, '#37474f'); circ(0, 0, 3.4, '#fff3c4'); break;
    case 'flag': rect(-1.6, -16, 3.2, 32, '#6d4c41');
      if (v === 0) tri(2, -16, 18, -11, 2, -6, col);
      else if (v === 1) rect(2, -16, 15, 10, col);
      else { tri(2, -16, 18, -13, 2, -10, col); tri(2, -10, 15, -7, 2, -4, '#ffffff'); }
      break;
    case 'sign': rect(-2, -4, 4, 18, '#6d4c41'); rect(-13, -15, 26, 12, col);
      c.fillStyle = '#ffffff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center';
      c.fillText(['~', '!', '★'][v], 0, -5.5); break;
    case 'tent': tri(-17, 12, 0, -13, 17, 12, col); tri(-6, 12, 0, -4, 6, 12, '#37474f');
      tri(0, -13, 0, 12, 17, 12, 'rgba(255,255,255,0.35)'); break;
    case 'palm': c.strokeStyle = '#8d6e63'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(3, 0, 7, -10); c.stroke();
      c.strokeStyle = col; c.lineWidth = 3.6;
      for (const a of [-2.6, -1.9, -1.2, -0.5, 0.1]) {
        c.beginPath(); c.moveTo(7, -10);
        c.quadraticCurveTo(7 + Math.cos(a) * 13, -10 + Math.sin(a) * 9 - 4, 7 + Math.cos(a) * 19, -10 + Math.sin(a) * 13 + 5);
        c.stroke();
      }
      circ(4, -8, 3, '#6d4c41'); circ(10, -7, 3, '#6d4c41'); break;
    case 'rock': c.beginPath();
      c.moveTo(-15, 10); c.lineTo(-10, -4); c.lineTo(0, -11); c.lineTo(11, -5); c.lineTo(15, 10); c.closePath();
      c.fillStyle = col; c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.beginPath(); c.moveTo(0, -11); c.lineTo(11, -5); c.lineTo(2, 2); c.closePath(); c.fill(); break;
    default: circ(0, 0, 10, col);
  }
  c.restore();
}

// ---------- landmark + scene painting ----------
function drawLandmark(c, mark, cove, x, y, u) {
  c.save(); c.translate(x, y); c.scale(u, u);
  const A = cove.accent;
  const rect = (a, b, w, h, f) => { c.fillStyle = f; c.fillRect(a, b, w, h); };
  const tri = (a, b, d, e, f, g, fill) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.closePath(); c.fillStyle = fill; c.fill(); };
  switch (mark) {
    case 'lighthouse': rect(-13, -88, 26, 88, '#ffffff'); rect(-13, -66, 26, 15, A); rect(-13, -36, 26, 15, A);
      rect(-9, -104, 18, 17, '#37474f'); tri(-14, -104, 14, -104, 0, -120, A);
      c.fillStyle = '#ffe66d'; c.beginPath(); c.arc(0, -95, 6, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,230,109,0.30)'; tri(6, -98, 88, -118, 88, -74, 'rgba(255,230,109,0.30)'); break;
    case 'arch': c.strokeStyle = cove.hill; c.lineWidth = 17;
      c.beginPath(); c.arc(0, 0, 46, Math.PI, 0); c.stroke();
      rect(-58, -8, 18, 14, cove.hill); rect(40, -8, 18, 14, cove.hill); break;
    case 'palms': for (const dx of [-38, 0, 38]) drawObject(c, { kind: 'palm', s: 2.1, color: '#2a9d8f', flip: dx < 0 ? -1 : 1, variant: 0 }, dx, -16, 1); break;
    case 'volcano': tri(-72, 0, 0, -96, 72, 0, cove.hill); tri(-16, -78, 0, -96, 16, -78, '#ffe8d6');
      c.strokeStyle = '#ff5722'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, -92); c.quadraticCurveTo(9, -58, 3, -26); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      for (const [dx, dy, r] of [[0, -108, 11], [14, -120, 9], [28, -130, 7]]) { c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill(); } break;
    case 'pier': rect(-78, -26, 156, 8, '#6d4c41');
      for (let i = -3; i <= 3; i++) rect(i * 24 - 3, -18, 6, 26, '#5d4037');
      for (const dx of [-60, -20, 20, 60]) drawObject(c, { kind: 'lantern', s: 1.15, color: A, flip: 1, variant: 0 }, dx, -42, 1); break;
    case 'glacier': tri(-70, 0, -28, -72, 8, 0, '#dff3fd'); tri(-8, 0, 30, -92, 70, 0, '#bfe6fb');
      tri(30, -92, 70, 0, 34, 0, '#9fd4f5'); break;
    case 'coralarch': c.strokeStyle = A; c.lineWidth = 13; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 4, 44, Math.PI, 0); c.stroke();
      c.lineWidth = 8;
      for (const a of [Math.PI * 1.2, Math.PI * 1.5, Math.PI * 1.8]) {
        c.beginPath(); c.moveTo(Math.cos(a) * 44, 4 + Math.sin(a) * 44);
        c.lineTo(Math.cos(a) * 60, 4 + Math.sin(a) * 60); c.stroke();
      } break;
    case 'windmill': tri(-17, 0, -9, -72, 9, -72, '#ffffff'); tri(-17, 0, 9, -72, 17, 0, '#f1e3d3');
      tri(-13, -72, 13, -72, 0, -88, A);
      c.strokeStyle = '#6d4c41'; c.lineWidth = 5;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5;
        c.beginPath(); c.moveTo(0, -66); c.lineTo(Math.cos(a) * 40, -66 + Math.sin(a) * 40); c.stroke(); }
      rect(-6, -26, 12, 26, A); break;
    case 'wreck': c.save(); c.rotate(-0.16);
      tri(-62, -6, 62, -6, 38, 16, '#6d4c41'); rect(-3, -74, 6, 68, '#5d4037');
      tri(3, -72, 3, -22, 44, -22, 'rgba(255,248,225,0.92)'); tri(-3, -62, -3, -26, -34, -26, A);
      c.restore(); break;
    case 'pagoda': for (let i = 0; i < 3; i++) { const w = 54 - i * 13, y0 = -i * 30;
      rect(-w / 2 + 8, y0 - 24, w - 16, 24, '#fff8e1'); tri(-w / 2, y0 - 24, w / 2, y0 - 24, 0, y0 - 40, A); }
      rect(-2, -112, 4, 16, '#37474f'); break;
    case 'dunes': c.fillStyle = cove.hill;
      c.beginPath(); c.moveTo(-86, 0); c.quadraticCurveTo(-30, -52, 30, -18); c.quadraticCurveTo(64, -4, 88, 0); c.closePath(); c.fill();
      drawObject(c, { kind: 'palm', s: 1.7, color: '#2a9d8f', flip: 1, variant: 0 }, 34, -34, 1); break;
    case 'ferris': c.strokeStyle = '#37474f'; c.lineWidth = 4.4;
      c.beginPath(); c.arc(0, -58, 46, 0, 7); c.stroke();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
        c.beginPath(); c.moveTo(0, -58); c.lineTo(Math.cos(a) * 46, -58 + Math.sin(a) * 46); c.stroke();
        c.fillStyle = PALETTE[i % PALETTE.length];
        c.beginPath(); c.arc(Math.cos(a) * 46, -58 + Math.sin(a) * 46, 7.5, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(-24, 0); c.lineTo(0, -58); c.lineTo(24, 0); c.stroke(); break;
    case 'castle': rect(-44, -56, 88, 56, '#b8b0c8'); rect(-58, -78, 26, 78, '#a79fc0'); rect(32, -78, 26, 78, '#a79fc0');
      tri(-60, -78, -30, -78, -45, -100, A); tri(30, -78, 60, -78, 45, -100, A);
      rect(-11, -30, 22, 30, '#37474f');
      for (const dx of [-45, 0, 45]) { c.fillStyle = '#ffe66d'; c.fillRect(dx - 4, -64, 8, 11); } break;
    case 'mangrove': c.strokeStyle = '#5d4037'; c.lineWidth = 6; c.lineCap = 'round';
      for (const dx of [-42, 0, 42]) {
        c.beginPath(); c.moveTo(dx, 2); c.quadraticCurveTo(dx - 8, -30, dx, -52); c.stroke();
        c.fillStyle = '#2d6a4f';
        for (const [ox, oy, r] of [[-16, -58, 17], [4, -70, 20], [20, -56, 15]]) {
          c.beginPath(); c.arc(dx + ox, oy, r, 0, 7); c.fill();
        }
      } break;
    case 'cabin': rect(-38, -42, 76, 42, '#8d6e63'); tri(-46, -42, 46, -42, 0, -72, '#eaf6fb');
      rect(-9, -28, 18, 28, '#5d4037');
      c.fillStyle = '#ffe66d'; c.fillRect(-30, -32, 13, 13); c.fillRect(17, -32, 13, 13);
      c.strokeStyle = 'rgba(128,255,219,0.75)'; c.lineWidth = 9;
      c.beginPath(); c.moveTo(-90, -118); c.quadraticCurveTo(-30, -142, 30, -116); c.quadraticCurveTo(66, -102, 92, -122); c.stroke(); break;
    case 'rainbow': for (let i = 0; i < 5; i++) {
        c.strokeStyle = ['#ef476f', '#f4a261', '#e9c46a', '#2a9d8f', '#4361ee'][i]; c.lineWidth = 8;
        c.beginPath(); c.arc(0, 2, 66 - i * 8, Math.PI, 0); c.stroke();
      } break;
    case 'steps': for (let i = 0; i < 5; i++) rect(-70 + i * 8, -14 - i * 15, 140 - i * 16, 14, i % 2 ? cove.hill : A);
      drawObject(c, { kind: 'lantern', s: 1.3, color: A, flip: 1, variant: 0 }, 0, -96, 1); break;
    default: break;
  }
  c.restore();
}

// Paint one panel. side 0 = low tide, side 1 = high tide (water higher).
function paintScene(c, built, x, y, w, h, side) {
  const { cove, objects, diffs } = built;
  const rnd = mulberry32(555 + COVES.indexOf(cove) * 131);
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h * 0.52);
  sky.addColorStop(0, cove.sky[0]); sky.addColorStop(1, cove.sky[1]);
  c.fillStyle = sky; c.fillRect(x, y, w, h * 0.55);
  // sun / moon
  const sunX = x + w * (0.18 + (COVES.indexOf(cove) % 5) * 0.16), sunY = y + h * 0.17;
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath(); c.arc(sunX, sunY, h * 0.085, 0, 7); c.fill();
  c.fillStyle = cove.sun; c.beginPath(); c.arc(sunX, sunY, h * 0.055, 0, 7); c.fill();
  // distant hills
  for (const [alpha, base, amp] of [[0.35, 0.50, 0.13], [0.62, 0.52, 0.09]]) {
    c.fillStyle = cove.hill; c.globalAlpha = alpha;
    c.beginPath(); c.moveTo(x, y + h * base);
    for (let i = 0; i < 4; i++) {
      const x0 = x + w * (i / 4), x1 = x + w * ((i + 1) / 4);
      c.quadraticCurveTo((x0 + x1) / 2, y + h * (base - amp * (0.55 + rnd() * 0.7)), x1, y + h * base);
    }
    c.lineTo(x + w, y + h * 0.54); c.lineTo(x, y + h * 0.54); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  // sea: the tide line is THE hook — high tide sits visibly higher
  const seaTop = y + h * (side ? 0.455 : 0.545);
  const sea = c.createLinearGradient(0, seaTop, 0, y + h * 0.80);
  sea.addColorStop(0, cove.sea); sea.addColorStop(1, cove.deep);
  c.fillStyle = sea; c.fillRect(x, seaTop, w, y + h * 0.80 - seaTop);
  // foam edge + wavelets
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(2, h * 0.008);
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const wx = x + (w * i) / 24, wy = seaTop + Math.sin(i * 1.7 + side * 2) * h * 0.008;
    i ? c.lineTo(wx, wy) : c.moveTo(wx, wy);
  }
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = Math.max(1.4, h * 0.005);
  const wrnd = mulberry32(99 + COVES.indexOf(cove));
  for (let i = 0; i < 26; i++) {
    const wx = x + wrnd() * w, wy = seaTop + h * 0.03 + wrnd() * h * 0.26, wl = w * (0.02 + wrnd() * 0.035);
    c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + wl / 2, wy - h * 0.008, wx + wl, wy); c.stroke();
  }
  // sand (narrower at high tide)
  const sandTop = y + h * (side ? 0.795 : 0.765);
  c.fillStyle = cove.sand; c.fillRect(x, sandTop, w, y + h - sandTop);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x, sandTop, w, h * 0.012);
  const srnd = mulberry32(7 + COVES.indexOf(cove));
  c.fillStyle = 'rgba(120,85,40,0.25)';
  for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(x + srnd() * w, sandTop + srnd() * h * 0.2, 1.6, 0, 7); c.fill(); }

  // identical decor on both sides: clouds, sparkles, grass, pebbles
  const drnd = mulberry32(4242 + COVES.indexOf(cove) * 17);
  c.fillStyle = 'rgba(255,255,255,0.30)';
  for (let i = 0; i < 5; i++) {
    const cx = x + drnd() * w, cy = y + h * (0.06 + drnd() * 0.16), r = h * (0.02 + drnd() * 0.018);
    for (const [ox, oy, orr] of [[-1.4, 0.25, 0.75], [0, 0, 1], [1.4, 0.25, 0.75]]) {
      c.beginPath(); c.arc(cx + ox * r, cy + oy * r, r * orr, 0, 7); c.fill();
    }
  }
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 34; i++) {
    const sx = x + drnd() * w, sy = seaTop + h * 0.02 + drnd() * h * 0.27;
    c.fillRect(sx, sy, h * 0.012, 2);
  }
  c.strokeStyle = 'rgba(46,125,80,0.8)'; c.lineWidth = Math.max(1.6, h * 0.004); c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const gx = x + drnd() * w, gy = sandTop + h * 0.015 + drnd() * h * 0.05;
    for (const d of [-0.5, 0, 0.5]) {
      c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + d * h * 0.02, gy - h * 0.025, gx + d * h * 0.035, gy - h * 0.04); c.stroke();
    }
  }
  c.fillStyle = 'rgba(90,70,50,0.35)';
  for (let i = 0; i < 12; i++) {
    c.beginPath(); c.ellipse(x + drnd() * w, sandTop + h * 0.04 + drnd() * h * 0.17, h * 0.014, h * 0.007, 0, 0, 7); c.fill();
  }
  // landmark on the shore
  drawLandmark(c, cove.mark, cove, x + w * 0.5, y + h * 0.50, h / 460);
  // objects (mutated on the high-tide side)
  const mutated = new Map(diffs.map(d => [d.objIndex, d.mutated]));
  const unit = h / 345;
  objects.forEach((o, i) => {
    const draw = side ? (mutated.get(i) || o) : o;
    if (draw.gone) return;
    drawObject(c, draw, x + draw.x * w, y + draw.y * h, unit);
  });
  c.restore();
  // frame
  c.strokeStyle = 'rgba(10,25,40,0.65)'; c.lineWidth = 3;
  c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}

// ---------- game state ----------
const MODES = [
  { id: 'voyage', name: 'VOYAGE', desc: '18 coves in order' },
  { id: 'rising', name: 'RISING TIDE', desc: 'beat the flood clock' },
  { id: 'zen', name: 'ZEN', desc: 'no clock, no misses' },
  { id: 'daily', name: 'DAILY COVE', desc: 'one cove a day' },
];
const PANEL = { y: 118, w: 592, h: 472, leftX: 36, rightX: 652 };
let screen = 'map';           // map | play | win | flood
let mode = 'voyage';
let built = null, coveIndex = 0, found = new Set(), hints = 3, misses = 0;
let score = 0, streak = 0, startedAt = 0, elapsed = 0, hintPulse = null, missMark = null;
let cursor = { x: W / 2, y: H / 2, show: false };
let buttons = [];
let progress = {};
try { progress = JSON.parse(localStorage.getItem('twin-tides') || '{}'); } catch { progress = {}; }
const save = () => { try { localStorage.setItem('twin-tides', JSON.stringify(progress)); } catch { /* private mode */ } };

function dailyIndex() {
  const d = new Date();
  return (d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate()) % (COVES.length - 1);
}
function startCove(index, m = mode) {
  mode = m; coveIndex = index;
  built = buildCove(index, m === 'daily' ? dailyIndex() + 1 : 0);
  found = new Set(); hints = 3; misses = 0; streak = 0;
  startedAt = performance.now(); elapsed = 0; hintPulse = null; missMark = null;
  screen = 'play';
  statusEl.textContent = `${built.cove.name}: find ${built.diffs.length} differences.`;
}
function timeLeft() { return Math.max(0, 180 - elapsed); }

// Click in panel coordinates (0..1). Returns 'found' | 'miss' | 'again'.
function clickPanel(side, nx, ny) {
  if (screen !== 'play' || !built) return 'miss';
  let best = -1, bestDist = 0.062;
  built.diffs.forEach((d, i) => {
    const p = side ? d.right : d.left;
    const dist = Math.hypot(p.x - nx, (p.y - ny) * (PANEL.h / PANEL.w));
    if (dist < bestDist) { bestDist = dist; best = i; }
  });
  if (best >= 0 && !found.has(best)) {
    found.add(best); streak++;
    score += 100 + streak * 10;
    sfx.found();
    statusEl.textContent = `Found ${found.size} of ${built.diffs.length}. ${built.diffs.length - found.size} left.`;
    if (found.size === built.diffs.length) {
      screen = 'win'; sfx.win();
      progress[coveIndex] = Math.max(progress[coveIndex] || 0, mode === 'zen' ? 1 : 3 - Math.min(2, misses > 4 ? 2 : misses > 1 ? 1 : 0));
      save();
    }
    return 'found';
  }
  if (best >= 0) return 'again';
  misses++; streak = 0; sfx.miss();
  missMark = { side, nx, ny, at: performance.now() };
  if (mode === 'rising') startedAt -= 5000; // a miss lets the tide jump
  return 'miss';
}
function useHint() {
  if (screen !== 'play' || hints <= 0) return false;
  const left = built.diffs.map((d, i) => i).filter(i => !found.has(i));
  if (!left.length) return false;
  hints--;
  hintPulse = { index: left[Math.floor(Math.random() * left.length)], at: performance.now() };
  sfx.click();
  return true;
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color = '#ffffff', align = 'left', weight = '800') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, action, fill = '#ffb703', fg = '#173042', size = 19) {
  rr(x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(10,25,40,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size, fg, 'center');
  buttons.push({ x, y, w, h, action });
}
function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0e3a53'); g.addColorStop(0.62, '#0b2c42'); g.addColorStop(1, '#082233');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(140,220,255,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = H - 26 - i * 15 + Math.sin(x / 90 + i * 1.6) * 5;
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
}

// ---------- screens ----------
function drawMap() {
  backdrop(); buttons = [];
  text('TWIN TIDES', W / 2, 52, 54, '#ffffff', 'center');
  text('the tide came in between the two pictures — click everything it moved', W / 2, 92, 21, '#bfe6fb', 'center', '600');
  MODES.forEach((m, i) => {
    const x = 196 + i * 228;
    button(x, 116, 208, 52, m.name, () => { mode = m.id; sfx.click(); },
      mode === m.id ? '#ffb703' : 'rgba(255,255,255,0.14)', mode === m.id ? '#173042' : '#eaf6fb', 19);
    text(m.desc, x + 104, 182, 14.5, '#9fd4f5', 'center', '600');
  });
  // 18 real cove thumbnails (mini renders of the actual scenes)
  COVES.forEach((cove, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 56 + col * 198, y = 206 + row * 142, w = 182, h = 104;
    paintScene(ctx, buildCove(i), x, y, w, h, i % 2);
    if (cove.boss) { ctx.strokeStyle = '#f72585'; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); }
    const stars = progress[i] || 0;
    text(`${i + 1}. ${cove.name}`, x + 4, y + h + 15, 15.5, '#ffffff');
    text('★'.repeat(stars) + '☆'.repeat(3 - stars), x + w - 4, y + h + 15, 15, '#ffd166', 'right');
    buttons.push({ x, y, w, h: h + 26, action: () => startCove(mode === 'daily' ? dailyIndex() : i) });
  });
  text(`${COVES.length} coves · ${TOTAL_DIFFS} differences · ${BOSS_DIFFS}-difference King Tide boss · 4 modes`,
    W / 2, 652, 19, '#ffe8b3', 'center');
  text('mouse or arrow keys + Enter · H = hint · M = map', W / 2, 682, 15.5, '#9fd4f5', 'center', '600');
}

function drawPlay(now) {
  backdrop(); buttons = [];
  const left = built.diffs.length - found.size;
  text('TWIN TIDES', 36, 40, 34, '#ffffff');
  text(`${coveIndex + 1}. ${built.cove.name} · ${MODES.find(m => m.id === mode).name}`, 36, 76, 19, '#bfe6fb', 'left', '600');
  // counter pill — the brief's "how many remain", big and central
  rr(W / 2 - 168, 18, 336, 58, 29); ctx.fillStyle = '#ffb703'; ctx.fill();
  ctx.strokeStyle = 'rgba(10,25,40,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  text(`${found.size} found · ${left} to go`, W / 2, 48, 27, '#173042', 'center');
  // progress dots
  built.diffs.forEach((_, i) => {
    ctx.beginPath(); ctx.arc(W / 2 - (built.diffs.length - 1) * 13 + i * 26, 94, 7, 0, 7);
    ctx.fillStyle = found.has(i) ? '#2ee6a8' : 'rgba(255,255,255,0.28)'; ctx.fill();
  });
  const secs = mode === 'rising' ? timeLeft() : elapsed;
  const clock = `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
  text(mode === 'zen' ? 'no clock' : (mode === 'rising' ? `🌊 ${clock}` : `⏱ ${clock}`),
    W - 36, 40, 27, mode === 'rising' && secs < 30 ? '#ff8fa3' : '#ffffff', 'right');
  text(`score ${score} · misses ${misses}`, W - 36, 76, 18, '#bfe6fb', 'right', '600');

  paintScene(ctx, built, PANEL.leftX, PANEL.y, PANEL.w, PANEL.h, 0);
  paintScene(ctx, built, PANEL.rightX, PANEL.y, PANEL.w, PANEL.h, 1);
  // tide labels
  for (const [x, label] of [[PANEL.leftX, 'LOW TIDE'], [PANEL.rightX, 'HIGH TIDE — the water rose!']]) {
    rr(x + 12, PANEL.y + 12, label.length * 11.4 + 26, 34, 17);
    ctx.fillStyle = 'rgba(8,34,51,0.78)'; ctx.fill();
    text(label, x + 25, PANEL.y + 30, 17, '#ffe8b3');
  }
  // found markers: gold rings on BOTH pictures
  for (const i of found) {
    const d = built.diffs[i];
    for (const [px, p] of [[PANEL.leftX, d.left], [PANEL.rightX, d.right]]) {
      const cx = px + p.x * PANEL.w, cy = PANEL.y + p.y * PANEL.h;
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 35, 0, 7);
      ctx.strokeStyle = 'rgba(20,30,45,0.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 24, cy - 24, 11, 0, 7); ctx.fillStyle = '#2ee6a8'; ctx.fill();
      text('✓', cx + 24, cy - 23, 15, '#07331f', 'center');
    }
  }
  // hint pulse
  if (hintPulse && now - hintPulse.at < 2600) {
    const d = built.diffs[hintPulse.index];
    const r = 26 + Math.sin((now - hintPulse.at) / 160) * 9;
    for (const [px, p] of [[PANEL.leftX, d.left], [PANEL.rightX, d.right]]) {
      ctx.beginPath(); ctx.arc(px + p.x * PANEL.w, PANEL.y + p.y * PANEL.h, r, 0, 7);
      ctx.strokeStyle = '#ff70a6'; ctx.lineWidth = 4.5; ctx.stroke();
    }
  }
  // miss X
  if (missMark && now - missMark.at < 650) {
    const px = (missMark.side ? PANEL.rightX : PANEL.leftX) + missMark.nx * PANEL.w;
    const py = PANEL.y + missMark.ny * PANEL.h;
    ctx.strokeStyle = '#ff5d73'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - 13, py - 13); ctx.lineTo(px + 13, py + 13);
    ctx.moveTo(px + 13, py - 13); ctx.lineTo(px - 13, py + 13); ctx.stroke();
  }
  // rising-tide flood bar
  if (mode === 'rising') {
    const frac = timeLeft() / 180;
    rr(36, H - 62, W - 72, 20, 10); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    rr(36, H - 62, Math.max(20, (W - 72) * frac), 20, 10);
    ctx.fillStyle = frac < 0.18 ? '#ff5d73' : '#19b8d6'; ctx.fill();
    text('the flood is coming — beat the water!', W / 2, H - 52, 15.5, '#ffffff', 'center', '700');
  }
  button(36, H - 108, 190, 46, `💡 HINT × ${hints}`, () => useHint(), hints ? '#ffe8b3' : 'rgba(255,255,255,0.2)');
  button(W - 226, H - 108, 190, 46, '🗺 COVE MAP', () => { screen = 'map'; sfx.click(); }, 'rgba(255,255,255,0.16)', '#eaf6fb');
  text('click a difference in either picture', W / 2, H - 85, 17, '#9fd4f5', 'center', '600');
  if (cursor.show) {
    ctx.beginPath(); ctx.arc(cursor.x, cursor.y, 17, 0, 7);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(cursor.x, cursor.y, 2.6, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill();
  }
}

function drawEnd(win) {
  drawPlay(performance.now());
  buttons = [];
  ctx.fillStyle = 'rgba(6,24,38,0.55)'; ctx.fillRect(0, 0, W, H);
  rr(W / 2 - 330, 196, 660, 300, 26); ctx.fillStyle = '#fdf6e3'; ctx.fill();
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5; ctx.stroke();
  text(win ? '🌊 THE TIDE GIVES UP ITS SECRETS!' : '🌊 THE FLOOD TOOK THE COVE',
    W / 2, 258, 32, '#173042', 'center');
  text(win ? `${built.cove.name} cleared — all ${built.diffs.length} differences found`
           : `${found.size} of ${built.diffs.length} found before the water rose`,
    W / 2, 306, 21, '#3a5a72', 'center', '600');
  const stars = progress[coveIndex] || 0;
  text(win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'try again, tide-watcher', W / 2, 356, 40, '#ffb703', 'center');
  text(`score ${score} · misses ${misses} · ${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`,
    W / 2, 402, 20, '#3a5a72', 'center', '600');
  if (win && coveIndex + 1 < COVES.length)
    button(W / 2 - 316, 428, 300, 54, 'NEXT COVE →', () => startCove(coveIndex + 1));
  button(W / 2 + 16, 428, 300, 54, win ? '🗺 COVE MAP' : '↻ TRY AGAIN',
    () => win ? (screen = 'map') : startCove(coveIndex), win ? '#cfe8f5' : '#ffb703');
}

// ---------- loop / resize / input ----------
function frame(now) {
  if (screen === 'play') {
    elapsed = (now - startedAt) / 1000;
    if (mode === 'rising' && timeLeft() <= 0) { screen = 'flood'; sfx.miss(); }
  }
  if (screen === 'map') drawMap();
  else if (screen === 'play') drawPlay(now);
  else drawEnd(screen === 'win');
  requestAnimationFrame(frame);
}
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
}
addEventListener('resize', resize); resize();

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  return {
    x: (ev.clientX - r.left - (r.width - W * scale) / 2) / scale,
    y: (ev.clientY - r.top - (r.height - H * scale) / 2) / scale,
  };
}
function press(gx, gy) {
  for (const b of buttons) if (gx >= b.x && gx <= b.x + b.w && gy >= b.y && gy <= b.y + b.h) { b.action(); return; }
  if (screen !== 'play') return;
  for (const [side, px] of [[0, PANEL.leftX], [1, PANEL.rightX]]) {
    if (gx >= px && gx <= px + PANEL.w && gy >= PANEL.y && gy <= PANEL.y + PANEL.h) {
      clickPanel(side, (gx - px) / PANEL.w, (gy - PANEL.y) / PANEL.h);
      return;
    }
  }
}
canvas.addEventListener('pointerdown', ev => { const p = toGame(ev); press(p.x, p.y); });
addEventListener('keydown', ev => {
  const step = ev.shiftKey ? 42 : 16;
  if (ev.key.startsWith('Arrow')) {
    cursor.show = true;
    if (ev.key === 'ArrowLeft') cursor.x -= step;
    if (ev.key === 'ArrowRight') cursor.x += step;
    if (ev.key === 'ArrowUp') cursor.y -= step;
    if (ev.key === 'ArrowDown') cursor.y += step;
    cursor.x = Math.max(0, Math.min(W, cursor.x)); cursor.y = Math.max(0, Math.min(H, cursor.y));
    ev.preventDefault();
  } else if (ev.key === 'Enter' || ev.key === ' ') { press(cursor.x, cursor.y); ev.preventDefault(); }
  else if (ev.key === 'h' || ev.key === 'H') useHint();
  else if (ev.key === 'm' || ev.key === 'M' || ev.key === 'Escape') screen = 'map';
});

// ---------- staged screenshots + self-test (real game states) ----------
const shot = params.get('shot');
if (shot === 'play') { startCove(0, 'voyage'); [0, 1, 2, 3, 4].forEach(i => clickPanel(i % 2, built.diffs[i].left.x, built.diffs[i].left.y)); }
else if (shot === 'boss') { startCove(COVES.length - 1, 'voyage'); [0, 1, 2, 3, 4, 5].forEach(i => clickPanel(0, built.diffs[i].left.x, built.diffs[i].left.y)); }
else if (shot === 'rising') {
  startCove(4, 'rising'); [0, 1, 2].forEach(i => clickPanel(1, built.diffs[i].right.x, built.diffs[i].right.y));
  startedAt = performance.now() - 62000; useHint();
}
else if (shot === 'win') { startCove(2, 'voyage'); built.diffs.forEach((d, i) => clickPanel(i % 2, d.left.x, d.left.y)); }
else screen = 'map';

if (params.get('qa')) {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  check('18 coves', COVES.length === 18);
  check('224 total differences', TOTAL_DIFFS === 224);
  let allCounts = true, allMutated = true;
  COVES.forEach((c, i) => {
    const b = buildCove(i);
    if (b.diffs.length !== (c.boss ? 20 : 12)) allCounts = false;
    if (new Set(b.diffs.map(d => d.objIndex)).size !== b.diffs.length) allMutated = false;
  });
  check('every cove diff count', allCounts);
  check('diffs on distinct objects', allMutated);
  startCove(0, 'voyage');
  check('click exact diff finds it', clickPanel(0, built.diffs[0].left.x, built.diffs[0].left.y) === 'found');
  check('reclick is again, not miss', clickPanel(0, built.diffs[0].left.x, built.diffs[0].left.y) === 'again');
  check('far click misses', clickPanel(0, 0.5, 0.02) === 'miss');
  check('hint works', useHint() === true && hints === 2);
  built.diffs.forEach((d, i) => { if (!found.has(i)) clickPanel(1, d.right.x, d.right.y); });
  check('finding all wins', screen === 'win' && found.size === 12);
  startCove(17, 'rising');
  check('boss has 20 diffs', built.diffs.length === 20);
  startedAt = performance.now() - 200000; elapsed = 200;
  check('rising clock expires', timeLeft() === 0);
  check('daily index in range', dailyIndex() >= 0 && dailyIndex() < 17);
  document.title = `QA ${results.filter(r => r.startsWith('PASS')).length}/${results.length}`;
  statusEl.textContent = results.join(' | ');
  window.__qa = results;
}
requestAnimationFrame(frame);
