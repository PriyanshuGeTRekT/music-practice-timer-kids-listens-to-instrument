/* TuneClimber synth: makes every sound of the demo and of the tests. No recordings are used.
   Works in the browser (window.TuneSynth) and in Node (require). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.TuneSynth = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* A small tune: chord by chord, mostly steps, with a left hand. Returns [{t, d, m, v}] in seconds and MIDI notes. */
  function tune(seconds, o) {
    o = o || {}; const r = rng(o.seed || 5), beat = 60 / (o.bpm || 96), key = o.key || 60, hand = o.leftHand !== false, out = [];
    const scale = [0, 2, 4, 5, 7, 9, 11], deg = d => key + 12 * Math.floor(d / 7) + scale[((d % 7) + 7) % 7];
    const chords = [0, 5, 3, 4, 0, 3, 4, 0], rhythms = [[1, 1, 1, 1], [1, .5, .5, 1, 1], [.5, .5, 1, .5, .5, 1], [1.5, .5, 1, 1], [2, 1, 1]];
    let t = 0, d = 4, bar = 0;
    while (t < seconds - .05) {
      const c = chords[bar % 8], last = bar % 8 === 7, rh = last ? [1, 1, 2] : rhythms[Math.floor(r() * rhythms.length)]; let b = 0;
      if (hand) [0, 2, 4].forEach((k, i) => { const at = t + (i === 0 ? 0 : i === 1 ? 1 : 2) * beat; if (at < seconds - .1) out.push({ t: at, d: Math.min((i === 2 ? 2 : 1) * beat, seconds - at), m: deg(c + k) - 12, v: .42 }); });
      rh.forEach((len, i) => {
        if (b === 0) { const opts = [c, c + 2, c + 4, c + 7].map(x => x > 9 ? x - 7 : x); d = opts.reduce((a, x) => Math.abs(x - d) < Math.abs(a - d) ? x : a, opts[0]); }
        else d += r() < .72 ? (r() < .5 ? 1 : -1) : (r() < .5 ? 2 : -2);
        if (d > 9) d -= 3; if (d < 0) d += 3; if (last && i === rh.length - 1) d = 7;
        const at = t + b * beat; if (at < seconds - .1) out.push({ t: at, d: Math.min(len * beat * .96, seconds - at), m: deg(d), v: .8 + r() * .2 }); b += len;
      });
      t += 4 * beat; bar++;
    }
    return out;
  }

  function addNote(buf, sr, n, inst, gain) {
    const f = hz(n.m), i0 = Math.round(n.t * sr), bowed = inst === 'violin' || inst === 'recorder', tail = inst === 'piano' ? .35 : .09, len = Math.min(buf.length - i0, Math.round((n.d + tail) * sr));
    const H = inst === 'recorder' ? [1, .12, .22, .04] : inst === 'violin' ? [1, .75, .62, .5, .34, .3, .2, .16, .12, .1] : [1, .62, .36, .24, .13, .09, .05, .03];
    const ph = new Float64Array(H.length), a = gain * n.v;
    for (let i = 0; i < len; i++) {
      const s = i / sr, up = bowed ? Math.min(1, s / .07) : Math.min(1, s / .004), off = s > n.d ? Math.max(0, 1 - (s - n.d) / tail) : 1;
      const vib = inst === 'violin' ? 1 + .009 * Math.min(1, s / .25) * Math.sin(2 * Math.PI * 5.4 * s) : inst === 'recorder' ? 1 + .002 * Math.sin(2 * Math.PI * 4.6 * s) : 1;
      let x = 0;
      for (let h = 0; h < H.length; h++) {
        const k = h + 1, fh = f * k * vib * (inst === 'piano' ? Math.sqrt(1 + .0004 * k * k) : 1); if (fh > sr * .45) break;
        ph[h] += 2 * Math.PI * fh / sr; x += H[h] * Math.sin(ph[h]) * (bowed ? 1 : Math.exp(-s * (1.1 + .55 * h) * Math.pow(f / 260, .4)));
      }
      buf[i0 + i] += a * up * off * off * x;
    }
  }
  function music(seconds, o) {
    o = o || {}; const sr = o.sampleRate || 48000, buf = new Float32Array(Math.round(seconds * sr)), inst = o.instrument || 'piano';
    const notes = tune(seconds, { seed: o.seed, bpm: o.bpm, key: o.key || (inst === 'recorder' ? 72 : inst === 'violin' ? 67 : 60), leftHand: inst === 'piano' });
    notes.forEach(n => addNote(buf, sr, n, inst, (o.gain || .16))); buf.notes = notes; return buf;
  }
  function drums(seconds, o) {
    o = o || {}; const sr = o.sampleRate || 48000, buf = new Float32Array(Math.round(seconds * sr)), r = rng(o.seed || 9), g = o.gain || .5, step = 60 / (o.bpm || 92) / 2;
    const pat = [['k'], ['h'], ['s', 'h'], ['h'], ['k'], ['k', 'h'], ['s', 'h'], ['h']]; let k = 0;
    for (let t = 0; t < seconds - .05; t += step, k++) for (const d of (k % 32 > 27 ? ['s'] : pat[k % 8])) {
      const i0 = Math.round(t * sr), len = Math.min(buf.length - i0, Math.round((d === 'k' ? .28 : d === 's' ? .2 : .06) * sr)); let ph = 0, lp = 0;
      for (let i = 0; i < len; i++) { const s = i / sr, w = r() * 2 - 1; let x;
        if (d === 'k') { ph += 2 * Math.PI * (52 + 110 * Math.exp(-s * 32)) / sr; x = Math.sin(ph) * Math.exp(-s * 15) + .3 * w * Math.exp(-s * 260); }
        else if (d === 's') { ph += 2 * Math.PI * 188 / sr; x = .75 * w * Math.exp(-s * 21) + .5 * Math.sin(ph) * Math.exp(-s * 26); }
        else { lp += .5 * (w - lp); x = .4 * (w - lp) * Math.exp(-s * 70); }
        buf[i0 + i] += g * x; }
    }
    return buf;
  }
  /* Nonsense chatter: a gliding voice through moving mouth shapes, with breaths and hisses. It only sounds like talking. */
  function chatter(seconds, o) {
    o = o || {}; const sr = o.sampleRate || 48000, buf = new Float32Array(Math.round(seconds * sr)), r = rng(o.seed || 21), base = o.pitch || 215, g = o.gain || .3;
    const V = [[310, 2300, 3000], [540, 1850, 2500], [760, 1300, 2500], [500, 950, 2450], [340, 850, 2300], [640, 1150, 2450]];
    let t = .05, F = V[2].slice(), ph = 0, st = [[0, 0], [0, 0], [0, 0]], f0 = base;
    while (t < seconds - .3) {
      const words = 5 + Math.floor(r() * 9), top = base * (1.12 + r() * .25);
      for (let k = 0; k < words && t < seconds - .3; k++) {
        const d = .1 + r() * .13, tgt = V[Math.floor(r() * V.length)], from = F.slice(), a0 = f0, a1 = (top - (top - base * .82) * k / words) * (.86 + r() * .3), i0 = Math.round(t * sr), n = Math.min(buf.length - i0, Math.round(d * sr)), hiss = r() < .32;
        if (hiss) { let p = 0; const h = Math.min(buf.length - i0, Math.round(.07 * sr)); for (let i = 0; i < h; i++) { const w = r() * 2 - 1; buf[i0 + i] += g * .16 * (w - p) * Math.sin(Math.PI * i / h); p = w; } t += .06; }
        const j0 = Math.round(t * sr), y0 = [0, 0, 0];
        for (let i = 0; i < n && j0 + i < buf.length; i++) {
          const u = i / n, e = Math.min(1, u * 1.8), pitch = a0 + (a1 - a0) * e + base * .05 * Math.sin(Math.PI * u); ph += pitch / sr; if (ph >= 1) ph -= 1;
          const src = ph < .6 ? Math.sin(Math.PI * ph / .6) - .6 : -.6; let x = 0;
          for (let q = 0; q < 3; q++) { const f = from[q] + (tgt[q] - from[q]) * Math.min(1, u * 2.2), bw = 70 + 45 * q, rr = Math.exp(-Math.PI * bw / sr), c = 2 * rr * Math.cos(2 * Math.PI * f / sr), y = (1 - rr) * src * 2.2 + c * st[q][0] - rr * rr * st[q][1]; st[q][1] = st[q][0]; st[q][0] = y; x += y * [1, .6, .3][q]; }
          buf[j0 + i] += g * x * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .6; }
        F = tgt.slice(); f0 = a1; t += d + (r() < .2 ? .07 : .012);
      }
      t += .25 + r() * .5;
    }
    let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x)); if (m) for (let i = 0; i < buf.length; i++) buf[i] *= g / m; return buf;
  }
  function room(seconds, o) { o = o || {}; const sr = o.sampleRate || 48000, buf = new Float32Array(Math.round(seconds * sr)), r = rng(o.seed || 3), g = o.gain || .004; let a = 0, b = 0; for (let i = 0; i < buf.length; i++) { const w = r() * 2 - 1; a += .04 * (w - a); b += .3 * (w - b); buf[i] = g * (a * 3 + b * .5 + (o.hum ? .5 * Math.sin(2 * Math.PI * 100 * i / sr) : 0)); } return buf; }
  function mix(sampleRate, seconds, parts) { const out = new Float32Array(Math.round(seconds * sampleRate)); for (const [at, b, g] of parts) { const i0 = Math.round(at * sampleRate), k = g == null ? 1 : g; for (let i = 0; i < b.length && i0 + i < out.length; i++) out[i0 + i] += b[i] * k; } return out; }
  function wav(f32, sampleRate) { const n = f32.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }; s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f32[i])) * 32767, true); return b; }
  return { rng, hz, tune, music, drums, chatter, room, mix, wav };
});
