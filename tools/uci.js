// Stockfish no Node, para as ferramentas e para o servidor: const sf = uci(); await sf.ask(fen, ms) → { move, score, depth }
const { spawn } = require('child_process'), path = require('path'), MATE = 100000, file = path.join(__dirname, '../vendor/stockfish/stockfish.js');
module.exports = function uci({ elo } = {}) {
  const c = spawn(process.execPath, [file], { stdio: ['pipe', 'pipe', 'ignore'] }); let buf = '', job = null, chain = Promise.resolve(); const put = s => c.stdin.write(s + '\n');
  c.stdin.on('error', () => {}); c.on('exit', () => { if (job) job.ok(null); job = { dead: 1, ok() {} }; });
  c.stdout.on('data', d => { buf += d; const l = buf.split('\n'); buf = l.pop(); for (const s of l) if (job && !job.dead) { const m = /^info .*?\bdepth (\d+) .*?score (cp|mate) (-?\d+)(?! (?:lower|upper)bound)/.exec(s); if (m && !/bound/.test(s)) job.r = { depth: +m[1], score: m[2] === 'cp' ? +m[3] : m[3] > 0 ? MATE - (2 * m[3] - 1) : -MATE - 2 * m[3] }; const b = /^bestmove (\S+)/.exec(s); if (b) { const j = job; job = null; j.ok({ depth: 0, score: 0, ...j.r, move: b[1] === '(none)' ? null : b[1] }); } } });
  put('uci'); put('setoption name Hash value 16'); if (elo) { put('setoption name UCI_LimitStrength value true'); put('setoption name UCI_Elo value ' + elo); }
  return { ask: (fen, ms, moves = []) => chain = chain.then(() => new Promise(ok => { if (job && job.dead) return ok(null); job = { ok }; put(`position fen ${fen}${moves.length ? ' moves ' + moves.join(' ') : ''}`); put(`go movetime ${ms}`); })), quit: () => { try { c.kill(); } catch {} } };
};
