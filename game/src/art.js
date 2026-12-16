// TWIN TIDES — the painter. One cove, painted twice from the same seed: the
// only things allowed to change between the panels are the waterline and the
// differences the tide made. Layered procedural canvas, no images, no network.
import { PALETTES, rng } from './coves.js';

export const PANEL_W = 600, PANEL_H = 470;
const HORIZON = 198;
export const SHORE = { low: 266, high: 362 }; // the whole game in two numbers

const TAU = Math.PI * 2;
function grad(g, y0, y1, stops) {
  const v = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => v.addColorStop(i / (stops.length - 1), c));
  return v;
}
function ell(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
function line(g, x0, y0, x1, y1, c, w = 2) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
function rr(g, x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }

// ---- sky, light, distance -------------------------------------------------
function paintSky(g, cove, p, r) {
  g.fillStyle = grad(g, 0, HORIZON, p.sky); g.fillRect(0, 0, PANEL_W, HORIZON + 2);
  const sunX = 130 + (cove.seed % 5) * 62, sunY = p.sunY * PANEL_H, night = cove.hour === 'night';
  if (night) for (let i = 0; i < 110; i++) { const x = r() * 600, y = r() * 180; ell(g, x, y, r() * 1.3 + 0.4, r() * 1.3 + 0.4, `rgba(230,238,255,${0.35 + r() * 0.6})`); }
  const halo = g.createRadialGradient(sunX, sunY, 4, sunX, sunY, night ? 60 : 130);
  halo.addColorStop(0, night ? 'rgba(200,215,255,.55)' : 'rgba(255,214,150,.75)'); halo.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = halo; g.fillRect(sunX - 140, sunY - 140, 280, 280);
  ell(g, sunX, sunY, night ? 17 : 24, night ? 17 : 24, p.sun);
  if (night) { ell(g, sunX - 6, sunY - 4, 4, 4, 'rgba(170,182,214,.7)'); ell(g, sunX + 7, sunY + 6, 3, 3, 'rgba(170,182,214,.6)'); }
  // clouds: lit tops, shaded bellies, same drift in both panels
  for (let i = 0; i < 6; i++) {
    const cx = 50 + r() * 510, cy = 22 + r() * 88, s = 0.5 + r() * 0.55;
    const dark = cove.hour === 'storm' || cove.hour === 'night';
    for (const [dx, dy, rx, ry] of [[0, 6, 52, 13], [-34, 10, 34, 10], [36, 10, 38, 11], [-8, -2, 34, 14], [20, 0, 28, 12]])
      ell(g, cx + dx * s, cy + dy * s + 4, rx * s, ry * s, dark ? 'rgba(38,46,72,.82)' : 'rgba(120,110,150,.34)');
    for (const [dx, dy, rx, ry] of [[0, 4, 52, 13], [-34, 8, 34, 10], [36, 8, 38, 11], [-8, -4, 34, 14], [20, -2, 28, 12]])
      ell(g, cx + dx * s, cy + dy * s, rx * s, ry * s, dark ? 'rgba(84,96,128,.9)' : 'rgba(255,238,224,.92)');
  }
  return sunX;
}

function paintDistance(g, cove, p, r) {
  // two headlands closing the cove, far one hazed by the hour
  poly(g, [[0, HORIZON], [0, 158], [46, 138], [104, 146], [158, 168], [196, HORIZON]], p.hillFar);
  poly(g, [[600, HORIZON], [600, 128], [548, 112], [492, 124], [442, 152], [408, HORIZON]], p.hillFar);
  poly(g, [[0, HORIZON + 6], [0, 176], [38, 162], [86, 172], [126, 190], [148, HORIZON + 6]], p.hill);
  g.fillStyle = p.leaf;
  for (let i = 0; i < 26; i++) { const x = r() * 130, y = 158 + r() * 30; poly(g, [[x, y - 13], [x - 5, y], [x + 5, y]], p.leaf); }
}

// ---- landmarks: the thing you remember a cove by --------------------------
function cliff(g, p, x0, top) {
  poly(g, [[x0, 246], [x0 + 26, 196], [x0 + 52, top + 18], [x0 + 86, top], [600, top + 8], [600, 246]], p.rock);
  poly(g, [[x0 + 52, top + 18], [x0 + 86, top], [600, top + 8], [600, top + 26], [x0 + 92, top + 20], [x0 + 60, top + 34]], p.leaf);
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x0 + 30 + i * 8, 206 + i * 7); g.lineTo(600, 196 + i * 10); g.stroke(); }
  poly(g, [[x0 + 26, 196], [x0 + 52, top + 18], [x0 + 70, top + 26], [x0 + 48, 210]], p.rockHi);
}
function lighthouse(g, cove, p) {
  cliff(g, p, 452, 138);
  const x = 536, base = 146, dark = cove.hour === 'night' || cove.hour === 'dusk' || cove.hour === 'storm';
  if (dark) { // the beam, sweeping out over the water
    const beam = g.createLinearGradient(x, 62, 250, 150);
    beam.addColorStop(0, 'rgba(255,226,160,.55)'); beam.addColorStop(1, 'rgba(255,226,160,0)');
    poly(g, [[x - 4, 58], [238, 118], [262, 178], [x - 4, 70]], beam);
  }
  poly(g, [[x - 17, base], [x - 12, 74], [x + 12, 74], [x + 17, base]], '#f2ead8');
  g.save(); g.beginPath(); g.moveTo(x - 17, base); g.lineTo(x - 12, 74); g.lineTo(x + 12, 74); g.lineTo(x + 17, base); g.clip();
  g.fillStyle = '#c73e2c'; g.fillRect(x - 18, 88, 36, 17); g.fillRect(x - 18, 122, 36, 17);
  g.fillStyle = 'rgba(30,30,60,.20)'; g.fillRect(x + 4, 70, 14, 80); g.restore();
  rr(g, x - 5, 128, 10, 18, 5, '#2c3350'); ell(g, x, 98, 4, 6, '#2c3350');
  g.fillStyle = '#2c3350'; g.fillRect(x - 16, 68, 32, 6);
  rr(g, x - 10, 50, 20, 19, 3, dark ? '#ffd98a' : '#9fc4d8');
  g.strokeStyle = '#2c3350'; g.lineWidth = 2.4; g.strokeRect(x - 10, 50, 20, 19);
  poly(g, [[x - 14, 50], [x, 34], [x + 14, 50]], '#2c3350'); ell(g, x, 32, 3, 3, '#c73e2c');
  rr(g, x + 20, 122, 34, 24, 2, '#e8dcc4'); poly(g, [[x + 16, 122], [x + 37, 108], [x + 58, 122]], '#7a4034');
  rr(g, x + 30, 130, 9, 10, 1, dark ? '#ffd98a' : '#33405e');
}
function village(g, cove, p, r) {
  cliff(g, p, 430, 150);
  const dark = cove.hour === 'night' || cove.hour === 'dusk';
  const walls = ['#f0e2c8', '#e8b48c', '#b8cdd4', '#e6cfa8', '#d99a86', '#c4d4b8'];
  [[462, 168, 40], [506, 156, 46], [554, 166, 42], [482, 128, 36], [528, 120, 40], [568, 132, 30]].forEach(([x, y, w], i) => {
    const h = w * 0.72;
    rr(g, x, y - h, w, h, 2, walls[i % walls.length]);
    g.fillStyle = 'rgba(30,30,60,.16)'; g.fillRect(x + w * 0.68, y - h, w * 0.32, h);
    poly(g, [[x - 5, y - h], [x + w / 2, y - h - 17], [x + w + 5, y - h]], i % 2 ? '#6e3b30' : '#3c465e');
    g.fillStyle = '#54453c'; g.fillRect(x + w * 0.72, y - h - 18, 6, 12);
    rr(g, x + 6, y - h + 8, 9, 11, 1, dark ? '#ffd98a' : '#33405e');
    rr(g, x + w - 15, y - h + 8, 9, 11, 1, dark && i % 2 ? '#ffd98a' : '#33405e');
    rr(g, x + w / 2 - 5, y - 17, 10, 17, 4, ['#c73e2c', '#1f7a6d', '#3a6fd8'][i % 3]);
  });
  for (let i = 0; i < 8; i++) { const x = 448 + r() * 140, y = 150 + r() * 34; poly(g, [[x, y - 22], [x - 8, y], [x + 8, y]], p.leaf); }
}
function pier(g, cove, p) {
  cliff(g, p, 520, 158);
  const dark = cove.hour === 'night' || cove.hour === 'dusk';
  g.fillStyle = '#5a4232';
  for (let x = 392; x <= 580; x += 26) { g.fillRect(x, 226, 7, 52); g.fillRect(x + 12, 230, 6, 44); }
  poly(g, [[382, 226], [600, 214], [600, 230], [382, 240]], '#8a6a4c');
  g.strokeStyle = 'rgba(40,26,16,.55)'; g.lineWidth = 2;
  for (let x = 392; x < 600; x += 18) { g.beginPath(); g.moveTo(x, 225 - (x - 382) * 0.055); g.lineTo(x, 239 - (x - 382) * 0.055); g.stroke(); }
  line(g, 384, 206, 600, 194, '#6e543c', 4);
  for (let x = 392; x <= 596; x += 34) line(g, x, 228 - (x - 382) * 0.055, x, 205 - (x - 382) * 0.055, '#6e543c', 3.4);
  for (const x of [420, 500, 576]) { const y = 205 - (x - 382) * 0.055; line(g, x, y, x, y - 30, '#2c3350', 3.4); ell(g, x, y - 36, 7, 8, dark ? '#ffd98a' : '#cfe0e4'); if (dark) ell(g, x, y - 36, 18, 18, 'rgba(255,214,140,.28)'); }
  rr(g, 540, 168, 52, 40, 3, '#e8dcc4'); poly(g, [[534, 168], [566, 146], [598, 168]], '#c73e2c');
  rr(g, 556, 182, 20, 16, 2, dark ? '#ffd98a' : '#33405e');
}
function arch(g, cove, p) {
  cliff(g, p, 520, 150);
  g.fillStyle = p.rock; g.beginPath();
  g.moveTo(398, 252); g.quadraticCurveTo(404, 158, 466, 148); g.quadraticCurveTo(528, 158, 534, 252);
  g.lineTo(492, 252); g.quadraticCurveTo(490, 196, 466, 192); g.quadraticCurveTo(442, 196, 440, 252); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(404 + i * 6, 200 + i * 13); g.quadraticCurveTo(466, 176 + i * 13, 528 - i * 6, 200 + i * 13); g.stroke(); }
  poly(g, [[420, 162], [466, 146], [516, 160], [500, 172], [452, 164], [428, 174]], p.leaf);
  for (const x of [446, 478, 502]) poly(g, [[x, 128], [x - 8, 152], [x + 8, 152]], p.leaf);
  ell(g, 466, 254, 62, 7, 'rgba(255,255,255,.5)');
}
function windmill(g, cove, p) {
  cliff(g, p, 440, 146);
  const x = 528;
  poly(g, [[x - 24, 158], [x - 14, 84], [x + 14, 84], [x + 24, 158]], '#ece0c6');
  g.fillStyle = 'rgba(30,30,60,.16)'; poly(g, [[x + 4, 84], [x + 14, 84], [x + 24, 158], [x + 8, 158]], 'rgba(30,30,60,.16)');
  poly(g, [[x - 18, 86], [x, 64], [x + 18, 86]], '#6e3b30');
  rr(g, x - 6, 132, 12, 26, 6, '#1f7a6d'); rr(g, x - 5, 100, 10, 12, 2, '#33405e');
  g.save(); g.translate(x, 78); g.rotate(0.6);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    line(g, 0, 0, 0, -62, '#4a3828', 4);
    g.fillStyle = 'rgba(246,238,218,.94)'; g.fillRect(3, -62, 17, 46);
    g.strokeStyle = 'rgba(74,56,40,.6)'; g.lineWidth = 1.6;
    for (let y = -62; y <= -16; y += 9) { g.beginPath(); g.moveTo(3, y); g.lineTo(20, y); g.stroke(); }
  }
  g.restore(); ell(g, x, 78, 6, 6, '#2c3350');
  rr(g, 462, 140, 36, 24, 2, '#e8b48c'); poly(g, [[458, 140], [480, 126], [502, 140]], '#3c465e');
}
const LANDMARKS = { lighthouse, village, pier, arch, windmill };

