'use strict';
const LV = { beginner: [9, 9, 10], intermediate: [16, 16, 40], expert: [30, 16, 99] };
const KEY = 'buscaminas-v1';
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const seconds = ms => Math.round(ms / 1000);
const led = n => n < 0 ? '-' + String(Math.min(99, -n)).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0');

const T = {
  es: {
    title: 'Minimal Minesweeper', beginner: 'Principiante', intermediate: 'Intermedio', expert: 'Experto', custom: 'Personalizado…',
    dark: 'Oscuro', light: 'Claro', stats: 'Récords', langBtn: 'English', sound: 'Sonido', music: 'Música', volume: 'Volumen de la música', on: 'sí', off: 'no', face: 'Nueva partida', board: 'Tablero',
    level: 'Dificultad', theme: 'Tema',
    help: 'Clic: descubrir · Clic derecho: bandera · N o F2: nueva partida',
    start: 'Haz clic en una casilla para empezar', lost: '¡Boom! Has perdido.',
    won: (t, rec) => `¡Ganaste en ${t} s!${rec ? ' Nuevo récord.' : ''}`,
    prompt: 'Columnas, filas y minas (ej.: 20,12,40)', records: 'Récords', played: 'Jugadas', wonPct: 'Ganadas',
    best: 'Mejor', reset: 'Borrar', close: 'Cerrar', confirmReset: '¿Borrar todos los récords?'
  },
  en: {
    title: 'Minimal Minesweeper', beginner: 'Beginner', intermediate: 'Intermediate', expert: 'Expert', custom: 'Custom…',
    dark: 'Dark', light: 'Light', stats: 'Records', langBtn: 'Español', sound: 'Sound', music: 'Music', volume: 'Music volume', on: 'on', off: 'off', face: 'New game', board: 'Board',
    level: 'Difficulty', theme: 'Theme',
    help: 'Click: reveal · Right click: flag · N or F2: new game',
    start: 'Click any square to start', lost: 'Boom! You lost.',
    won: (t, rec) => `You won in ${t} s!${rec ? ' New record.' : ''}`,
    prompt: 'Columns, rows and mines (e.g. 20,12,40)', records: 'Records', played: 'Played', wonPct: 'Won',
    best: 'Best', reset: 'Reset', close: 'Close', confirmReset: 'Delete all records?'
  }
};
const tr = (k, ...a) => { const v = T[S.lang][k]; return typeof v === 'function' ? v(...a) : v; };

let S = { level: 'beginner', cfg: [20, 12, 40], theme: 'dark', stats: {}, game: null, sound: true, music: true, vol: 0.5,
           lang: (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
if (!['dark', 'light'].includes(S.theme)) S.theme = 'dark';   // también migra los antiguos Mono Dark / Mono Black
if (!T[S.lang]) S.lang = 'es';
// Conserva las banderas de partidas antiguas; elimina las marcas de interrogación.
delete S.marks;
if (Array.isArray(S.game?.mark)) S.game.mark = S.game.mark.map(v => v === 1 ? 1 : 0);
let G, last = Date.now();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

// ---------- sonido (sintetizado, sin archivos) ----------
let AC;
function ctx() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) { return null; }
}
const audio = () => S.sound ? ctx() : null;      // efectos; la música tiene su propio interruptor
function blip() {                                   // casilla segura: "tic" corto
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(520 + Math.random() * 60, t);
  o.frequency.exponentialRampToValueAtTime(300, t + 0.06);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.1);
}
function boom() {                                   // explosión: ruido filtrado + golpe grave
  const a = audio(); if (!a) return;
  const t = a.currentTime, len = Math.floor(a.sampleRate * 0.9);
  const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const n = a.createBufferSource(); n.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(90, t + 0.8);
  const g = a.createGain();
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
  n.connect(f).connect(g).connect(a.destination); n.start(t);
  const o = a.createOscillator(), og = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.45);
  og.gain.setValueAtTime(0.6, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  o.connect(og).connect(a.destination); o.start(t); o.stop(t + 0.55);
}
function victorySound() {                            // confirmación retro: barrido ascendente breve
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
  o.type = 'square';
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(1550, t + 0.48);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.085, t + 0.025);
  g.gain.setValueAtTime(0.085, t + 0.32);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
  o.connect(f).connect(g).connect(a.destination);
  o.onended = () => { o.disconnect(); f.disconnect(); g.disconnect(); };
  o.start(t); o.stop(t + 0.57);
}
function applySound() { $('#sound').textContent = `${tr('sound')}: ${S.sound ? tr('on') : tr('off')}`; }

