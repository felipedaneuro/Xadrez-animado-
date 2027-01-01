// Regras completas do xadrez + busca. Tudo dentro de uma função para poder
// rodar igual na página e num Web Worker criado a partir do próprio código.
function ChessEngine() {
  // Tabuleiro 0x88: casa = linha*16 + coluna; linha 0 é a 8ª fileira.
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const LETTERS = ' pnbrqk';
  const KNIGHT = [-33, -31, -18, -14, 14, 18, 31, 33];
  const DIAG = [-17, -15, 15, 17], ORTH = [-16, -1, 1, 16], ALL = [...DIAG, ...ORTH];
  const VALUE = [0, 100, 320, 330, 500, 900, 0];
  const MATE = 100000;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  // ---- Zobrist (gerador fixo, resultados reprodutíveis) ----
  let seed = 20270101;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const table = n => Int32Array.from({ length: n }, rnd);
  const Z1 = table(13 * 128), Z2 = table(13 * 128), C1 = table(16), C2 = table(16), E1 = table(128), E2 = table(128);
  const S1 = rnd(), S2 = rnd();

  const sq = s => (8 - +s[1]) * 16 + s.charCodeAt(0) - 97;
  const name = s => String.fromCharCode(97 + (s & 7)) + (8 - (s >> 4));
  const uci = m => name(m.f) + name(m.t) + (m.pr ? LETTERS[m.pr] : '');

  function toggle(p, piece, s) { const i = (piece + 6) * 128 + s; p.h1 ^= Z1[i]; p.h2 ^= Z2[i]; }

  function parse(fen = START) {
    const [rows, side, castle, ep, half, full] = fen.split(' ');
    const p = { b: new Int8Array(128), side: side === 'b' ? -1 : 1, castle: 0, ep: -1, half: +half || 0, full: +full || 1, kw: -1, kb: -1, h1: 0, h2: 0, stack: [], keys: [] };
    rows.split('/').forEach((row, r) => {
      let f = 0;
      for (const c of row) {
        if (c >= '1' && c <= '8') { f += +c; continue; }
        const t = LETTERS.indexOf(c.toLowerCase()), v = c === c.toLowerCase() ? -t : t, s = r * 16 + f++;
        p.b[s] = v; toggle(p, v, s);
        if (v === K) p.kw = s; if (v === -K) p.kb = s;
      }
    });
    'KQkq'.split('').forEach((c, i) => { if ((castle || '').includes(c)) p.castle |= 1 << i; });
    if (ep && ep !== '-') p.ep = sq(ep);
    p.h1 ^= C1[p.castle]; p.h2 ^= C2[p.castle];
    if (p.ep >= 0) { p.h1 ^= E1[p.ep]; p.h2 ^= E2[p.ep]; }
    if (p.side < 0) { p.h1 ^= S1; p.h2 ^= S2; }
    return p;
  }

  function fen(p) {
    let rows = [];
    for (let r = 0; r < 8; r++) {
      let row = '', gap = 0;
      for (let f = 0; f < 8; f++) {
        const v = p.b[r * 16 + f];
        if (!v) { gap++; continue; }
        if (gap) { row += gap; gap = 0; }
        const c = LETTERS[Math.abs(v)]; row += v > 0 ? c.toUpperCase() : c;
      }
      rows.push(row + (gap || ''));
    }
    const c = 'KQkq'.split('').filter((_, i) => p.castle & 1 << i).join('') || '-';
    return `${rows.join('/')} ${p.side > 0 ? 'w' : 'b'} ${c} ${p.ep >= 0 ? name(p.ep) : '-'} ${p.half} ${p.full}`;
  }

  const key = p => (p.h1 >>> 0) * 2097152 + (p.h2 & 2097151);

  function attacked(p, s, by) {
    const b = p.b;
    for (const d of [15, 17]) { const q = s + d * by; if (!(q & 0x88) && b[q] === P * by) return true; }
    for (const d of KNIGHT) { const q = s + d; if (!(q & 0x88) && b[q] === N * by) return true; }
    for (const d of ALL) {
      const line = d === 1 || d === -1 || d === 16 || d === -16 ? R : B;
      for (let q = s + d, n = 1; !(q & 0x88); q += d, n++) {
        const v = b[q] * by;
        if (!b[q]) continue;
        if (v === line || v === Q || (v === K && n === 1)) return true;
        break;
      }
    }
    return false;
  }

  const inCheck = (p, side = p.side) => { const k = side > 0 ? p.kw : p.kb; return k >= 0 && attacked(p, k, -side); };

  function pseudo(p, capsOnly) {
    const out = [], { b, side } = p;
    const add = (f, t, c, fl, pr) => out.push({ f, t, p: b[f], c, fl: fl || 0, pr: pr || 0 });
    const pawn = (f, t, c, fl) => {
      const r = t >> 4;
      if (r === 0 || r === 7) for (const pr of [Q, N, R, B]) add(f, t, c, fl, pr); else add(f, t, c, fl);
    };
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const v = b[s] * side; if (v <= 0) continue;
      if (v === P) {
        const d = -16 * side, one = s + d;
        if (!(one & 0x88) && !b[one]) {
          if (!capsOnly || one >> 4 === 0 || one >> 4 === 7) pawn(s, one, 0);
          if (!capsOnly && s >> 4 === (side > 0 ? 6 : 1) && !b[one + d]) add(s, one + d, 0, 1);
        }
        for (const e of [-1, 1]) {
          const t = one + e; if (t & 0x88) continue;
          if (b[t] * side < 0) pawn(s, t, b[t]);
          else if (t === p.ep && !b[t]) add(s, t, -side * P, 2);
        }
      } else {
        const slide = v === B || v === R || v === Q;
        for (const d of v === N ? KNIGHT : v === B ? DIAG : v === R ? ORTH : ALL) {
          for (let t = s + d; !(t & 0x88); t += d) {
            if (!b[t]) { if (!capsOnly) add(s, t, 0); }
            else { if (b[t] * side < 0) add(s, t, b[t]); break; }
            if (!slide) break;
          }
        }
        if (v === K && !capsOnly) {
          const sh = side > 0 ? 0 : 2, home = side > 0 ? 116 : 4;
          if (s === home && p.castle >> sh & 3 && !attacked(p, s, -side)) {
            if (p.castle >> sh & 1 && !b[s + 1] && !b[s + 2] && b[s + 3] === R * side && !attacked(p, s + 1, -side)) add(s, s + 2, 0, 3);
            if (p.castle >> sh & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === R * side && !attacked(p, s - 1, -side)) add(s, s - 2, 0, 4);
          }
        }
      }
    }
    return out;
  }

  const RIGHTS = { 116: 3, 119: 1, 112: 2, 4: 12, 7: 4, 0: 8 };

  function put(p, s, v) { if (p.b[s]) toggle(p, p.b[s], s); p.b[s] = v; if (v) toggle(p, v, s); }

  function make(p, m) {
    p.stack.push({ m, castle: p.castle, ep: p.ep, half: p.half, h1: p.h1, h2: p.h2 });
    p.keys.push(key(p));
    const side = p.side;
    p.h1 ^= C1[p.castle]; p.h2 ^= C2[p.castle];
    if (p.ep >= 0) { p.h1 ^= E1[p.ep]; p.h2 ^= E2[p.ep]; }
    put(p, m.f, 0);
    if (m.fl === 2) put(p, m.t + 16 * side, 0);
    put(p, m.t, m.pr ? m.pr * side : m.p);
    if (m.fl === 3) { put(p, m.t + 1, 0); put(p, m.t - 1, R * side); }
    if (m.fl === 4) { put(p, m.t - 2, 0); put(p, m.t + 1, R * side); }
    if (m.p === K) p.kw = m.t; else if (m.p === -K) p.kb = m.t;
    p.castle &= ~((RIGHTS[m.f] || 0) | (RIGHTS[m.t] || 0));
    p.ep = -1;
    if (m.fl === 1) for (const e of [-1, 1]) { const q = m.t + e; if (!(q & 0x88) && p.b[q] === -side * P) p.ep = (m.f + m.t) / 2; }
    p.half = m.c || m.p === P * side ? 0 : p.half + 1;
    if (side < 0) p.full++;
    p.side = -side;
    p.h1 ^= C1[p.castle] ^ S1; p.h2 ^= C2[p.castle] ^ S2;
    if (p.ep >= 0) { p.h1 ^= E1[p.ep]; p.h2 ^= E2[p.ep]; }
  }

  function unmake(p) {
    const u = p.stack.pop(), m = u.m, side = -p.side, b = p.b;
    p.keys.pop();
    b[m.f] = m.p; b[m.t] = m.fl === 2 ? 0 : m.c;
    if (m.fl === 2) b[m.t + 16 * side] = m.c;
    if (m.fl === 3) { b[m.t + 1] = R * side; b[m.t - 1] = 0; }
    if (m.fl === 4) { b[m.t - 2] = R * side; b[m.t + 1] = 0; }
    if (m.p === K) p.kw = m.f; else if (m.p === -K) p.kb = m.f;
    if (side < 0) p.full--;
    p.side = side; p.castle = u.castle; p.ep = u.ep; p.half = u.half; p.h1 = u.h1; p.h2 = u.h2;
  }

  function legal(p) {
    return pseudo(p).filter(m => { make(p, m); const ok = !inCheck(p, -p.side); unmake(p); return ok; });
  }

  function find(p, u) { return legal(p).find(m => uci(m) === u); }

  function bareDraw(p) {
    const minor = [];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      const v = Math.abs(p.b[s]);
      if (v === P || v === R || v === Q) return false;
      if (v === N || v === B) minor.push([v, (s >> 4) + s & 1]);
    }
    return minor.length < 2 || minor.every(x => x[0] === B && x[1] === minor[0][1]);
  }

  // null | mate | stalemate | material | fifty | repetition
  function outcome(p) {
    if (!legal(p).length) return inCheck(p) ? 'mate' : 'stalemate';
    if (bareDraw(p)) return 'material';
    if (p.half >= 100) return 'fifty';
    const k = key(p);
    if (p.keys.filter(x => x === k).length >= 2) return 'repetition';
    return null;
  }

  const isMate = p => inCheck(p) && !legal(p).length;

  // Quem joga consegue forçar mate em até n lances?
  function matesIn(p, n) { return legal(p).some(m => keepsMate(p, m, n)); }
  function keepsMate(p, m, n) {
    make(p, m);
    let ok = isMate(p);
    if (!ok && n > 1) {
      const replies = legal(p);
      ok = replies.length > 0 && replies.every(r => { make(p, r); const x = matesIn(p, n - 1); unmake(p); return x; });
    }
    unmake(p);
    return ok;
  }

  // Notação em português: R D T B C
  function san(p, m) {
    let s;
    if (m.fl === 3) s = 'O-O'; else if (m.fl === 4) s = 'O-O-O';
    else {
      const t = Math.abs(m.p), L = ' PCBTDR';
      if (t === P) s = (m.c ? name(m.f)[0] + 'x' : '') + name(m.t) + (m.pr ? '=' + L[m.pr] : '');
      else {
        const rivals = legal(p).filter(x => x.p === m.p && x.t === m.t && x.f !== m.f), a = name(m.f);
        const d = !rivals.length ? '' : rivals.every(x => name(x.f)[0] !== a[0]) ? a[0] : rivals.every(x => name(x.f)[1] !== a[1]) ? a[1] : a;
        s = L[t] + d + (m.c ? 'x' : '') + name(m.t);
      }
    }
    make(p, m); if (inCheck(p)) s += legal(p).length ? '+' : '#'; unmake(p);
    return s;
  }

  function material(p) {
    const v = [0, 1, 3, 3, 5, 9, 0]; let n = 0;
    for (let s = 0; s < 128; s++) if (!(s & 0x88)) n += Math.sign(p.b[s]) * v[Math.abs(p.b[s])];
    return n;
  }

  // ---- Avaliação ----
  const PST = [null,
    [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 12,12,22,32,32,22,12,12, 5,5,10,26,26,10,5,5, 0,0,0,22,22,0,0,0, 5,-4,-8,2,2,-8,-4,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-35,-30,-30,-30,-30,-35,-50],
    [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,8,0,0,0,0,8,-10, -20,-10,-12,-10,-10,-12,-10,-20],
    [0,0,0,0,0,0,0,0, 8,12,12,12,12,12,12,8, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,6,6,2,0,0],
    [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 15,15,-5,-10,-10,-5,15,15, 20,32,12,-5,0,8,34,20]];
  const center = s => { const r = s >> 4, f = s & 7; return Math.max(3 - r, r - 4) + Math.max(3 - f, f - 4); };

  function evaluate(p) {
    let score = 0, heavy = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const v = p.b[s]; if (!v) continue;
      const t = v < 0 ? -v : v;
      if (t === K) continue;
      if (t !== P) heavy += VALUE[t];
      const r = v > 0 ? s >> 4 : 7 - (s >> 4);
      score += (v > 0 ? 1 : -1) * (VALUE[t] + PST[t][r * 8 + (s & 7)]);
    }
    if (p.kw < 0 || p.kb < 0) return score * p.side;
    if (heavy > 2600) score += PST[K][(p.kw >> 4) * 8 + (p.kw & 7)] - PST[K][(7 - (p.kb >> 4)) * 8 + (p.kb & 7)];
    else {
      score += 8 * (center(p.kb) - center(p.kw));
      // final ganho: empurra o rei fraco para a borda e aproxima o forte
      if (Math.abs(score) > 350) {
        const w = Math.sign(score), weak = w > 0 ? p.kb : p.kw;
        const dist = Math.abs((p.kw >> 4) - (p.kb >> 4)) + Math.abs((p.kw & 7) - (p.kb & 7));
        score += w * (10 * center(weak) + 5 * (14 - dist));
      }
    }
    return score * p.side;
  }

  // ---- Busca ----
  function searcher(p, ms) {
    const tt = new Map(), killers = [], stop = Date.now() + ms;
    let nodes = 0;
    const tick = () => { if ((++nodes & 1023) === 0 && Date.now() > stop) throw 'tempo'; };
    const order = (list, best, ply) => {
      for (const m of list) m.o = best && uci(m) === best ? 1e6 : m.c ? 1e5 + VALUE[Math.abs(m.c)] * 10 - VALUE[Math.abs(m.p)] : m.pr === Q ? 9e4 : killers[ply] === m.f * 128 + m.t ? 8e4 : 0;
      return list.sort((a, b) => b.o - a.o);
    };
    function quiet(a, b) {
      tick();
      const e = evaluate(p); if (e >= b) return e; if (e > a) a = e;
      for (const m of order(pseudo(p, true))) {
        if (e + VALUE[Math.abs(m.c)] + (m.pr ? 800 : 0) + 150 < a) continue;
        make(p, m);
        if (inCheck(p, -p.side)) { unmake(p); continue; }
        let v; try { v = -quiet(-b, -a); } finally { unmake(p); }
        if (v >= b) return v; if (v > a) a = v;
      }
      return a;
    }
    function ab(d, a, b, ply) {
      tick();
      const k = key(p);
      if (ply && (p.half >= 100 || p.keys.includes(k))) return 0;
      const check = inCheck(p); if (check && ply < 20) d++;
      if (d <= 0) return quiet(a, b);
      const hit = tt.get(k);
      if (hit && ply && hit.d >= d && Math.abs(hit.v) < MATE - 200 && (hit.k === 0 || (hit.k > 0 ? hit.v >= b : hit.v <= a))) return hit.v;
      let best = -Infinity, bm = null, any = false; const a0 = a;
      for (const m of order(pseudo(p), hit && hit.m, ply)) {
        make(p, m);
        if (inCheck(p, -p.side)) { unmake(p); continue; }
        let v;
        try {
          if (!any) v = -ab(d - 1, -b, -a, ply + 1);
          else { v = -ab(d - 1, -a - 1, -a, ply + 1); if (v > a && v < b) v = -ab(d - 1, -b, -a, ply + 1); }
        } finally { unmake(p); }
        any = true;
        if (v > best) { best = v; bm = m; }
        if (v > a) a = v;
        if (a >= b) { if (!m.c) killers[ply] = m.f * 128 + m.t; break; }
      }
      if (!any) return check ? ply - MATE : 0;
      tt.set(k, { d, v: best, k: best >= b ? 1 : best <= a0 ? -1 : 0, m: uci(bm) });
      return best;
    }
    return { ab, tt };
  }

  // Melhor lance com aprofundamento iterativo. score do ponto de vista de quem joga.
  function best(p, depth = 4, ms = 600) {
    const s = searcher(p, ms), first = legal(p)[0];
    let out = { move: first ? uci(first) : null, score: first ? 0 : inCheck(p) ? -MATE : 0, depth: 0 };
    if (!first) return out;
    try {
      for (let d = 1; d <= depth; d++) {
        const score = s.ab(d, -Infinity, Infinity, 0);
        out = { move: s.tt.get(key(p)).m, score, depth: d };
        if (Math.abs(score) > MATE - 200) break;
      }
    } catch (e) { if (e !== 'tempo') throw e; }
    return out;
  }

  // Nível: depth baixo + ruído = adversário que erra como iniciante.
  const LEVELS = [
    { depth: 1, noise: 170, slip: .22 }, { depth: 2, noise: 80, slip: .09 },
    { depth: 3, noise: 28, slip: .02 }, { depth: 7, ms: 900 }];
  function choose(p, level) {
    const L = LEVELS[level];
    if (L.ms) return best(p, L.depth, L.ms).move;
    const moves = legal(p);
    if (Math.random() < L.slip) return uci(moves[Math.random() * moves.length | 0]);
    const s = searcher(p, 2500); let top = null, tv = -Infinity;
    for (const m of moves) {
      make(p, m); let v = tv;
      try { v = outcome(p) && !isMate(p) ? 0 : -s.ab(L.depth - 1, -Infinity, Infinity, 1); } catch (e) { if (e !== 'tempo') throw e; v = -evaluate(p); }
      unmake(p);
      if (Math.abs(v) < MATE - 200) v += (Math.random() * 2 - 1) * L.noise;
      if (v > tv) { tv = v; top = m; }
    }
    return uci(top || moves[0]);
  }

  function replay(start, moves) { const p = parse(start); for (const u of moves) make(p, find(p, u)); return p; }

  function handle(d) {
    const p = replay(d.start, d.moves);
    return d.type === 'play' ? { move: choose(p, d.level) } : best(p, d.depth, d.ms);
  }

  return { START, parse, fen, sq, name, uci, legal, find, make, unmake, inCheck, isMate, outcome, matesIn, keepsMate, san, material, best, choose, replay, handle, bareDraw };
}
if (typeof module !== 'undefined') module.exports = ChessEngine;
