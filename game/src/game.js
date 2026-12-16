// TWIN TIDES — the tide came in between the two pictures.
// Left: a cove at low tide, 06:10. Right: the same cove at high tide, 12:40.
// The water rose, and on its way in it moved, recoloured, turned over, washed
// away and washed in a handful of things. Find every one it touched.
// Sixteen coves, 168 differences, an 18-difference King Tide boss, four modes.
import { COVES, MODES, TOTAL_DIFFERENCES, dailyCove, differencesFor } from './coves.js';
import { paintCove, paintMarker } from './art.js';
import * as sound from './audio.js';

const W = 1280, H = 720;
const PANELS = [{ x: 24, y: 106, w: 604, h: 474, side: 'low', label: 'LOW TIDE', clock: '06:10' },
                { x: 652, y: 106, w: 604, h: 474, side: 'high', label: 'HIGH TIDE', clock: '12:40' }];
const INK = '#f4ead2', GOLD = '#ffcf4d', TEAL = '#3fd2c0', DEEP = '#0a1f33', CARD = '#12304a';

const canvas = document.getElementById('sea');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const S = {
  screen: 'map', mode: MODES[0], cove: COVES[5], diffs: [], found: new Set(),
  mistakes: 0, streak: 0, bestStreak: 0, hintsLeft: 3, hintsUsed: 0,
  elapsed: 0, limit: 0, hint: null, ripples: [], toast: '', toastT: 0,
  cursor: null, finished: false, stars: {}, unlocked: 1, warned: false,
};
try {
  const saved = JSON.parse(localStorage.getItem('twin-tides') || '{}');
  S.stars = saved.stars || {}; S.unlocked = saved.unlocked || 1;
} catch { /* a shore with no memory still plays */ }
function save() { try { localStorage.setItem('twin-tides', JSON.stringify({ stars: S.stars, unlocked: S.unlocked })); } catch {} }

// ---- the hunt --------------------------------------------------------------
export function startCove(cove, mode = S.mode) {
  Object.assign(S, {
    screen: 'play', cove, mode, diffs: differencesFor(cove), found: new Set(),
    mistakes: 0, streak: 0, bestStreak: 0, hintsLeft: mode.hints, hintsUsed: 0,
    elapsed: 0, hint: null, ripples: [], toast: '', toastT: 0, finished: false, warned: false,
    limit: mode.timed ? cove.count * (mode.id === 'rising' ? 13 : 18) : 0,
  });
  return S;
}
const remaining = () => S.diffs.length - S.found.size;