// ---------- música de fondo: loop chill retro generado con código (o tu mp3) ----------
const MUSIC_SRC = null;            // p. ej. 'music/fondo.mp3' para usar un archivo propio
const BPM = 76, STEP = 60 / BPM / 4, BOOST = 2;
// Pieza generativa: secciones de 8 compases que cambian de acordes, melodía y capas sin cortes, así que nunca se repite igual.
const CHORD = {                    // raíz del bajo + notas del acorde (Am7, Fmaj7, Cmaj7, G6, Dm7, Em7)
  Am: { r: 45, n: [57, 60, 64, 67] }, F: { r: 41, n: [53, 57, 60, 64] }, C: { r: 48, n: [55, 60, 64, 71] },
  G: { r: 43, n: [55, 59, 62, 64] }, Dm: { r: 38, n: [53, 57, 60, 65] }, Em: { r: 40, n: [55, 59, 62, 67] } };
const PROGS = [['Am', 'F', 'C', 'G'], ['F', 'Em', 'Dm', 'C'], ['Am', 'Dm', 'G', 'C'], ['C', 'Am', 'F', 'G'], ['Dm', 'G', 'C', 'Am']];
const PENTA = [64, 67, 69, 72, 74, 76, 79, 81];            // pentatónica menor de La: suena bien sobre todos los acordes
const ARR = [                                               // qué capas suenan en cada sección (ciclo de 8)
  { kick: 0, snare: 0, hat: 1, lead: 0 }, { kick: 1, snare: 1, hat: 1, lead: 0 },
  { kick: 1, snare: 1, hat: 1, lead: 2 }, { kick: 1, snare: 1, hat: 1, lead: 2 },
  { kick: 0, snare: 0, hat: 0, lead: 1 }, { kick: 1, snare: 1, hat: 1, lead: 1 },
  { kick: 1, snare: 1, hat: 1, lead: 2 }, { kick: 0, snare: 1, hat: 1, lead: 0 }];