// ---- water and sand: the tide itself --------------------------------------
function shoreY(x, shore) { return shore + Math.sin(x / 118) * 7 + Math.sin(x / 37) * 2.5; }
function paintSea(g, cove, p, r, shore, sunX) {
  g.fillStyle = grad(g, HORIZON, shore + 16, p.sea);
  g.beginPath(); g.moveTo(0, HORIZON); g.lineTo(600, HORIZON);
  for (let x = 600; x >= 0; x -= 12) g.lineTo(x, shoreY(x, shore));
  g.closePath(); g.fill();
  // the sun's road across the water
  for (let i = 0; i < 60; i++) {
    const t = r(), y = HORIZON + 5 + t * (shore - HORIZON - 12);
    const x = sunX + (r() - 0.5) * (26 + t * 120), w = 6 + t * 26 * r();
    g.fillStyle = cove.hour === 'night' ? 'rgba(205,220,255,.55)' : 'rgba(255,216,150,.6)';
    g.fillRect(x - w / 2, y, w, 2.2);
  }
  // swell lines, closer and brighter as they come in
  for (let row = 0; row < 7; row++) {
    const y = HORIZON + 12 + row * row * 2.1 + row * 6;
    if (y > shore - 8) break;
    g.strokeStyle = `rgba(255,255,255,${0.10 + row * 0.045})`; g.lineWidth = 1.4 + row * 0.3;
    for (let x = (row % 2) * 44 - 10; x < 600; x += 88) { g.beginPath(); g.arc(x + 30, y, 27, Math.PI * 1.12, Math.PI * 1.68); g.stroke(); }
  }
  // foam lace where the water gives up
  for (const [off, a, w] of [[-9, 0.35, 5], [-3, 0.75, 7], [3, 0.95, 6]]) {
    g.strokeStyle = p.foam; g.globalAlpha = a; g.lineWidth = w; g.beginPath();
    for (let x = 0; x <= 600; x += 10) { const y = shoreY(x, shore) + off + Math.sin(x / 15) * 2.4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.globalAlpha = 1;
  }
}
function paintSand(g, cove, p, r, shore) {
  g.fillStyle = grad(g, shore, PANEL_H, p.sand);
  g.beginPath(); g.moveTo(0, PANEL_H); g.lineTo(600, PANEL_H); g.lineTo(600, shoreY(600, shore));
  for (let x = 600; x >= 0; x -= 12) g.lineTo(x, shoreY(x, shore));
  g.closePath(); g.fill();
  // wet mirror band just below the foam
  g.fillStyle = 'rgba(90,110,140,.30)'; g.beginPath();
  for (let x = 0; x <= 600; x += 12) { const y = shoreY(x, shore) + 4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  for (let x = 600; x >= 0; x -= 12) g.lineTo(x, shoreY(x, shore) + 30);
  g.closePath(); g.fill();
  for (let i = 0; i < 420; i++) { const x = r() * 600, y = shore + 12 + r() * (PANEL_H - shore - 14); ell(g, x, y, 1.6, 1, r() > 0.5 ? 'rgba(120,90,55,.35)' : 'rgba(255,240,205,.5)'); }
  // tide pools left behind at low water, dune grass at the frame's feet
  if (shore === SHORE.low) for (const [x, y, w] of [[120, 322, 74], [330, 306, 56], [486, 326, 66]]) {
    ell(g, x, y, w, 10, 'rgba(46,92,122,.72)'); ell(g, x - 8, y - 2, w * 0.62, 5, 'rgba(190,225,235,.75)');
  }
  g.strokeStyle = p.leaf; g.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    const x = r() * 600, y = 456 + r() * 18;
    for (let b = -2; b <= 2; b++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + b * 3, y - 12, x + b * 7, y - 17 - r() * 7); g.stroke(); }
  }
  for (const [x, y, s] of [[8, 452, 1.2], [592, 446, 1.4], [30, 468, 0.9], [566, 468, 1]]) {
    poly(g, [[x - 34 * s, y + 16 * s], [x - 18 * s, y - 12 * s], [x + 8 * s, y - 18 * s], [x + 34 * s, y + 14 * s]], p.rock);
    poly(g, [[x - 18 * s, y - 12 * s], [x + 8 * s, y - 18 * s], [x + 16 * s, y - 4 * s], [x - 6 * s, y - 2 * s]], p.rockHi);
  }
}

