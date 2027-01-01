// Trilha e efeitos sintetizados em Web Audio: nenhuma amostra gravada, nada para baixar.
// "Meia-luz": tema original de 16 compassos, bossa lenta em ré maior, 92 bpm.
function createSound(make = () => new AudioContext({ latencyHint: 'interactive' })) {
  let C, master, music, fx, verb, duck, noise, timer, scene = 'menu', tension = 0, step = 0, nextAt = 0, chord, vol = { music: .5, fx: .8 };
  const BPM = 92, E8 = 60 / BPM / 2, hz = m => 440 * 2 ** ((m - 69) / 12);

  // ---- Partitura: [baixo, quinta, voz do violão] por compasso ----
  const CH = { D: [38, 45, [54, 57, 61, 64]], B7: [35, 42, [51, 57, 60, 66]], Em: [40, 47, [55, 59, 62, 66]], A13: [33, 40, [55, 61, 66, 71]], Fm: [42, 37, [52, 57, 61, 66]], G: [43, 38, [54, 59, 62, 66]], Gm: [43, 38, [52, 58, 62, 67]], As: [33, 40, [55, 62, 64, 71]], A7: [33, 40, [55, 61, 64, 69]] };
  const FORM = ['D', 'D', 'B7', 'Em', 'Em', 'A13', 'Fm/B7', 'Em/A7', 'G', 'Gm', 'Fm', 'B7', 'Em', 'As', 'D', 'A7'];
  // melodia: [tempo, nota, duração] em semínimas
  const TUNE = [[[.5, 78, .5], [1, 81, 1], [2.5, 78, .5], [3, 76, 1]], [[.5, 73, .5], [1, 76, 1.5], [3.5, 74, .5]], [[0, 75, 1.5], [1.5, 78, .5], [2, 81, 1], [3.5, 79, .5]], [[0, 78, 2], [2.5, 76, .5], [3, 71, 1]],
    [[.5, 79, .5], [1, 83, 1], [2.5, 81, .5], [3, 79, 1]], [[.5, 78, .5], [1, 76, 1], [2.5, 73, .5], [3, 71, 1]], [[0, 69, 1], [1.5, 73, .5], [2, 75, 1], [3.5, 78, .5]], [[0, 76, 2.5], [3, 73, 1]],
    [[0, 78, 1.5], [1.5, 79, .5], [2, 83, 2]], [[0, 82, 1.5], [1.5, 79, .5], [2, 76, 2]], [[0, 81, 1.5], [1.5, 76, .5], [2, 73, 2]], [[.5, 75, .5], [1, 78, .5], [1.5, 81, .5], [2, 84, 1], [3, 83, 1]],
    [[0, 79, 1.5], [1.5, 78, .5], [2, 76, 1], [3, 74, 1]], [[0, 74, 1.5], [1.5, 76, .5], [2, 79, 2]], [[0, 78, 3], [3.5, 76, .5]], [[0, 73, 1.5], [2, 69, 1], [3, 71, 1]]];
  const COMP = [[0, 3, 6], [2, 5]]; // colcheias do violão, padrão de dois compassos

  let seed = 7; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const strings = new Map();
  // Corda dedilhada (Karplus-Strong), calculada uma vez por nota
  function string(m) {
    if (strings.has(m)) return strings.get(m);
    const r = C.sampleRate, n = Math.round(r / hz(m)), len = Math.round(r * 1.9), b = C.createBuffer(1, len, r), d = b.getChannelData(0), ring = new Float32Array(n);
    let prev = 0; for (let i = 0; i < n; i++) { prev += .42 * ((rnd() * 2 - 1) - prev); ring[i] = prev; }
    const pick = Math.max(1, Math.round(n * .18)), loss = .996 - Math.max(0, m - 50) * .00012;
    for (let i = 0, j = 0; i < len; i++) { const k = (j + 1) % n, y = ring[j]; ring[j] = loss * (.5 * y + .5 * ring[k]); d[i] = y - .55 * ring[(j + n - pick) % n]; j = k; }
    let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); for (let i = 0; i < len; i++) d[i] *= .9 / top * Math.min(1, (len - i) / (r * .2));
    strings.set(m, b); return b;
  }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function out(bus, pan = 0, wet = 0) { const g = C.createGain(), p = C.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(bus); if (wet) { const w = C.createGain(); w.gain.value = wet; p.connect(w).connect(bus === music ? verb.m : verb.f); } return g; }
  function osc(f, t, a, d, peak, to, type = 'sine', bend) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + d * .6); env(g, t, a, peak, d); o.connect(g).connect(to); o.start(t); o.stop(t + a + d + .02); return o; }
  function hiss(t, d, peak, f, q, to, type = 'bandpass') { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, .002, peak, d); s.connect(b).connect(g).connect(to); s.start(t, rnd() * .8); s.stop(t + d + .03); }

  const guitar = (t, m, v, pan) => { const s = C.createBufferSource(), g = out(music, pan, .22); s.buffer = string(m); g.gain.value = v; s.connect(g); s.start(t); };
  // Vibrafone: fundamental + 4º parcial, com trêmulo lento
  function vibes(t, m, len, v) { const g = out(music, .18, .45), trem = C.createGain(), l = C.createOscillator(), a = C.createGain(); l.frequency.value = 4.6; a.gain.value = .18; trem.gain.value = .82; l.connect(a).connect(trem.gain); l.start(t); l.stop(t + len + 1.6); trem.connect(g); osc(hz(m), t, .004, len + 1.3, v, trem); osc(hz(m) * 4, t, .002, .35, v * .22, trem); osc(hz(m) * 2, t, .003, .8, v * .1, trem); }
  const bass = (t, m, v) => { const g = out(music, 0, .03); osc(hz(m), t, .012, .55, v, g, 'triangle'); osc(hz(m) * 2, t, .006, .2, v * .25, g); };
  function pad(t, notes, len, v) { const f = C.createBiquadFilter(), g = C.createGain(); f.type = 'lowpass'; f.frequency.value = 620; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(.0001, t + len * 1.1); f.connect(g).connect(out(music, -.1, .5)); for (const m of notes) for (const c of [-5, 5]) { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + len * 1.12); } }

  // Camadas por cena; a tensão (pouco tempo, xeque) troca a melodia por pulso grave
  const LAYERS = { menu: { guitar: 1, bass: 1, perc: .6, tune: () => true }, game: { guitar: .8, bass: .9, perc: .8, tune: n => n % 32 >= 16 }, study: { guitar: .55, bass: .5, perc: 0, tune: () => false, pulse: 1 } };
  function play8(n, t) {
    const bar = Math.floor(n / 8), e = n % 8, L = LAYERS[scene], f = FORM[bar % 16].split('/'), name = f[f.length > 1 && e >= 4 ? 1 : 0], c = CH[name];
    chord = c; const j = () => (rnd() - .5) * .012, hot = tension > .5;
    if (e === 0 || (f.length > 1 && e === 4)) pad(t, c[2].slice(0, 3), E8 * (f.length > 1 ? 4 : 8), hot ? .035 : .018);
    if (COMP[bar % 2].includes(e)) c[2].forEach((m, i) => guitar(t + i * .009 + j() * .5, m, (.13 + rnd() * .03) * L.guitar, -.28));
    if (e === 0) bass(t, c[0], .3 * L.bass); if (e === 3 || e === 4) bass(t, e === 4 ? c[1] : c[0], (e === 4 ? .24 : .1) * L.bass);
    if (L.perc) { hiss(t + Math.max(0, j()), .05, (e % 2 ? .022 : .04) * L.perc, 7200, .8, out(music, .35)); if ([0, 3, 6].includes(bar % 2 ? e + 1 : e)) hiss(t, .035, .09 * L.perc, 1900, 7, out(music, -.4, .15)); }
    if (L.pulse) { const k = [0, 2, 1, 3, 2, 0, 3, 1][e]; osc(hz(c[2][k] + 12), t, .004, .4, .045, out(music, e % 2 ? .3 : -.3, .4)); }
    if (L.tune(bar) && !hot) for (const [b, m, len] of TUNE[bar % 16]) if (Math.floor(b * 2) === e) vibes(t + Math.max(0, j()), m, len / 2, .13);
    if (hot && e % 2 === 0) { osc(70, t, .004, .2, e % 4 ? .18 : .3, out(music), 'sine', 42); if (e % 4 === 2) vibes(t, c[2][1] + 12, .2, .06); }
  }
  function ahead() { if (C.state !== 'running') return; if (nextAt < C.currentTime) nextAt = C.currentTime + .06; while (nextAt < C.currentTime + .35) { play8(step++, nextAt); nextAt += E8; } }

  function boot() {
    if (C) return; C = make();
    const lim = C.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18;
    master = C.createGain(); master.gain.value = .9; master.connect(lim).connect(C.destination);
    duck = C.createGain(); duck.connect(master); music = C.createGain(); music.connect(duck); fx = C.createGain(); fx.connect(master);
    const r = C.sampleRate, ir = C.createBuffer(2, r * 1.7, r); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * (1 - i / d.length) ** 3.2; }
    verb = {}; for (const [k, to] of [['m', duck], ['f', master]]) { const v = C.createConvolver(), g = C.createGain(); v.buffer = ir; g.gain.value = .7; verb[k] = C.createGain(); verb[k].connect(v).connect(g).connect(to); }
    noise = C.createBuffer(1, r, r); const d = noise.getChannelData(0); for (let i = 0; i < r; i++) d[i] = rnd() * 2 - 1;
    chord = CH.D; volume(vol.music, vol.fx);
  }
  function volume(m, f) { vol = { music: m, fx: f }; if (!C) return; music.gain.setTargetAtTime(m * m * 4.6, C.currentTime, .05); verb.m.gain.setTargetAtTime(m * m * 4.6, C.currentTime, .05); fx.gain.setTargetAtTime(f * f * 1.9, C.currentTime, .02); verb.f.gain.setTargetAtTime(f * f * 1.9, C.currentTime, .02); }
  function wake() { try { boot(); if (C.state !== 'running' && C.resume) C.resume(); if (!timer && !document.hidden) timer = setInterval(ahead, 90); } catch {} }
  function sleep() { clearInterval(timer); timer = 0; if (C && C.state === 'running') C.suspend(); }
  function dip(t, d = .5) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.35, t, .03); duck.gain.setTargetAtTime(1, t + d, .35); }

  // ---- Efeitos. Madeira: clique de ruído + ressonância; quanto mais pesada a peça, mais grave ----
  const WOOD = [0, 430, 350, 380, 235, 285, 205];
  const wood = (t, type, v, pan) => { const g = out(fx, pan, .1), f = WOOD[type]; hiss(t, .018, v * .8, f * 7, 1.2, g); osc(f, t, .001, .09, v, g, 'sine', f * .82); osc(f * 2.76, t, .001, .045, v * .4, g); osc(f * .5, t, .002, .12, v * .45, g, 'sine', f * .4); };
  const bell = (t, m, v, d = .9, pan = 0) => { const g = out(fx, pan, .4); osc(hz(m), t, .003, d, v, g); osc(hz(m) * 2.01, t, .002, d * .5, v * .35, g); osc(hz(m) * 5.4, t, .001, .1, v * .18, g); };
  const tones = () => chord[2].map(m => m + 12);
  const FX = {
    pick: (t, o) => { hiss(t, .012, .12, 3200, 2, out(fx, o.pan)); osc(620, t, .001, .03, .08, out(fx, o.pan)); },
    move: (t, o) => { if (o.type === 4) hiss(t - .1, .11, .07, 520, 1, out(fx, o.pan)); if (o.type === 2) hiss(t - .13, .12, .05, 1500, .7, out(fx, o.pan)); wood(t, o.type, .5, o.pan); },
    take: (t, o) => { wood(t, o.type, .62, o.pan); hiss(t, .05, .42, 1400, .8, out(fx, o.pan, .2)); osc(150, t, .001, .17, .55, out(fx, o.pan), 'sine', 55); wood(t + .11, o.hit || 1, .2, o.pan * .6); wood(t + .19, o.hit || 1, .09, o.pan * .4); },
    castle: (t, o) => { wood(t, 6, .5, o.pan); wood(t + .15, 4, .55, o.pan); },
    check: t => { dip(t); bell(t, 81, .2); bell(t + .1, 87, .22, 1.1); },
    promo: t => { dip(t, .8); [0, 1, 2, 3].forEach(i => bell(t + i * .075, tones()[i] + 5, .16, .8, i * .2 - .3)); hiss(t, .5, .05, 6500, .6, out(fx, 0, .5)); },
    good: t => { const c = tones(); bell(t, c[1], .2, .6); bell(t + .09, c[3], .22, .9); },
    bad: t => { osc(196, t, .006, .2, .24, out(fx, 0, .1), 'triangle', 176); osc(147, t + .13, .006, .32, .26, out(fx, 0, .1), 'triangle', 126); },
    hint: t => bell(t, tones()[2] + 12, .12, .7), warn: t => { dip(t); [0, .13].forEach(d => osc(294, t + d, .004, .14, .32, out(fx, 0, .2), 'triangle')); },
    tap: t => { osc(520, t, .001, .035, .12, out(fx)); hiss(t, .01, .08, 2500, 1, out(fx)); }, tick: t => { hiss(t, .025, .5, 2600, 3, out(fx)); osc(1150, t, .001, .04, .09, out(fx)); },
    win: t => { dip(t, 1.8); [62, 66, 69, 73, 74, 78, 81].forEach((m, i) => bell(t + i * .085, m, .17, 1.3, i * .12 - .36)); [50, 57, 62, 66, 73].forEach(m => { const s = C.createBufferSource(), g = out(fx, 0, .4); s.buffer = string(m); g.gain.value = .25; s.connect(g); s.start(t + .62); }); },
    lose: t => { dip(t, 1.6); [66, 64, 61, 58].forEach((m, i) => bell(t + i * .2, m, .17, 1)); osc(58, t + .6, .01, .9, .35, out(fx, 0, .3)); },
    draw: t => { dip(t, 1); [62, 69, 64].forEach((m, i) => bell(t + i * .15, m, .16, 1)); },
    deal: t => { for (let i = 0; i < 8; i++) wood(t + i * .032, 1 + i % 4, .12 + i * .012, i / 4 - 1); }
  };
  const fire = (k, o = {}, at = 0) => { if (!vol.fx || !C || C.state !== 'running') return; try { FX[k](C.currentTime + .005 + Math.max(0, at) / 1000, { pan: 0, type: 1, ...o }); } catch {} };
  return { wake, sleep, volume, fx: fire, scene: s => { if (s !== scene) { scene = s; step = Math.ceil(step / 8) * 8; } }, tension: v => tension = v,
    // usado pelos testes: renderiza fora de tempo real
    render(ctx, what, secs) { make = () => ctx; boot(); if (FX[what]) FX[what](.2, { pan: 0, type: 4, hit: 2 }); else { scene = what.split('!')[0]; tension = what.includes('!') ? 1 : 0; for (let n = 0, t = .05; t < secs; n++, t += E8) play8(n, t); } return ctx.startRendering(); } };
}
