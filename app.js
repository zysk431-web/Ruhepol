'use strict';
/* Ruhepol – App-Logik: Speicher, Klang, Stimme, Player, Ansichten. */

/* ================= Speicher ================= */
const KEY = 'ruhepol-v1';
const DEF = { voicePack: 'ruhe', countAll: true, takt: { in: 4, h1: 2, out: 6, h2: 0 }, voice: '', rate: 0.85, voiceVol: 1, sfxVol: 0.7, breathTone: true, ambient: 'off', ambVol: 0.35, subtitles: true, checkin: true };
let storageOk = true;
let DB = loadDB();
function loadDB() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === 'object') return { settings: { ...DEF, ...(d.settings || {}) }, sessions: Array.isArray(d.sessions) ? d.sessions : [], unlocked: d.unlocked || 1, lastBackup: d.lastBackup || 0, created: d.created || Date.now() };
  } catch (e) {}
  return { settings: { ...DEF }, sessions: [], unlocked: 1, lastBackup: 0, created: Date.now() };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); storageOk = true; } catch (e) { storageOk = false; } }
const ST = () => DB.settings;
// einmalig auf die neue natürliche Stimme umstellen (vorher Standard: Tanja)
if (!['ruhe', 'ruheb', 'ruhec'].includes(ST().voicePack)) { ST().voicePack = 'ruhe'; save(); }

/* ================= Hilfen ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function toast(msg, ms = 2600) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
const IC = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg>',
  path: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/></svg>',
  free: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
  hist: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.5-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>',
  back15: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><text x="12" y="15.6" font-size="8.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">15</text></svg>',
  fwd15: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4h-4"/><text x="12" y="15.6" font-size="8.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">15</text></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/></svg>',
  body: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M7 9.5l5 1.5 5-1.5M9 21l3-7 3 7"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-8.6-9A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.6 4c-1.6 4.6-8.6 9-8.6 9z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>',
  top: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'
};

/* ================= Klang (Web Audio, offline erzeugt) ================= */
// Hintergrund-Schichten: Klang-Schleife, Lautstärke, Filter, langsames An- und Abschwellen [Hz, Tiefe]
const AMB_LAYERS = {
  rauschen: [{ buf: 'brown', gain: 1, f: [['lowpass', 500]] }],
  meer: [{ buf: 'brown', gain: .6, f: [['lowpass', 700]], lfo: [.09, .55] }],
  regen: [{ buf: 'rain', gain: .9, f: [['lowpass', 7000]] }, { buf: 'brown', gain: .35, f: [['lowpass', 260]] }],
  bach: [{ buf: 'brook', gain: .9, f: [['highpass', 180]] }, { buf: 'brown', gain: .3, f: [['lowpass', 350]] }],
  wald: [{ buf: 'brown', gain: .45, f: [['highpass', 150], ['lowpass', 1100]], lfo: [.045, .2] }]
};
// Ein Vogelruf als Liste von Tönen [Start, Frequenz von, bis, Dauer, Stärke]; vier Ruftypen, zufällig gemischt
function birdCall() {
  const rnd = (a, b) => a + Math.random() * (b - a), far = Math.random() < .45, sp = rnd(.9, 1.12), notes = [];
  let t = 0; const note = (f1, f2, d, a) => notes.push([t, f1 * sp, f2 * sp, d, a]);
  const kind = Math.floor(Math.random() * 4);
  if (kind === 0) { const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { note(rnd(7000, 8000), rnd(3800, 4400), .06, .8); t += rnd(.1, .15); } }
  else if (kind === 1) { const n = 8 + Math.floor(Math.random() * 7); for (let i = 0; i < n; i++) { note(i % 2 ? 5200 : 4300, i % 2 ? 4600 : 4900, .035, .55); t += .05; } }
  else if (kind === 2) { const n = 3 + Math.floor(Math.random() * 4); let f = rnd(1900, 2600); for (let i = 0; i < n; i++) { const f2 = clamp(f * rnd(.75, 1.35), 1600, 3400); note(f, f2, rnd(.12, .24), .9); f = f2; t += rnd(.17, .3); } }
  else { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { note(5300, 5100, .08, .8); t += .11; note(3900, 3700, .12, .8); t += .2; } }
  return { gain: far ? rnd(.03, .06) : rnd(.07, .13), pan: rnd(-.85, .85), notes, len: t + .3 };
}
const Snd = {
  ctx: null, sfx: null, amb: null, ambNodes: [],
  init() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    // iPhone: Nach Sperre, App-Wechsel oder Unterbrechung ist der alte Ton oft „tot“ (meldet „läuft“, bleibt aber stumm).
    // Dann beim nächsten Tippen einen ganz frischen Ton starten – das klappt nur während eines Tippens.
    const st = this.ctx && this.ctx.state;
    if (this.ctx && (this.stale || st === 'interrupted' || st === 'closed')) this.fresh();
    if (!this.ctx) this.build();
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    // iPhone: ein stiller Mini-Ton während des Tippens gibt den Ton zuverlässig frei
    try { const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start(0); } catch (e) {}
    this.sfx.gain.value = ST().sfxVol;
    this.voice.gain.value = ST().voiceVol;
  },
  build() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); this.stale = false;
    this.sfx = c.createGain(); this.sfx.connect(c.destination);
    this.amb = c.createGain(); this.amb.gain.value = 0; this.amb.connect(c.destination);
    this.voice = c.createGain(); this.voice.connect(c.destination);
    this.voiceIn = c.createGain(); this.voiceIn.connect(this.voice); // Stimme pur, ohne Hall und Filter
    c.onstatechange = () => { if (c === this.ctx && c.state !== 'running') this.stale = true; };
  },
  fresh() {
    const amb = this.ambType || (PL && PL.begun && ST().ambient !== 'off' ? ST().ambient : null);
    this.stopAmbient(0);
    try { this.ctx.close(); } catch (e) {}
    this.ctx = null; this.bufs = {}; this.birdVerb = null; Pack.cache.clear();
    this.build();
    // Hintergrund im neuen Ton wieder anlegen (stumm; „Weiter“ blendet ihn ein)
    if (amb && this.ctx && PL && PL.begun) { this.startAmbient(amb, .01); this.ambFade(0, .01); }
  },
  impulse(sec, c = this.ctx) { // weicher, dunkler Raumhall
    const len = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let lp = 0; const pre = Math.floor(c.sampleRate * .025);
      for (let i = pre; i < len; i++) { lp = lp * .82 + (Math.random() * 2 - 1) * .18; d[i] = lp * Math.pow(1 - i / len, 3.2); }
    }
    return buf;
  },
  bell(vol = 1) { if (this.ctx) this.bellAt(this.ctx, this.sfx, this.ctx.currentTime, vol); },
  bellAt(c, dest, t, vol = 1) {
    const f0 = 196;
    const parts = [[1, 1, 9], [1.004, .5, 8], [2.76, .45, 6], [2.765, .25, 5], [5.18, .18, 3.5], [8.1, .08, 2.2]];
    const out = c.createGain(); out.gain.value = .22 * vol; out.connect(dest);
    parts.forEach(([r, a, d]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f0 * r;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .1);
    });
  },
  breath(kind, dur) {
    // Nur ein kurzes, leises „Pling“ beim Phasenwechsel – kein Dauerton mehr
    if (!this.ctx || (!ST().breathTone && kind !== 'in2')) return; // Nachatmen-Pling ersetzt die Ansage, klingt daher immer
    this.plingAt(this.ctx, this.sfx, this.ctx.currentTime, kind);
  },
  plingAt(c, dest, t, kind) {
    const f = { in: 523, in2: 587, hold: 440, out: 349 }[kind] || 440;
    const out = c.createGain(); out.gain.value = .07; out.connect(dest);
    [[1, 1, 1.6], [2.0, .25, .7], [3.0, .08, .4]].forEach(([r, a, d]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f * r;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
    });
  },
  /* ---------- Hintergrundklänge (alle hier im Gerät erzeugt, keine Dateien) ---------- */
  bufs: {}, birdT: 0, ambType: null,
  gen(kind, c = this.ctx) { // Klang-Schleifen einmal berechnen und merken (je Abtastrate)
    const key = kind + '@' + c.sampleRate;
    if (this.bufs[key]) return this.bufs[key];
    const sr = c.sampleRate, sec = kind === 'brown' ? 8 : 12, len = Math.floor(sr * sec);
    const buf = c.createBuffer(2, len, sr), L = buf.getChannelData(0), R = buf.getChannelData(1);
    const rnd = (a, b) => a + Math.random() * (b - a);
    // Ereignis (Tropfen, Blubbern) einfügen – über das Ende hinaus wird vorn weitergeschrieben, so loopt es nahtlos
    const ping = (t0, f0, f1, dec, amp, pan) => {
      const n = Math.floor(dec * 6 * sr), s0 = Math.floor(t0 * sr), gl = amp * (1 - pan) / 1, gr = amp * (1 + pan) / 1;
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, f = f0 + (f1 - f0) * Math.min(1, t / (dec * 3)), e = Math.exp(-t / dec) * Math.min(1, i / 40);
        ph += 2 * Math.PI * f / sr; const v = Math.sin(ph) * e, k = (s0 + i) % len;
        L[k] += v * gl; R[k] += v * gr;
      }
    };
    if (kind === 'brown') {
      for (const d of [L, R]) { let x = 0; for (let i = 0; i < len; i++) { x = (x + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = x * 3.2; } }
    } else if (kind === 'rain') {
      for (const d of [L, R]) { let a = 0, b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; a = a * .9 + w * .1; b = b * .995 + w * .005; d[i] = (a - b) * .16; } }
      for (let i = 0; i < sec * 55; i++) ping(rnd(0, sec), rnd(2200, 6000), rnd(1800, 5000), rnd(.002, .006), rnd(.02, .12), rnd(-.9, .9));
      for (let i = 0; i < sec * 4; i++) ping(rnd(0, sec), rnd(700, 1300), rnd(900, 1700), rnd(.008, .02), rnd(.04, .1), rnd(-.8, .8));
    } else if (kind === 'brook') {
      for (const d of [L, R]) { let a = 0; for (let i = 0; i < len; i++) { a = a * .96 + (Math.random() * 2 - 1) * .04; d[i] = a * .25; } }
      for (let i = 0; i < sec * 70; i++) { const f = 300 * Math.pow(5, Math.random()); ping(rnd(0, sec), f, f * rnd(1.3, 1.9), rnd(.006, .02), rnd(.03, .16) * (500 / f) ** .4, rnd(-.7, .7)); }
    }
    if (kind === 'brown' || kind === 'rain' || kind === 'brook') { // Spitzen begrenzen, Rauschnaht weich überblenden
      let pk = 0; for (const d of [L, R]) for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i]));
      const g = kind === 'brown' ? (pk > .9 ? .9 / pk : 1) : .9 / pk, x = Math.floor(sr * .05);
      for (const d of [L, R]) { for (let i = 0; i < len; i++) d[i] *= g; if (kind === 'brown') for (let i = 0; i < x; i++) { const k = i / x; d[len - 1 - i] = d[len - 1 - i] * k + d[i] * (1 - k); } }
    }
    return (this.bufs[key] = buf);
  },
  startAmbient(type = ST().ambient, fade = 4) {
    this.stopAmbient(0);
    if (!this.ctx || !type || type === 'off') return;
    const c = this.ctx, out = c.createGain(); out.connect(this.amb);
    const nodes = []; this.ambNodes = nodes; this.ambType = type;
    const bq = (t, f) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; return b; };
    const loop = (buf, gain, ...filters) => {
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
      let n = s; filters.forEach(f => { n.connect(f); n = f; });
      const g = c.createGain(); g.gain.value = gain; n.connect(g); g.connect(out);
      s.start(0, Math.random() * buf.duration); nodes.push(s); return g;
    };
    const lfo = (param, hz, depth) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); nodes.push(o); };
    for (const L of AMB_LAYERS[type] || []) { const g = loop(this.gen(L.buf), L.gain, ...L.f.map(([ft, fq]) => bq(ft, fq))); if (L.lfo) lfo(g.gain, ...L.lfo); }
    if (type === 'wald') {
      // Vögel in verschiedenen Entfernungen
      if (!this.birdVerb) { this.birdVerb = c.createConvolver(); this.birdVerb.buffer = this.impulse(2.2); }
      const wet = c.createGain(); wet.gain.value = .5; this.birdVerb.connect(wet); wet.connect(out);
      this.birdOut = out; this.birdWet = wet;
      const next = () => { if (this.ambType !== 'wald') return; if (!PL || PL.playing) this.bird(); this.birdT = setTimeout(next, 1200 + Math.random() * 5000); };
      this.birdT = setTimeout(next, 1500);
    }
    const t = c.currentTime; this.amb.gain.cancelScheduledValues(t); this.amb.gain.setValueAtTime(0.0001, t); this.amb.gain.linearRampToValueAtTime(ST().ambVol, t + fade);
  },
  bird() { // ein kurzer Vogelruf (live)
    const c = this.ctx; if (!c || !this.birdOut) return;
    const call = birdCall(), end = this.birdAt(c, call, c.currentTime + .05, this.birdOut, this.birdVerb);
    setTimeout(() => { try { end(); } catch (e) {} }, (call.len + 3) * 1000);
  },
  birdAt(c, call, T, out, verb) { // Ruf im Kontext c zur Zeit T abspielen; gibt Aufräum-Funktion zurück
    const g = c.createGain(); g.gain.value = call.gain;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    if (p) { p.pan.value = call.pan; g.connect(p); p.connect(out); p.connect(verb); } else { g.connect(out); g.connect(verb); }
    for (const [dt, f1, f2, d, a] of call.notes) {
      const t = T + dt, o = c.createOscillator(), e = c.createGain();
      o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(a, t + Math.min(.012, d / 3)); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(e); e.connect(g); o.start(t); o.stop(t + d + .02);
    }
    return () => { g.disconnect(); p && p.disconnect(); };
  },
  ambFade(to, sec = .6) { // Hintergrund leise/laut blenden (Pause/Weiter)
    if (!this.ctx || !this.ambType) return;
    const t = this.ctx.currentTime; this.amb.gain.cancelScheduledValues(t); this.amb.gain.setValueAtTime(this.amb.gain.value, t); this.amb.gain.linearRampToValueAtTime(to, t + sec);
  },
  stopAmbient(fade = 3) {
    if (!this.ctx) return;
    clearTimeout(this.birdT); this.ambType = null;
    if (this.birdWet) { try { this.birdVerb.disconnect(this.birdWet); } catch (e) {} this.birdWet = this.birdOut = null; }
    const nodes = this.ambNodes; this.ambNodes = [];
    const t = this.ctx.currentTime;
    this.amb.gain.cancelScheduledValues(t); this.amb.gain.setValueAtTime(this.amb.gain.value, t); this.amb.gain.linearRampToValueAtTime(0, t + fade + .01);
    setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch (e) {} }), fade * 1000 + 100);
  }
};