// The lived-in details both panels share: far sails, wet rocks, ripple marks,
// seaweed, pebbles and footprints. Identical in low and high water, always.
function paintDetails(g, cove, p, r, shore) {
  for (const [x, s, c] of [[206, 0.42, '#f4ead2'], [352, 0.3, '#e8b48c']]) {
    g.save(); g.translate(x + (cove.seed % 37), HORIZON - 4); g.scale(s, s);
    line(g, 0, 10, 0, -56, '#33405e', 4);
    poly(g, [[4, -54], [4, 8], [42, 8]], c); poly(g, [[-4, -46], [-4, 8], [-32, 8]], 'rgba(240,226,200,.9)');
    poly(g, [[-36, 10], [40, 10], [26, 22], [-22, 22]], '#2c3c56'); g.restore();
  }
  for (const [x, y, s] of [[66, 238, 1], [104, 250, 0.7], [398, 262, 0.8]]) {
    ell(g, x, y + 8 * s, 34 * s, 6 * s, 'rgba(255,255,255,.55)');
    poly(g, [[x - 28 * s, y + 8 * s], [x - 14 * s, y - 14 * s], [x + 8 * s, y - 18 * s], [x + 28 * s, y + 8 * s]], p.rock);
    poly(g, [[x - 14 * s, y - 14 * s], [x + 8 * s, y - 18 * s], [x + 14 * s, y - 4 * s], [x - 4 * s, y - 2 * s]], p.rockHi);
  }
  g.strokeStyle = 'rgba(140,105,65,.35)'; g.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    const y = 384 + row * 17; if (y > 452) break;
    for (let x = (row % 2) * 40; x < 580; x += 80) { g.beginPath(); g.arc(x + 26, y, 24, Math.PI * 1.15, Math.PI * 1.65); g.stroke(); }
  }
  for (let i = 0; i < 60; i++) {
    const x = r() * 600, y = 356 + r() * 104;
    if (i % 3) ell(g, x, y, 3.4 + r() * 3, 2.2, i % 2 ? 'rgba(130,118,105,.8)' : 'rgba(246,227,206,.9)');
    else { g.strokeStyle = 'rgba(46,92,72,.75)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + 12, y - 6, x + 26, y + 2); g.quadraticCurveTo(x + 36, y + 7, x + 48, y); g.stroke(); }
  }
  g.fillStyle = 'rgba(130,98,62,.5)';
  for (let i = 0; i < 9; i++) { const x = 70 + i * 34, y = 408 + Math.sin(i * 1.4) * 12 + (i % 2) * 9;
    g.beginPath(); g.ellipse(x, y, 7, 3.4, 0.5, 0, TAU); g.fill(); }
  // driftwood, bleached and patient, low in the frame
  g.strokeStyle = '#9a8a76'; g.lineCap = 'round'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(438, 452); g.quadraticCurveTo(486, 440, 534, 448); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.moveTo(486, 444); g.quadraticCurveTo(500, 428, 518, 424); g.stroke();
  g.beginPath(); g.moveTo(462, 448); g.quadraticCurveTo(452, 434, 440, 430); g.stroke();
}

