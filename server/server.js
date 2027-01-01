// Servidor do Xadrez animado: entrega o jogo instalável e amplia a base de posições estudadas. Node puro, sem dependências.
// Tudo exige a senha de SENHA_ACESSO (server/auth.js), menos /api/saude, a tela de entrada, o manifesto, os ícones e a fonte.
// Quem joga envia só POSIÇÕES. O lance e a nota gravados são sempre calculados aqui, então ninguém consegue plantar lance ruim.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const root = path.join(__dirname, '..'), E = require('../js/engine.js')(), uci = require('../tools/uci.js');
const PORT = +process.env.PORT || 3000, DATA = process.env.DATA_DIR || '/data', THINK = +process.env.THINK_MS || 4000, REST = +process.env.REST_MS || 4000;
const MAX_BODY = 64 * 1024, MAX_LINES = 200, MAX_QUEUE = 5000, MAX_BASE = 200000, PER_HOUR = 400, PAGE = 4000, LINE = /^([1-8pnbrqkPNBRQK/]{15,71} [wb] (?:-|[KQkq]{1,4}))\|([a-h][1-8][a-h][1-8][nbrq]?)\|(-?\d{1,6})\|(\d{1,2})$/;
fs.mkdirSync(DATA, { recursive: true }); const BASE = path.join(DATA, 'base.txt'), QUEUE = path.join(DATA, 'fila.txt'), read = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n') : [];
const base = read(BASE).filter(l => LINE.test(l)), known = new Set([...require('../js/learned.js').split('\n'), ...base].map(l => l.split('|')[0])), queue = new Set(read(QUEUE).filter(k => k && !known.has(k)));
let dirty = false; const flush = () => { if (!dirty) return; dirty = false; fs.writeFileSync(QUEUE + '.tmp', [...queue].join('\n')); fs.renameSync(QUEUE + '.tmp', QUEUE); }; setInterval(flush, 5000).unref();

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': "default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
const send = (res, code, body = '', head = {}) => { res.writeHead(code, { ...SAFE, 'Cache-Control': 'no-store', ...(typeof body === 'object' && !Buffer.isBuffer(body) ? { 'Content-Type': 'application/json; charset=utf-8' } : { 'Content-Type': 'text/plain; charset=utf-8' }), ...head }); res.end(typeof body === 'object' && !Buffer.isBuffer(body) ? JSON.stringify(body) : body); };
const auth = require('./auth.js')(DATA, send);

// ---- Estudo: uma posição por vez, com descanso, para não monopolizar o aparelho
// O Stockfish roda em processo separado, então o atendimento nunca espera por ele. Se cair, sobe de novo na posição seguinte.
let sf = uci(), busy = null;
function done(r) {
  const k = busy; busy = null; queue.delete(k); dirty = true; known.add(k);
  if (r && r.move) { const l = `${k}|${r.move}|${Math.round(r.score)}|${Math.min(99, r.depth)}`; base.push(l); fs.appendFileSync(BASE, l + '\n'); }
}
function study() { if (!busy && queue.size && base.length < MAX_BASE) { busy = queue.values().next().value; sf.ask(busy + ' - 0 1', THINK).then(r => { if (!r) { console.error('estudo: motor reiniciado'); sf.quit(); sf = uci(); } done(r); }); } }
setInterval(study, THINK + REST);

