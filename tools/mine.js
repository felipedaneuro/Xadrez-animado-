// node tools/mine.js <semente> <segundos> — gera táticas a partir de partidas do motor contra si mesmo.
// Só entra posição com solução única: nenhum outro lance chega perto do melhor.
const E = require('../js/engine.js')(), until = Date.now() + 1000 * (process.argv[3] || 40);
let s = +process.argv[2] || 1; Math.random = () => { s = s * 48271 % 2147483647; return s / 2147483647; };
const out = [], cnt = {}, cap = { m1: 14, m2: 16, garfo: 16, solta: 10, combo: 16 };
if (process.argv[4]) Object.assign(cap, { garfo: 0, solta: 0, combo: 0, m1: 20, m2: 30 });
const V = [0, 1, 3, 3, 5, 9, 99];
while (Date.now() < until) {
  const p = E.parse(), lv = [Math.random() * 2 | 0, Math.random() * 2 | 0]; let last = null, gap = 0;
  for (let i = 0; i < 6; i++) { const l = E.legal(p); E.make(p, l[Math.random() * l.length | 0]); if (E.outcome(p)) break; }
  while (!E.outcome(p) && p.full < 60 && Date.now() < until) {
    if (gap-- <= 0) { const k = test(p, last); if (k && (cnt[k[0]] = (cnt[k[0]] || 0)) < cap[k[0]]) { cnt[k[0]]++; out.push([E.fen(p), ...k]); gap = 6; } }
    last = E.find(p, E.choose(p, lv[p.side > 0 ? 0 : 1])); E.make(p, last);
  }
}
function test(p, last) {
  const mat = E.material(p) * p.side; if (Math.abs(mat) > 9) return;
  const a = E.best(p, 3, 60); if (a.score < E.evaluate(p) + 130) return; // filtro barato
  const b = E.best(p, 4, 300); if (b.depth < 4 && Math.abs(b.score) < 99000) return;
  const m = E.find(p, b.move);
  if (b.score > E.MATE - 200) {
    const n = Math.ceil((E.MATE - b.score) / 2); if (n > 2) return;
    const firsts = E.legal(p).filter(x => E.keepsMate(p, x, n)); return firsts.length === 1 ? ['m' + n, E.uci(firsts[0])] : undefined;
  }
  if (!cap.combo) return;
  if (last && last.c && last.t === m.t) return; // simples recaptura
  const deep = E.best(p, 6, 1200); if (deep.move !== b.move || deep.depth < 5 || deep.score < 130) return;
  if (E.rival(p, b.move, Math.max(60, deep.score - 170), 5, 1200)) return;
  // ganho real de material na linha principal
  let n = 0, got = mat; for (; n < 5; n++) { const q = E.best(p, 5 - (n > 1), 250); if (!q.move) break; E.make(p, E.find(p, q.move)); if (n % 2) got = E.material(p) * (n % 2 ? p.side : -p.side); }
  while (n--) E.unmake(p);
  if (got - mat < 2) return;
  const free = m.c && !E.attackers(p, m.t, -p.side).length; if (free) return ['solta', b.move];
  E.make(p, m); const me = -p.side, v = V[Math.abs(p.b[m.t])]; let hits = 0;
  for (let q = 0; q < 128; q++) if (!(q & 0x88) && p.b[q] * me < 0 && E.attackers(p, q, me).includes(m.t)) { const t = V[Math.abs(p.b[q])]; if (t > v || (t > 1 && !E.attackers(p, q, -me).length)) hits++; }
  E.unmake(p); return [hits > 1 ? 'garfo' : 'combo', b.move];
}
console.log(JSON.stringify(out)); console.error(process.argv[2], JSON.stringify(cnt));
