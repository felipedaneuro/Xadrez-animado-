// node tests/run.js [parte] — partes: regras livro cores taticas0 taticas1 taticas2 finais niveis. Podem rodar em paralelo.
const assert = require('assert'), E = require('../js/engine.js')(), { OPENINGS, FINALS } = require('../js/data.js'), PUZZLES = require('../js/puzzles.js');
const only = process.argv[2], part = (n, f) => { if (!only || only === n) { f(); console.log('ok', n); } };
part('regras', () => {
  function perft(p, d) { if (!d) return 1; let n = 0; for (const m of E.legal(p)) { E.make(p, m); n += perft(p, d - 1); E.unmake(p); } return n; }
  for (const [fen, want] of [[E.START, [20, 400, 8902, 197281]], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]]])
    want.forEach((n, i) => assert.strictEqual(perft(E.parse(fen), i + 1), n, fen + ' d' + (i + 1)));
  const p = E.parse(); for (let i = 0; i < 120 && !E.outcome(p); i++) { const l = E.legal(p); E.make(p, l[i * 7919 % l.length]); const q = E.parse(E.fen(p)); assert(q.h1 === p.h1 && q.h2 === p.h2, 'hash'); }
  assert.strictEqual(E.outcome(E.replay(E.START, ['f2f3', 'e7e5', 'g2g4', 'd8h4'])), 'mate');
  assert.strictEqual(E.outcome(E.parse('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate');
  assert.strictEqual(E.outcome(E.parse('7k/8/6K1/8/8/8/8/5N2 w - - 0 1')), 'material');
  assert.strictEqual(E.outcome(E.replay(E.START, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'])), 'repetition');
  // peças penduradas: bispo b5 atacado por peão e cavalo e5 sem defesa
  const q = E.parse('r1bqkbnr/1ppp1ppp/p1n5/1B2N3/4P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 1'); assert.deepStrictEqual(E.loose(q, 1).map(E.name).sort(), ['b5', 'e5']);
});
part('livro', () => { for (const [n, l] of OPENINGS) { const p = E.parse(); for (const u of l) { const m = E.find(p, u); assert(m, n + ' ' + u); E.make(p, m); } } });
for (const k of [0, 1, 2]) part('taticas' + k, () => {
  let bad = 0, n = 0; PUZZLES.forEach(([fen, t, u], i) => { if (i % 3 !== k) return; n++; const p = E.parse(fen), m = E.find(p, u);
    if (t[0] === 'm') { const d = +t[1]; if (!E.keepsMate(p, m, d) || (d > 1 && E.matesIn(p, d - 1)) || E.legal(p).filter(x => E.keepsMate(p, x, d)).length !== 1) { bad++; console.log('FALHA', i, t, fen); } return; }
    const v = () => { const s = -E.best(p, 5, 700).score; E.unmake(p); return s; }; E.make(p, m); const a = v(); if (a < 60 || E.rival(p, u, a - 50, 5, 700)) { bad++; console.log('FALHA', i, t, a, fen); } });
  console.log(n, 'táticas'); assert(!bad, bad + ' inválidas');
});
part('finais', () => { for (const f of FINALS) { const p = E.parse(f.fen); let o; while (!(o = E.outcome(p)) && p.stack.length < 130) E.make(p, E.find(p, E.best(p, 9, 130).move)); const r = o === 'mate' ? (p.side === f.me ? 0 : 1) : .5; console.log(f.name, o, p.stack.length, 'lances'); assert(o && r >= f.goal, f.name); } });
part('niveis', () => { let w = 0; for (let g = 0; g < 4; g++) { const p = E.parse(), me = g % 2 ? -1 : 1; let o; while (!(o = E.outcome(p)) && p.full < 120) E.make(p, E.find(p, E.choose(p, p.side === me ? 2 : 0))); if (o === 'mate' && p.side !== me) w++; } console.log('nível 3 venceu o nível 1:', w, 'de 4'); assert(w >= 3); });
part('cores', () => {
  const css = require('fs').readFileSync(__dirname + '/../css/style.css', 'utf8'), v = {};
  for (const [, n, a, b] of css.matchAll(/--([\w-]+):light-dark\((#\w{6}),(#\w{6})\)/g)) v[n] = [a, b];
  const L = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const R = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const need = [['ring', 'sq1', 3], ['ring', 'sq2', 3], ['ring', 'sel', 3], ['aim', 'sq1', 3], ['aim', 'sq2', 3], ['aim', 'to', 3], ['aim', 'from', 3], ['chk-l', 'sq1', 3], ['chk-l', 'sq2', 3], ['ink', 'bg', 7], ...['dim', 'on-t', 'green-t', 'red-t', 'gold-t', 'fire-t', 'mint-t'].map(t => [t, 'bg', 4.5]), ['on-t', 'on', 4.5], ['dim', 'sheet', 4.5], ['co1', 'sq1', 3], ['co2', 'sq2', 3]];
  // contorno OU miolo da peça precisa destacar do fundo em que ela pode estar
  for (const bg of ['sq1', 'sq2', 'sel', 'from', 'to', 'chk']) for (const p of ['w', 'b']) need.push([[p, p + '-o'], bg, 3]);
  let bad = 0; [0, 1].forEach(t => need.forEach(([a, b, min]) => { const r = Math.max(...[].concat(a).map(x => R(v[x][t], v[b][t]))); if (r < min) { bad++; console.log('FALHA', t ? 'escuro' : 'claro', a, b, r.toFixed(2), '<', min); } if (a === 'ring') console.log(t ? 'escuro' : 'claro', a, b, r.toFixed(1)); })); assert(!bad);
});
