// node tests/run.js [regras|trilha|niveis] — sem argumento roda tudo; as partes podem rodar em paralelo
const assert = require('assert'), E = require('../js/engine.js')(), { UNITS } = require('../js/data.js');
const only = process.argv[2], part = (n, f) => { if (!only || only === n) f(); };
function perft(p, d) { if (!d) return 1; let n = 0; for (const m of E.legal(p)) { E.make(p, m); n += perft(p, d - 1); E.unmake(p); } return n; }
part('regras', () => {
for (const [fen, want] of [
  [E.START, [20, 400, 8902, 197281]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]]])
  want.forEach((n, i) => assert.strictEqual(perft(E.parse(fen), i + 1), n, fen + ' d' + (i + 1)));
console.log('perft ok');
// hash incremental = hash recalculado
{ const p = E.parse(); for (let i = 0; i < 120 && !E.outcome(p); i++) { const l = E.legal(p); E.make(p, l[i * 7919 % l.length]); const q = E.parse(E.fen(p)); assert(q.h1 === p.h1 && q.h2 === p.h2, 'hash'); } }
assert.strictEqual(E.outcome(E.replay(E.START, ['f2f3', 'e7e5', 'g2g4', 'd8h4'])), 'mate');
assert.strictEqual(E.outcome(E.parse('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate');
assert.strictEqual(E.outcome(E.parse('7k/8/6K1/8/8/8/8/5N2 w - - 0 1')), 'material');
assert.strictEqual(E.outcome(E.replay(E.START, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'])), 'repetition');
});
part('trilha', () => {
let bad = 0;
for (const u of UNITS) for (const n of u.nodes) (n.ex || []).forEach((x, i) => {
  const tag = `${n.title} #${i + 1}`, fail = m => { bad++; console.log('FALHA', tag, m); };
  if (x.t === 'mate') {
    const p = E.parse(x.fen);
    if (x.n > 1 && E.matesIn(p, x.n - 1)) fail('tem mate mais rápido');
    if (!E.matesIn(p, x.n)) fail('não tem mate');
  } else if (x.t === 'best') {
    const p = E.parse(x.fen), all = E.legal(p).map(m => { E.make(p, m); const v = -E.best(p, 6, 1500).score; E.unmake(p); return [v, E.uci(m)]; }).sort((a, b) => b[0] - a[0]);
    const s = all.find(a => a[1] === x.sol[0]), rest = all.find(a => !x.sol.includes(a[1]));
    console.log(tag, JSON.stringify(all.slice(0, 3)));
    if (!s) fail('solução ilegal'); else if (s[0] < rest[0] + 60) fail('solução não é a melhor com folga');
  }
});
assert(!bad, bad + ' exercícios inválidos');
});
// nível mais alto precisa vencer o mais baixo
part('niveis', () => {
let w = 0; for (let g = 0; g < 4; g++) { const p = E.parse(), me = g % 2 ? -1 : 1; let o; while (!(o = E.outcome(p)) && p.full < 120) E.make(p, E.find(p, E.choose(p, p.side === me ? 2 : 0))); if (o === 'mate' && p.side !== me) w++; }
console.log('nível 3 venceu o nível 1:', w, 'de 4');
assert(w >= 3);
});
console.log('ok', only || 'tudo');