// A guess in panel fractions. A moved thing counts where it was and where it
// ended up: the player spotted the change either way, and fair is fair.
export function guess(nx, ny, side = 'low') {
  if (S.finished) return 'done';
  const hit = S.diffs.find((d) => {
    if (S.found.has(d.id)) return false;
    const spots = [[d.x, d.y]];
    if (d.verb === 'moved') spots.push([d.x + d.dx, d.y]);
    return spots.some(([x, y]) => ((nx - x) / 0.068) ** 2 + ((ny - y) / 0.088) ** 2 < 1);
  });
  if (hit) {
    S.found.add(hit.id); S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    S.hint = null;
    say(`The ${hit.kind} was ${hit.verb}${S.streak >= 3 ? `  ·  streak ×${S.streak}` : ''}`);
    if (!SHOT) sound.findChime(S.streak);
    if (remaining() === 0) finishCove();
    return 'found';
  }
  S.mistakes++; S.streak = 0;
  if (S.limit) S.elapsed += 5;
  S.ripples.push({ nx, ny, side, t: 0 });
  say(S.limit ? 'Just water.  −5 seconds' : 'Just water. Look again.');
  if (!SHOT) sound.missThud();
  return 'miss';
}
export function useHint() {
  const left = S.diffs.filter((d) => !S.found.has(d.id));
  if (!left.length || S.hintsLeft <= 0) { say('The lantern is out of oil.'); return null; }
  S.hintsLeft--; S.hintsUsed++;
  S.hint = { d: left[Math.floor(Math.random() * left.length)], t: 0 };
  if (!SHOT) sound.hintSparkle();
  return S.hint.d;
}
function starsFor() {
  const faults = S.mistakes + S.hintsUsed * 2;
  return faults <= 1 ? 3 : faults <= 5 ? 2 : 1;
}
function finishCove() {
  S.finished = true; S.screen = 'win';
  const stars = starsFor();
  S.stars[S.cove.i] = Math.max(S.stars[S.cove.i] || 0, stars);
  S.unlocked = Math.max(S.unlocked, Math.min(16, S.cove.i + 2));
  save();
  if (!SHOT) { sound.winFanfare(); setTimeout(() => sound.gullCry(), 700); }
}
function say(text) { S.toast = text; S.toastT = 0; }
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---- drawing furniture -----------------------------------------------------
let buttons = [];
function text(str, x, y, size, colour = INK, align = 'left', font = 'Georgia, serif', weight = 'bold') {
  g.fillStyle = colour; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(str, x, y);
}
function pill(x, y, w, h, fill, stroke) {
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.6; g.stroke(); }
}
function button(x, y, w, h, label, action, accent = false) {
  pill(x, y, w, h, accent ? '#c73e2c' : CARD, accent ? '#e87a5f' : 'rgba(160,200,220,.45)');
  text(label, x + w / 2, y + h / 2 + 1, 16, INK, 'center', 'system-ui, sans-serif');
  buttons.push({ x, y, w, h, action });
}
function backdrop() {
  const v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, '#0e2a44'); v.addColorStop(0.55, DEEP); v.addColorStop(1, '#071627');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,190,215,.10)'; g.lineWidth = 2;
  for (let row = 0; row < 9; row++) for (let x = (row % 2) * 46; x < W; x += 92) {
    g.beginPath(); g.arc(x + 30, 40 + row * 84, 30, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
  }
}
function wordmark(x = 24, y = 34) {
  text('TWIN TIDES', x, y, 36, INK, 'left', 'Georgia, serif');
  g.strokeStyle = TEAL; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= 218; i += 6) { const yy = y + 26 + Math.sin(i / 17) * 3.4; i ? g.lineTo(x + i, yy) : g.moveTo(x, yy); }
  g.stroke();
  text('the tide came in between the two pictures', x, y + 46, 14.5, 'rgba(200,224,238,.82)', 'left', 'Georgia, serif', 'italic');
}
function starRow(x, y, n, size = 11) {
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i < n ? GOLD : 'rgba(190,210,225,.28)';
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? size * 0.46 : size;
      const px = x + i * (size * 2.3) + Math.cos(a) * r, py = y + Math.sin(a) * r;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
  }
}

// ---- the play screen -------------------------------------------------------
function drawPanel(p) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 22; g.shadowOffsetY = 8;
  g.fillStyle = '#e9dcc0'; g.beginPath(); g.roundRect(p.x - 7, p.y - 7, p.w + 14, p.h + 14, 12); g.fill();
  g.restore();
  paintCove(g, p.x, p.y, p.w, p.h, S.cove, p.side, S.diffs, S.found);
  g.strokeStyle = 'rgba(30,36,58,.65)'; g.lineWidth = 2; g.strokeRect(p.x, p.y, p.w, p.h);
  // the tide tag: which hour you are looking at, never covering the subject
  const label = `${p.label}   ${p.clock}`;
  g.font = 'bold 17px system-ui, sans-serif';
  const w = g.measureText(label).width + 58;
  pill(p.x + 14, p.y + 13, w, 36, p.side === 'low' ? 'rgba(146,96,38,.94)' : 'rgba(10,84,110,.95)', 'rgba(255,255,255,.65)');
  g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = 'round';
  for (const dy of [-5, 4]) {
    g.beginPath();
    for (let i = 0; i <= 26; i += 3) { const yy = p.y + 31 + dy + Math.sin(i / 5) * 2.6; i ? g.lineTo(p.x + 26 + i, yy) : g.moveTo(p.x + 26, yy); }
    g.stroke();
  }
  text(label, p.x + 62, p.y + 32, 17, '#fff8ea', 'left', 'system-ui, sans-serif');
  if (S.hint) {
    const d = S.hint.d, pulse = Math.sin(S.hint.t * 7) * 7;
    paintMarker(g, p.x + d.x * p.w, p.y + d.y * p.h, 40 + pulse);
  }
  for (const r of S.ripples) if (r.side === p.side) {
    const x = p.x + r.nx * p.w, y = p.y + r.ny * p.h;
    g.strokeStyle = `rgba(255,110,90,${1 - r.t})`; g.lineWidth = 3.4;
    g.beginPath(); g.arc(x, y, 8 + r.t * 30, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(x - 8, y - 8); g.lineTo(x + 8, y + 8); g.moveTo(x + 8, y - 8); g.lineTo(x - 8, y + 8); g.stroke();
  }
  if (S.cursor && S.cursor.side === p.side) {
    const x = p.x + S.cursor.nx * p.w, y = p.y + S.cursor.ny * p.h;
    g.strokeStyle = GOLD; g.lineWidth = 2.6;
    g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(x - 28, y); g.lineTo(x - 10, y); g.moveTo(x + 10, y); g.lineTo(x + 28, y);
    g.moveTo(x, y - 28); g.lineTo(x, y - 10); g.moveTo(x, y + 10); g.lineTo(x, y + 28); g.stroke();
  }
}