const ARP = [[0, 1, 2, 3, 0, 1, 2, 3], [0, 2, 1, 3, 2, 1, 0, 1], [0, 1, 2, 1, 0, 1, 2, 3]];
const MUS = { timer: null, step: 0, next: 0, out: null, el: null, noise: null, sec: null };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(a, t, m, dur, type, vol) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(MUS.out); o.start(t); o.stop(t + dur + 0.05);
}
function hit(a, t, kind) {
  if (kind === 'kick') {
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(MUS.out); o.start(t); o.stop(t + 0.2); return;
  }
  const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), hat = kind === 'hat';
  n.buffer = MUS.noise; f.type = hat ? 'highpass' : 'bandpass'; f.frequency.value = hat ? 7000 : 1800;
  g.gain.setValueAtTime(hat ? 0.06 : 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + (hat ? 0.04 : 0.12));
  n.connect(f).connect(g).connect(MUS.out); n.start(t, Math.random() * 0.5);
}
function newSection() {
  const idx = MUS.sec ? MUS.sec.idx + 1 : 0;
  let p; do { p = Math.random() * PROGS.length | 0; } while (MUS.sec && p === MUS.sec.p);
  const motif = () => {                                      // paseo aleatorio por la escala, con silencios
    const m = []; let i = 2 + (Math.random() * 3 | 0);
    for (let k = 0; k < 8; k++) {
      if (Math.random() < (k % 4 === 0 ? 0.15 : 0.45)) m.push(0);
      else { i = clamp(i + [-2, -1, -1, 0, 1, 1, 2][Math.random() * 7 | 0], 0, PENTA.length - 1); m.push(PENTA[i]); }
    }
    return m;
  };
  const mut = m => m.map(n => n && Math.random() < 0.25 ? PENTA[clamp(PENTA.indexOf(n) + (Math.random() < 0.5 ? -1 : 1), 0, PENTA.length - 1)] : n);
  const A = motif(), B = motif();
  return { idx, p, prog: PROGS[p].map(k => CHORD[k]), arr: ARR[idx % 8], arp: Math.random() * 3 | 0,
           bass: Math.random() < 0.5 ? 0 : 1, bars: [A, mut(A), B, mut(A), A, mut(A), mut(B), mut(A)] };
}
function schedule(a) {
  while (MUS.next < a.currentTime + 0.25) {
    const k = MUS.step & 15, bar = MUS.step >> 4;
    if (k === 0 && bar % 8 === 0) MUS.sec = newSection();
    const sec = MUS.sec, b = bar % 8, c = sec.prog[b % 4], ar = sec.arr, t = MUS.next + (k % 2 ? 0.025 : 0);   // swing suave
    if (k === 0) c.n.forEach(m => tone(a, t, m, STEP * 15, 'sine', 0.04));                                      // colchón
    if (sec.bass === 0 ? (k === 0 || k === 8) : (k === 0 || k === 8)) tone(a, t, c.r, STEP * 7, 'triangle', 0.3); // bajo
    if (sec.bass === 1 && (k === 6 || k === 11)) tone(a, t, c.r + (k === 6 ? 7 : 12), STEP * 3, 'triangle', 0.2);
    if (k % 2 === 0) tone(a, t, c.n[ARP[sec.arp][k >> 1]], STEP * 3, 'square', 0.045);                          // arpegio
    const L = k % 2 === 0 ? sec.bars[b][k >> 1] : 0;
    if (L && (ar.lead === 2 || (ar.lead === 1 && b % 2 === 0))) {                                              // melodía + eco
      tone(a, t, L, STEP * 3.5, 'square', 0.07); tone(a, t + STEP * 3, L, STEP * 3, 'square', 0.025);
    }
    if (ar.kick && (k === 0 || k === 8 || (sec.bass === 1 && k === 10))) hit(a, t, 'kick');
    if (ar.snare && (k === 4 || k === 12 || (b === 7 && k > 12))) hit(a, t, 'snare');                          // redoble al final
    if (ar.hat && k % 4 === 2) hit(a, t, 'hat');
    MUS.next += STEP; MUS.step++;
  }
}
function musicStart() {
  if (!S.music || document.hidden) return;
  if (MUSIC_SRC) {
    MUS.el = MUS.el || Object.assign(new Audio(MUSIC_SRC), { loop: true });
    MUS.el.volume = S.vol; MUS.el.play().catch(() => {}); return;
  }
  const a = ctx(); if (!a || MUS.timer) return;
  if (!MUS.out) {
    MUS.out = a.createGain();
    const cmp = a.createDynamicsCompressor();                 // sube el volumen sin distorsionar
    cmp.threshold.value = -20; cmp.knee.value = 24; cmp.ratio.value = 6; cmp.attack.value = 0.005; cmp.release.value = 0.2;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3600;   // sonido "lo-fi"
    MUS.out.connect(cmp); cmp.connect(f); f.connect(a.destination);
    const len = a.sampleRate; MUS.noise = a.createBuffer(1, len, a.sampleRate);
    const d = MUS.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  MUS.out.gain.value = S.vol * BOOST;
  MUS.next = a.currentTime + 0.1;
  MUS.timer = setInterval(() => schedule(a), 50);
  schedule(a);                                                // empieza ya, sin esperar al primer intervalo
}
function musicStop() {
  if (MUS.timer) { clearInterval(MUS.timer); MUS.timer = null; }
  if (MUS.el) MUS.el.pause();
  // Desconecta las notas ya programadas sin alterar la música ni los efectos.
  if (MUS.out) { MUS.out.disconnect(); MUS.out = null; }
}
function applyVol() { if (MUS.out) MUS.out.gain.value = S.vol * BOOST; if (MUS.el) MUS.el.volume = S.vol; }
function applyMusic() { $('#music').textContent = `${tr('music')}: ${S.music ? tr('on') : tr('off')}`; }
const unlock = () => { if (S.music) musicStart(); };      // los navegadores exigen un primer clic o tecla
addEventListener('pointerdown', unlock, { once: true });
addEventListener('keydown', unlock, { once: true });
document.addEventListener('visibilitychange', () => { document.hidden ? musicStop() : unlock(); });

// ---------- lógica del juego ----------
function newGame() {
  const [c, r, m] = S.level === 'custom' ? S.cfg : LV[S.level];
  G = S.game = { c, r, m, mine: null, adj: null, open: Array(c * r).fill(0), mark: Array(c * r).fill(0),
                 st: 'ready', t: 0, boom: -1, record: false };
  draw(); save();
}
function nb(i) {
  const { c, r } = G, x = i % c, y = (i / c) | 0, out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const X = x + dx, Y = y + dy;
    if ((dx || dy) && X >= 0 && X < c && Y >= 0 && Y < r) out.push(Y * c + X);
  }
  return out;
}
function place(first) {            // como el original: la primera casilla nunca es mina
  const n = G.c * G.r, pool = [...Array(n).keys()].filter(i => i !== first);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  G.mine = Array(n).fill(0);
  pool.slice(0, G.m).forEach(i => G.mine[i] = 1);
  G.adj = G.mine.map((_, i) => nb(i).reduce((a, k) => a + G.mine[k], 0));
}
function openCell(i) {             // devuelve true si era una mina
  if (G.mine[i]) return true;
  const st = [i];
  while (st.length) {
    const k = st.pop();
    if (G.open[k] || G.mark[k] === 1) continue;
    G.open[k] = 1; G.mark[k] = 0;
    if (!G.adj[k]) nb(k).forEach(j => { if (!G.open[j]) st.push(j); });
  }
  return false;
}
const over = () => G.st === 'won' || G.st === 'lost';
function reveal(i) {
  if (over() || G.open[i] || G.mark[i] === 1) return;
  if (!G.mine) { place(i); G.st = 'play'; last = Date.now(); }
  if (openCell(i)) lose(i); else afterMove();
}
function toggle(i) {
  if (over() || G.open[i]) return;
  G.mark[i] = G.mark[i] === 1 ? 0 : 1;
  draw(); save();
}
function afterMove() {
  if (G.open.reduce((a, v) => a + v, 0) === G.c * G.r - G.m) return win();
  blip(); draw(); save();
}
function record(won) {
  if (S.level === 'custom') return;
  const s = S.stats[S.level] = S.stats[S.level] || { p: 0, w: 0, best: null };
  s.p++;
  if (won) { s.w++; if (s.best === null || G.t < s.best) { s.best = G.t; G.record = true; } }
}
function lose(i) { boom(); tick(); G.st = 'lost'; G.boom = i; record(false); draw(); save(); }
function win() {
  tick(); G.st = 'won';
  G.mark = G.mine.map(v => v ? 1 : 0);
  record(true); draw(); save(); victorySound();
}

