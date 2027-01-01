// node tests/run.js [parte] — partes: regras livro cores taticas0 taticas1 taticas2 finais niveis humanos biblioteca memoria progresso pacote stockfish senha. Podem rodar em paralelo.
const assert = require('assert'), E = require('../js/engine.js')(), { OPENINGS, FINALS } = require('../js/data.js'), PUZZLES = require('../js/puzzles.js');
const only = process.argv[2], part = (n, f) => { if (!only || only === n) { f(); console.log('ok', n); } };
part('regras', () => {
  function perft(p, d) { if (!d) return 1; let n = 0; for (const m of E.legal(p)) { E.make(p, m); n += perft(p, d - 1); E.unmake(p); } return n; }
  for (const [fen, want] of [[E.START, [20, 400, 8902, 197281]], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]]])
    want.forEach((n, i) => assert.strictEqual(perft(E.parse(fen), i + 1), n, fen + ' d' + (i + 1)));
  const p = E.parse(); for (let i = 0; i < 120 && !E.outcome(p); i++) { const l = E.legal(p); E.make(p, l[i * 7919 % l.length]); const q = E.parse(E.fen(p)); assert(q.h1 === p.h1 && q.h2 === p.h2, 'hash'); }
  assert.strictEqual(E.outcome(E.replay(E.START, ['f2f3', 'e7e5', 'g2g4', 'd8h4'])), 'mate');
  assert.strictEqual(E.outcome(E.parse('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate');
  assert.strictEqual(E.outcome(E.parse('7k/8/6K1/8/8/8/8/5N2 w - - 0 1')), 'material');
  assert.strictEqual(E.outcome(E.replay(E.START, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'])), 'repetition');
  // peças penduradas: bispo b5 atacado por peão e cavalo e5 sem defesa
  const q = E.parse('r1bqkbnr/1ppp1ppp/p1n5/1B2N3/4P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 1'); assert.deepStrictEqual(E.loose(q, 1).map(E.name).sort(), ['b5', 'e5']);
});
part('livro', () => { for (const [n, l] of OPENINGS) { const p = E.parse(); for (const u of l) { const m = E.find(p, u); assert(m, n + ' ' + u); E.make(p, m); } } });
for (const k of [0, 1, 2]) part('taticas' + k, () => {
  let bad = 0, n = 0; PUZZLES.forEach(([fen, t, u], i) => { if (i % 3 !== k) return; n++; const p = E.parse(fen), m = E.find(p, u);
    if (t[0] === 'm') { const d = +t[1]; if (!E.keepsMate(p, m, d) || (d > 1 && E.matesIn(p, d - 1)) || E.legal(p).filter(x => E.keepsMate(p, x, d)).length !== 1) { bad++; console.log('FALHA', i, t, fen); } return; }
    const v = () => { const s = -E.best(p, 5, 700).score; E.unmake(p); return s; }; E.make(p, m); const a = v(); if (a < 60 || E.rival(p, u, a - 50, 5, 700)) { bad++; console.log('FALHA', i, t, a, fen); } });
  console.log(n, 'táticas'); assert(!bad, bad + ' inválidas');
});
part('finais', () => { for (const f of FINALS) { const p = E.parse(f.fen); let o; while (!(o = E.outcome(p)) && p.stack.length < 130) E.make(p, E.find(p, E.best(p, 9, 130).move)); const r = o === 'mate' ? (p.side === f.me ? 0 : 1) : .5; console.log(f.name, o, p.stack.length, 'lances'); assert(o && r >= f.goal, f.name); } });
part('niveis', () => { let w = 0; for (let g = 0; g < 4; g++) { const p = E.parse(), me = g % 2 ? -1 : 1; let o; while (!(o = E.outcome(p)) && p.full < 120) E.make(p, E.find(p, E.choose(p, p.side === me ? 2 : 0))); if (o === 'mate' && p.side !== me) w++; } console.log('nível 3 venceu o nível 1:', w, 'de 4'); assert(w >= 3); });
part('humanos', () => { // cada um erra do seu jeito: quantas vezes em 100 a ameaça passa despercebida
  const allows = (fen, level, threat, works, n = 150) => { let bad = 0; for (let i = 0; i < n; i++) { const p = E.parse(fen); E.make(p, E.find(p, E.choose(p, level))); const m = E.find(p, threat); if (m) { E.make(p, m); if (works(p, m)) bad++; } } return bad / n * 100; };
  const safe = (p, m) => !E.legal(p).some(x => x.t === m.t); // ninguém captura a peça que chegou
  const T = { solta: ['rn1qkbnr/pbpppppp/1p6/8/8/6P1/PPPPPP1P/RNBQK1NR w KQkq - 0 1', 'b7h1', safe], rei: ['r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'h5f7', E.isMate], garfo: ['r3k2r/pp3ppp/4b3/1N6/8/8/PPP2PPP/3R2K1 b kq - 0 1', 'b5c7', (p, m) => E.inCheck(p) && safe(p, m) && p.b[0] === -4] }, r = {};
  for (const k in T) { r[k] = [0, 1, 2, 3].map(l => allows(T[k][0], l, T[k][1], T[k][2])); console.log(k.padEnd(6), ['Téo', 'Zuca', 'Rita', 'Barão'].map((n, i) => `${n} ${r[k][i].toFixed(0)}%`).join('  ')); }
  assert(r.solta[0] > 25 && r.solta[2] < 5, 'Téo esquece peça solta; Rita não'); assert(r.rei[1] > 12 && r.rei[2] < 5, 'Zuca esquece o próprio rei; Rita não'); assert(r.garfo[2] > 25 && r.garfo[3] < r.garfo[2] / 2, 'Rita não vê o garfo; Barão vê');
  let castle = [0, 0]; for (let i = 0; i < 200; i++) for (const l of [1, 2]) { const p = E.parse('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 6'); if (E.choose(p, l) === 'e1g1') castle[l - 1]++; } console.log('roca quando pode: Zuca', castle[0], 'Rita', castle[1], 'de 200'); assert(castle[0] < castle[1]);
  const p = E.replay(E.START, 'e2e4 d7d5 e4d5'.split(' ')), q = E.replay(E.START, 'e2e4 e7e5 g1f3 b8c6 f3e5'.split(' ')); let took = 0; for (let i = 0; i < 100; i++) if (E.choose(q, 0) === 'c6e5') took++; console.log('Téo retoma', took, 'de 100'); assert(took > 60, 'retomada é sempre vista');
});
part('cores', () => {
  const css = require('fs').readFileSync(__dirname + '/../css/style.css', 'utf8'), v = {};
  for (const [, n, a, b] of css.matchAll(/--([\w-]+):light-dark\((#\w{6}),(#\w{6})\)/g)) v[n] = [a, b];
  const L = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const R = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const need = [['ring', 'sq1', 3], ['ring', 'sq2', 3], ['ring', 'sel', 3], ['aim', 'sq1', 3], ['aim', 'sq2', 3], ['aim', 'to', 3], ['aim', 'from', 3], ['chk-l', 'sq1', 3], ['chk-l', 'sq2', 3], ['ink', 'bg', 7], ...['dim', 'on-t', 'green-t', 'red-t', 'gold-t', 'fire-t', 'mint-t'].map(t => [t, 'bg', 4.5]), ['on-t', 'on', 4.5], ['dim', 'sheet', 4.5], ['co1', 'sq1', 3], ['co2', 'sq2', 3]];
  // contorno OU miolo da peça precisa destacar do fundo em que ela pode estar
  for (const bg of ['sq1', 'sq2', 'sel', 'from', 'to', 'chk']) for (const p of ['w', 'b']) need.push([[p, p + '-o'], bg, 3]);
  let bad = 0; [0, 1].forEach(t => need.forEach(([a, b, min]) => { const r = Math.max(...[].concat(a).map(x => R(v[x][t], v[b][t]))); if (r < min) { bad++; console.log('FALHA', t ? 'escuro' : 'claro', a, b, r.toFixed(2), '<', min); } if (a === 'ring') console.log(t ? 'escuro' : 'claro', a, b, r.toFixed(1)); })); assert(!bad);
});

// Carrega os scripts do navegador que não são módulos, com localStorage de mentira
function browser(files, store = {}) {
  const fs = require('fs'), path = require('path'), src = files.map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8') + (f === 'engine' ? '\nconst Chess = ChessEngine();' : '')).join('\n'), pub = ['Chess', 'Library', 'Memory', 'Backup', 'LEARNED'];
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  return new Function('localStorage', 'location', 'window', 'module', `${src}\nreturn { ${pub.map(n => `${n}: typeof ${n} === 'undefined' ? null : ${n}`).join()} };`)(localStorage, { protocol: 'file:' }, {}, undefined);
}
part('biblioteca', () => {
  const { Library: L, Chess: C } = browser(['engine', 'book', 'library']), t = Date.now(), n = L.size(); console.log(n, 'posições do livro em', Date.now() - t, 'ms'); assert(n > 7000);
  const at = s => C.replay(C.START, s.split(' ').filter(Boolean)); assert(L.moves(at(''), 0).length >= 3, 'poucas respostas no início');
  assert.equal(L.moves(at('d2d4 g8f6 c2c4 e7e6 g1f3 d7d5')).map(e => e.u).sort().join(), L.moves(at('g1f3 d7d5 d2d4 g8f6 c2c4 e7e6')).map(e => e.u).sort().join(), 'transposição');
  assert(/Siciliana/.test(L.name(['e2e4', 'c7c5'])), L.name(['e2e4', 'c7c5']));
  for (let i = 0; i < 300; i++) { const p = C.parse(); for (let e; (e = L.pick(p, 0));) { const m = C.find(p, e.u); assert(m && e.q === 0); C.make(p, m); } } // 300 partidas só de teoria boa
});
part('memoria', () => {
  const store = {}, { Memory: M, Chess: C, LEARNED } = browser(['engine', 'data', 'learned', 'memory', 'offline'], store), F = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
  M.queue(F); M.queue(F); assert.equal(M.pending(), 1); assert.equal(M.next(), F); M.put(F, { move: 'e2e4', score: 30.4, depth: 9 }); assert.equal(M.pending(), 0); assert.equal(M.get(C.parse(F)).u, 'e2e4');
  M.put(F, { move: 'e1d2', score: 1, depth: 3 }); assert.equal(M.get(C.parse(F)).u, 'e2e4', 'estudo raso não troca o fundo'); assert.equal(browser(['engine', 'data', 'learned', 'memory', 'offline'], store).Memory.get(C.parse(F)).u, 'e2e4', 'sobrevive a recarregar'); assert(/^XADREZM1\n4k3.*\|e2e4\|30\|9$/.test(M.dump()));
  let n = 0; for (const l of LEARNED.split('\n').filter(Boolean)) { const [k, u] = l.split('|'), p = C.parse(k + ' - 0 1'); assert(C.find(p, u), l); n++; } console.log(n, 'posições estudadas conferidas');
});
part('progresso', () => {
  const { Backup: B } = browser(['engine', 'data', 'learned', 'memory', 'offline']), N = { xp: 0, elo: 400, games: [], deck: [], pref: { rival: 0, side: 'w' }, game: null }, s = { ...N, xp: 77, elo: 512, games: [{ r: 1, res: 1, elo: 512, n: 20 }], deck: [{ fen: E.START, sol: 'e2e4', from: 'Téo', box: 1, due: 20000 }], pref: { rival: 2, side: 'b' } };
  assert.deepEqual(B.open(B.pack(s), N), s); const c = B.pack(s);
  for (const x of ['', 'oi', c.slice(0, -9), c.slice(8), B.pack({ ...s, xp: 'x' }), B.pack({ ...s, deck: 3 }), B.pack({ ...s, last: '<img src=x>' })]) assert.equal(B.open(x, N), null, x.slice(0, 20));
  assert.equal(B.open(B.pack({ ...s, deck: [{ fen: 'lixo', sol: 'a1a1' }] }), N).deck.length, 0);
});
part('pacote', () => { // sw.js e dist precisam refletir os arquivos atuais, e nada pode apontar para a internet
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'); for (const [f, t] of Object.entries(require('../tools/build.js')())) { assert(fs.readFileSync(path.join(root, f), 'utf8') === t, `${f} desatualizado: rode node tools/build.js`); if (/html$/.test(f)) assert(!/(?:src|href)="(?!data:)[^"#]+"|url\((?!data:|#)|https?:\/\/(?!www\.w3\.org)/.test(t.replace(/<script type="text\/plain"[\s\S]*?<\/script>/g, '').replace(/^\/\/.*$/gm, '')), 'dependência externa'); }
});

part('stockfish', () => { // motor de verdade, pelo mesmo caminho das ferramentas e do servidor
  const sf = require('../tools/uci.js')(); (async () => {
    const a = await sf.ask('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 60); assert.equal(a.move, 'a1a8'); assert.equal(a.score, E.MATE - 1);
    assert.deepEqual(await sf.ask('R5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', 60), { depth: 0, score: -E.MATE, move: null }); assert.equal((await sf.ask('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 60)).score, 0);
    const p = E.parse(); for (let i = 0; i < 40 && !E.outcome(p); i++) { const r = await sf.ask(E.fen(p), 15), m = E.find(p, r.move); assert(m, r.move); E.make(p, m); } console.log('ok stockfish: 40 lances legais'); sf.quit();
  })().catch(e => { console.error('FALHA stockfish', e.message); process.exit(1); });
});

part('senha', () => { // servidor de verdade em pasta temporária; a senha é sorteada a cada execução
  const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), rnd = () => require('crypto').randomBytes(12).toString('base64url'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xadrez-')), kids = []; let port = 20000 + process.pid % 20000, log = '', B;
  const up = async (senha, d = dir) => { port++; B = 'http://127.0.0.1:' + port; const env = { ...process.env, PORT: port, DATA_DIR: d, THINK_MS: 50, REST_MS: 50 }; delete env.SENHA_ACESSO; if (senha !== undefined) env.SENHA_ACESSO = senha; const c = spawn(process.execPath, [path.join(__dirname, '../server/server.js')], { env }); kids.push(c); for (const o of [c.stdout, c.stderr]) o.on('data', x => log += x); for (let i = 0; i < 100; i++) { try { await fetch(B + '/api/saude'); return c; } catch { await new Promise(r => setTimeout(r, 50)); } } throw Error('não subiu: ' + log); };
  const get = (p, cookie, o = {}) => fetch(B + p, { redirect: 'manual', ...o, headers: { ...(cookie && { cookie }), ...o.headers } }), code = async (...a) => (await get(...a)).status, enter = (senha, h = {}) => get('/entrar', '', { method: 'POST', body: new URLSearchParams({ senha }), headers: h });
  const SECRET = ['/', '/index.html', '/sw.js', '/js/app.js', '/js/learned.js', '/vendor/stockfish/stockfish.wasm', '/dist/xadrez-animado.html', '/api/base', '/api/base.txt', '/api/aprendizado', '/nada'], OPEN = ['/api/saude', '/manifest.webmanifest', '/icons/192.png', '/fonts/nunito.woff2'];
  (async () => {
    for (const bad of [undefined, '', '   ', 'curta']) { // sem senha válida: fechado, mas saudável
      const c = await up(bad); for (const p of SECRET) assert.equal(await code(p), 503, p); for (const p of OPEN) assert.equal(await code(p), 200, p); assert.equal(await code('/entrar'), 503); assert.equal((await enter(bad || '')).status, 503); assert.equal(await code('/api/aprendizado', '', { method: 'POST', body: 'XADREZM1' }), 503); c.kill();
    }
    assert(/SENHA_ACESSO/.test(log));
    const pw = 'ção ' + rnd() + '&=%$', wrong = rnd(); let c = await up(pw);
    for (const p of SECRET) for (const method of ['GET', 'HEAD', 'POST', 'PUT']) assert.equal(await code(p, '', { method }), p === '/' && /GET|HEAD/.test(method) ? 200 : 401, method + p);
    for (const p of ['/%2e%2e/api/base', '//api/base', '/api/base/', '/icons/../api/base', '/icons/%2e%2e/js/app.js', '/API/BASE']) assert([401, 500].includes(await code(p)), p); // nenhum desvio abre
    for (const p of OPEN) assert.equal(await code(p), 200, p); assert.deepEqual(await (await get('/api/saude')).json(), { ok: true });
    const raw = (p, headers) => new Promise((ok, no) => require('http').get(B + p, { headers }, r => { let t = ''; r.on('data', d => t += d).on('end', () => ok({ status: r.statusCode, h: r.headers, t })); }).on('error', no)); // http puro: fetch sempre manda Accept
    for (const h of [{}, { accept: '*/*' }, { accept: 'text/html,application/xhtml+xml' }, { accept: 'application/json' }, { cookie: '__Host-xadrez=falso' }]) {
      const r = await raw('/', h), m = JSON.stringify(h); assert.equal(r.status, 200, m); assert(/^text\/html/.test(r.h['content-type']), m); assert.equal(r.h['cache-control'], 'no-store', m); assert(!r.h['set-cookie'] && /type="password"/.test(r.t) && !/js\/app\.js/.test(r.t), m);
      for (const p of ['/api/base', '/api/base.txt', '/api/base?desde=0', '/index.html', '/sw.js']) { const x = await raw(p, h); assert.equal(x.status, 401, p + m); assert.equal(x.h['cache-control'], 'no-store', p); assert(!/linhas|XADREZM1|FILES/.test(x.t), p); }
    }
    assert.equal((await enter(wrong)).status, 401); assert.equal((await enter(pw, { 'sec-fetch-site': 'cross-site' })).status, 403); assert.equal((await get('/entrar', '', { method: 'POST', body: 'x'.repeat(9000) })).status, 413);
    const r = await enter(` ${pw} `), set = r.headers.get('set-cookie'), k = set.split(';')[0]; assert.equal(r.status, 303); for (const x of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', '__Host-']) assert(set.includes(x), x); assert(!set.includes(pw));
    for (const p of SECRET.slice(0, 9)) assert.equal(await code(p, k), 200, p); assert.equal(await code('/nada', k), 404); assert(/private/.test((await get('/js/app.js', k)).headers.get('cache-control'))); assert.equal((await (await get('/api/saude', k)).json()).base, 0);
    assert.equal((await (await get('/api/aprendizado', k, { method: 'POST', body: 'XADREZM1\n4k3/8/8/8/8/8/3P4/4K3 w -|d2d4|0|3' })).json()).novas, 1);
    const [n, v] = k.split('='), [t, id, mac] = v.split('.'), forged = [`${(Date.now() + 1e6).toString(36)}.${id}.${mac}`, `${t}.${id}.${'A'.repeat(43)}`, `${t}.${id}.`, `${t}.${id}`, '', v.slice(0, -1)]; for (const f of forged) assert.equal(await code('/api/base', `${n}=${f}`), 401, 'cookie falso');
    const signed = days => { const crypto = require('crypto'), h = (a, b) => crypto.createHmac('sha256', a).update(b).digest(), seed = Buffer.from(fs.readFileSync(path.join(dir, 'chave.txt'), 'utf8'), 'base64url'), x = `${(Date.now() - days * 864e5).toString(36)}.${id}`; return `${n}=${x}.${h(h(seed, 'sessao:' + pw), x).toString('base64url')}`; };
    assert.equal(await code('/api/base', signed(181)), 401, 'vencido'); assert(/type="password"/.test(await (await get('/', signed(181))).text()), 'vencido volta à senha'); assert((await get('/', signed(30))).headers.get('set-cookie'), 'renova'); assert(!(await get('/', k)).headers.get('set-cookie')); assert.equal(fs.statSync(path.join(dir, 'chave.txt')).mode & 0o77, 0);
    for (let i = 0; i < 8; i++) await enter(wrong, { 'cf-connecting-ip': '9.9.9.9' }); assert.equal((await enter(pw, { 'cf-connecting-ip': '9.9.9.9' })).status, 429); assert.equal((await enter(pw, { 'cf-connecting-ip': '8.8.8.8' })).status, 303); assert.equal(await code('/api/base', k), 200, 'limite não derruba quem já entrou');
    c.kill(); await new Promise(x => c.on('exit', x)); c = await up(pw); assert.equal(await code('/api/base', k), 200, 'sobrevive a reinício'); c.kill(); await new Promise(x => c.on('exit', x)); c = await up(rnd()); assert.equal(await code('/api/base', k), 401, 'trocar a senha derruba');
    for (const x of [pw, wrong, mac]) assert(!log.includes(x) && !fs.readdirSync(dir).some(f => fs.readFileSync(path.join(dir, f), 'utf8').includes(x)), 'segredo em log ou disco'); console.log('ok senha: bloqueio, acesso, cookies, limites e reinício');
  })().then(() => 0, e => (console.error('FALHA senha', e.message), 1)).then(x => { kids.forEach(c => c.kill()); fs.rmSync(dir, { recursive: true, force: true }); process.exitCode ||= x; });
});
