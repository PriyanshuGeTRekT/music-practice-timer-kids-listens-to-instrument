/* TuneClimber engine: decides from microphone samples whether somebody is playing, and keeps the practice clock.
   No DOM, no network, nothing is stored. Works in the browser (window.TuneEngine) and in Node (require).

   How it tells music from talking: a played note keeps its pitch for a while, a speaking voice slides all the time.
   Every 40 ms we look for the peaks in the spectrum and ask which of them stood still during the last 0.2 seconds. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.TuneEngine = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const dB = x => 20 * Math.log10(Math.max(1e-7, x));
  const pct = (a, p) => { if (!a.length) return 0; const b = Array.from(a).sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function makeFFT(n) {
    const bits = Math.log2(n), rev = new Uint32Array(n), cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << (bits - 1 - b); rev[i] = r; }
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    return (get, mag) => {
      for (let i = 0; i < n; i++) { re[rev[i]] = get(i); im[i] = 0; }
      for (let size = 2; size <= n; size <<= 1) { const h = size >> 1, step = n / size; for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) { const a = i + j, b = a + h, xr = re[b] * cos[k] + im[b] * sin[k], xi = im[b] * cos[k] - re[b] * sin[k]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
      for (let i = 0; i < mag.length; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
    };
  }

  /* Turns samples into frames of facts: how loud, how steady, was there a hit. */
  class Analyser {
    constructor(sampleRate) {
      this.sr = sampleRate; this.n = sampleRate >= 32000 ? 4096 : sampleRate >= 16000 ? 2048 : 1024; this.hop = Math.round(sampleRate * .04); this.dt = this.hop / sampleRate;
      this.ring = new Float32Array(this.n); this.pos = 0; this.fill = 0; this.count = 0; this.fft = makeFFT(this.n); this.win = new Float32Array(this.n); let s = 0;
      for (let i = 0; i < this.n; i++) s += this.win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (this.n - 1)); this.norm = 2 / s;
      this.lo = Math.max(3, Math.floor(150 * this.n / sampleRate)); this.hi = Math.min(this.n / 2 - 8, Math.floor(5000 * this.n / sampleRate));
      this.mag = new Float64Array(this.hi + 8); this.floor = null; this.past = []; this.trail = []; this.sub = Math.round(sampleRate * .005); this.subE = 0; this.subI = 0; this.subs = new Float32Array(24).fill(-60); this.hit = 0;
      this.chroma = []; this.lastNote = -99; this.t = 0;
    }
    push(x, out) {
      for (let i = 0; i < x.length; i++) {
        const v = x[i]; this.ring[this.pos] = v; this.pos = (this.pos + 1) % this.n; this.subE += v * v;
        if (++this.subI >= this.sub) { this.beat(dB(Math.sqrt(this.subE / this.sub))); this.subE = 0; this.subI = 0; }
        if (++this.count >= this.hop) { this.count = 0; out.push(this.frame()); }
      }
    }
    /* A drum hit jumps to its loudest point at once, a spoken syllable needs a few hundredths of a second to swell. */
    beat(e) {
      const s = this.subs; s.copyWithin(0, 1); s[23] = e; let before = -120, after = -120; for (let k = 4; k < 12; k++) before = Math.max(before, s[k]); const start = Math.max(s[12], s[13]); for (let k = 12; k < 24; k++) after = Math.max(after, s[k]);
      if (start - before > this.hit && start >= after - 1.5 && s[12] - before > 5) this.hit = start - before;
    }
    /* Vibrato: a held note that swings around its pitch. Follow the tone back for 0.3 seconds: it has to stay within
       about a semitone and cross its own middle three times. A gliding voice moves one way instead. */
    swings(f) {
      const t = this.trail; if (t.length < 8) return false; const a = [f]; let lo = f, hi = f;
      for (let i = t.length - 1; i >= 0; i--) { const now = a[a.length - 1]; let q = 0, gap = now * .04; for (const o of t[i]) { const d = Math.abs(o.f - now); if (d < gap) { gap = d; q = o.f; } } if (!q) return false; a.push(q); lo = Math.min(lo, q); hi = Math.max(hi, q); if (hi > lo * 1.07) return false; }
      const mid = (lo + hi) / 2, dead = (hi - lo) * .12; let side = 0, cross = 0; for (const v of a) { const s = v > mid + dead ? 1 : v < mid - dead ? -1 : 0; if (s && side && s !== side) cross++; if (s) side = s; } return cross >= 3;
    }
    frame() {
      const n = this.n, hop = this.hop, mag = this.mag; let e = 0, pk = 0; for (let i = 1; i <= hop; i++) { const v = this.ring[(this.pos - i + n) % n]; e += v * v; pk = Math.max(pk, Math.abs(v)); }
      this.fft(i => this.ring[(this.pos + i) % n] * this.win[i], mag); let top = 0, all = 0; for (let k = this.lo; k <= this.hi; k++) { mag[k] *= this.norm; all += mag[k] * mag[k]; if (mag[k] > top) top = mag[k]; }
      const peaks = []; for (let k = this.lo + 1; k < this.hi; k++) {
        const a = mag[k]; if (a < mag[k - 1] || a <= mag[k + 1] || a < top * .03 || a < (this.floor ? this.floor[k] * 2.6 : 1e-5)) continue;
        const near = (mag[Math.max(this.lo, k - 5)] + mag[Math.max(this.lo, k - 4)] + mag[k + 4] + mag[k + 5]) / 4; if (a < near * 2.4) continue;
        const l = Math.log(mag[k - 1] + 1e-9), c = Math.log(a + 1e-9), r = Math.log(mag[k + 1] + 1e-9); peaks.push({ f: (k + .5 * (l - r) / (l - 2 * c + r)) * this.sr / n, a });
      }
      peaks.sort((p, q) => q.a - p.a); if (peaks.length > 14) peaks.length = 14;
      const bin = this.sr / n; let sum = 0, still = 0, swing = 0; for (const p of peaks) { const tol = Math.max(p.f * .02, bin * .22); let seen = 0; for (const old of this.past) for (const q of old) if (Math.abs(q.f - p.f) < tol) { seen++; break; } const w = Math.sqrt(p.a); sum += w; if ((this.past.length >= 4 && seen >= 4) || this.swings(p.f)) { still += w; p.still = true; if (seen < 4) swing += w; } }
      this.past.push(peaks); if (this.past.length > 4) this.past.shift(); this.trail.push(peaks); if (this.trail.length > 8) this.trail.shift();
      const f = { t: this.t += this.dt, level: dB(Math.sqrt(e / hop)), peak: pk, steady: sum ? still / sum : 0, swing: sum ? swing / sum : 0, tones: peaks.length, voiced: peaks.length ? peaks[0].a * peaks[0].a / all : 0, hit: this.hit, note: null, mag }; this.hit = 0;
      const p = peaks.find(q => q.still); if (p && p === peaks[0]) { const m = Math.round(69 + 12 * Math.log2(p.f / 440)); f.pitch = m; }
      return f;
    }
  }

  const DEFAULT = { mode: 'tune', noise: -62, play: -30, line: -46, steadyNeed: .4, floor: null };

  /* Quick set-up: some seconds of quiet, then some seconds of playing. */
  class Setup {
    constructor(sampleRate, mode) { this.an = new Analyser(sampleRate); this.mode = mode || 'tune'; this.quiet = []; this.loud = []; this.max = new Float64Array(this.an.mag.length); this.phase = 'quiet'; this.last = null; this.heard = 0; }
    push(x) {
      const out = []; this.an.push(x, out);
      for (const f of out) { this.last = f; if (this.phase === 'quiet') { this.quiet.push(f.level); if (f.t > .2) for (let k = 0; k < this.max.length; k++) this.max[k] = Math.max(this.max[k], f.mag[k]); } else { this.loud.push(f); if (f.level > this.noise + 8) this.heard += this.an.dt; } }
      return out;
    }
    toPlaying() { this.noise = Math.max(-78, pct(this.quiet.slice(3), .9)); this.an.floor = this.max; this.phase = 'play'; }
    result() {
      const f = this.loud.filter(x => x.level > this.noise + 6), play = f.length ? pct(f.map(x => x.level), .7) : this.noise, gap = play - this.noise, st = f.length ? f.filter(x => x.steady > .5).length / f.length : 0;
      const line = clamp(this.noise + gap * .38, this.noise + 5, play - 4), r = { mode: this.mode, noise: this.noise, play, line, floor: this.max, gap, steadySeen: st, steadyNeed: this.mode === 'tune' ? clamp(st * .62, .3, .42) : 0 };
      r.problem = this.noise > -24 ? 'loudroom' : this.heard < 1.2 ? 'nothing' : gap < 9 ? 'close' : this.mode === 'tune' && st < .22 ? 'nottone' : null; r.ok = !r.problem || r.problem === 'nottone'; return r;
    }
  }

  /* The ear: says for every frame 'music', 'talk', 'noise' or 'quiet'. */
  class Ear {
    constructor(sampleRate, cal) { this.an = new Analyser(sampleRate); this.set(cal || {}); this.win = []; this.hits = []; this.on = false; this.loudAgo = 9; this.kind = 'quiet'; this.lastPitch = -1; this.pitchFor = 0; this.sinceNote = 9; }
    set(cal) { this.cal = Object.assign({}, DEFAULT, this.cal || {}, cal); this.an.floor = this.cal.floor && this.cal.floor.length === this.an.mag.length ? this.cal.floor : null; }
    push(x) { const fs = []; this.an.push(x, fs); return fs.map(f => this.judge(f)); }
    judge(f) {
      const c = this.cal, dt = this.an.dt, loud = f.level > c.line; this.loudAgo = loud ? 0 : this.loudAgo + dt; this.sinceNote += dt;
      this.win.push(loud ? (f.steady > .5 ? 1 : 0) : -1); if (this.on && loud && f.steady > .5 && f.swing > .25) for (let i = this.win.length - 2; i >= 0 && i > this.win.length - 7; i--) if (this.win[i] === 0) this.win[i] = 1; /* vibrato is only sure after 0.3 s: while somebody plays, count the start of such a note too */ if (this.win.length > 45) this.win.shift();
      if (c.mode === 'drums') {
        if (loud && f.hit > 13) { if (!this.hits.length || f.t - this.hits[this.hits.length - 1] > .07) { this.hits.push(f.t); this.sinceNote = 0; f.note = 48 + (this.hits.length * 5) % 19; } } while (this.hits.length && f.t - this.hits[0] > 2.4) this.hits.shift();
        const lastHit = this.hits.length ? f.t - this.hits[this.hits.length - 1] : 9; this.on = this.on ? lastHit < 1.7 : this.hits.length >= 3 && lastHit < .6; f.score = Math.min(1, this.hits.length / 5); f.kind = this.on ? 'music' : this.loudAgo < .6 ? 'noise' : 'quiet';
      } else if (c.mode === 'any') { let n = 0; for (const w of this.win.slice(-12)) if (w >= 0) n++; this.on = this.on ? this.loudAgo < 1.1 : n >= 6; f.score = n / 12; f.kind = this.on ? 'music' : 'quiet'; if (this.on && loud && f.hit > 8 && this.sinceNote > .25) { f.note = 55 + Math.round(f.t * 7) % 17; this.sinceNote = 0; } }
      else {
        let n = 0, s = 0, rn = 0, rs = 0; this.win.forEach((w, i) => { if (w >= 0) { n++; s += w; if (i >= this.win.length - 20) { rn++; rs += w; } } }); this.toned = Math.max(0, Math.min(25, (this.toned || 0) + (loud ? (f.voiced > .1 ? 1 : -.7) : 0))); const all = n ? s / n : 0, recent = rn ? rs / rn : 0; f.score = Math.max(0, all);
        if (this.on) { if (this.loudAgo > 1.1 || (n > 30 && all < c.steadyNeed * .7)) this.on = false; } else if (loud && rn >= 12 && recent >= Math.min(.8, c.steadyNeed + .18) && s >= 8) this.on = true;
        f.kind = this.on ? 'music' : this.loudAgo > .9 ? 'quiet' : n >= 16 ? (this.toned > (this.kind === 'talk' ? 1 : 5) ? 'talk' : 'noise') : this.kind === 'music' ? 'quiet' : this.kind;
        if (loud && f.pitch != null) { if (f.pitch === this.lastPitch) this.pitchFor += dt; else { this.lastPitch = f.pitch; this.pitchFor = 0; this.sung = false; } if (!this.sung && this.pitchFor >= .04 && this.sinceNote > .18) { this.sung = true; this.sinceNote = 0; if (this.on) f.note = f.pitch; } } else if (!loud) { this.lastPitch = -1; }
      }
      f.loud = loud; f.kind = this.kind = f.kind; f.on = this.on; delete f.mag; return f;
    }
  }

  /* The practice clock. Playing time grows with music only. A pause shorter than the grace time (page turn) is added
     when the music comes back; a longer one never counts. */
  class Clock {
    constructor(o) { o = o || {}; this.goal = (o.goal || 20) * 60; this.grace = o.grace == null ? 5 : o.grace; this.played = o.played || 0; this.total = o.total || 0; this.gap = 0; this.state = 'ready'; this.why = 'quiet'; this.spans = o.spans || []; this.run = 0; this.best = o.best || 0; this.done = this.played >= this.goal; this.reasons = { quiet: 0, talk: 0, noise: 0 }; }
    mark(kind, dt) { const s = this.spans, l = s[s.length - 1]; if (l && l[0] === kind) l[1] += dt; else s.push([kind, dt]); }
    /* kind: 'music' | 'talk' | 'noise' | 'quiet'. credit: seconds of sound the ear needed before it was sure. */
    tick(kind, dt, credit) {
      this.total += dt; const was = this.state, ev = [];
      if (kind === 'music') {
        if (was !== 'play') { const short = was === 'grace' && this.gap <= this.grace; const add = short ? this.gap : Math.min(credit || 0, this.gap); if (add > 0) { this.played += add; this.run = short ? this.run + add : add; this.take(add); this.hold = 0; if (short && this.gap > 1) ev.push('pageturn'); } else this.run = 0; ev.push('go'); this.gap = 0; }
        this.state = 'play'; this.played += dt; this.run += dt; this.best = Math.max(this.best, this.run); this.mark('music', dt);
      } else { this.gap += dt; if (kind !== 'quiet') { this.why = kind; this.hold = 2.2; } else if ((this.hold = (this.hold || 0) - dt) <= 0) this.why = 'quiet'; this.mark(kind, dt); if (was === 'play') { this.state = this.grace > 0 ? 'grace' : 'rest'; ev.push('hush'); } if (this.state === 'grace' && this.gap > this.grace) { this.state = 'rest'; ev.push('sit'); } if (this.state === 'ready' || this.state === 'rest') this.reasons[kind] = (this.reasons[kind] || 0) + dt; }
      if (!this.done && this.played >= this.goal) { this.done = true; ev.push('summit'); } return ev;
    }
    /* repaint the end of the ribbon as music */
    take(sec) { const s = this.spans; let left = sec; while (left > 1e-6 && s.length && s[s.length - 1][0] !== 'music') { const l = s[s.length - 1], c = Math.min(left, l[1]); l[1] -= c; left -= c; if (l[1] < 1e-6) s.pop(); } const l = s[s.length - 1], got = sec - left; if (l && l[0] === 'music') l[1] += got; else s.push(['music', got]); }
    get progress() { return Math.min(1, this.played / this.goal); }
  }
  const CREDIT = { tune: .75, drums: .8, any: .4 };
  const camps = goalMin => goalMin <= 5 ? 1 : goalMin <= 10 ? 2 : goalMin <= 25 ? 3 : goalMin <= 40 ? 4 : 5;
  const clockText = s => { s = Math.max(0, Math.floor(s + 1e-6)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  return { Analyser, Setup, Ear, Clock, CREDIT, DEFAULT, camps, clockText, dB };
});