// High water does not stop at its foam line: a sheet of shallow sea keeps
// going up the beach and swallows most of the sand the low panel showed dry.
// Painted over the sand and its details, under the things themselves, so the
// flood reads at a glance while every difference stays crisp on top of it.
function paintFlood(g, p, shore) {
  const wash = g.createLinearGradient(0, shore - 8, 0, 446);
  wash.addColorStop(0, 'rgba(20,88,124,.80)');
  wash.addColorStop(0.45, 'rgba(28,110,144,.64)');
  wash.addColorStop(1, 'rgba(56,140,160,.36)');
  g.fillStyle = wash; g.beginPath();
  for (let x = 0; x <= 600; x += 10) { const y = shoreY(x, shore) - 4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  for (let x = 600; x >= 0; x -= 10) g.lineTo(x, 438 + Math.sin(x / 61) * 7 + Math.sin(x / 23) * 3);
  g.closePath(); g.fill();
  // foam fingers reaching furthest up the drowned sand
  for (const [base, a, w] of [[398, 0.5, 4.5], [420, 0.65, 5.5], [440, 0.85, 6]]) {
    g.strokeStyle = p.foam; g.globalAlpha = a; g.lineWidth = w; g.beginPath();
    for (let x = 0; x <= 600; x += 10) {
      const y = base + Math.sin(x / 71 + base) * 6 + Math.sin(x / 19) * 2.2;
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke(); g.globalAlpha = 1;
  }
  // broken foam flecks floating on the sheet
  g.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 137) % 600, y = shore + 14 + ((i * 89) % 78);
    g.beginPath(); g.ellipse(x, y, 7 + (i % 4) * 3, 1.8, 0, 0, TAU); g.fill();
  }
}