// ---------- tiempo ----------
function tick() {
  const now = Date.now();
  if (G.st === 'play' && !document.hidden) G.t += now - last;
  last = now;
  $('#timer').textContent = String(over() ? seconds(G.t) : Math.floor(G.t / 1000)).padStart(3, '0');
}
setInterval(tick, 200);
setInterval(() => { if (G.st === 'play') save(); }, 5000);
addEventListener('visibilitychange', () => { tick(); save(); });
addEventListener('beforeunload', () => { tick(); save(); });

// ---------- dibujo ----------
const FACE = { ready: ':)', play: ':)', won: 'B)', lost: 'X(' };
function cellHtml(i) {
  let cls = 'cell', txt = '';
  const lost = G.st === 'lost';
  if (G.open[i]) { cls += ' open'; if (G.adj[i]) { txt = G.adj[i]; cls += ' n' + G.adj[i]; } }
  else if (lost && G.mine[i] && G.mark[i] !== 1) { cls += ' open mine' + (i === G.boom ? ' boom' : ''); txt = '✹'; }
  else if (lost && G.mark[i] === 1 && !G.mine[i]) { cls += ' open wrong'; txt = '✕'; }
  else if (G.mark[i] === 1) { cls += ' flag'; txt = '⚑'; }
  return `<div class="${cls}" data-i="${i}" role="gridcell">${txt}</div>`;
}
function draw() {
  const b = $('#board');
  b.style.setProperty('--cols', G.c);
  b.innerHTML = G.open.map((_, i) => cellHtml(i)).join('');
  $('#mines').textContent = led(G.m - G.mark.filter(v => v === 1).length);
  $('#face').textContent = FACE[G.st];
  $('#level').value = S.level;
  $('#msg').textContent = G.st === 'ready' ? tr('start') : G.st === 'lost' ? tr('lost')
    : G.st === 'won' ? tr('won', seconds(G.t), G.record) : '';
  tick();
}
const THEME_COLOR = { dark: '#151515', light: '#e6e6e6' };
function applyTheme() {
  document.documentElement.dataset.theme = S.theme;
  $('#theme').value = S.theme;
  document.querySelector('meta[name=theme-color]').content = THEME_COLOR[S.theme];
}