/* ================= Stimme (Sprachausgabe des Geräts) ================= */
const Speech = {
  ok: 'speechSynthesis' in window,
  voices: [], cur: null,
  load() { if (this.ok) this.voices = speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)); },
  pick() {
    if (!this.voices.length) this.load();
    const vs = this.voices; if (!vs.length) return null;
    const want = ST().voice; let v = want && vs.find(x => x.name === want);
    if (v) return v;
    const pref = [/premium/i, /erweitert|enhanced/i, /anna/i, /helena/i, /petra/i, /google/i, /katja|hedda|stefan/i];
    for (const re of pref) { v = vs.find(x => re.test(x.name) && /de-DE/i.test(x.lang)) || vs.find(x => re.test(x.name)); if (v) return v; }
    return vs.find(x => /de-DE/i.test(x.lang)) || vs[0];
  },
  unlock() { if (!this.ok) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} },
  est(text) { return text.length / (14 * ST().rate) + .3; },
  speak(text, vol) {
    return new Promise(res => {
      if (!this.ok) { setTimeout(() => res('done'), this.est(text) * 1000); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE'; const v = this.pick(); if (v) u.voice = v;
      u.rate = ST().rate; u.pitch = 1; u.volume = vol ?? ST().voiceVol;
      let done = false;
      const fin = r => { if (done) return; done = true; clearTimeout(to); if (this.cur === u) this.cur = null; res(r); };
      u.onend = () => fin('done');
      u.onerror = () => fin('done');
      const to = setTimeout(() => fin('done'), this.est(text) * 2200 + 4000);
      this.cur = u;
      speechSynthesis.speak(u);
    });
  },
  cancel() { if (this.ok) speechSynthesis.cancel(); }
};
if (Speech.ok) { Speech.load(); speechSynthesis.onvoiceschanged = () => { Speech.load(); if (view === 'settings') render(); }; }

/* ================= Aufgenommene Stimme (Neural, offline) ================= */
const VOICE_PACKS = { ruhe: 'Stimme A', ruheb: 'Stimme B', ruhec: 'Stimme C' };
const AMBIENTS = { off: 'Aus', wald: 'Wald mit Vögeln', regen: 'Sanfter Regen', bach: 'Plätschernder Bach', meer: 'Meereswellen', rauschen: 'Sanftes Rauschen' };
const Pack = {
  id: null, idx: null, buf: null, loading: null, loadingId: null, cache: new Map(), failed: false,
  wanted() { return ST().voicePack in VOICE_PACKS ? ST().voicePack : null; },
  ready() { return !!(this.buf && this.id === this.wanted()); },
  load() {
    const id = this.wanted();
    if (!id) return Promise.resolve(false);
    if (this.ready()) return Promise.resolve(true);
    if (this.loading && this.loadingId === id) return this.loading;
    this.loadingId = id; this.failed = false;
    this.loading = (async () => {
      try {
        const get = (u, t) => fetch(u).then(r => { if (!r.ok) throw 0; return r[t](); });
        const j = await get(`voice-${id}.json`, 'json');
        // Aufnahmen liegen in mehreren Stücken (GitHub nimmt keine großen Dateien an) → zusammensetzen
        const parts = await Promise.all([...Array(j._parts || 1)].map((_, k) => get(j._parts ? `voice-${id}-${k + 1}.bin` : `voice-${id}.bin`, 'arrayBuffer')));
        const b = new Uint8Array(parts.reduce((a, p) => a + p.byteLength, 0)).buffer;
        parts.reduce((o, p) => { new Uint8Array(b, o, p.byteLength).set(new Uint8Array(p)); return o + p.byteLength; }, 0);
        if (this.loadingId !== id) return false;
        this.id = id; this.idx = j; this.buf = b; this.cache.clear();
        if (view === 'settings') render();
        return true;
      } catch (e) { this.failed = true; if (view === 'settings') render(); return false; }
      finally { if (this.loadingId === id) this.loading = null; }
    })();
    return this.loading;
  },
  has(s) { return !!(this.ready() && this.idx[s]); },
  dur(s) { const e = this.idx[s]; return e[2] || e[1] * 8 / 48000; }, // exakte Dauer aus dem Paket, sonst 48 kbit/s CBR
  decode(s) {
    if (this.cache.has(s)) return this.cache.get(s);
    const [o, l] = this.idx[s];
    const ab = this.buf.slice(o, o + l);
    const p = new Promise((res, rej) => Snd.ctx.decodeAudioData(ab, res, rej)).catch(() => null);
    this.cache.set(s, p);
    return p;
  },
  forget(keep) { for (const k of this.cache.keys()) if (!keep.has(k)) this.cache.delete(k); }
};

/* ================= Wach halten ================= */
const Wake = {
  lock: null,
  async on() { try { if ('wakeLock' in navigator) { this.lock = await navigator.wakeLock.request('screen'); return true; } } catch (e) {} return false; },
  off() { try { this.lock && this.lock.release(); } catch (e) {} this.lock = null; }
};

/* ================= Zeitleiste ================= */
const CUE = { in: 'Einatmen', in2: 'Nachatmen', hold: 'Halten', out: 'Ausatmen' };
const GAP = 0.9, SAY_END = 0.4, BELL_LEN = 4.5;
const NUMS = ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
let PL = null; // laufende Sitzung

function sentences(t) { return (t.match(/[^.!?]+[.!?]*/g) || [t]).map(s => s.trim()).filter(Boolean); }
const weightOf = st => (st.t === 'flex' || (st.t === 'breath' && st.w)) ? st.w : 0;
/* Stille am Anfang eines Clips messen (für Zählwörter, damit die Zahl genau auf der Sekunde liegt) */
const lead = buf => {
  if (buf._lead != null) return buf._lead;
  const d = buf.getChannelData(0), lim = Math.min(d.length, buf.sampleRate * .6);
  let i = 0; while (i < lim && Math.abs(d[i]) < .02) i++;
  return (buf._lead = i >= lim ? 0 : Math.max(0, i / buf.sampleRate - .04));
};
/* Ende des Gesprochenen in einem Clip (ohne Stille danach) */
const speechEnd = buf => {
  if (buf._end != null) return buf._end;
  const d = buf.getChannelData(0); let i = d.length - 1; while (i > 0 && Math.abs(d[i]) < .02) i--;
  return (buf._end = i / buf.sampleRate + .03);
};
const sentDur = s => Pack.has(s) ? Pack.dur(s) : Speech.est(s);