// ---- the things a tide can move -------------------------------------------
function shadow(g, w) { ell(g, 3, 16, w, 5, 'rgba(60,45,30,.30)'); }
const THINGS = {
  kite(g, c) {
    poly(g, [[0, -26], [19, 0], [0, 30], [-19, 0]], c);
    poly(g, [[0, -26], [19, 0], [0, 0]], 'rgba(255,255,255,.75)');
    poly(g, [[0, 30], [-19, 0], [0, 0]], 'rgba(20,20,50,.28)');
    line(g, 0, -26, 0, 30, 'rgba(40,30,30,.6)', 1.6); line(g, -19, 0, 19, 0, 'rgba(40,30,30,.6)', 1.6);
    g.strokeStyle = 'rgba(50,45,60,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 30);
    g.quadraticCurveTo(18, 48, 4, 66); g.quadraticCurveTo(-8, 80, 6, 94); g.stroke();
    [[10, 46], [2, 66], [0, 86]].forEach(([x, y], i) => poly(g, [[x, y], [x - 9, y - 5], [x - 8, y + 6]], i % 2 ? '#f2a51a' : c));
  },
  balloon(g, c) {
    for (let i = -2; i <= 2; i++) { g.fillStyle = i % 2 ? '#f4ead2' : c; g.beginPath(); g.ellipse(i * 8.5, -12, 10.5, 25, i * 0.16, 0, TAU); g.fill(); }
    ell(g, -9, -24, 6, 11, 'rgba(255,255,255,.5)');
    line(g, -13, 10, -8, 26, '#4a3828', 1.8); line(g, 13, 10, 8, 26, '#4a3828', 1.8);
    rr(g, -11, 26, 22, 15, 3, '#8a6a4c'); g.strokeStyle = 'rgba(40,26,16,.6)'; g.lineWidth = 1.6;
    for (let y = 30; y < 41; y += 5) { g.beginPath(); g.moveTo(-11, y); g.lineTo(11, y); g.stroke(); }
    poly(g, [[11, 24], [24, 19], [12, 32]], c);
  },
  gulls(g, c) {
    [[-30, 4, 1], [2, -8, 1.25], [34, 8, 0.85]].forEach(([x, y, s]) => {
      g.strokeStyle = '#f6f2e8'; g.lineWidth = 4.4 * s; g.lineCap = 'round';
      g.beginPath(); g.arc(x - 13 * s, y + 6 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.beginPath(); g.arc(x + 13 * s, y + 6 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      ell(g, x, y + 3 * s, 8 * s, 4.4 * s, '#ffffff'); ell(g, x + 8 * s, y, 4 * s, 3.6 * s, '#ffffff');
      poly(g, [[x + 11 * s, y], [x + 19 * s, y + 2 * s], [x + 11 * s, y + 4 * s]], '#f2a51a');
      ell(g, x + 8 * s, y - 1, 1.4, 1.4, '#22283e');
    });
    ell(g, 2, 22, 5, 3, c);
  },
  sailboat(g, c) {
    ell(g, 0, 24, 34, 4.5, 'rgba(255,255,255,.55)');
    line(g, 2, 16, 2, -52, '#4a3828', 3.4);
    poly(g, [[6, -50], [6, 12], [40, 12]], '#f8f2e2');
    poly(g, [[6, -50], [6, -8], [26, -8]], c);
    poly(g, [[-2, -44], [-2, 12], [-30, 12]], c);
    poly(g, [[2, -52], [22, -47], [2, -41]], '#e2492f');
    poly(g, [[-38, 14], [40, 14], [28, 28], [-24, 28]], '#33506e');
    g.fillStyle = '#f0e2c8'; g.fillRect(-38, 14, 78, 5);
    ell(g, 14, 22, 4, 4, '#ffd98a'); ell(g, -6, 22, 4, 4, '#ffd98a');
  },
  rowboat(g, c) {
    ell(g, 0, 18, 36, 4.5, 'rgba(255,255,255,.5)');
    poly(g, [[-40, -2], [42, -2], [30, 16], [-26, 16]], c);
    poly(g, [[-40, -2], [42, -2], [36, 5], [-34, 5]], '#f0e2c8');
    g.fillStyle = '#6e543c'; g.fillRect(-26, -8, 52, 7);
    line(g, 6, -6, 34, -30, '#8a6a4c', 3.6); ell(g, 38, -33, 9, 5, '#a8825c');
    rr(g, -22, -20, 18, 13, 2, '#8a6a4c'); ell(g, 18, 9, 4.5, 4.5, '#f4ead2');
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-30, 9); g.lineTo(34, 9); g.stroke();
  },
  buoy(g, c) {
    ell(g, 0, 20, 22, 4, 'rgba(255,255,255,.6)');
    poly(g, [[-14, 18], [-9, -8], [9, -8], [14, 18]], c);
    g.fillStyle = '#f8f2e2'; g.fillRect(-12, 2, 24, 8);
    line(g, 0, -8, 0, -30, '#2c3350', 3.2);
    poly(g, [[0, -30], [20, -25], [0, -19]], c);
    ell(g, 0, -33, 4.5, 4.5, '#ffd98a');
  },
  dolphin(g, c) {
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 16, 34, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.fillStyle = '#4a6d8f'; g.beginPath();
    g.moveTo(-38, 12); g.quadraticCurveTo(-18, -22, 14, -20); g.quadraticCurveTo(36, -17, 44, -6);
    g.quadraticCurveTo(34, -2, 26, -1); g.quadraticCurveTo(8, 8, -14, 10); g.quadraticCurveTo(-30, 12, -38, 12); g.fill();
    poly(g, [[-36, 10], [-52, -4], [-44, 12], [-54, 20]], '#3a5a7a');
    poly(g, [[-2, -20], [6, -34], [12, -19]], '#3a5a7a');
    poly(g, [[12, 4], [22, 16], [4, 12]], '#3a5a7a');
    ell(g, 8, 2, 24, 6, 'rgba(230,240,248,.85)'); ell(g, 34, -9, 2.4, 2.4, '#16203a');
    ell(g, -6, -26, 5, 3, c);
  },
  umbrella(g, c) {
    shadow(g, 40);
    line(g, 4, 18, -2, -34, '#6e543c', 3.6);
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + i * Math.PI / 6, a1 = Math.PI + (i + 1) * Math.PI / 6;
      g.fillStyle = i % 2 ? '#f8f0dc' : c; g.beginPath(); g.moveTo(-2, -34);
      g.arc(-2, -30, 46, a0, a1); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(60,40,30,.45)'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(-2, -30, 46, Math.PI, TAU); g.stroke();
    line(g, -2, -76, -2, -86, '#6e543c', 3); ell(g, -2, -88, 4, 4, c);
    poly(g, [[8, 18], [44, 12], [48, 20], [12, 24]], 'rgba(58,111,216,.85)');
  },
  bucket(g, c) {
    shadow(g, 24);
    poly(g, [[-17, -14], [17, -14], [13, 18], [-13, 18]], c);
    ell(g, 0, -14, 17, 5, '#e8cf9e');
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, -14, 17, Math.PI, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(-15, -2, 30, 6);
    line(g, 16, 14, 34, -12, '#f2a51a', 4.4); ell(g, 38, -17, 9, 12, '#f2a51a');
    poly(g, [[-34, 18], [-22, -6], [-10, 18]], '#e2c28a'); poly(g, [[-22, -6], [-22, -20], [-9, -15]], c);
  },
  starfish(g, c) {
    shadow(g, 24);
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5 + 0.3, rad = i % 2 ? 11 : 26;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad * 0.82;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath(); g.fill();
    ell(g, 0, 0, 8, 7, 'rgba(255,230,200,.75)');
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5 + 0.3; ell(g, Math.cos(a) * 16, Math.sin(a) * 13, 2.6, 2.6, 'rgba(255,240,215,.9)'); }
  },
  crate(g, c) {
    shadow(g, 30);
    rr(g, -26, -20, 52, 40, 3, '#9a7650');
    g.strokeStyle = '#5f4630'; g.lineWidth = 3.4; g.strokeRect(-26, -20, 52, 40);
    g.lineWidth = 2.2;
    for (const y of [-7, 7]) { g.beginPath(); g.moveTo(-26, y); g.lineTo(26, y); g.stroke(); }
    g.beginPath(); g.moveTo(-26, -20); g.lineTo(26, 20); g.moveTo(26, -20); g.lineTo(-26, 20); g.stroke();
    ell(g, 8, 0, 11, 11, c); ell(g, 8, 0, 6.5, 6.5, '#9a7650');
    g.strokeStyle = 'rgba(70,52,34,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(30, 14, 12, 0, TAU); g.stroke();
  },
  lantern(g, c) {
    shadow(g, 18);
    ell(g, 0, -4, 30, 30, 'rgba(255,206,120,.34)');
    g.strokeStyle = '#2c3350'; g.lineWidth = 3; g.beginPath(); g.arc(0, -30, 10, Math.PI, TAU); g.stroke();
    rr(g, -13, -30, 26, 8, 3, c);
    rr(g, -15, -22, 30, 36, 6, '#ffd98a');
    ell(g, 0, -2, 7, 12, '#fff3cf'); ell(g, 0, 2, 3.6, 7, '#f28c1a');
    g.strokeStyle = '#2c3350'; g.lineWidth = 3; g.strokeRect(-15, -22, 30, 36);
    line(g, -5, -22, -5, 14, '#2c3350', 2.2); line(g, 5, -22, 5, 14, '#2c3350', 2.2);
    rr(g, -17, 14, 34, 7, 3, c);
  },
  crab(g, c) {
    shadow(g, 28);
    g.strokeStyle = c; g.lineWidth = 4; g.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(s * 14, 2 + i * 4); g.quadraticCurveTo(s * 30, -2 + i * 7, s * 38, 8 + i * 6); g.stroke(); }
    ell(g, 0, 2, 20, 13, c); ell(g, 0, -2, 15, 8, 'rgba(255,255,255,.28)');
    ell(g, -30, -14, 13, 10, c); poly(g, [[-30, -14], [-46, -24], [-38, -8]], c);
    ell(g, 28, -10, 9, 7.5, c); poly(g, [[28, -10], [40, -18], [35, -4]], c);
    line(g, -6, -8, -8, -18, c, 3); line(g, 6, -8, 8, -18, c, 3);
    ell(g, -8, -20, 4, 4, '#1c2438'); ell(g, 8, -20, 4, 4, '#1c2438');
    ell(g, -9.4, -21.4, 1.4, 1.4, '#fff'); ell(g, 6.6, -21.4, 1.4, 1.4, '#fff');
  },
  shell(g, c) {
    shadow(g, 20);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + 0.25 + i * (Math.PI - 0.5) / 6;
      g.fillStyle = i % 2 ? '#f6e3ce' : c; g.beginPath(); g.moveTo(0, 12);
      g.arc(0, 12, 26, a, a + (Math.PI - 0.5) / 6 + 0.02); g.closePath(); g.fill();
    }
    ell(g, 0, 12, 9, 6, '#e8cdb0');
    g.strokeStyle = 'rgba(140,100,80,.55)'; g.lineWidth = 1.8;
    for (const rad of [12, 19, 26]) { g.beginPath(); g.arc(0, 12, rad, Math.PI + 0.25, TAU - 0.25); g.stroke(); }
    ell(g, 30, 10, 8, 6, '#f0d8c0'); ell(g, 30, 8, 4, 3, c);
  },
  anchor(g, c) {
    shadow(g, 26);
    g.strokeStyle = '#33405e'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 16); g.stroke();
    g.beginPath(); g.arc(0, -6, 26, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
    line(g, -17, -16, 17, -16, '#33405e', 5);
    g.lineWidth = 4; g.beginPath(); g.arc(0, -32, 8, 0, TAU); g.stroke();
    poly(g, [[-27, 2], [-38, -8], [-20, -6]], '#33405e'); poly(g, [[27, 2], [38, -8], [20, -6]], '#33405e');
    g.strokeStyle = c; g.lineWidth = 3.4; g.beginPath();
    g.moveTo(6, -34); g.quadraticCurveTo(34, -26, 30, -4); g.quadraticCurveTo(27, 12, 40, 16); g.stroke();
  },
  barrel(g, c) {
    shadow(g, 22);
    g.fillStyle = '#8a6a4c'; g.beginPath();
    g.moveTo(-16, -24); g.quadraticCurveTo(-23, 0, -16, 22); g.lineTo(16, 22);
    g.quadraticCurveTo(23, 0, 16, -24); g.closePath(); g.fill();
    ell(g, 0, -24, 16, 5, '#a8825c');
    g.strokeStyle = 'rgba(50,36,22,.6)'; g.lineWidth = 2;
    for (const x of [-10, -3, 4, 11]) { g.beginPath(); g.moveTo(x, -24); g.quadraticCurveTo(x * 1.25, 0, x, 22); g.stroke(); }
    g.fillStyle = '#2c3350'; g.fillRect(-20, -16, 40, 5); g.fillRect(-20, 12, 40, 5);
    g.fillStyle = c; g.fillRect(-21, -3, 42, 8);
    ell(g, 24, -20, 6, 6, c);
  },
  towel(g, c) {
    shadow(g, 36);
    g.save(); g.transform(1, 0, -0.32, 0.55, 0, 0);
    rr(g, -38, -20, 76, 42, 4, '#f8f0dc');
    g.fillStyle = c; for (let x = -38; x < 38; x += 19) g.fillRect(x, -20, 10, 42);
    g.restore();
    rr(g, 12, -14, 22, 15, 2, '#33506e'); rr(g, 15, -11, 16, 9, 1, '#f4ead2');
    ell(g, -30, 8, 9, 9, c); ell(g, -30, 8, 5, 5, '#f8f0dc');
  },
  signpost(g, c) {
    shadow(g, 16);
    g.fillStyle = '#6e543c'; g.fillRect(-3.4, -52, 7, 74);
    poly(g, [[-4, -52], [38, -52], [50, -43], [38, -34], [-4, -34]], c);
    poly(g, [[4, -30], [-34, -30], [-46, -22], [-34, -14], [4, -14]], '#f0e2c8');
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(4, -46, 26, 4);
    g.fillStyle = 'rgba(60,50,40,.8)'; g.fillRect(-30, -25, 22, 4);
    ell(g, 0, -58, 6, 6, '#f2a51a');
    poly(g, [[-16, 22], [-6, 8], [4, 22]], '#7d766c'); poly(g, [[6, 22], [16, 12], [24, 22]], '#8b8378');
  },
};