// ---------- ratón y teclado ----------
const B = $('#board');
let skip = false, lp = null, leftHeld = false, pressed = null;
const cellOf = e => { const t = e.target.closest?.('.cell'); return t && B.contains(t) ? +t.dataset.i : -1; };
function clearPress() {
  pressed?.classList.remove('pressed');
  pressed = null;
}
function showPress(i) {
  const tile = i >= 0 && !over() && !G.open[i] && G.mark[i] !== 1 ? B.children[i] : null;
  if (tile === pressed) return;
  clearPress();
  if (tile) { pressed = tile; tile.classList.add('pressed'); }
}
function feedback(i, cls) {
  const tile = B.children[i]; if (!tile) return;
  tile.classList.remove('feedback-open', 'feedback-blocked');
  void tile.offsetWidth; // restart feedback even on rapid repeated clicks
  tile.classList.add(cls);
  tile.addEventListener('animationend', () => tile.classList.remove(cls), { once: true });
}
B.addEventListener('contextmenu', e => e.preventDefault());
B.addEventListener('mousedown', e => {
  const i = cellOf(e); if (i < 0) return;
  if (e.buttons === 3 || e.button === 1) {
    e.preventDefault(); skip = true; leftHeld = false; clearPress();
  } else if (e.button === 2) toggle(i);
  else if (e.button === 0 && !over()) {
    leftHeld = true; showPress(i); $('#face').textContent = ':o';
  }
});
addEventListener('mousemove', e => {
  if (leftHeld && (e.buttons & 1)) showPress(cellOf(e));
});
B.addEventListener('mouseleave', clearPress);
addEventListener('mouseup', e => {
  $('#face').textContent = FACE[G.st];
  if (skip) { if (!e.buttons) skip = false; leftHeld = false; clearPress(); return; }
  if (e.button !== 0) return;
  const wasHeld = leftHeld;
  leftHeld = false; clearPress();
  const i = cellOf(e);
  if (!wasHeld || i < 0 || over()) return;
  if (G.open[i]) feedback(i, 'feedback-open');
  else if (G.mark[i] === 1) feedback(i, 'feedback-blocked');
  else reveal(i);
});
addEventListener('blur', () => {
  leftHeld = false; skip = false; clearPress(); $('#face').textContent = FACE[G.st];
});
B.addEventListener('touchstart', e => {            // pulsación larga = bandera
  const i = cellOf(e); if (i < 0) return;
  lp = setTimeout(() => { lp = 'done'; toggle(i); navigator.vibrate && navigator.vibrate(30); }, 380);
}, { passive: true });
B.addEventListener('touchend', e => { if (lp === 'done') e.preventDefault(); else clearTimeout(lp); lp = null; });
B.addEventListener('touchmove', () => { clearTimeout(lp); lp = null; });
B.addEventListener('touchcancel', () => { clearTimeout(lp); lp = null; clearPress(); });
addEventListener('keydown', e => {
  if (e.key === 'F2' || (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !/SELECT|INPUT/.test(e.target.tagName))) newGame();
});

