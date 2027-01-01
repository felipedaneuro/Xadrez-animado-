// Livro de aberturas em memória: reconhece a posição, não a ordem dos lances, então transposições também contam.
// Montado uma vez, sob demanda, a partir de BOOK_LINES.
const Library = (() => {
  let map; const key = p => Chess.fen(p).split(' ', 3).join(' ');
  function build() {
    map = new Map(); const names = BOOK_NAMES.split('|'), node = p => { const k = key(p); let n = map.get(k); if (!n) map.set(k, n = { name: '', to: new Map() }); return n; };
    const p = Chess.parse(), path = [], root = node(p);
    for (const rec of BOOK_LINES.split(';')) {
      if (!rec) continue; const [, keep, body, id] = /^(\d+?)((?:[a-h][1-8][a-h][1-8](?:[nbrq](?![1-8]))?[?#]?)*),(\w+)$/.exec(rec);
      while (path.length > +keep) { path.pop(); Chess.unmake(p); }
      for (const [, u, q] of body.matchAll(/([a-h][1-8][a-h][1-8](?:[nbrq](?![1-8]))?)([?#]?)/g)) {
        const from = path.length ? path.at(-1).node : root, m = Chess.find(p, u); Chess.make(p, m); const to = node(p);
        if (!from.to.has(u)) from.to.set(u, { u, q: '?#'.indexOf(q || '-') + 1, n: 0, node: to }); path.push({ node: to, edge: from.to.get(u) });
      }
      for (const s of path) s.edge.n++; if (path.length) path.at(-1).node.name ||= names[parseInt(id, 36)];
    }
  }
  const at = p => { if (!map) build(); return map.get(key(p)); };
  // Lances conhecidos na posição, do mais ao menos citado. worst: 0 só bons, 1 aceita duvidosos, 2 tudo
  const moves = (p, worst = 2) => { const n = at(p); return n ? [...n.to.values()].filter(e => e.q <= worst && Chess.find(p, e.u)).sort((a, b) => a.q - b.q || b.n - a.n) : []; };
  const quality = (p, u) => at(p)?.to.get(u)?.q ?? -1;
  function pick(p, worst) { const l = moves(p, worst), w = l.map(e => Math.sqrt(e.n)); let r = Math.random() * w.reduce((a, b) => a + b, 0); return l.find((_, i) => (r -= w[i]) < 0) || l[0]; }
  function name(list) { let out = ''; const p = Chess.parse(); for (const u of list.slice(0, 40)) { const m = Chess.find(p, u); if (!m) break; Chess.make(p, m); out = at(p)?.name || out; } return out; }
  // Nome a que um lance leva: o da própria posição ou o da continuação mais citada
  function leads(e) { let n = e.node, i = 0; while (n && !n.name && i++ < 12) { let b = null; for (const x of n.to.values()) if (!b || x.n > b.n) b = x; n = b && b.node; } return n ? n.name : ''; }
  return { at, moves, quality, pick, name, leads, size: () => (at(Chess.parse()), map.size) };
})();