function buildTimeline(steps, target) {
  let fixed = 0, W = 0;
  for (const st of steps) {
    if (st.t === 'say') sentences(st.text).forEach(s => fixed += sentDur(s) + GAP), fixed += SAY_END;
    else if (st.t === 'pause') fixed += st.sec;
    else if (st.t === 'bell') fixed += BELL_LEN;
    else if (st.t === 'flex') W += st.w;
    else if (st.t === 'breath') { if (st.w) W += st.w; else fixed += st.cycles ? st.cycles * cycleLen(st.pat) : st.sec; }
  }
  const unit = W && target ? Math.max(0, (target - fixed) / W) : 0;
  const items = []; let t = 0, label = '', text = '', level = .62, skipAt = 0;
  const push = (type, dur, x = {}) => { items.push({ type, start: t, dur, label, text, ...x }); t += dur; };
  for (const st of steps) {
    if (st.t === 'phase') label = st.label;
    else if (st.t === 'go') skipAt = t;
    else if (st.t === 'say') { for (const s of sentences(st.text)) { text = s; push('say', sentDur(s)); push('gap', GAP); } push('gap', SAY_END); }
    else if (st.t === 'pause') push('gap', st.sec);
    else if (st.t === 'bell') { text = ''; push('bell', BELL_LEN); }
    else if (st.t === 'flex') { text = ''; push('gap', Math.max(2.5, st.w * unit)); }
    else if (st.t === 'breath') {
      text = '';
      const cyc = cycleLen(st.pat), ph = st.pat.phases;
      const n = st.cycles || (st.sec ? Math.round(st.sec / cyc) : Math.max(3, Math.round(st.w * unit / cyc)));
      for (let c = 0; c < n; c++) ph.forEach(([kind, d], k) => {
        const next = ph[(k + 1) % ph.length][0];
        const to = kind === 'in' ? (next === 'in2' ? .86 : 1) : kind === 'in2' ? 1 : kind === 'out' ? .5 : level;
        const all = ST().countAll; // Augen zu: jede Phase ansagen und Sekunden mitzählen (Nachatmen nie ansagen, nur Pling)
        push('br', d, { kind, from: level, to, cue: kind === 'in2' ? null : all || c < st.cues ? CUE[kind] : null, count: (all || c < (st.counts || 0)) && kind !== 'in2' && d >= 2 });
        level = to;
      });
      level = .62;
    }
  }
  // Überspringen nur anbieten, wenn es sich lohnt und nicht die halbe Übung wegfällt
  return { items, total: t, skipAt: skipAt >= 12 && skipAt < t * .5 ? skipAt : 0 };
}

/* ================= Übung als Audiodatei (läuft auch bei gesperrtem Bildschirm) =================
   Die ganze Übung – Stimme, Mitzählen, Klangschale, Atemklang, Hintergrund – wird vor dem Start
   Stück für Stück (je 20 s) im Gerät zusammengemischt und als eine WAV-Datei abgespielt.
   Eine normale Audiodatei spielt das iPhone wie Musik weiter, auch wenn der Bildschirm aus ist. */