// ---- Arquivos do jogo: só os que o pacote lista; nenhum caminho vem da requisição
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', wasm: 'application/wasm', txt: 'text/plain; charset=utf-8' }, files = new Map();
const list = JSON.parse(/FILES = (\[.*?\]);/.exec(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'))[1]);
for (const f of [...list, 'sw.js', 'dist/xadrez-animado.html']) { const raw = fs.readFileSync(path.join(root, f)), ext = f.split('.').pop(); files.set('/' + f, { raw, gz: /png|woff2/.test(ext) ? null : zlib.gzipSync(raw, { level: 9 }), type: TYPE[ext] || 'application/octet-stream', tag: `"${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16)}"` }); } files.set('/', files.get('/index.html'));

const OPEN = new Set([...files.keys()].filter(f => /^\/(icons\/|fonts\/|manifest\.webmanifest$)/.test(f))); // o sistema busca estes sem cookie ao instalar
const hits = new Map(); setInterval(() => hits.clear(), 36e5).unref(); // limite por endereço, só em memória: nenhum IP é gravado
function collect(req, res, max, then) {
  let size = 0, parts = [], dead = false;
  req.on('data', c => { if (dead) return; size += c.length; if (size > max) { dead = true; send(res, 413, 'grande demais', { Connection: 'close' }); return; } parts.push(c); });
  req.on('end', () => { if (dead) return; try { then(Buffer.concat(parts).toString('utf8')); } catch { if (!res.headersSent) send(res, 500, 'erro'); else res.destroy(); } });
}
function receive(req, res) {
  const who = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
  collect(req, res, MAX_BODY, text => {
    const lines = text.split(/\r?\n/).filter(Boolean); if (lines.shift() !== 'XADREZM1' || lines.length > MAX_LINES) return send(res, 400, 'formato inválido');
    const used = hits.get(who) || 0; if (used + lines.length > PER_HOUR) return send(res, 429, 'limite por hora', { 'Retry-After': '3600' }); hits.set(who, used + Math.max(1, lines.length));
    let novas = 0, recusadas = 0;
    for (const l of lines) {
      const m = LINE.exec(l); if (!m) { recusadas++; continue; } if (known.has(m[1]) || queue.has(m[1])) continue; if (queue.size >= MAX_QUEUE) break;
      try { const p = E.parse(m[1] + ' - 0 1'), c = x => m[1].split(' ')[0].split(x).length - 1; if (c('K') !== 1 || c('k') !== 1 || p.kw < 0 || p.kb < 0 || !E.find(p, m[2]) || E.attackers(p, p.side > 0 ? p.kb : p.kw, p.side).length) throw 0; queue.add(m[1]); novas++; dirty = true; } catch { recusadas++; }
    }
    send(res, 200, { novas, recusadas, fila: queue.size });
  });
}
const server = http.createServer((req, res) => { try { route(req, res); } catch (e) { console.error('requisição:', e.message); if (!res.headersSent) send(res, 500, 'erro'); else res.destroy(); } });
function route(req, res) {
  const u = new URL(req.url, 'http://x'), p = u.pathname;
  const age = auth.age(req), inside = age >= 0, read = /^(GET|HEAD)$/.test(req.method);
  if (p === '/api/saude') return send(res, 200, { ok: true, ...(inside && { base: base.length, fila: queue.size }) }); // aberta: o Coolify precisa dela sem senha
  if (p === '/entrar') {
    if (req.method === 'POST') return collect(req, res, 4096, text => auth.login(req, res, text)); if (!read) return send(res, 405, '', { Allow: 'GET, HEAD, POST' });
    if (inside) return send(res, 303, '', { Location: '/' }); return auth.page(res, auth.ready ? 200 : 503, u.searchParams.has('ok') ? 'O navegador não guardou o acesso. Abra pelo endereço com https e permita cookies.' : '');
  }
  if (p === '/' && read && !inside) return auth.page(res, auth.ready ? 200 : 503); // a porta de entrada mostra a senha a qualquer cliente, peça ele HTML ou não
  // O resto é 401 sem redirecionar: o service worker guarda index.html, nunca /, e assim não confunde a tela de entrada com um arquivo do jogo
  if (!inside && !(read && OPEN.has(p))) { const code = auth.ready ? 401 : 503; return read && /text\/html/.test(req.headers.accept || '') ? auth.page(res, code) : send(res, code, 'acesso restrito'); }
  for (const [k, v] of Object.entries(auth.renew(age))) res.setHeader(k, v);
  if (p === '/api/base' && req.method === 'GET') { let n = Math.max(0, parseInt(u.searchParams.get('desde')) || 0); if (n > base.length) n = 0; const l = base.slice(n, n + PAGE); return send(res, 200, { de: n, ate: n + l.length, total: base.length, linhas: l }); }
  if (p === '/api/base.txt' && req.method === 'GET') return send(res, 200, 'XADREZM1\n' + base.join('\n') + '\n');
  if (p === '/api/aprendizado') return req.method === 'POST' ? receive(req, res) : send(res, 405, 'use POST', { Allow: 'POST' });
  const f = files.get(p); if (!f) return send(res, 404, 'não encontrado'); if (!/^(GET|HEAD)$/.test(req.method)) return send(res, 405, '', { Allow: 'GET, HEAD' });
  const head = { 'Content-Type': f.type, 'Cache-Control': 'private, no-cache', ETag: f.tag, Vary: 'Accept-Encoding' }; if (req.headers['if-none-match']?.replace(/^W\//, '') === f.tag) return send(res, 304, '', head);
  const gz = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), body = gz ? f.gz : f.raw; if (gz) head['Content-Encoding'] = 'gzip'; head['Content-Length'] = body.length; send(res, 200, req.method === 'HEAD' ? '' : body, head);
}
server.requestTimeout = 15000; server.listen(PORT, '0.0.0.0', () => console.log(`Xadrez animado na porta ${PORT}; base ${base.length}, fila ${queue.size}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { flush(); sf.quit(); process.exit(0); });
