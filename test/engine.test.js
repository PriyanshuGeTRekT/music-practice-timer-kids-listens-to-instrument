// Run with: node test/engine.test.js
// All sounds are generated here (js/synth.js), nothing is recorded or downloaded.
const E = require('../js/engine.js'), S = require('../js/synth.js'), L = require('../js/log.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok    ' : '  FAIL  ') + m); if (!c) fails++; };
const SR = 48000, room = (s, o) => S.room(s, Object.assign({ gain: .003 }, o));
const over = (sec, parts, o) => { const r = room(sec, o); return S.mix((o && o.sampleRate) || SR, sec, [[0, r], ...parts]); };
function calibrate(mode, playing, sr) { sr = sr || SR; const s = new E.Setup(sr, mode); s.push(room(4, { seed: 8, sampleRate: sr })); s.toPlaying(); s.push(S.mix(sr, 6, [[0, room(6, { seed: 5, sampleRate: sr })], [0, playing]])); return s.result(); }
function run(x, cal, o, sr) { const ear = new E.Ear(sr || SR, cal), c = new E.Clock(Object.assign({ goal: 20 }, o)), log = []; for (let i = 0; i < x.length; i += 2048) for (const f of ear.push(x.subarray(i, i + 2048))) { const ev = c.tick(f.kind, ear.an.dt); log.push([c.total, c.state, f.kind, c.played]); for (const e of ev) log[log.length - 1].push(e); } c.log = log; return c; }

console.log('What counts as playing (30 seconds each)');
for (const inst of ['piano', 'violin', 'recorder']) for (const bpm of [60, 96, 140]) { const m = S.music(30, { instrument: inst, bpm, seed: bpm }), cal = calibrate('tune', S.music(6, { instrument: inst })), c = run(over(34, [[1, m]]), cal); ok(cal.ok && !cal.problem && Math.abs(c.played - 30) < 2.5, `${inst} at ${bpm} bpm: ${c.played.toFixed(1)} s counted`); }
/* a held tone that swings around its pitch 5.5 times a second, as string and wind players do */
const swinging = (sec, bpm, depth) => { const x = new Float32Array(sec * SR), tune = [523, 587, 659, 698, 784, 659, 587, 494], len = 60 / bpm; let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, n = Math.floor(t / len), u = t - n * len; ph += 2 * Math.PI * tune[n % 8] * (1 + depth * Math.sin(2 * Math.PI * 5.5 * t)) / SR; x[i] = .12 * Math.min(1, u / .03) * Math.min(1, (len - u) / .04) * (Math.sin(ph) + .3 * Math.sin(2 * ph) + .1 * Math.sin(3 * ph)); } return x; };
for (const bpm of [40, 60, 90]) for (const depth of [.012, .02, .03]) { const c = run(over(34, [[1, swinging(30, bpm, depth)]]), { line: -46 }); ok(Math.abs(c.played - 30) < 2.5, `strong vibrato (${depth * 100}% up and down) at ${bpm} bpm: ${c.played.toFixed(1)} s counted`); }
for (const sr of [16000, 44100]) { const c = run(over(34, [[1, S.music(30, { sampleRate: sr })]], { sampleRate: sr }), calibrate('tune', S.music(6, { sampleRate: sr }), sr), {}, sr); ok(Math.abs(c.played - 30) < 2.5, `piano at ${sr} Hz sample rate: ${c.played.toFixed(1)} s`); }
const cal = calibrate('tune', S.music(6));
for (const [pitch, seed] of [[115, 1], [215, 2], [300, 3], [340, 4]]) { const c = run(over(60, [[0, S.chatter(60, { pitch, seed })]]), cal); ok(c.played < 4, `chatter around ${pitch} Hz: ${c.played.toFixed(1)} of 60 s counted`); }
{ const c = run(room(60, { gain: .006, hum: 1 }), cal); ok(c.played === 0, `room noise with a hum: ${c.played.toFixed(1)} s counted`); }
{ const share = (x, kind) => { const fs = new E.Ear(SR, { line: -48 }).push(x).slice(25); return fs.filter(f => f.kind === kind).length / fs.length; }; const h = share(room(20, { gain: .1 }), 'noise'), t = Math.min(...[1, 2, 9, 21].map(seed => share(S.chatter(20, { seed }), 'talk'))); ok(h > .95, `loud hiss is called noise, not talking: ${(h * 100).toFixed(0)}% of the time`); ok(t > .9, `chatter is called talking: at least ${(t * 100).toFixed(0)}% of the time`); }
const dcal = calibrate('drums', S.drums(6));
{ const c = run(over(34, [[1, S.drums(30)]]), dcal); ok(!dcal.problem && Math.abs(c.played - 30) < 3, `drum mode, drums: ${c.played.toFixed(1)} s`); const t = run(over(60, [[0, S.chatter(60)]]), dcal); ok(t.played < 6, `drum mode, chatter: ${t.played.toFixed(1)} of 60 s`); }