const Render = {
  SR: 22050, CH: 20, PRE: 3, // Abtastrate, Stückgröße, Vorlauf (damit Filter/Hall nahtlos weiterklingen)
  O: window.OfflineAudioContext || window.webkitOfflineAudioContext,
  ok() { return !!(this.O && window.Blob && window.URL && Pack.ready()); },
  ctx(n) { return new this.O(1, Math.max(1, n), this.SR); },
  run(c) { return new Promise((res, rej) => { c.oncomplete = e => res(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(res, rej); }); },
  decode(c, ab) { return new Promise((res, rej) => c.decodeAudioData(ab, res, rej)).catch(() => null); },
  async sfx(dur, fn) { const c = this.ctx(Math.ceil(dur * this.SR)); fn(c); return this.run(c); },
  wavHeader(n) {
    const h = new DataView(new ArrayBuffer(44)), w = (o, s) => [...s].forEach((ch, i) => h.setUint8(o + i, ch.charCodeAt(0)));
    w(0, 'RIFF'); h.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
    h.setUint32(24, this.SR, true); h.setUint32(28, this.SR * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, n * 2, true);
    return h.buffer;
  },
  async bed(amb) { // Hintergrund-Schleife: Länge passt genau zum An- und Abschwellen (Meer, Wind)
    const SR = this.SR, L = 400 / 3, X = 2, PRE = 3, span = PRE + L + X, c = this.ctx(Math.ceil(span * SR) + 2);
    const curve = (fn, n = Math.ceil(span * 20) + 1) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(span * i / (n - 1) - PRE); return a; };
    const out = c.createGain(); out.connect(c.destination);
    for (const Ly of AMB_LAYERS[amb]) {
      const src = c.createBufferSource(); src.buffer = Snd.gen(Ly.buf, c); src.loop = true;
      let n = src; for (const [ft, fq] of Ly.f) { const f = c.createBiquadFilter(); f.type = ft; f.frequency.value = fq; n.connect(f); n = f; }
      const g = c.createGain(); n.connect(g); g.connect(out);
      if (Ly.lfo) g.gain.setValueCurveAtTime(curve(t => Ly.gain + Ly.lfo[1] * Math.sin(2 * Math.PI * Ly.lfo[0] * t)), 0, span); else g.gain.value = Ly.gain;
      src.start(0);
    }
    if (amb === 'wald') {
      const verb = c.createConvolver(); verb.buffer = Snd.impulse(2.2, c); const wet = c.createGain(); wet.gain.value = .5; verb.connect(wet); wet.connect(out);
      for (let t = 1; t < L; t += 1.2 + Math.random() * 5) Snd.birdAt(c, birdCall(), PRE + t, out, verb);
    }
    const d = (await this.run(c)).getChannelData(0), n = Math.round(L * SR), x = Math.round(X * SR), p0 = Math.round(PRE * SR);
    const buf = c.createBuffer(1, n, SR), o = buf.getChannelData(0);
    for (let i = 0; i < n; i++) o[i] = d[p0 + i];
    for (let i = 0; i < x; i++) { const k = i / x; o[i] = d[p0 + i] * k + d[p0 + n + i] * (1 - k); } // Naht überblenden
    return buf;
  },
  async session(s, progress) {
    const st = ST(), SR = this.SR, items = s.items;
    const tail = s.sleep ? 25 : 6, len = s.total + tail, N = Math.round(len * SR);
    // 1) Sprachschnipsel dieser Übung entpacken
    const texts = new Set();
    for (const it of items) {
      if (it.type === 'say') texts.add(it.text);
      if (it.type === 'br') { if (it.cue) texts.add(it.cue); if (it.count) NUMS.forEach(x => texts.add(x)); }
    }
    const dc = this.ctx(1), clips = new Map();
    for (const tx of texts) if (Pack.has(tx)) { const [o, l] = Pack.idx[tx]; const b = await this.decode(dc, Pack.buf.slice(o, o + l)); if (b) clips.set(tx, b); }
    progress(.05);
    // 2) Klangschale und Atemklang einmal vorberechnen
    const bell = await this.sfx(9.5, c => Snd.bellAt(c, c.destination, 0));
    const pl = {}; for (const k of ['in', 'in2', 'hold', 'out']) pl[k] = await this.sfx(1.8, c => Snd.plingAt(c, c.destination, 0, k));
    // 3) Alle Ereignisse mit Zeitpunkt sammeln
    let voiceEnd = 0;
    const ev = [], add = (t, buf, off, gain) => buf && ev.push({ t, buf, off, gain, end: t + buf.duration - off });
    for (const it of items) {
      if (it.type === 'say') add(it.start, clips.get(it.text), 0, st.voiceVol);
      else if (it.type === 'bell') add(it.start, bell, 0, st.sfxVol);
      else if (it.type === 'br') {
        if (st.breathTone || it.kind === 'in2') add(it.start, pl[it.kind], 0, st.sfxVol);
        const cb = it.cue && clips.get(it.cue);
        if (cb) { const t = Math.max(it.start, voiceEnd + .05); add(t, cb, lead(cb), st.voiceVol); voiceEnd = t + speechEnd(cb) - lead(cb); } // nie zwei Ansagen übereinander
        if (it.count) for (let k = 1; k < it.dur - .001 && k < NUMS.length; k++) { const nb = clips.get(NUMS[k]); if (nb) { add(it.start + k, nb, lead(nb), st.voiceVol); voiceEnd = it.start + k + speechEnd(nb) - lead(nb); } }
      }
    }
    // 4) Hintergrund: einmal gut 2 Minuten berechnen, dann nahtlos wiederholen (spart viel Rechenzeit)
    const amb = st.ambient !== 'off' && AMB_LAYERS[st.ambient] ? st.ambient : null;
    if (amb && (!this.bedBuf || this.bedType !== amb)) { this.bedBuf = await this.bed(amb); this.bedType = amb; } // gemerkt für die nächste Übung
    const bed = amb ? this.bedBuf : null;
    const envAt = t => st.ambVol * Math.min(1, t / 4) * (t > s.total ? Math.max(0, 1 - (t - s.total) / tail) : 1);
    const curve = (fn, t0, dur) => { const n = Math.max(2, Math.ceil(dur * 20) + 1), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(t0 + dur * i / (n - 1)); return a; };
    // 5) Stück für Stück mischen und als 16-Bit-Daten sammeln
    const parts = [this.wavHeader(N)];
    for (let t0 = 0, done = 0; done < N; t0 += this.CH) {
      const cs = Math.max(0, t0 - this.PRE), pre = t0 - cs;
      const cnt = Math.min(N, Math.round((t0 + this.CH) * SR)) - done;
      const span = pre + cnt / SR, c = this.ctx(Math.ceil(span * SR) + 2);
      for (const e of ev) {
        if (e.t >= cs + span || e.end <= cs) continue;
        const src = c.createBufferSource(), g = c.createGain(); src.buffer = e.buf; g.gain.value = e.gain;
        src.connect(g); g.connect(c.destination); src.start(Math.max(0, e.t - cs), e.off + Math.max(0, cs - e.t));
      }
      if (bed) {
        const src = c.createBufferSource(), g = c.createGain(); src.buffer = bed; src.loop = true;
        src.connect(g); g.connect(c.destination);
        g.gain.setValueCurveAtTime(curve(envAt, cs, span), 0, span);
        src.start(0, cs % bed.duration);
      }
      const d = (await this.run(c)).getChannelData(0), from = Math.round(pre * SR), pcm = new Int16Array(cnt);
      for (let i = 0; i < cnt; i++) { const v = d[from + i] || 0; pcm[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : v * 32767; }
      parts.push(pcm.buffer); done += cnt;
      progress(.05 + .95 * done / N);
      if (s.stopped) return null;
    }
    return new Blob(parts, { type: 'audio/wav' });
  }
};
// winzige stille WAV-Datei: gibt die Audiowiedergabe beim ersten Tippen frei (iPhone)
const SILENT_WAV = () => URL.createObjectURL(new Blob([Render.wavHeader(2205), new Int16Array(2205).buffer], { type: 'audio/wav' }));

/* ================= Abspielen ================= */
class Player {
  constructor(o) {
    Object.assign(this, o); // title, items, total, kind, week, sleep, before, min
    this.tBase = 0; this.base = 0; this.playing = false; this.finished = false; this.stopped = false;
    this.cur = -1; this.srcs = new Set(); this.played = 0; this.lastPos = 0; this.disp = .62; this.timer = 0;
  }
  pos() {
    if (this.file) return this.ready ? this.audio.currentTime : this.tBase;
    return this.playing ? this.tBase + (performance.now() - this.base) / 1000 : this.tBase;
  }
  find(p) {
    const it = this.items; let lo = 0, hi = it.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (it[m].start <= p) lo = m; else hi = m - 1; }
    return lo;
  }
  start() {
    // Nicht automatisch loslaufen: die Übung wartet, bis du auf ▶ tippst
    if (this.file) { this.show(this.items[0]); UI.paused(true); this.prepare(); return; }
    [...Object.values(CUE), ...NUMS].forEach(c => Pack.has(c) && Pack.decode(c));
    this.prefetch(0);
    this.show(this.items[0]);
    UI.paused(true); UI.hint('Tippe auf ▶, wenn du bereit bist.');
  }
  /* ---------- Datei-Wiedergabe ---------- */
  async prepare() {
    const a = this.audio;
    UI.hint('Übung wird vorbereitet …');
    let blob = null;
    try { blob = await Render.session(this, f => { if (!this.ready && !this.stopped) UI.hint(`Übung wird vorbereitet … ${Math.round(f * 100)} %` + (this.wantPlay ? ' – startet gleich' : '')); }); }
    catch (e) { blob = null; }
    if (this.stopped) return;
    if (!blob) { // Notfall: wie bisher direkt im Gerät abspielen
      this.file = false; a.remove();
      UI.hint('Tippe auf ▶, wenn du bereit bist.');
      if (this.wantPlay) { UI.paused(true); UI.hint('Tippe auf ▶, um zu starten.'); }
      return;
    }
    this.url = URL.createObjectURL(blob);
    a.onplay = () => {
      if (this.stopped) return;
      this.playing = true; this.begun = true;
      clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 200);
      this.tick(); UI.paused(false); UI.hint(''); Media.state('playing');
    };
    a.onpause = () => { if (this.finished || this.stopped) return; this.playing = false; clearInterval(this.timer); UI.paused(true); Media.state('paused'); };
    a.onended = () => { if (!this.finished && !this.stopped) this.end(); };
    a.addEventListener('loadedmetadata', () => {
      if (this.stopped) return;
      if (this.tBase) a.currentTime = this.tBase;
      this.ready = true;
      if (this.wantPlay) a.play().catch(() => { UI.paused(true); UI.hint('Tippe auf ▶, um zu starten.'); });
      else UI.hint('Tippe auf ▶, wenn du bereit bist.');
    }, { once: true });
    a.src = this.url; a.load();
  }
  playedFile() {
    const r = this.audio.played; let s = 0;
    for (let i = 0; i < r.length; i++) s += Math.max(0, Math.min(r.end(i), this.total) - r.start(i));
    return s;
  }
  play() {
    if (this.playing || this.finished || this.stopped) return;
    if (this.file) {
      if (!this.ready) { this.wantPlay = true; UI.paused(false); UI.hint('Übung wird vorbereitet … – startet gleich'); return; }
      this.audio.play().catch(() => { UI.paused(true); UI.hint('Tippe auf ▶, um zu starten.'); });
      return;
    }
    Snd.init();
    // Erst loslaufen, wenn der Ton wirklich an ist – sonst liefe die Zeit ohne Stimme
    if (Snd.ctx && Snd.ctx.state !== 'running') {
      UI.paused(true); UI.hint('Ton wird gestartet …');
      const t0 = Date.now(), wait = () => {
        if (this.playing || this.stopped || this.finished) return;
        if (Snd.ctx.state === 'running') return this.play();
        if (Date.now() - t0 > 1500) return UI.hint('Tippe auf ▶, um zu starten.');
        setTimeout(wait, 100);
      };
      setTimeout(wait, 100); return;
    }
    if (!this.begun) { // beim ersten ▶: Bildschirm wach halten, Hintergrund einblenden
      this.begun = true;
      Wake.on().then(ok => { if (!ok) UI.hint('Tipp: Lass den Bildschirm an – sonst pausiert die Übung.'); });
      Snd.startAmbient();
    } else Snd.ambFade(ST().ambVol, 1);
    this.base = performance.now(); this.playing = true; this.cur = -1; this.lastPos = this.tBase;
    clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 100);
    this.tick(); UI.paused(false); Media.state('playing');
  }
  pause() {
    if (this.file) {
      if (!this.ready) { this.wantPlay = false; UI.paused(true); UI.hint('Tippe auf ▶, wenn du bereit bist.'); return; }
      this.audio.pause(); return;
    }
    if (!this.playing) return;
    this.tBase = this.pos(); this.playing = false; clearInterval(this.timer);
    Snd.ambFade(0);
    this.silence(); UI.paused(true); Media.state('paused');
  }
  silence() { this.srcs.forEach(s => { try { s.stop(); } catch (e) {} }); this.srcs.clear(); Speech.cancel(); }
  seek(p) {
    p = clamp(p, 0, Math.max(0, this.total - .5));
    if (this.file) {
      if (this.ready) this.audio.currentTime = p; else this.tBase = p;
      this.cur = -1; this.show(this.items[this.find(p)]); return;
    }
    this.silence();
    this.tBase = p; this.base = performance.now(); this.lastPos = p; this.cur = -1;
    if (this.playing) this.tick(); else this.show(this.items[this.find(p)]);
  }
  tick() {
    if (!this.playing || this.stopped) return;
    if (this.file) {
      const p = this.pos(); this.played = this.playedFile();
      if (p >= this.total) return this.end();
      const i = this.find(p); if (i !== this.cur) { this.cur = i; this.show(this.items[i]); }
      return;
    }
    // Ton vom iPhone unterbrochen (Anruf, Sperre, anderer Ton): anhalten statt stumm weiterlaufen
    if (Snd.ctx && Snd.ctx.state !== 'running') { this.pause(); UI.hint('Ton unterbrochen – tippe auf ▶, um weiterzumachen.'); return; }
    const p = this.pos();
    if (p - this.lastPos > 0 && p - this.lastPos < 1) this.played += p - this.lastPos;
    this.lastPos = p;
    if (p >= this.total) return this.end();
    const i = this.find(p);
    if (i !== this.cur) { this.cur = i; this.enter(this.items[i], i, p - this.items[i].start); }
    // Sekunden mitzählen: „Einatmen … zwei … drei …“
    const it = this.items[i];
    if (it.type === 'br' && it.count) {
      const off = p - it.start, sec = Math.floor(off), key = i * 100 + sec;
      if (sec >= 1 && off - sec < .35 && key !== this.lastCount && sec < NUMS.length) { this.lastCount = key; this.clip(NUMS[sec], 0, i, true); }
    }
    this.prefetch(p);
  }
  show(it) { if (!it) return; UI.phase(it.label); UI.sub(ST().subtitles ? it.text : ''); }
  enter(it, i, off) {
    this.show(it);
    if (it.type === 'say') this.clip(it.text, off, i);
    else if (it.type === 'bell' && off < 1) Snd.bell();
    else if (it.type === 'br' && off < .4) { Snd.breath(it.kind, it.dur); if (it.cue) this.clip(it.cue, 0, i, true); }
  }
  async clip(text, off, i, loose) {
    if (Pack.has(text)) {
      const buf = await Pack.decode(text);
      if (!buf || !this.playing || (!loose && this.cur !== i)) return;
      const o = loose ? lead(buf) : this.pos() - this.items[i].start; // Zählwörter: Anfangsstille überspringen
      if (o >= buf.duration - .05) return;
      const src = Snd.ctx.createBufferSource(); src.buffer = buf; src.connect(Snd.voiceIn);
      src.onended = () => this.srcs.delete(src);
      this.srcs.add(src); src.start(0, Math.max(0, o));
    } else if (off < .6) Speech.speak(text);
  }
  prefetch(p) {
    if (!Pack.ready()) return;
    const keep = new Set([...Object.values(CUE), ...NUMS]);
    for (let j = this.find(p); j < this.items.length && this.items[j].start < p + 25; j++) {
      const it = this.items[j]; if (it.type === 'say' && Pack.has(it.text)) { keep.add(it.text); Pack.decode(it.text); }
    }
    Pack.forget(keep);
  }
  end() {
    if (this.file) this.played = this.playedFile(); // die Datei klingt noch aus (Schale, Hintergrund)
    this.playing = false; this.finished = true; this.tBase = this.total; clearInterval(this.timer);
    if (!this.file) Snd.stopAmbient(this.sleep ? 25 : 6); Wake.off();
    finishSession(this);
  }
  stop() {
    if (this.file && this.audio) { if (this.ready && !this.finished) this.played = this.playedFile(); this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); this.audio.remove(); if (this.url) URL.revokeObjectURL(this.url); }
    this.stopped = true; this.playing = false; clearInterval(this.timer); this.silence(); Snd.stopAmbient(1.5); Wake.off();
  }
}