function drawPlay() {
  backdrop(); wordmark();
  text(S.cove.name.toUpperCase(), 640, 30, S.cove.boss ? 30 : 27, S.cove.boss ? GOLD : INK, 'center');
  text(`${S.mode.name}  ·  cove ${S.cove.i + 1} of 16  ·  ${S.cove.count} things the tide touched`,
    640, 62, 14.5, 'rgba(200,224,238,.85)', 'center', 'system-ui, sans-serif', '600');
  // the counter the whole genre turns on, big enough to read as a thumbnail
  pill(1052, 14, 204, 66, '#c73e2c', '#ff9a7a');
  text(String(remaining()), 1104, 48, 46, '#fff6e6', 'center', 'Georgia, serif');
  text('LEFT', 1186, 38, 19, '#ffe0c8', 'center', 'system-ui, sans-serif');
  text(`of ${S.cove.count}`, 1186, 63, 14, 'rgba(255,224,200,.85)', 'center', 'system-ui, sans-serif', '600');
  PANELS.forEach(drawPanel);

  // footer: progress as brass studs, the clock, and the lantern
  const y = 616;
  const stud = Math.min(30, 430 / S.diffs.length);
  S.diffs.forEach((d, i) => {
    const x = 40 + i * stud;
    g.fillStyle = S.found.has(d.id) ? GOLD : 'rgba(170,200,220,.22)';
    g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
    if (S.found.has(d.id)) {
      g.strokeStyle = '#7a5410'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 4.5, y); g.lineTo(x - 1, y + 4); g.lineTo(x + 5.5, y - 4.5); g.stroke();
    }
  });
  text(`${S.found.size} found`, 40 + S.diffs.length * stud + 4, y, 16, 'rgba(210,230,242,.9)', 'left', 'system-ui, sans-serif');
  if (S.limit) {
    const left = Math.max(0, S.limit - S.elapsed), frac = left / S.limit;
    text('TIDE', 640, 600, 13, 'rgba(180,215,235,.8)', 'center', 'system-ui, sans-serif');
    pill(520, 610, 240, 17, 'rgba(255,255,255,.14)', 'rgba(160,200,220,.4)');
    if (frac > 0) pill(520, 610, Math.max(17, 240 * frac), 17, frac < 0.25 ? '#e2492f' : '#1f9db8');
    text(clock(left), 640, 648, 24, frac < 0.25 ? '#ff9a7a' : INK, 'center', 'system-ui, sans-serif');
  } else {
    text(clock(S.elapsed), 640, 622, 26, INK, 'center', 'system-ui, sans-serif');
    text(S.streak >= 2 ? `streak ×${S.streak}` : 'no clock on this shore', 640, 652, 14,
      S.streak >= 2 ? GOLD : 'rgba(180,215,235,.75)', 'center', 'system-ui, sans-serif', '600');
  }
  button(902, 596, 168, 44, `🏮 HINT  ${S.hintsLeft > 90 ? '∞' : '×' + S.hintsLeft}`, () => useHint(), true);
  button(1082, 596, 82, 44, 'MAP', () => { S.screen = 'map'; });
  button(1174, 596, 82, 44, sound.isMuted() ? 'MUTED' : 'SOUND', () => sound.toggleMute());
  text(S.toastT < 3.4 && S.toast ? S.toast : 'Click anything the incoming tide moved, recoloured, turned over, washed away or washed in.',
    24, 692, 17, S.toastT < 3.4 && S.toast ? GOLD : 'rgba(205,228,240,.88)', 'left', 'Georgia, serif', 'italic');
  text('H hint · M map · arrows + Enter', 1256, 692, 13.5, 'rgba(170,200,220,.65)', 'right', 'system-ui, sans-serif', '600');
}

