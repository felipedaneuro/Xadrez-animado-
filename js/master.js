// Stockfish 19 leve (GPL v3, em vendor/stockfish) num Worker próprio, pelo protocolo UCI.
// Responde { move, score, depth } do ponto de vista de quem joga, como o motor da casa; null quando não está disponível.
const Master = (() => {
  let w = null, state = 'off', job = null, chain = Promise.resolve(), strong = null, tell = () => {};
  const put = s => w.postMessage(s), fail = () => { if (state === 'dead') return; state = 'dead'; try { w && w.terminate(); } catch {} if (job) { clearTimeout(job.t); job.ok(null); job = null; } tell(); };
  function hear(e) {
    const s = String(e.data); if (s === 'readyok' && state === 'load') { state = 'on'; return tell(); } if (!job) return;
    const m = !/bound/.test(s) && /^info .*?\bdepth (\d+) .*?score (cp|mate) (-?\d+)/.exec(s); if (m) job.r = { depth: Math.min(99, +m[1]), score: m[2] === 'cp' ? +m[3] : +m[3] > 0 ? Chess.MATE - (2 * m[3] - 1) : -Chess.MATE - 2 * m[3] };
    const b = /^bestmove (\S+)/.exec(s); if (b) { const j = job; job = null; clearTimeout(j.t); j.ok({ depth: 0, score: 0, ...j.r, move: b[1] === '(none)' ? null : b[1] }); }
  }
  // No arquivo único o motor vem embutido no HTML; fora dele, é um arquivo ao lado
  function address() {
    const js = document.getElementById('sf-js'), bin = document.getElementById('sf-wasm'); if (!js) return 'vendor/stockfish/stockfish.js';
    // Aberto do disco, o navegador não deixa o Worker ler outro blob: o binário vai dentro do próprio código dele
    const own = `self.fetch=async()=>new Response(Uint8Array.from(atob("${bin.textContent.trim()}"),c=>c.charCodeAt(0)),{headers:{'Content-Type':'application/wasm'}});`; bin.remove();
    return URL.createObjectURL(new Blob([own, js.textContent], { type: 'text/javascript' })) + '#motor.wasm';
  }
  function start(cb) {
    if (state !== 'off') return; tell = cb || tell; state = 'load';
    try { w = new Worker(address()); w.onmessage = hear; w.onerror = e => { e.preventDefault?.(); fail(); }; put('uci'); put('setoption name Hash value 16'); put('isready'); setTimeout(() => state === 'load' && fail(), 20000); } catch { fail(); }
  }
  function ask({ start: fen, moves = [], ms, elo = 0 }) {
    return chain = chain.then(() => state !== 'on' ? null : new Promise(ok => {
      job = { ok, t: setTimeout(fail, ms + 6000) };
      if (strong !== elo) { strong = elo; put(`setoption name UCI_LimitStrength value ${!!elo}`); if (elo) put('setoption name UCI_Elo value ' + elo); }
      put(`position fen ${fen}${moves.length ? ' moves ' + moves.join(' ') : ''}`); put('go movetime ' + ms);
    }));
  }
  return { start, ask, get on() { return state === 'on'; }, get state() { return state; } };
})();