/* ================= Player-Oberfläche ================= */
const UI = {
  el: null, raf: 0, drag: null, lastSub: null, lastPhase: null,
  open(s) {
    const d = document.createElement('div'); d.className = 'player'; d.id = 'player';
    d.innerHTML = `
      <div class="p-top"><button class="iconbtn" id="pClose" aria-label="Beenden">${IC.x}</button><div class="p-title">${esc(s.title)}</div><button class="iconbtn" id="pDim" aria-label="Bildschirm abdunkeln">${IC.moon}</button></div>
      <div class="p-mid">
        <div class="p-phase" id="pPhase"></div>
        <div class="orb-wrap"><div class="orb-ring"></div><div class="orb" id="pOrb"></div><div class="orb-label" id="pLabel"></div></div>
        <div class="p-sub" id="pSub"></div>
        <button class="p-skip" id="pSkip" hidden>Einführung überspringen ›</button>
      </div>
      <div class="p-bottom">
        <div class="p-scrub" id="pScrub"><div class="p-bar"><i id="pBar"></i></div><b class="p-knob" id="pKnob"></b></div>
        <div class="p-times"><span id="pEl">0:00</span><span id="pRem"></span></div>
        <div class="p-ctrl">
          <button class="p-side" id="pBack" aria-label="15 Sekunden zurück">${IC.back15}</button>
          <button class="bigbtn" id="pPlay" aria-label="Pause">${IC.pause}</button>
          <button class="p-side" id="pFwd" aria-label="15 Sekunden vor">${IC.fwd15}</button>
        </div>
        <div class="p-hint" id="pHint"></div>
      </div>`;
    document.body.appendChild(d); this.el = d; this.lastSub = this.lastPhase = null;
    $('#pClose').onclick = e => { e.stopPropagation(); closePlayer(); };
    $('#pPlay').onclick = e => { e.stopPropagation(); if (!PL) return; PL.playing ? PL.pause() : PL.play(); };
    $('#pBack').onclick = e => { e.stopPropagation(); PL && PL.seek(PL.pos() - 15); };
    $('#pFwd').onclick = e => { e.stopPropagation(); PL && PL.seek(PL.pos() + 15); };
    $('#pDim').onclick = e => { e.stopPropagation(); this.dim(true); };
    $('#pSkip').onclick = e => { e.stopPropagation(); PL && PL.skipAt && PL.seek(PL.skipAt); };
    d.addEventListener('click', () => { if (d.classList.contains('dim')) this.dim(false); });
    const sc = $('#pScrub');
    const frac = e => { const r = sc.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
    sc.addEventListener('pointerdown', e => { if (!PL || PL.finished) return; e.preventDefault(); sc.setPointerCapture(e.pointerId); this.drag = frac(e); sc.classList.add('drag'); });
    sc.addEventListener('pointermove', e => { if (this.drag != null) this.drag = frac(e); });
    const up = e => { if (this.drag == null) return; const f = frac(e); this.drag = null; sc.classList.remove('drag'); PL && PL.seek(f * PL.total); };
    sc.addEventListener('pointerup', up); sc.addEventListener('pointercancel', () => { this.drag = null; sc.classList.remove('drag'); });
    const loop = () => { this.frame(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  },
  close() { cancelAnimationFrame(this.raf); this.el && this.el.remove(); this.el = null; },
  dim(on) { if (!this.el) return; this.el.classList.toggle('dim', on); },
  phase(t) { if (t === this.lastPhase) return; this.lastPhase = t; const e = $('#pPhase'); if (e) e.textContent = t; },
  sub(t) {
    if (t === this.lastSub) return; this.lastSub = t;
    const e = $('#pSub'); if (!e) return; e.style.opacity = 0;
    clearTimeout(this.subT); this.subT = setTimeout(() => { e.textContent = t; e.style.opacity = .88; }, 250);
  },
  hint(t) { const e = $('#pHint'); if (e) e.textContent = t; },
  paused(p) { const b = $('#pPlay'); if (b) b.innerHTML = p ? IC.play : IC.pause; this.hint(p ? 'Pausiert – tippe auf ▶ zum Weitermachen.' : ''); if (p) this.dim(false); },
  frame() {
    const s = PL, orb = $('#pOrb'); if (!s || !this.el || !orb) return;
    const p = s.pos(), it = s.items[s.find(p)], lab = $('#pLabel');
    let target;
    if (it && it.type === 'br' && !s.finished) {
      const q = clamp((p - it.start) / it.dur, 0, 1), e = .5 - Math.cos(Math.PI * q) / 2;
      target = it.from + (it.to - it.from) * e; s.disp = target;
      const word = { in: 'Ein', in2: 'Nach', hold: 'Halten', out: 'Aus' }[it.kind];
      const html = `<div>${word}<small>${Math.min(Math.ceil(it.dur), Math.floor(p - it.start) + 1)}</small></div>`;
      if (lab.innerHTML !== html) lab.innerHTML = html;
    } else {
      target = .66 + .05 * Math.sin(p / 10 * 2 * Math.PI);
      s.disp += (target - s.disp) * .04;
      if (lab.innerHTML) lab.innerHTML = '';
    }
    orb.style.transform = `scale(${s.disp.toFixed(4)})`;
    const sk = $('#pSkip'), showSk = !s.finished && s.skipAt > 0 && p < s.skipAt - 2;
    if (sk && sk.hidden === showSk) sk.hidden = !showSk;
    if (s.finished) return;
    const shown = this.drag != null ? this.drag * s.total : p;
    const f = clamp(shown / s.total, 0, 1) * 100;
    $('#pBar').style.width = f.toFixed(2) + '%';
    $('#pKnob').style.left = f.toFixed(2) + '%';
    $('#pEl').textContent = fmtTime(shown);
    $('#pRem').textContent = '−' + fmtTime(s.total - shown);
  }
};

async function startSession(o) {
  // o: {title, kind, build, min, week, sleep}
  Snd.init(); Speech.unlock();
  const go = async before => {
    Snd.init(); Speech.unlock();
    // Audio-Element jetzt (beim Tippen) freischalten – dann darf es später auch ohne Tippen starten
    let audio = null;
    if (Render.O) {
      audio = document.createElement('audio'); audio.preload = 'auto'; audio.setAttribute('playsinline', ''); audio.hidden = true;
      document.body.appendChild(audio); audio.src = SILENT_WAV();
      audio.play().then(() => audio.pause()).catch(() => {});
    }
    if (Pack.wanted() && !Pack.ready()) {
      toast('Stimme wird geladen …', 20000);
      const ok = await Promise.race([Pack.load(), new Promise(r => setTimeout(() => r(false), 60000))]);
      document.querySelectorAll('.toast').forEach(t => t.remove());
      if (!ok) toast('Aufnahmen nicht erreichbar – ich nutze vorerst die Geräte-Stimme.', 4000);
    }
    const steps = o.build(o.min);
    const flexible = steps.some(weightOf);
    const { items, total, skipAt } = buildTimeline(steps, flexible ? o.min * 60 : 0);
    const file = !!audio && Render.ok();
    if (audio && !file) audio.remove();
    PL = new Player({ title: o.title, items, total, skipAt, kind: o.kind, week: o.week || 0, sleep: !!o.sleep, before, min: o.min, file, audio: file ? audio : null });
    UI.open(PL); Media.set(PL);
    PL.start();
  };
  if (ST().checkin && !o.sleep) checkinSheet('Wie angespannt fühlst du dich gerade?', go, () => go(null), () => {});
  else go(null);
}

// nötige Hörzeit: Anteil der Übung ohne die (überspringbare) Einführung
const need = (s, f) => (s.total - (s.skipAt || 0)) * f;
function record(s, done) {
  const dur = Math.round(s.played);
  const rec = { id: Date.now().toString(36), t: Date.now() - dur * 1000, title: s.title, kind: s.kind, min: s.min, dur, done, week: s.week || 0, before: s.before ?? null, after: null };
  DB.sessions.push(rec); save();
  return rec;
}
function finishSession(s) {
  const wasLocked = s.week ? unlockedMax() : 0;
  const rec = record(s, s.played >= need(s, .6));
  UI.phase(''); UI.sub('');
  const p = UI.el; if (!p) return;
  const mid = p.querySelector('.p-mid'), bottom = p.querySelector('.p-bottom');
  bottom.innerHTML = '';
  const showDone = () => {
    const chg = rec.before != null && rec.after != null ? `<p class="muted">Anspannung: <b class="chg">${rec.before} → ${rec.after}</b></p>` : '';
    const miss = !rec.done ? `<p class="muted">Zählt nicht als Übungstag: Du hast ${fmtTime(rec.dur)} von ${fmtTime(s.total - (s.skipAt || 0))} gehört. Vorspulen zählt nicht – nötig sind mindestens 60 % der Übung.</p>` : '';
    const wk = (s.week ? courseLine(s.week) : '') + (s.week ? miss : '');
    mid.innerHTML = `<div class="p-done"><div class="eyebrow">Geschafft</div><h2>${s.sleep ? 'Gute Nacht' : 'Schön gemacht'}</h2>
      <p class="muted">${rec.dur < 90 ? rec.dur + ' Sekunden' : Math.round(rec.dur / 60) + ' Minuten'} ganz bei dir.</p>${chg}${wk}</div>`;
    bottom.innerHTML = `<button class="btn block" id="pFin">Fertig</button>`;
    $('#pFin').onclick = () => closePlayer();
    if (s.week && unlockedMax() > wasLocked) toast('Neue Kurswoche freigeschaltet: Woche ' + unlockedMax());
  };
  if (ST().checkin && !s.sleep) checkinSheet('Und jetzt – wie angespannt fühlst du dich?', v => { rec.after = v; save(); showDone(); }, showDone);
  else showDone();
}
function courseLine(w) {
  const n = weekDays(w).size;
  return n >= 5 ? `<p class="muted">Woche ${w}: ${n} Übungstage – ${w < 8 ? 'die nächste Woche ist offen.' : 'Kurs abgeschlossen!'}</p>` : `<p class="muted">Woche ${w}: ${n} von 5 Übungstagen.</p>`;
}
function closePlayer() {
  const s = PL;
  if (s && !s.finished) {
    s.stop();
    if (s.played >= 60) { const rec = record(s, s.played >= need(s, .8)); toast(`Gespeichert: ${Math.round(rec.dur / 60)} Min`); }
  } else if (s && s.file) s.stop(); // ausklingende Datei beenden
  PL = null; Media.clear(); Wake.off(); UI.close(); document.querySelectorAll('.sheet-bg').forEach(x => x.remove()); render();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) Snd.stale = true; // beim nächsten Tippen frischen Ton starten
  if (!PL || PL.finished || PL.file) return; // Datei-Wiedergabe läuft bei gesperrtem Bildschirm weiter
  if (document.hidden) PL.pause(); else Wake.on();
});

/* Steuerleiste des iPhones (oben / Sperrbildschirm): zeigt die Übung und steuert den Player */
const Media = {
  ms: navigator.mediaSession,
  set(s) {
    if (!this.ms) return;
    try {
      this.ms.metadata = new MediaMetadata({ title: s.title, artist: 'Ruhepol', artwork: [{ src: 'ruhepol-icon-512.png', sizes: '512x512', type: 'image/png' }] });
      const h = (a, f) => { try { this.ms.setActionHandler(a, f); } catch (e) {} };
      h('play', () => PL && PL.play()); h('pause', () => PL && PL.pause());
      h('seekbackward', () => PL && PL.seek(PL.pos() - 15)); h('seekforward', () => PL && PL.seek(PL.pos() + 15));
      this.state('paused');
    } catch (e) {}
  },
  state(v) { try { if (this.ms) this.ms.playbackState = v; } catch (e) {} },
  clear() { if (!this.ms) return; try { this.ms.metadata = null; this.ms.playbackState = 'none'; } catch (e) {} }
};

/* ================= Dialoge ================= */
function sheet(html, onclose) {
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet">${html}</div>`;
  bg.addEventListener('click', e => { if (e.target === bg) { bg.remove(); onclose && onclose(); } });
  document.body.appendChild(bg); return bg;
}
function checkinSheet(q, cb, onSkip, onDismiss) {
  const b = sheet(`<h2>${q}</h2><p>0 = ganz ruhig · 10 = sehr angespannt</p>
    <div class="scale">${[...Array(11)].map((_, i) => `<button data-v="${i}">${i}</button>`).join('')}</div>
    <div class="scale-l"><span>ruhig</span><span>angespannt</span></div>
    <button class="btn ghost block" id="ciSkip">Überspringen</button>`, () => (onDismiss || onSkip)());
  b.querySelectorAll('.scale button').forEach(x => x.onclick = () => { b.remove(); cb(+x.dataset.v); });
  b.querySelector('#ciSkip').onclick = () => { b.remove(); onSkip(); };
}
function scienceSheet() {
  const b = sheet(`<h2>Wissen & Studien</h2>${SCIENCE}<button class="btn block" style="margin-top:18px" id="scOk">Schließen</button>`);
  b.querySelector('#scOk').onclick = () => b.remove();
}

/* ================= Kurs-Fortschritt ================= */
function weekDays(w) {
  const set = new Set();
  DB.sessions.forEach(s => { if (s.week === w && s.kind === 'course' && (s.done || s.dur >= (s.min || 5) * 48)) set.add(dayKey(s.t)); });
  return set;
}
function unlockedMax() {
  let u = 1;
  while (u < 8 && weekDays(u).size >= 5) u++;
  return Math.max(u, DB.unlocked || 1);
}
function currentWeek() {
  const u = unlockedMax();
  for (let w = 1; w <= u; w++) if (weekDays(w).size < 5) return w;
  return u;
}
const courseDone = () => weekDays(8).size >= 5;
function startCourse(w, short) {
  const c = COURSE[w - 1]; const min = short ? Math.max(5, Math.round(c.min * .6)) : c.min;
  startSession({ title: `Woche ${w} · ${c.title}`, kind: 'course', week: w, min, build: c.build });
}
function startMini(k) { const m = MINIS[k]; startSession({ title: m.title, kind: 'mini', min: m.min, build: m.build }); }
function startFree(id, min) {
  const f = FREE.find(x => x.id === id); applyTakt();
  if (f.takt) { const k = selTakt; return startSession({ title: `Atmen im Takt · ${PATTERNS[k].short} · ${min} Min`, kind: id, min, build: m => guidedTakt(k, m) }); }
  startSession({ title: `${f.title} · ${min} Min`, kind: id, min, build: f.build, sleep: f.sleep });
}
function startTop(id, min) { const x = TOP.find(y => y.id === id); startSession({ title: `${x.title} · ${min} Min`, kind: 'top-' + id, min, build: x.build }); }
function startBreath(pk, min) { applyTakt(); const p = PATTERNS[pk]; startSession({ title: `${p.name} · ${min} Min`, kind: 'atem', min, build: m => breathTrainer(pk, m) }); }

/* ================= Statistik ================= */
function stats() {
  const ss = DB.sessions.filter(s => s.done || s.dur >= 60);
  const days = new Set(ss.map(s => dayKey(s.t)));
  let streak = 0; const d = new Date(); d.setHours(12);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  const mins = Math.round(ss.reduce((a, s) => a + s.dur, 0) / 60);
  const ci = ss.filter(s => s.before != null && s.after != null);
  const avgB = ci.length ? ci.reduce((a, s) => a + s.before, 0) / ci.length : null;
  const avgA = ci.length ? ci.reduce((a, s) => a + s.after, 0) / ci.length : null;
  const weekAgo = Date.now() - 7 * 864e5;
  const weekMin = Math.round(ss.filter(s => s.t >= weekAgo).reduce((a, s) => a + s.dur, 0) / 60);
  return { count: ss.length, days, streak, mins, avgB, avgA, ci: ci.length, weekMin };
}
const n1 = x => x.toFixed(1).replace('.', ',');

/* ================= Ansichten ================= */
let view = 'home', openWeek = 0, selPat = 'ruhetakt', selTakt = 'ruhetakt';
const TABS = [['home', 'Heute', IC.home], ['course', 'Kurs', IC.path], ['top', 'Top 5', IC.top], ['free', 'Frei', IC.free], ['hist', 'Verlauf', IC.hist]];
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, l, i]) => `<button class="tab ${view === k ? 'on' : ''}" data-v="${k}">${i}<span>${l}</span></button>`).join('');
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => { view = b.dataset.v; render(); window.scrollTo(0, 0); });
}
function pageHead(title, sub, back) {
  return `<div class="top">${back ? `<button class="iconbtn" data-act="back" aria-label="Zurück">${IC.back}</button>` : ''}<div style="flex:1"><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${back ? '' : `<button class="iconbtn" data-act="settings" aria-label="Einstellungen">${IC.gear}</button>`}</div>`;
}
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Gute Nacht';
}