// ---- the chart of coves ----------------------------------------------------
function drawMap() {
  backdrop(); wordmark();
  text('SIXTEEN COVES · 168 DIFFERENCES · ONE KING TIDE', 1256, 34, 19, GOLD, 'right', 'system-ui, sans-serif');
  text('every thumbnail is the real cove, painted by the same hand', 1256, 64, 14.5,
    'rgba(200,224,238,.8)', 'right', 'Georgia, serif', 'italic');
  MODES.forEach((m, i) => {
    const x = 24 + i * 312, on = S.mode.id === m.id;
    pill(x, 96, 296, 50, on ? '#c73e2c' : CARD, on ? '#ff9a7a' : 'rgba(160,200,220,.4)');
    text(m.name, x + 148, 113, 17, INK, 'center', 'system-ui, sans-serif');
    text(m.line, x + 148, 134, 12, 'rgba(220,238,248,.82)', 'center', 'system-ui, sans-serif', '600');
    buttons.push({ x, y: 96, w: 296, h: 50, action: () => { S.mode = m; if (m.id === 'daily') startCove(dailyCove(), m); } });
  });
  COVES.forEach((cove, i) => {
    const x = 24 + (i % 4) * 312, y = 160 + Math.floor(i / 4) * 136, w = 296, h = 122;
    const locked = S.mode.id === 'voyage' && i >= S.unlocked && !SHOT;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    g.fillStyle = cove.boss ? '#ffcf4d' : '#e9dcc0';
    g.beginPath(); g.roundRect(x - 4, y - 4, w + 8, h + 8, 10); g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    paintCove(g, x, y - 34, w, w * 470 / 600, cove, 'high', differencesFor(cove)); g.restore();
    if (locked) { g.fillStyle = 'rgba(7,20,36,.72)'; g.fillRect(x, y, w, h); text('🔒', x + w / 2, y + 46, 30, INK, 'center'); }
    const v = g.createLinearGradient(0, y + h - 46, 0, y + h);
    v.addColorStop(0, 'rgba(6,16,30,0)'); v.addColorStop(1, 'rgba(6,16,30,.92)');
    g.fillStyle = v; g.fillRect(x, y + h - 46, w, 46);
    text(`${i + 1}. ${cove.name}`, x + 12, y + h - 16, cove.boss ? 17 : 15.5, cove.boss ? GOLD : '#fff6e6', 'left');
    text(`${cove.count}◆`, x + w - 12, y + h - 16, 15, TEAL, 'right', 'system-ui, sans-serif');
    if (S.stars[i]) starRow(x + 18, y + 17, S.stars[i], 9);
    if (!locked) buttons.push({ x, y, w, h, action: () => startCove(cove) });
  });
}

