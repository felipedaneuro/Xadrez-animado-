// Memória dos adversários: posições estudadas a fundo. LEARNED vem com o jogo (repositório); o resto nasce das partidas deste aparelho.
const Memory = (() => {
  const SPOT = 'xadrez-memoria', MAX = 3000, key = p => Chess.fen(p).split(' ', 3).join(' '), base = new Map(), CLOUD = 'xadrez-nuvem', LIMIT = 8000; let mark = 0, far = [], own = {}, wait = [];
  for (const l of LEARNED.split('\n')) { const [k, u, s, d] = l.split('|'); if (d) base.set(k, { u, s: +s, d: +d }); }
  try { const o = JSON.parse(localStorage.getItem(SPOT) || '{}'); own = o.own || {}; wait = o.wait || []; } catch {}
  const load = l => { const [k, u, s, d] = l.split('|'), b = base.get(k); if (d && (!b || +d >= b.d)) base.set(k, { u, s: +s, d: +d }); };
  try { const [m, ...l] = (localStorage.getItem(CLOUD) || '0').split('\n'); mark = +m || 0; far = l; far.forEach(load); } catch {}
  const save = () => { try { localStorage.setItem(SPOT, JSON.stringify({ own, wait })); } catch {} };
  const get = p => { const k = key(p), a = own[k], b = base.get(k), e = a && (!b || a.d > b.d) ? a : b; return e && Chess.find(p, e.u) ? e : null; };
  return {
    get, size: () => Object.keys(own).length, base: () => base.size, pending: () => wait.length,
    queue(fen) { const p = Chess.parse(fen); if (get(p) || wait.includes(fen)) return; wait.push(fen); wait = wait.slice(-60); save(); },
    next() { return wait[0]; },
    put(fen, e) { wait = wait.filter(f => f !== fen); const k = key(Chess.parse(fen)), a = own[k]; if (e && e.move && (!a || e.depth >= a.d)) { own[k] = { u: e.move, s: Math.round(e.score), d: e.depth || 1 }; const l = Object.keys(own); if (l.length > MAX) delete own[l[0]]; } save(); },
    // Do servidor: linhas novas desde a última marca
    mark: () => mark,
    merge(lines, to, from) { if (from < mark) far = []; far = far.concat(lines).slice(-LIMIT); lines.forEach(load); mark = to; try { localStorage.setItem(CLOUD, [mark, ...far].join('\n')); } catch {} return lines.length; },
    unsent: () => Object.entries(own).filter(([, e]) => !e.up).slice(0, 200).map(([k, e]) => [k, `${k}|${e.u}|${e.s}|${e.d}`]),
    sent(keys) { for (const k of keys) if (own[k]) own[k].up = 1; save(); },
    dump: () => 'XADREZM1\n' + Object.entries(own).map(([k, e]) => `${k}|${e.u}|${e.s}|${e.d}`).join('\n')
  };
})();