function vHome() {
  const st = stats(), w = currentWeek(), c = COURSE[w - 1], n = weekDays(w).size, today = weekDays(w).has(dayKey(Date.now()));
  const dateStr = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const evening = new Date().getHours() >= 20 || new Date().getHours() < 4;
  let h = pageHead(greeting(), dateStr);
  if (!storageOk) h += `<div class="banner"><div class="grow">Speichern nicht möglich (privater Modus?). Dein Fortschritt geht verloren.</div></div>`;
  if (DB.sessions.length >= 5 && Date.now() - (DB.lastBackup || DB.created) > 30 * 864e5)
    h += `<div class="banner"><div class="grow">Zeit für eine Sicherung deines Verlaufs.</div><button class="btn sm" data-act="backup">Sichern</button></div>`;
  if (courseDone()) {
    h += `<div class="card hero"><div class="eyebrow">Kurs abgeschlossen</div><h2>Deine eigene Praxis</h2>
      <p class="muted small">Du hast alle 8 Wochen geschafft. Wähle jetzt täglich frei – oder wiederhole deine Lieblingswoche.</p>
      <div class="row" style="margin-top:14px"><button class="btn" data-free="tief" data-min="15">${IC.play} Tiefenentspannung 15</button></div></div>`;
  } else {
    h += `<div class="card hero"><div class="eyebrow">Kurs · Woche ${w} von 8</div><h2>${c.title}</h2>
      <p class="muted small">${c.goal}</p>
      <div class="dots">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row"><button class="btn" data-course="${w}">${IC.play} ${today ? 'Nochmal' : 'Starten'} · ${c.min} Min</button>
      <button class="btn ghost sm" data-course-short="${w}">Kurz · ${Math.max(5, Math.round(c.min * .6))}</button></div>
      <div class="tiny" style="margin-top:10px">${today ? 'Heute erledigt ✓ ' : ''}${n} von 5 Übungstagen diese Woche</div></div>`;
  }
  h += `<div class="grid2">
    <button class="tile sos" data-mini="sos">${IC.heart}<div><b>Akut runterfahren</b><br><span>2 Min · wenn alles zu viel ist</span></div></button>
    <button class="tile" data-breath="1">${IC.wave}<div><b>Atemtrainer</b><br><span>Ruhe-Takt · 5 Min</span></div></button>
    <button class="tile" data-free="bodyscan" data-min="10">${IC.body}<div><b>Bodyscan</b><br><span>10 Min</span></div></button>
    <button class="tile" data-free="schlaf" data-min="20">${IC.moon}<div><b>Einschlafen</b><br><span>20 Min${evening ? ' · jetzt passend' : ''}</span></div></button>
  </div>`;
  h += `<div class="card"><div class="row" style="justify-content:space-around;text-align:center">
    <div class="stat"><b>${st.streak}</b><span>${st.streak === 1 ? 'Tag' : 'Tage'} in Folge</span></div>
    <div class="stat"><b>${st.weekMin}</b><span>Min. in 7 Tagen</span></div>
    <div class="stat"><b>${st.avgB != null ? '−' + n1(st.avgB - st.avgA) : '–'}</b><span>Ø ruhiger danach</span></div></div></div>`;
  h += `<div class="card"><div class="eyebrow">Impuls dieser Woche</div><p class="small" style="margin:8px 0 0">${c.task}</p></div>`;
  return h;
}