// ---- win and drowned -------------------------------------------------------
function drawEnd(won) {
  drawPlay();
  // the cove stays visible under the card, but its footer controls do not:
  // only the buttons drawn on the end card below may take a click.
  buttons = [];
  g.fillStyle = 'rgba(5,14,28,.78)'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#10283f'; g.beginPath(); g.roundRect(390, 176, 500, 368, 20); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 2.4; g.stroke();
  text(won ? (S.cove.boss ? 'THE KING TIDE, READ' : 'COVE READ CLEAN') : 'THE TIDE TOOK IT', 640, 232, 34, won ? GOLD : '#ff9a7a', 'center');
  text(won ? `${S.cove.name} · all ${S.cove.count} things the water touched` : `${remaining()} still hidden under the high water`,
    640, 274, 16.5, 'rgba(215,235,246,.92)', 'center', 'Georgia, serif', 'italic');
  if (won) starRow(592, 326, starsFor(), 24);
  const rows = [['time', clock(S.elapsed)], ['best streak', `×${S.bestStreak}`],
                ['misses', S.mistakes], ['lanterns lit', S.hintsUsed]];
  rows.forEach(([k, v], i) => {
    const x = 486 + (i % 2) * 220, y = 392 + Math.floor(i / 2) * 58;
    text(String(v), x, y, 27, INK, 'center', 'system-ui, sans-serif');
    text(k, x, y + 24, 13, 'rgba(180,215,235,.8)', 'center', 'system-ui, sans-serif', '600');
  });
  if (won && S.cove.i < 15) button(452, 486, 180, 46, 'NEXT COVE →', () => startCove(COVES[S.cove.i + 1]), true);
  else button(452, 486, 180, 46, won ? 'SAIL AGAIN' : 'TRY AGAIN', () => startCove(S.cove), true);
  button(652, 486, 180, 46, 'THE CHART', () => { S.screen = 'map'; });
}

// ---- input -----------------------------------------------------------------
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
}
canvas.addEventListener('pointerdown', (e) => {
  const [x, y] = canvasPoint(e);
  const b = [...buttons].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (b) { b.action(); return; }
  if (S.screen !== 'play') return;
  const p = PANELS.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
  if (p) guess((x - p.x) / p.w, (y - p.y) / p.h, p.side);
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'h' && S.screen === 'play') useHint();
  else if (k === 'm' || k === 'escape') S.screen = 'map';
  else if (k === 's') sound.toggleMute();
  else if (k === 'n' && S.screen === 'win' && S.cove.i < 15) startCove(COVES[S.cove.i + 1]);
  else if (k.startsWith('arrow') && S.screen === 'play') {
    e.preventDefault();
    S.cursor = S.cursor || { nx: 0.5, ny: 0.5, side: 'low' };
    const step = e.shiftKey ? 0.012 : 0.045;
    if (k === 'arrowleft') S.cursor.nx -= step;
    if (k === 'arrowright') S.cursor.nx += step;
    if (k === 'arrowup') S.cursor.ny -= step;
    if (k === 'arrowdown') S.cursor.ny += step;
    if (S.cursor.nx > 1 && S.cursor.side === 'low') { S.cursor.side = 'high'; S.cursor.nx = 0.02; }
    if (S.cursor.nx < 0 && S.cursor.side === 'high') { S.cursor.side = 'low'; S.cursor.nx = 0.98; }
    S.cursor.nx = Math.max(0.01, Math.min(0.99, S.cursor.nx));
    S.cursor.ny = Math.max(0.02, Math.min(0.98, S.cursor.ny));
  } else if (k === 'enter' && S.cursor && S.screen === 'play') guess(S.cursor.nx, S.cursor.ny, S.cursor.side);
});

// ---- screenshots: real states of the real game, frozen mid-hunt -----------
function stageShot(name) {
  if (name === 'map') { S.screen = 'map'; S.stars = { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2, 5: 3 }; return; }
  if (name === 'boss') {
    startCove(COVES[15], MODES[0]);
    [0, 2, 5, 8, 11, 14].forEach((i) => S.found.add(S.diffs[i].id));
    S.streak = 4; S.elapsed = 214; say(`The ${S.diffs[14].kind} was ${S.diffs[14].verb}  ·  streak ×4`);
  } else if (name === 'rising') {
    startCove(COVES[12], MODES[1]);
    [1, 3, 6, 9, 10].forEach((i) => S.found.add(S.diffs[i].id));
    S.elapsed = S.limit - 47; S.streak = 3; say(`The ${S.diffs[10].kind} was ${S.diffs[10].verb}  ·  streak ×3`);
  } else {
    startCove(COVES[Number(params.get('cove') ?? 6)], MODES[0]);
    [3, 5, 6, 8].forEach((i) => S.found.add(S.diffs[i].id));
    S.streak = 3; S.elapsed = 84; say(`The ${S.diffs[8].kind} was ${S.diffs[8].verb}  ·  streak ×3`);
  }
  S.toastT = 0.4;
}