// One difference, in the state this panel caught it in.
function paintThing(g, d, side) {
  if (side === 'low' && d.verb === 'washed in') return;
  if (side === 'high' && d.verb === 'washed away') return;
  const moved = side === 'high' && d.verb === 'moved';
  const x = (d.x + (moved ? d.dx : 0)) * PANEL_W, y = d.y * PANEL_H;
  g.save(); g.translate(x, y); g.scale(d.scale, d.scale);
  if (side === 'high' && d.verb === 'turned over') { g.scale(-1, 1); g.rotate(0.22); }
  THINGS[d.kind](g, side === 'high' && d.verb === 'recoloured' ? d.colour2 : d.colour);
  g.restore();
}

// The satisfying part: a brass ring and a wax seal on everything found.
export function paintMarker(g, x, y, rad = 27, pulse = 0) {
  g.save();
  g.strokeStyle = 'rgba(20,26,44,.5)'; g.lineWidth = 5;
  g.beginPath(); g.arc(x, y + 2, rad + pulse, 0, TAU); g.stroke();
  g.strokeStyle = '#ffcf4d'; g.lineWidth = 3.4;
  g.beginPath(); g.arc(x, y, rad + pulse, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4;
  g.beginPath(); g.arc(x, y, rad + pulse - 3.2, 0, TAU); g.stroke();
  const sx = x + rad * 0.72, sy = y - rad * 0.72;
  ell(g, sx, sy, 9, 9, '#c73e2c'); ell(g, sx, sy, 6.5, 6.5, '#e2492f');
  g.strokeStyle = '#ffe9d2'; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(sx - 3.8, sy); g.lineTo(sx - 0.8, sy + 3.4); g.lineTo(sx + 4.2, sy - 3.8); g.stroke();
  g.restore();
}

// Paint one whole panel into any rectangle: the game, the map thumbnails and
// the screenshots all come through here, so the map never lies.
export function paintCove(g, x, y, w, h, cove, side, diffs, found = new Set()) {
  const p = PALETTES[cove.hour];
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x, y); g.scale(w / PANEL_W, h / PANEL_H);
  const sunX = paintSky(g, cove, p, rng(cove.seed + 11));
  paintDistance(g, cove, p, rng(cove.seed + 23));
  paintSea(g, cove, p, rng(cove.seed + 37), SHORE[side], sunX);
  LANDMARKS[cove.landmark](g, cove, p, rng(cove.seed + 41));
  paintSand(g, cove, p, rng(cove.seed + 53), SHORE[side]);
  paintDetails(g, cove, p, rng(cove.seed + 67), SHORE[side]);
  if (side === 'high') paintFlood(g, p, SHORE.high);
  for (const d of diffs) paintThing(g, d, side);
  // a breath of vignette so the panel reads as a painting, not a diagram
  const v = g.createRadialGradient(300, 220, 240, 300, 235, 470);
  v.addColorStop(0, 'rgba(10,16,34,0)'); v.addColorStop(1, 'rgba(10,16,34,.30)');
  g.fillStyle = v; g.fillRect(0, 0, PANEL_W, PANEL_H);
  for (const d of diffs) if (found.has(d.id)) paintMarker(g, d.x * PANEL_W, d.y * PANEL_H);
  g.restore();
}