function vCourse() {
  const u = unlockedMax(), cur = currentWeek();
  if (!openWeek) openWeek = cur;
  let h = pageHead('Der Weg zur Ruhe', '8 Wochen, täglich 7–20 Minuten');
  h += `<div class="card"><p class="small muted" style="margin:0 0 12px">Jede Woche hat eine Hauptübung für jeden Tag, eine kurze Übung für den Alltag und einen kleinen Impuls. Nach 5 Übungstagen öffnet sich die nächste Woche.</p>
    <button class="btn ghost sm" data-act="science">${IC.spark} Warum das funktioniert</button></div>`;
  COURSE.forEach(c => {
    const n = weekDays(c.w).size, locked = c.w > u, done = n >= 5, isOpen = openWeek === c.w && !locked;
    const cls = ['card', 'week', done ? 'done' : '', c.w === cur && !courseDone() ? 'cur' : '', locked ? 'lock' : ''].join(' ');
    const status = locked ? 'Noch gesperrt' : done ? `Abgeschlossen · ${n} Tage` : `${n} von 5 Übungstagen`;
    h += `<div class="${cls}"><button class="week-h" data-week="${c.w}"><div class="week-n">${done ? '✓' : c.w}</div><div style="flex:1"><b>${c.title}</b><div class="status">${status} · ${c.min} Min</div></div>${locked ? IC.lock : ''}</button>`;
    if (isOpen) {
      const m = MINIS[c.mini];
      h += `<div class="week-b"><p class="muted small">${c.goal}</p>
        <div class="row" style="flex-wrap:wrap"><button class="btn" data-course="${c.w}">${IC.play} Hauptübung · ${c.min} Min</button><button class="btn ghost sm" data-course-short="${c.w}">Kurz · ${Math.max(5, Math.round(c.min * .6))}</button></div>
        <details><summary>Wissen zur Woche</summary>${c.know.map(k => `<p>${k}</p>`).join('')}</details>
        <div class="list-row"><div class="grow"><b>Für den Alltag: ${m.title}</b><div class="tiny">${m.min} Min · ${m.desc}</div></div><button class="playbtn" data-mini="${c.mini}" aria-label="Starten">${IC.play}</button></div>
        <div class="task">${IC.spark}<div><b>Impuls:</b> ${c.task}</div></div></div>`;
    } else if (locked && c.w === u + 1) {
      h += `<div class="week-b"><div class="lockline">Öffnet sich nach 5 Übungstagen in Woche ${u}. <button class="linkbtn" data-unlock="${c.w}">Trotzdem öffnen</button></div></div>`;
    }
    h += `</div>`;
  });
  return h;
}

// Eigener Takt aus den Einstellungen in PATTERNS.eigen übernehmen
function applyTakt() {
  const t = ST().takt, ph = [['in', t.in]];
  if (t.h1) ph.push(['hold', t.h1]);
  ph.push(['out', t.out]);
  if (t.h2) ph.push(['hold', t.h2]);
  PATTERNS.eigen.phases = ph;
  PATTERNS.eigen.short = [t.in, t.h1, t.out, t.h2].filter((v, i) => v || i === 0 || i === 2).join(' · ');
}
const bpm = pat => 60 / cycleLen(pat);
function rhythmInfo(pat) {
  const b = bpm(pat), ok = b >= 4.5 && b <= 6.5;
  return `<span class="bpm ${ok ? 'ok' : ''}">${n1(b)} Atemzüge/Min ${ok ? '· im empfohlenen Bereich ✓' : b > 6.5 ? '· schneller als empfohlen' : '· langsamer als empfohlen'}</span>`;
}
function taktEditor() {
  const t = ST().takt;
  const row = (k, label, min, max) => `<div class="step-row"><span>${label}</span><div class="stepper">
    <button data-takt="${k}" data-d="-1" aria-label="${label} kürzer" ${t[k] <= min ? 'disabled' : ''}>−</button><b>${t[k]} s</b>
    <button data-takt="${k}" data-d="1" aria-label="${label} länger" ${t[k] >= max ? 'disabled' : ''}>+</button></div></div>`;
  return `<div class="takt-ed">${row('in', 'Einatmen', 2, 8)}${row('h1', 'Halten', 0, 8)}${row('out', 'Ausatmen', 2, 10)}${row('h2', 'Halten nach dem Ausatmen', 0, 8)}</div>`;
}
const playChip = (attrs, m) => `<button class="chip play" ${attrs}>${IC.play.replace('<svg', '<svg width="12" height="12" fill="currentColor"')} ${m} Min</button>`;
const TAKT_KEYS = ['ruhetakt', 'resonanz', 'lang', 'box', 'f478', 'eigen'];

function vFree() {
  let h = pageHead('Frei üben', 'Wähle Übung und Länge – ein Tipp startet');
  h += `<div class="sec-h">Geführte Meditation</div>`;
  FREE.forEach(f => {
    h += `<div class="card"><b style="font-size:17px">${f.title}</b><div class="small muted" style="margin-top:3px">${f.sub}</div>
      <div class="chips">${f.lens.map(m => `<button class="chip play" data-free="${f.id}" data-min="${m}">${IC.play.replace('<svg', '<svg width="12" height="12" fill="currentColor"')} ${m} Min</button>`).join('')}</div></div>`;
  });
  const p = PATTERNS[selPat];
  h += `<div class="sec-h">Atemtrainer</div><div class="card">
    <div class="chips" style="margin-top:0">${Object.entries(PATTERNS).filter(([k]) => k !== 'eigen').map(([k, x]) => `<button class="chip ${k === selPat ? 'on' : ''}" data-pat="${k}">${x.name}</button>`).join('')}</div>
    <div class="desc"><b>${p.short}</b> – ${p.desc}</div>
    <div class="chips">${[2, 3, 5, 10, 15].map(m => `<button class="chip play" data-breath-min="${m}">${IC.play.replace('<svg', '<svg width="12" height="12" fill="currentColor"')} ${m} Min</button>`).join('')}</div></div>`;
  h += `<div class="sec-h">Kurz & für den Alltag</div><div class="card">`;
  Object.entries(MINIS).forEach(([k, m]) => {
    h += `<div class="list-row"><div class="grow"><b>${m.title}</b><div class="tiny">${m.min} Min · ${m.desc}</div></div><button class="playbtn" data-mini="${k}" aria-label="${m.title} starten">${IC.play}</button></div>`;
  });
  h += `</div>`;
  return h;
}

function vTop() {
  let h = pageHead('Top 5', 'Die am besten erforschten Methoden für innere Ruhe');
  h += `<div class="card"><p class="small muted" style="margin:0">Platz 1 ist am besten belegt. Wähle die Länge – ein Tipp startet.</p>
    <details style="margin-top:10px"><summary>Warum diese Reihenfolge?</summary>${TOP_WHY.map(x => `<p>${x}</p>`).join('')}</details></div>`;
  TOP.forEach((x, i) => {
    h += `<div class="card top-card"><div class="top-h"><div class="rank">${i + 1}</div><div style="flex:1"><b style="font-size:17px">${x.title}</b><div class="tiny">${x.tag}</div></div></div>
      <p class="small" style="margin:10px 0 0">${x.what}</p>
      <details><summary>Was sagt die Forschung?</summary><p>${x.why}</p></details>
      <div class="chips">${x.lens.map(m => `<button class="chip play" data-top="${x.id}" data-min="${m}">${IC.play.replace('<svg', '<svg width="12" height="12" fill="currentColor"')} ${m} Min</button>`).join('')}</div></div>`;
  });
  return h;
}

function vHist() {
  const st = stats();
  let h = pageHead('Verlauf', st.count ? `${st.count} Einheiten seit ${new Date(Math.min(...DB.sessions.map(s => s.t))).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}` : 'Hier erscheint deine Praxis');
  h += `<div class="grid2">
    <div class="card stat" style="margin:0"><b>${st.streak}</b><span>Tage in Folge</span></div>
    <div class="card stat" style="margin:0"><b>${st.days.size}</b><span>Übungstage gesamt</span></div>
    <div class="card stat" style="margin:0"><b>${st.mins}</b><span>Minuten gesamt</span></div>
    <div class="card stat" style="margin:0"><b>${st.avgB != null ? n1(st.avgB) + '→' + n1(st.avgA) : '–'}</b><span>Ø Anspannung vorher → nachher</span></div></div>`;
  // Kalender: letzte 5 Wochen, Mo–So
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const start = new Date(today); start.setDate(start.getDate() - ((today.getDay() + 6) % 7) - 28);
  let cal = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => `<div class="h">${x}</div>`).join('');
  for (let i = 0; i < 35; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = dayKey(d);
    cal += `<div class="d ${st.days.has(k) ? 'on' : ''} ${k === dayKey(today) ? 'today' : ''} ${d > today ? 'fut' : ''}">${d.getDate()}</div>`;
  }
  h += `<div class="card"><div class="eyebrow">Letzte 5 Wochen</div><div class="cal">${cal}</div></div>`;
  const recent = DB.sessions.slice(-25).reverse();
  h += `<div class="card"><div class="eyebrow" style="margin-bottom:6px">Letzte Einheiten</div>`;
  h += recent.length ? recent.map(s => `<div class="session-row"><div><div>${esc(s.title)}</div><div class="tiny">${new Date(s.t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}, ${new Date(s.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · ${Math.max(1, Math.round(s.dur / 60))} Min${s.done ? '' : ' · vorzeitig beendet'}</div></div>${s.before != null && s.after != null ? `<div class="chg">${s.before} → ${s.after}</div>` : ''}</div>`).join('')
    : `<p class="muted small">Noch keine Einheiten. Starte mit Woche 1 im Kurs – 7 Minuten reichen.</p>`;
  h += `</div>`;
  return h;
}