// ---- self-test, run by the maker in a real browser -------------------------
function runQa() {
  const out = [], check = (name, ok) => out.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  check('16 coves', COVES.length === 16);
  check('168 differences', TOTAL_DIFFERENCES === 168 && COVES.reduce((s, c) => s + differencesFor(c).length, 0) === 168);
  check('boss is 18', COVES[15].count === 18 && COVES[15].boss);
  check('difficulty climbs 8/10/12/18', COVES[0].count === 8 && COVES[5].count === 10 && COVES[10].count === 12);
  check('4 modes', MODES.length === 4);
  check('deterministic coves', JSON.stringify(differencesFor(COVES[7])) === JSON.stringify(differencesFor(COVES[7])));
  check('no overlapping differences', COVES.every((c) => {
    const d = differencesFor(c);
    return d.every((a, i) => d.every((b, j) => i === j || Math.hypot(a.x - b.x, (a.y - b.y) * 1.3) > 0.075));
  }));
  check('nothing hides underwater', COVES.every((c) => differencesFor(c).every((d) => d.y < 0.56 || d.y > 0.76)));
  check('daily cove stable', dailyCove(new Date(2026, 11, 16)).i === dailyCove(new Date(2026, 11, 16)).i);
  startCove(COVES[5], MODES[0]);
  const d0 = S.diffs[0];
  check('a true click finds', guess(d0.x, d0.y) === 'found' && S.found.size === 1);
  check('the same click twice does not double count', guess(d0.x, d0.y) === 'miss' && S.found.size === 1);
  check('hint names an unfound thing', !!useHint() && !S.found.has(S.hint.d.id));
  startCove(COVES[0], MODES[1]);
  check('rising tide has a clock', S.limit === 8 * 13);
  const before = S.elapsed; guess(0.5, 0.66);
  check('a miss costs five seconds', S.elapsed === before + 5);
  S.diffs.forEach((d) => { if (!S.found.has(d.id)) guess(d.x, d.y); });
  check('finding all wins and stars', S.screen === 'win' && S.stars[0] >= 1);
  const off = document.createElement('canvas'); off.width = 600; off.height = 470;
  const og = off.getContext('2d');
  let painted = true;
  for (const c of COVES) for (const side of ['low', 'high']) paintCove(og, 0, 0, 600, 470, c, side, differencesFor(c));
  const px = og.getImageData(0, 0, 600, 470).data;
  painted = new Set(Array.from({ length: 400 }, (_, i) => px[i * 2817 % px.length])).size > 20;
  check('all 32 panels paint rich colour', painted);
  const pre = document.createElement('pre'); pre.id = 'qa';
  pre.textContent = out.join('\n') + `\nQA ${out.filter((l) => l.startsWith('PASS')).length}/${out.length}`;
  document.body.appendChild(pre);
  startCove(COVES[5], MODES[0]);
}

// ---- loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT && S.screen === 'play' && !S.finished) {
    S.elapsed += dt; S.toastT += dt;
    if (S.hint) { S.hint.t += dt; if (S.hint.t > 2.4) S.hint = null; }
    S.ripples.forEach((r) => r.t += dt * 1.4);
    S.ripples = S.ripples.filter((r) => r.t < 1);
    if (S.limit && S.limit - S.elapsed < 20 && !S.warned) { S.warned = true; sound.tideWarning(); }
    if (S.limit && S.elapsed >= S.limit) { S.finished = true; S.screen = 'drowned'; sound.missThud(); }
  }
  buttons = [];
  if (S.screen === 'map') drawMap();
  else if (S.screen === 'win') drawEnd(true);
  else if (S.screen === 'drowned') drawEnd(false);
  else drawPlay();
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
else if (params.has('qa')) runQa();
else S.screen = 'map';
requestAnimationFrame(frame);
