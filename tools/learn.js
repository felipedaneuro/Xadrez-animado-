// Amplia js/learned.js, a base de posições estudadas que acompanha o jogo.
//   node tools/learn.js estuda <segundos> <parte> <partes> [ms] > novo-N.txt   estuda onde a teoria acaba (roda em paralelo)
//   node tools/learn.js junta arquivo.txt…                                     confere e acrescenta a js/learned.js
// "junta" aceita também o texto de Perfil → Exportar o que aprenderam. Todo lance é conferido de novo antes de entrar.
const fs = require('fs'), path = require('path'), out = path.join(__dirname, '../js/learned.js'), ChessEngine = require('../js/engine.js');
const uci = require('./uci.js'), key = f => f.split(' ', 3).join(' '), [, , mode, ...a] = process.argv, E = ChessEngine();
const have = new Map(fs.existsSync(out) ? require(out).split('\n').filter(Boolean).map(l => [l.split('|')[0], l]) : []);
(async () => {
if (mode === 'estuda') {
  const sf = uci();
  const [secs, i, n, ms = 1500] = a.map(Number), end = Date.now() + secs * 1000, { BOOK_LINES } = require('../js/book.js');
  // pontos mais prováveis primeiro: linhas curtas, só com lances bons, e dali em diante as respostas do próprio motor
  let prev = []; const todo = []; for (const r of BOOK_LINES.split(';')) { if (!r) continue; const k = parseInt(/^\d+?(?=[a-h]|,)/.exec(r)[0]), l = [...prev.slice(0, k), ...r.split(',')[0].slice(String(k).length).match(/[a-h][1-8][a-h][1-8](?:[nbrq](?![1-8]))?[?#]?/g) || []]; prev = l; if (!l.some(x => /[?#]/.test(x))) todo.push(l); }
  todo.sort((x, y) => x.length - y.length || (x.join() < y.join() ? -1 : 1)); const seen = new Set(have.keys()), known = new Set(); for (const l of todo) { const p = E.parse(); for (const u of l) { known.add(key(E.fen(p))); E.make(p, E.find(p, u)); } }
  for (let j = i; j < todo.length && Date.now() < end; j += n) {
    const p = E.replay(E.START, todo[j]); for (let d = 0; d < 2 && Date.now() < end; d++) { const k = key(E.fen(p)); if (E.outcome(p)) break; let u; if (known.has(k) && !d) break; if (seen.has(k)) break; seen.add(k); const r = await sf.ask(E.fen(p), ms); u = r.move; console.log(`${k}|${u}|${r.score}|${Math.min(99, r.depth)}`); E.make(p, E.find(p, u)); }
  }
  sf.quit();
} else if (mode === 'junta') {
  const sf = uci();
  let add = 0, bad = 0, weak = 0;
  for (const f of a) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = /^([1-8pnbrqkPNBRQK/]+ [wb] (?:-|[KQkq]{1,4}))\|([a-h][1-8][a-h][1-8][nbrq]?)\|(-?\d+)\|(\d+)$/.exec(l.trim()); if (!m) { if (l.trim() && l.trim() !== 'XADREZM1') bad++; continue; }
    let p; try { p = E.parse(m[1] + ' - 0 1'); if (p.kw < 0 || p.kb < 0 || !E.find(p, m[2])) throw 0; } catch { bad++; continue; }
    const old = have.get(m[1]); if (old && +old.split('|')[3] >= +m[4]) continue;
    const top = await sf.ask(E.fen(p), 80); E.make(p, E.find(p, m[2])); if (top.score + (await sf.ask(E.fen(p), 80)).score > 90) { weak++; continue; } // lance muito pior que o do motor: recusa
    have.set(m[1], m[0]); add++;
  }
  const t = [...have.values()].sort().join('\n'); fs.writeFileSync(out, `// Posições estudadas: tabuleiro|lance|nota|profundidade. Gerado por tools/learn.js; não edite à mão.\nconst LEARNED = ${JSON.stringify(t)};\nif (typeof module !== 'undefined') module.exports = LEARNED;\n`);
  console.log({ novas: add, invalidas: bad, recusadas: weak, total: have.size }); sf.quit();
}
})();