console.log('A test recording: 3 minutes of playing and 2 minutes of silence and chatter');
{ const x = over(300, [[3, S.music(70, { seed: 1 })], [90, S.chatter(25)], [118, S.music(60, { seed: 2 })], [200, S.music(50, { seed: 3 })], [262, S.chatter(20, { seed: 9 })]]), c = run(x, cal, { grace: 5 }); ok(Math.abs(c.played - 180) <= 5, `counted ${c.played.toFixed(1)} s of 180 s, total ${c.total.toFixed(1)} s`); ok(Math.abs(c.total - 300) < .2, 'the total clock ran the whole time'); ok(Math.abs(c.spans.reduce((s, a) => s + a[1], 0) - c.total) < .1, 'the ribbon adds up to the total'); }

console.log('Stopping, page turns and the goal');
{ const c = run(over(40, [[1, S.music(15)]]), cal, { grace: 5 }), last = c.log.filter(r => r[1] === 'play').pop()[0], sit = c.log.find(r => r.includes('sit'))[0]; ok(last < 17.6, `the clock stopped ${(last - 16).toFixed(1)} s after the last note`); ok(sit > 16 && sit < 22.8, `the climber sat down ${(sit - 16).toFixed(1)} s after the last note (grace time 5 s)`); }
{ const c = run(over(40, [[1, S.music(15)], [19.5, S.music(15, { seed: 8 })]]), cal, { grace: 5 }); ok(Math.abs(c.played - 33.5) < 2 && c.log.some(r => r.includes('pageturn')), `a 3.5 s page turn is counted: ${c.played.toFixed(1)} s`); }
{ const c = run(over(50, [[1, S.music(15)], [28, S.music(15, { seed: 8 })]]), cal, { grace: 5 }); ok(Math.abs(c.played - 30) < 3, `a 12 s break is not counted: ${c.played.toFixed(1)} s`); let mono = true, p = 0; c.log.forEach(r => { if (r[3] < p) mono = false; p = r[3]; }); ok(mono, 'the playing clock never runs backwards'); }
{ const c = new E.Clock({ goal: 5 }); let n = 0; for (let i = 0; i < 320 * 25; i++) n += c.tick('music', .04).filter(e => e === 'summit').length; ok(n === 1 && c.progress === 1 && c.played > 319, 'the summit comes once and extra time still counts'); }

console.log('Quick set-up');
{ const s = new E.Setup(SR, 'tune'); s.push(room(4)); s.toPlaying(); s.push(room(6)); ok(s.result().problem === 'nothing', 'silence is not accepted as playing'); }
ok(calibrate('tune', S.music(6, { gain: .0011 })).problem != null, 'playing that is hardly louder than the room is refused');
{ const s = new E.Setup(SR, 'tune'); s.push(S.room(4, { gain: .4 })); s.toPlaying(); s.push(S.room(6, { gain: .4 })); ok(s.result().problem === 'loudroom', 'a very loud room is refused'); }
ok(calibrate('tune', S.drums(6)).problem === 'nottone', 'drums in note mode get a hint');
{ const c = run(over(34, [[1, S.music(30, { gain: .02 })]]), calibrate('tune', S.music(6, { gain: .02 }))); ok(Math.abs(c.played - 30) < 2.5, `soft playing after a set-up with soft playing: ${c.played.toFixed(1)} s`); }

console.log('Log');
{ const m = {}, st = { getItem: k => m[k] || null, setItem: (k, v) => { m[k] = v; } }, d = L.load(st); d.climbs.push({ id: 'a', ts: new Date(2026, 0, 5, 17).getTime(), goal: 20, played: 1210, total: 1600, best: 300, peak: 0, note: 'Scale, "C major"', spans: [] }); L.save(st, d); const e = L.load(st); ok(e.climbs.length === 1 && e.climbs[0].played === 1210, 'a climb survives saving and loading'); m[L.KEY] = '{broken'; ok(L.load(st).climbs.length === 0, 'broken data does not stop the app'); m[L.KEY] = JSON.stringify({ climbs: [{ ts: 'x' }, null, d.climbs[0]] }); ok(L.load(st).climbs.length === 1, 'bad entries are skipped');
  const csv = L.csv(d.climbs, [{ name: 'Mount Minuet' }]); ok(csv.includes('2026-01-05,17:00,Mount Minuet,20,20:10,26:40,1210,1600,yes,"Scale, ""C major"""'), 'CSV line is right'); ok(L.csv([Object.assign({}, d.climbs[0], { note: '=1+1' })], []).includes("'=1+1"), 'a note cannot become a spreadsheet formula');
  ok(L.weekStart(new Date(2026, 0, 4, 9).getTime()) === '2025-12-29' && L.weekStart(new Date(2026, 0, 5, 9).getTime()) === '2026-01-05', 'weeks start on Monday'); ok(L.stats(d.climbs, d.climbs[0].ts).peaks === 1, 'climbed mountains are counted'); const q = L.squeeze([['quiet', 3], ['talk', .4], ['music', 60], ['quiet', .8], ['music', 20]]); ok(q.length === 2 && Math.abs(q[1][1] - 80.8) < .01, 'tiny flickers are joined'); ok(L.example(Date.now()).every(c => c.example && c.played <= c.total && Math.abs(c.spans.reduce((s, a) => s + a[1], 0) - c.total) < 1), 'the example log adds up'); }
ok(E.clockText(3725) === '1:02:05' && E.clockText(59.9) === '0:59' && E.clockText(0) === '0:00', 'clock text');
console.log(fails ? `\n${fails} failed` : '\nAll good'); process.exit(fails ? 1 : 0);
