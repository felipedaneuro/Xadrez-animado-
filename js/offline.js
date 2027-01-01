// Instalação, atualização e transporte do progresso. Sem internet nada aqui é necessário para jogar.
const Offline = (() => {
  let reg = null, ready = null, state = location.protocol === 'file:' ? 'file' : 'web', tell = () => {};
  const found = w => { if (w && navigator.serviceWorker.controller) { ready = w; tell(); } };
  async function start(cb) {
    tell = cb;
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || window.top !== window) return; // dentro do artefato não há instalação
    try {
      const had = !!navigator.serviceWorker.controller; reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      found(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') found(w); if (w.state === 'activated') { state = 'ready'; tell(); } }); });
      if (had) { let once = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!once) { once = true; location.reload(); } }); }
      if (reg.active) state = 'ready'; navigator.storage?.persist?.();
      document.addEventListener('visibilitychange', () => !document.hidden && navigator.onLine && reg.update().catch(() => {}));
    } catch { reg = null; }
  }
  // 'new' | 'same' | 'offline' | 'locked' | 'none'
  async function check() { if (ready) return 'new'; if (!reg) return 'none'; try { await reg.update(); } catch { try { return (await fetch('sw.js', { method: 'HEAD', cache: 'no-store' })).status === 401 ? 'locked' : 'offline'; } catch { return 'offline'; } } const w = reg.installing; if (w) await new Promise(ok => w.addEventListener('statechange', () => w.state !== 'installing' && ok())); return ready || reg.waiting ? 'new' : 'same'; }
  return { start, check, apply: () => (ready || reg?.waiting)?.postMessage('troca'), get ready() { return !!ready; }, get state() { return state; } };
})();
const Backup = {
  pack: s => 'XADREZ1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))),
  open(t, fresh) { // devolve null se o código não for um progresso válido
    try {
      const s = decodeURIComponent(escape(atob(t.trim().replace(/^XADREZ1\./, '').replace(/\s/g, '')))), o = JSON.parse(s); if (/[<>]/.test(s) || !t.trim().startsWith('XADREZ1.')) return null;
      const out = structuredClone(fresh); for (const k in fresh) { const a = fresh[k], b = o[k]; if (b === undefined || k === 'game') continue; if (Array.isArray(a) !== Array.isArray(b) || typeof a !== typeof b || b === null || (typeof b === 'number' && !isFinite(b))) return null; out[k] = b && typeof b === 'object' && !Array.isArray(b) ? { ...a, ...b } : b; }
      const board = f => { try { const p = Chess.parse(f); return p.kw >= 0 && p.kb >= 0 && p; } catch { return null; } };
      out.deck = out.deck.filter(c => { const p = c && board(c.fen); return p && Chess.find(p, c.sol) && isFinite(c.box) && isFinite(c.due); }); out.games = out.games.filter(g => g && RIVALS[g.r] && [0, .5, 1].includes(g.res) && isFinite(g.elo) && isFinite(g.n)); out.pref.rival = RIVALS[out.pref.rival] ? out.pref.rival : 0;
      try { const g = o.game; if (g && RIVALS[g.rival] && Math.abs(g.me) === 1 && g.at <= g.moves.length) { Chess.replay(g.start || Chess.START, g.moves); out.game = g; } } catch {}
      return out;
    } catch { return null; }
  }
};