function vSettings() {
  const s = ST();
  const voices = Speech.voices;
  const cur = Speech.pick();
  let h = pageHead('Einstellungen', '', true);
  const sys = !Pack.wanted();
  const packState = sys ? '' : Pack.ready() ? 'Aufnahmen geladen ✓ – funktioniert auch offline.' : Pack.failed ? 'Aufnahmen konnten nicht geladen werden. Bitte einmal mit Internet öffnen.' : 'Aufnahmen werden geladen …';
  h += `<div class="card"><div class="eyebrow">Stimme</div>
    <div class="field"><label>Sprecherstimme</label>
      <select id="sVoicePack">${Object.entries(VOICE_PACKS).map(([k, n]) => `<option value="${k}" ${s.voicePack === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-act="testvoice">${IC.play} Probe hören</button></div>
      <p class="tiny">${packState}</p></div>    ${sys ? `<div class="field"><label>Geräte-Stimme</label>
      ${voices.length ? `<select id="sVoice">${voices.map(v => `<option value="${esc(v.name)}" ${cur && cur.name === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : `<p class="small muted">Keine deutsche Stimme gefunden.</p>`}</div>
    <div class="field"><label>Sprechtempo</label><input type="range" id="sRate" min="0.6" max="1.1" step="0.05" value="${s.rate}"></div>` : ''}
    <div class="field"><label>Lautstärke Stimme</label><input type="range" id="sVoiceVol" min="0.2" max="1" step="0.05" value="${s.voiceVol}"></div>
    <div class="field switch"><div><b>Untertitel</b><div class="tiny">Gesprochenen Text mitlesen</div></div><input type="checkbox" id="sSubs" ${s.subtitles ? 'checked' : ''}></div></div>`;
  h += `<div class="card"><div class="eyebrow">Klang</div>
    <div class="field switch"><div><b>Mitzählen (Augen zu)</b><div class="tiny">Die Stimme sagt bei jeder Atemübung „Einatmen, zwei, drei … Halten, zwei … Ausatmen …“ – so weißt du immer, was dran ist</div></div><input type="checkbox" id="sCount" ${s.countAll ? 'checked' : ''}></div>
    <div class="field switch"><div><b>Atemklang</b><div class="tiny">Ein leises „Pling“, wenn die Atemphase wechselt</div></div><input type="checkbox" id="sTone" ${s.breathTone ? 'checked' : ''}></div>
    <div class="field"><label>Lautstärke Klangschale & Atemklang</label><input type="range" id="sSfx" min="0.1" max="1" step="0.05" value="${s.sfxVol}"></div>
    <div class="row"><button class="btn ghost sm" data-act="testbell">Klangschale testen</button></div>
    <div class="field" style="margin-top:16px"><label>Hintergrund während der Übungen</label><select id="sAmb">${Object.entries(AMBIENTS).map(([k, n]) => `<option value="${k}" ${s.ambient === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="field"><label>Lautstärke Hintergrund</label><input type="range" id="sAmbVol" min="0.05" max="0.8" step="0.05" value="${s.ambVol}"></div>
    <div class="row"><button class="btn ghost sm" data-act="testamb" id="bAmb">${Snd.ambType && !PL ? '■ Hintergrund stoppen' : IC.play + ' Hintergrund anhören'}</button></div></div>`;
  h += `<div class="card"><div class="eyebrow">Übungen</div>
    <div class="field switch"><div><b>Anspannung abfragen</b><div class="tiny">Vor und nach jeder Übung (0–10) – zeigt dir, was dir guttut</div></div><input type="checkbox" id="sCheck" ${s.checkin ? 'checked' : ''}></div></div>`;
  h += `<div class="card"><div class="eyebrow">Daten</div><p class="small muted">Alles bleibt nur auf diesem Handy. Sichere ab und zu, damit nichts verloren geht.</p>
    <div class="row" style="flex-wrap:wrap"><button class="btn sm" data-act="backup">Sicherung speichern</button><button class="btn ghost sm" data-act="restore">Sicherung laden</button></div>
    <input type="file" id="fileIn" accept=".json,application/json" hidden>
    <p class="tiny">${DB.lastBackup ? 'Letzte Sicherung: ' + new Date(DB.lastBackup).toLocaleDateString('de-DE') : 'Noch keine Sicherung.'}</p>
    <div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" data-act="unlockall">Alle Kurswochen öffnen</button><button class="btn ghost sm" data-act="wipe">Verlauf löschen</button></div></div>`;
  h += `<div class="card"><div class="eyebrow">Über Ruhepol</div><p class="small muted">Übungen auf Grundlage der Forschung zu langsamer Atmung, Bodyscan und Achtsamkeit. Kein Ersatz für Therapie.</p>
    <button class="btn ghost sm" data-act="science">${IC.spark} Wissen, Studien & Sicherheit</button><p class="tiny" style="margin-top:12px">Version 1.0</p></div>`;
  return h;
}

function render() {
  const app = $('#app');
  app.innerHTML = view === 'home' ? vHome() : view === 'course' ? vCourse() : view === 'free' ? vFree() : view === 'top' ? vTop() : view === 'hist' ? vHist() : vSettings();
  $('.tabbar').style.display = view === 'settings' ? 'none' : '';
  renderTabs();
  if (view === 'settings') bindSettings();
}

/* ================= Klicks ================= */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.closest('#player') || b.closest('.sheet')) return;
  const d = b.dataset;
  if (d.course) startCourse(+d.course, false);
  else if (d.courseShort) startCourse(+d.courseShort, true);
  else if (d.mini) startMini(d.mini);
  else if (d.free) startFree(d.free, +d.min);
  else if (d.top) startTop(d.top, +d.min);
  else if (d.breath) startBreath('ruhetakt', 5);
  else if (d.breathMin) startBreath(selPat, +d.breathMin);
  else if (d.pat) { selPat = d.pat; render(); }
  else if (d.taktPat) { selTakt = d.taktPat; render(); }
  else if (d.takt) {
    const t = ST().takt, lim = { in: [2, 8], h1: [0, 8], out: [2, 10], h2: [0, 8] }[d.takt];
    t[d.takt] = clamp(t[d.takt] + +d.d, lim[0], lim[1]); save(); applyTakt(); render();
  }
  else if (d.week) { openWeek = openWeek === +d.week ? -1 : +d.week; render(); }
  else if (d.unlock) { DB.unlocked = Math.max(DB.unlocked || 1, +d.unlock); openWeek = +d.unlock; save(); render(); }
  else if (d.act) act(d.act);
});
function act(a) {
  if (a === 'settings') { view = 'settings'; render(); window.scrollTo(0, 0); }
  else if (a === 'back') { if (!PL) Snd.stopAmbient(1); view = 'home'; render(); }
  else if (a === 'science') scienceSheet();
  else if (a === 'testvoice') testVoice();
  else if (a === 'testbell') { Snd.init(); Snd.bell(); }
  else if (a === 'testamb') {
    Snd.init();
    if (Snd.ambType) { Snd.stopAmbient(1); }
    else if (ST().ambient === 'off') { toast('Wähle zuerst einen Hintergrund aus.'); }
    else Snd.startAmbient(ST().ambient, 1);
    const b = $('#bAmb'); if (b) b.innerHTML = Snd.ambType ? '■ Hintergrund stoppen' : IC.play + ' Hintergrund anhören';
  }
  else if (a === 'backup') backup();
  else if (a === 'restore') $('#fileIn').click();
  else if (a === 'unlockall') { DB.unlocked = 8; save(); toast('Alle 8 Wochen sind offen.'); }
  else if (a === 'wipe') {
    if (confirm('Wirklich den ganzen Verlauf und Kursfortschritt löschen? Das lässt sich nicht rückgängig machen.')) { DB.sessions = []; DB.unlocked = 1; save(); toast('Verlauf gelöscht.'); render(); }
  }
}
function bindSettings() {
  const s = ST();
  const bind = (id, key, conv = v => v, after) => { const el = $('#' + id); if (!el) return; el.onchange = el.oninput = () => { s[key] = el.type === 'checkbox' ? el.checked : conv(el.value); save(); after && after(); }; };
  bind('sVoicePack', 'voicePack', v => v, () => { Pack.load(); render(); });
  bind('sVoice', 'voice'); bind('sRate', 'rate', Number); bind('sVoiceVol', 'voiceVol', Number, () => Snd.voice && (Snd.voice.gain.value = s.voiceVol)); bind('sSubs', 'subtitles');
  bind('sTone', 'breathTone'); bind('sCount', 'countAll'); bind('sSfx', 'sfxVol', Number, () => Snd.sfx && (Snd.sfx.gain.value = s.sfxVol));
  // Hintergrund: beim Umstellen gleich anspielen, Lautstärke live
  bind('sAmb', 'ambient', v => v, () => { Snd.init(); if (s.ambient === 'off') Snd.stopAmbient(1); else Snd.startAmbient(s.ambient, 1); const b = $('#bAmb'); if (b) b.innerHTML = Snd.ambType ? '■ Hintergrund stoppen' : IC.play + ' Hintergrund anhören'; });
  bind('sAmbVol', 'ambVol', Number, () => { if (Snd.ambType && Snd.ctx) { const t = Snd.ctx.currentTime; Snd.amb.gain.cancelScheduledValues(t); Snd.amb.gain.setTargetAtTime(s.ambVol, t, .1); } });
  bind('sCheck', 'checkin');
  $('#fileIn').onchange = e => { const f = e.target.files[0]; if (f) restore(f); e.target.value = ''; };
}
async function backup() {
  const name = `ruhepol-sicherung-${dayKey(Date.now())}.json`;
  const blob = new Blob([JSON.stringify({ app: 'ruhepol', v: 1, ...DB })], { type: 'application/json' });
  let ok = false;
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Ruhepol-Sicherung' }); ok = true; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  DB.lastBackup = Date.now(); save(); render(); toast('Sicherung erstellt.');
}
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || d.app !== 'ruhepol' || !Array.isArray(d.sessions)) throw 0;
      if (!confirm(`Sicherung mit ${d.sessions.length} Einheiten laden? Der jetzige Stand wird ersetzt.`)) return;
      DB = { settings: { ...DEF, ...(d.settings || {}) }, sessions: d.sessions, unlocked: d.unlocked || 1, lastBackup: d.lastBackup || Date.now(), created: d.created || Date.now() };
      save(); render(); toast('Sicherung geladen.');
    } catch (e) { toast('Das ist keine gültige Ruhepol-Sicherung.'); }
  };
  r.readAsText(file);
}

let testSrc = null;
async function testVoice() {
  Snd.init(); Speech.cancel(); try { testSrc && testSrc.stop(); } catch (e) {}
  const parts = sentences('Atme ein. Und lang aus. So klinge ich in deinen Übungen.');
  if (Pack.wanted()) {
    if (!Pack.ready()) { toast('Stimme wird geladen …'); if (!(await Pack.load())) return toast('Aufnahmen nicht erreichbar.'); }
    let t = Snd.ctx.currentTime + .05;
    for (const s of parts) {
      const buf = await Pack.decode(s); if (!buf) continue;
      const src = Snd.ctx.createBufferSource(); src.buffer = buf; src.connect(Snd.voiceIn); src.start(t); testSrc = src;
      t += buf.duration + GAP;
    }
  } else Speech.speak(parts.join(' '));
}

/* ================= Start ================= */
applyTakt();
render();
Pack.load();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Neue Version auf GitHub → sofort übernehmen (nie mitten in einer Übung), damit einmal Öffnen reicht.
  // APP_VERSION muss zu VERSION in ruhepol-sw.js passen.
  const APP_VERSION = 'ruhepol-v24';
  const checkUpdate = async () => {
    if (PL) return setTimeout(checkUpdate, 5000);
    const vs = (await caches.keys()).filter(k => /^ruhepol-v\d+$/.test(k));
    if (vs.length && !vs.includes(APP_VERSION) && sessionStorage.getItem('ruhepol-reload') !== vs.join()) {
      sessionStorage.setItem('ruhepol-reload', vs.join()); location.reload();
    }
  };
  navigator.serviceWorker.addEventListener('controllerchange', checkUpdate);
  navigator.serviceWorker.register('ruhepol-sw.js', { updateViaCache: 'none' }).then(r => {
    r.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
  setTimeout(checkUpdate, 2500);
}