// ---------- controles ----------
$('#face').onclick = newGame;
$('#level').onchange = e => {
  const prev = S.level;
  if (e.target.value === 'custom') {
    const raw = prompt(tr('prompt'), S.cfg.join(','));
    const p = (raw || '').trim().split(/[\s,x]+/).map(Number);
    if (p.length !== 3 || !p.every(Number.isSafeInteger)) { e.target.value = prev; return; }
    const c = clamp(p[0], 8, 40), r = clamp(p[1], 8, 24);
    S.cfg = [c, r, clamp(p[2], 1, c * r - 1)];
  }
  S.level = e.target.value; newGame();
};
$('#theme').onchange = e => { S.theme = e.target.value; applyTheme(); save(); };
$('#statsBtn').onclick = () => {
  const rows = ['beginner', 'intermediate', 'expert'].map(k => {
    const s = S.stats[k] || { p: 0, w: 0, best: null };
    return `<tr><td>${tr(k)}</td><td>${s.p}</td><td>${s.p ? Math.round(100 * s.w / s.p) : 0}%</td><td>${s.best == null ? '—' : seconds(s.best) + ' s'}</td></tr>`;
  }).join('');
  const d = $('#stats');
  d.innerHTML = `<h2>${tr('records')}</h2><table><tr><th></th><th>${tr('played')}</th><th>${tr('wonPct')}</th><th>${tr('best')}</th></tr>${rows}</table>
    <form method="dialog"><button value="reset">${tr('reset')}</button><button value="close">${tr('close')}</button></form>`;
  d.returnValue = ''; d.showModal();
};
$('#stats').onclose = e => {
  if (e.target.returnValue === 'reset' && confirm(tr('confirmReset'))) { S.stats = {}; save(); }
};

// ---------- idioma ----------
function applyLang() {
  document.documentElement.lang = S.lang;
  document.title = tr('title');
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = tr(el.dataset.t); });
  $('#lang').textContent = tr('langBtn');
  $('#face').setAttribute('aria-label', tr('face'));
  $('#board').setAttribute('aria-label', tr('board'));
  $('#level').setAttribute('aria-label', tr('level'));
  $('#theme').setAttribute('aria-label', tr('theme'));
  $('#vol').setAttribute('aria-label', tr('volume'));
  applySound(); applyMusic();
}
$('#music').onclick = () => { S.music = !S.music; S.music ? musicStart() : musicStop(); applyMusic(); save(); };
$('#vol').oninput = e => { S.vol = e.target.value / 100; applyVol(); save(); };
$('#sound').onclick = () => { S.sound = !S.sound; applySound(); save(); blip(); };
$('#lang').onclick = () => { S.lang = S.lang === 'es' ? 'en' : 'es'; applyLang(); draw(); save(); };

// ---------- inicio ----------
applyTheme();
$('#vol').value = Math.round(S.vol * 100);
applyLang();
if (S.game && S.game.open && S.game.open.length === S.game.c * S.game.r) { G = S.game; last = Date.now(); draw(); }
else newGame();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
