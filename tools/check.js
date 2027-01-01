// node tools/check.js <parte> <partes> > ruins-N.json — o Stockfish confere as táticas.
// node tools/check.js tira ruins-*.json              — remove de js/puzzles.js as reprovadas.
// Reprova se a solução não é (quase) o melhor lance ou se existe outro lance praticamente tão bom.
const fs = require('fs'), path = require('path'), file = path.join(__dirname, '../js/puzzles.js'), E = require('../js/engine.js')(), P = require(file), a = process.argv.slice(2);
if (a[0] === 'tira') {
  const bad = new Set(a.slice(1).flatMap(f => JSON.parse(fs.readFileSync(f))).map(b => b[1])), keep = P.filter(p => !bad.has(p[0])), n = {}; for (const p of keep) n[p[1]] = (n[p[1]] || 0) + 1;
  const head = fs.readFileSync(file, 'utf8').split('const PUZZLES')[0]; fs.writeFileSync(file, `${head}const PUZZLES = [\n${keep.map(p => JSON.stringify(p)).join(',\n')}\n];\nif (typeof module !== 'undefined') module.exports = PUZZLES;\n`); console.log('removidas', P.length - keep.length, 'restam', keep.length, n);
} else (async () => {
  const [i, n] = a.map(Number), sf = require('./uci.js')(), bad = [];
  const after = async (p, m, ms) => { E.make(p, m); const o = E.outcome(p), v = o ? (o === 'mate' ? E.MATE : 0) : -(await sf.ask(E.fen(p), ms)).score; E.unmake(p); return v; };
  for (let j = i; j < P.length; j += n) {
    const [f, t, s] = P[j], p = E.parse(f), top = await sf.ask(f, 200), v = await after(p, E.find(p, s), 200), mate = /^m/.test(t); let alt = -1e6, also = '';
    for (const m of E.legal(p)) { if (E.uci(m) === s) continue; let x = await after(p, m, 10); if (x > v - 200) x = await after(p, m, 120); if (x > alt) { alt = x; also = E.uci(m); } }
    if (mate ? v < 90000 || alt > 90000 && (t === 'm1' ? alt >= E.MATE - 1 : alt >= v) : top.score - v > 60 || alt > v - 90) bad.push([j, f, t, s, v, also, alt]);
  }
  console.log(JSON.stringify(bad)); sf.quit();
})();
