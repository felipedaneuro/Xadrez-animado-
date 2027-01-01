{
const app = $('#app'), over = $('#over'), live = $('#live'), root = document.documentElement;
const pick = a => a[Math.random() * a.length | 0];
const plural = (n, a, b) => `${n} ${Math.abs(n) === 1 ? a : b}`;
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const ART = ['', 'o peão', 'o cavalo', 'o bispo', 'a torre', 'a dama', 'o rei'], YOUR = ['', 'seu peão', 'seu cavalo', 'seu bispo', 'sua torre', 'sua dama', 'seu rei'];

// ---------- Progresso (fica só neste navegador) ----------
const FRESH = { xp: 0, elo: 400, streak: 0, last: '', games: [], deck: [], solved: {}, fin: {}, tries: 0, hits: 0, game: null, look: 'auto', share: false, vol: { music: .5, fx: .8 }, pref: { rival: 0, side: 'w', time: 15, train: true } };
let S = structuredClone(FRESH);
try { const o = JSON.parse(localStorage.getItem('xadrez-animado') || '{}'); S = { ...S, ...o, pref: { ...S.pref, ...o.pref }, vol: { ...S.vol, ...o.vol } }; if (o.sound === false && !o.vol) S.vol = { music: 0, fx: 0 }; } catch {}
const save = () => { try { localStorage.setItem('xadrez-animado', JSON.stringify(S)); } catch {} };
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const num = () => { const d = new Date(); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) / 864e5); };
const streak = () => S.last === day() || S.last === day(-1) ? S.streak : 0;
const look = () => S.look === 'auto' ? root.removeAttribute('data-look') : root.setAttribute('data-look', S.look);
look();

// ---------- Som ----------
const snd = createSound(); snd.volume(S.vol.music, S.vol.fx);
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => snd.wake(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => document.hidden ? snd.sleep() : snd.wake());
app.addEventListener('click', e => e.target.closest('button') && !e.target.closest('.board,.quiet') && snd.fx('tap'));

// ---------- Motor em segundo plano: um para jogar, outro para analisar ----------
function engine() {
  let w, n = 0; const open = new Map(), local = d => new Promise(ok => setTimeout(() => ok(Chess.handle(d)), 30));
  const fall = () => { w = null; for (const [, j] of open) local(j.d).then(j.ok); open.clear(); };
  try {
    w = new Worker(URL.createObjectURL(new Blob([`const E=(${ChessEngine})();onmessage=e=>postMessage({id:e.data.id,r:E.handle(e.data)})`], { type: 'text/javascript' })));
    w.onmessage = e => { const j = open.get(e.data.id); open.delete(e.data.id); if (j) j.ok(e.data.r); };
    w.onerror = fall;
  } catch { w = null; }
  return d => w ? new Promise(ok => { d.id = ++n; open.set(n, { d, ok }); w.postMessage(d); }) : local(d);
}
const brain = engine(), lab = engine();
// Toda avaliação passa pelo Stockfish; enquanto ele carrega, ou se não carregar, responde o motor da casa
const evalAt = async (ask, start, moves, ms = 220, depth = 5) => await Master.ask({ start, moves, ms }) || ask({ type: 'eval', start, moves, depth, ms });
const clip = v => Math.max(-1200, Math.min(1200, v));
const openingAt = moves => Library.name(moves);

// ---------- Estudo dos adversários: fora das partidas, o motor pensa mais fundo nos erros deles ----------
let studying = false;
async function study() {
  if (studying) return; studying = true;
  for (let i = 0; Master.state === 'load' && i < 40; i++) await wait(250); // estudo raso não vale a pena: espera o Stockfish
  for (let n = 0; n < 12 && !document.hidden; n++) {
    if ($('.board')) break; const fen = Memory.next(); if (!fen) break;
    const e = await evalAt(brain, fen, [], 2600, 14); Memory.put(fen, e);
    const t = $('#mem'); if (t) t.textContent = memo(); await wait(400);
  }
  studying = false; Cloud.sync(S.share);
}
const memo = () => { const n = Memory.size(), q = Memory.pending(); return `${plural(n, 'posição aprendida', 'posições aprendidas')} nas suas partidas${q ? `, ${q} na fila de estudo` : ''}. Base do jogo: ${Memory.base().toLocaleString('pt-BR')} posições estudadas.`; };

// ---------- Baralho de erros: repetição espaçada ----------
const GAPS = [0, 1, 3, 7, 21];
const due = () => S.deck.filter(c => c.due <= num());
function learn(fen, sol, from, wait_ = 0) { const c = S.deck.find(x => x.fen === fen); if (c) { c.box = 0; c.due = num() + wait_; } else { S.deck.unshift({ fen, sol, from, box: 0, due: num() + wait_ }); S.deck.length = Math.min(80, S.deck.length); } save(); }
function grade(c, ok) { if (ok) c.box++; else c.box = 0; if (c.box >= GAPS.length) S.deck = S.deck.filter(x => x !== c); else c.due = num() + (ok ? GAPS[c.box] : 1); save(); }

// ---------- Peças de interface ----------
const btn = (id, text, cls = 'blue') => `<button id="${id}" class="btn ${cls}">${text}</button>`;
const sq = (id, label, icon) => `<button id="${id}" class="sq" aria-label="${label}" title="${label}">${icon}</button>`;
let screen = 0, ticker;
function go(html, cls, scene) { screen++; clearInterval(ticker); over.innerHTML = ''; app.className = cls; app.innerHTML = html; scrollTo(0, 0); snd.scene(scene); snd.tension(0); return screen; }
function sheet(kind, html, buttons) {
  return new Promise(ok => {
    over.innerHTML = `<div class="sheet ${kind}" role="dialog" aria-modal="true"><div>${html}<div class="row">${buttons.map(([, t, c], i) => `<button class="btn ${c}" data-i="${i}">${t}</button>`).join('')}</div></div></div>`;
    const list = over.querySelectorAll('.row button'); list[0].focus({ preventScroll: true });
    list.forEach(b => b.onclick = () => { snd.fx('tap'); over.innerHTML = ''; ok(buttons[b.dataset.i][0]); });
  });
}
function rivalBox(id) {
  const r = RIVALS.find(x => x.id === id), bub = $('#say'), f = $('#face'); let run = 0;
  const mood = m => { if (f.isConnected) f.innerHTML = face(id, m); };
  mood('calm');
  return {
    async say(text, m = 'calm', hold) {
      const me = ++run; mood(m); live.textContent = `${r.name}: ${text}`;
      anim(bub, [{ transform: 'scale(.86)', opacity: .3 }, { transform: 'scale(1.03)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 220 });
      if (calm) bub.textContent = text;
      else for (let i = 2; i < text.length + 2; i += 2) { if (me !== run || !bub.isConnected) return; bub.innerHTML = '<span></span><span class="ghosted"></span>'; bub.firstChild.textContent = text.slice(0, i); bub.lastChild.textContent = text.slice(i); await wait(34); }
      await wait(1700); if (me === run && m !== 'calm' && !hold) mood('calm');
    }
  };
}
const stage = (top, title, strip, foot) => `<div class="stage"><header class="top"><button id="quit" class="plain" aria-label="Sair">${ICON.x}</button>${top}</header>
  <h1>${title}</h1><div class="rival"><div id="face"></div><p id="say"></p></div><div id="board"></div>${strip}<footer>${foot}</footer></div>`;
const evalBar = '<div class="ev" id="ev" role="img" aria-label="Avaliação da posição"><i></i><b></b></div>';
function setEval(v) { const e = $('#ev'); if (!e) return; const p = 50 + 50 * (2 / (1 + Math.exp(-v / 260)) - 1); e.firstChild.style.transform = `scaleX(${Math.max(.03, Math.min(.97, p / 100))})`; e.lastChild.textContent = Math.abs(v) > 90000 ? (v > 0 ? 'Mate a seu favor' : 'Mate contra você') : Math.abs(v) < 50 ? 'Equilibrado' : `${v > 0 ? '+' : '−'}${(Math.abs(v) / 100).toFixed(1).replace('.', ',')}`; e.setAttribute('aria-label', 'Avaliação: ' + e.lastChild.textContent); }
const sans = (start, moves) => { const p = Chess.parse(start); return moves.map(u => { const m = Chess.find(p, u), t = Chess.san(p, m), o = { t, n: p.full, w: p.side > 0 }; Chess.make(p, m); return o; }); };
const marksOf = pos => { const l = [], u = pos.stack.length && pos.stack[pos.stack.length - 1].m; if (u) l.push([u.f, 'from'], [u.t, 'to']); if (Chess.inCheck(pos)) l.push([pos.side > 0 ? pos.kw : pos.kb, 'check']); return l; };
function noise(board, m, hit, pos, gain) { // som e poeira no instante do contato
  const you = board.flip ? -1 : 1, o = { pan: board.pan(m.t), type: Math.abs(m.p), hit: Math.abs(m.c), mine: m.p * you > 0 }, k = pos.side > 0 ? pos.kw : pos.kb, chk = Chess.inCheck(pos), mate = chk && Chess.isMate(pos);
  snd.fx(m.fl > 2 ? 'castle' : m.fl === 2 ? 'passant' : m.c ? 'take' : m.fl === 1 ? 'leap' : 'move', o, hit); if (m.pr) snd.fx('promo', o, hit);
  if (chk && !mate) snd.fx(Chess.attackers(pos, k, -pos.side).length > 1 ? 'double' : o.mine ? 'check' : 'checked', o, hit + (Math.abs(m.c) === 5 ? 500 : 80));
  setTimeout(() => { if (!board.el.isConnected) return; if (m.c || m.pr) board.puff(m.t, gain); if (chk) board.tremble(k); }, hit);
}
// Sorteia o fim do rei sem repetir até passar por todos
const fate = () => { S.kills = S.kills?.length ? S.kills : shuffle(Object.keys(KILLS)); const k = S.kills.pop(); save(); return KILLS[k] ? k : 'tomba'; };
const boom_ = (k, o, at) => snd.fx(k, { ...o, rockets: ROCKETS }, at);

// ---------- Ajustes ----------
const about = () => `Versão ${VERSION}. ${{ on: 'Análise: Stockfish 19 leve.', load: 'Carregando o Stockfish…' }[Master.state] || 'Análise: motor da casa.'} ${{ ready: 'Guardada neste aparelho: funciona sem internet.', file: 'Arquivo único: funciona sem internet.', web: 'Esta página precisa de internet para abrir; aberta, calcula tudo no aparelho.' }[Offline.state]}`;
function settings() {
  const draw = () => {
    over.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Ajustes"><div><h2>Ajustes</h2>
      <label class="rng" for="v-music">Música<input id="v-music" type="range" min="0" max="100" value="${S.vol.music * 100}"></label>
      <label class="rng" for="v-fx">Efeitos<input id="v-fx" type="range" min="0" max="100" value="${S.vol.fx * 100}"></label>
      <b>Tema</b><div class="seg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, t]) => `<button data-look="${v}" aria-pressed="${S.look === v}">${t}</button>`).join('')}</div>
      <div class="row"><button class="btn green" id="ok">Pronto</button>${$('.home') ? '<button class="btn ghost" id="lab">Testar sons e cenas</button>' : ''}</div><p class="fine" id="ver">${about()}</p>${Offline.state === 'ready' ? '<button class="btn text" id="upd">Procurar atualização</button>' : ''}</div></div>`;
    if ($('#upd')) $('#upd').onclick = async () => { const v = $('#ver'); v.textContent = 'Procurando…'; const r = await Offline.check(); if (!v.isConnected) return; if (r === 'new') return Offline.apply(); if (r === 'locked') { v.textContent = 'Seu acesso venceu. O jogo continua funcionando; entre de novo para atualizar.'; $('#upd').textContent = 'Entrar'; $('#upd').onclick = enter; return; } v.textContent = r === 'same' ? `Você já tem a versão mais nova (${VERSION}).` : 'Sem internet agora. O jogo continua funcionando normalmente.'; };
    if ($('#lab')) $('#lab').onclick = () => { snd.fx('tap'); studio(); };
    over.querySelectorAll('[data-look]').forEach(b => b.onclick = () => { S.look = b.dataset.look; look(); save(); draw(); $(`[data-look="${S.look}"]`, over).focus(); });
    for (const k of ['music', 'fx']) { const i = $('#v-' + k); i.oninput = () => { S.vol[k] = i.value / 100; snd.volume(S.vol.music, S.vol.fx); save(); }; if (k === 'fx') i.onchange = () => snd.fx('move', { type: 4 }); }
    $('#ok').onclick = () => { snd.fx('tap'); over.innerHTML = ''; const g = $('#gear'); if (g) g.focus(); };
  };
  draw(); $('#ok').focus({ preventScroll: true });
}
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#ok', over)) $('#ok').click(); });

// ---------- Estúdio: cada som e cena na hora ----------
function studio() {
  let mine = true, busy = 0;
  const row = (t, l) => `<h2>${t}</h2><div class="chips">${l.map(([k, n]) => `<button data-fx="${k}">${n}</button>`).join('')}</div>`;
  const my = go(`<div class="stage lab"><header class="top"><button id="quit" class="plain" aria-label="Sair">${ICON.x}</button><h1>Sons e cenas</h1></header><div id="board"></div><div class="wrap">
    <div class="seg" id="who"><button data-m="1" aria-pressed="true">Você captura</button><button data-m="" aria-pressed="false">Você perde</button></div>
    ${row('Captura', [[1, 'Peão'], [2, 'Cavalo'], [3, 'Bispo'], [4, 'Torre'], [5, 'Dama']])}${row('Lances', [['check', 'Xeque'], ['castle', 'Roque'], ['promo', 'Promoção']])}${row('Xeque-mate', Object.entries(KILLS).map(([k, [n]]) => ['k-' + k, 'Rei: ' + n.toLowerCase()]))}</div></div>`, 'play', 'study');
  let board; const fresh = fen => { const el = document.createElement('div'); el.id = 'board'; $('#board').replaceWith(el); board = new Board(el, { onMove() {}, canMove: () => [] }); const p = Chess.parse(fen); board.show(p, { instant: true }); return p; };
  const run = async k => {
    const me = ++busy; over.innerHTML = ''; $('.stage').classList.remove('mourn'); let fen, u; const s = mine ? 1 : -1, flip = f => s > 0 ? f : f.replace(/[a-z]/gi, c => c < 'a' ? c.toLowerCase() : c.toUpperCase());
    if (+k) { fen = flip(`6k1/5ppp/8/8/R3${' pnbrq'[k]}3/8/5PPP/6K1`); u = 'a4e4'; }
    else if (k === 'check') { fen = s > 0 ? '4k3/5ppp/8/8/8/8/3P1PPP/R5K1' : 'r5k1/3p1ppp/8/8/8/8/5PPP/4K3'; u = s > 0 ? 'a1a8' : 'a8a1'; }
    else if (k === 'castle') { fen = '4k3/5ppp/8/8/8/8/5PPP/4K2R'; u = 'e1g1'; } else if (k === 'promo') { fen = '8/P4ppp/5k2/8/8/8/5PPP/6K1'; u = 'a7a8q'; }
    else { fen = s > 0 ? '6k1/3b1ppp/8/8/8/2N5/5PPP/R5K1' : 'r5k1/5ppp/2n5/8/8/8/3B1PPP/6K1'; u = s > 0 ? 'a1a8' : 'a8a1'; }
    const side = s > 0 || k === 'castle' || k === 'promo' ? 'w' : 'b', p = fresh(`${fen} ${side} ${k === 'castle' ? 'K' : '-'} - 0 1`); await wait(350); if (me !== busy || my !== screen) return;
    const m = Chess.find(p, u), b = Chess.material(p); Chess.make(p, m); const hit = board.show(p, { move: m }); board.mark(marksOf(p)); noise(board, m, hit, p, Chess.material(p) - b);
    if (k.startsWith('k-')) { await wait(hit + 400); if (me !== busy || my !== screen) return; const kind = k.slice(2); if (mine) setTimeout(() => $('.cine') && confetti(), 500 + KILLS[kind][1]); await mateScene(board, { won: mine, king: p.side > 0 ? p.kw : p.kb, loser: p.side, kind, sub: mine ? 'Vitória!' : 'Seu rei caiu.', host: over, sound: boom_ }); if (my === screen) $('.stage').classList.remove('mourn'); }
  };
  fresh(Chess.START); $('#quit').onclick = lobby;
  app.querySelectorAll('[data-fx]').forEach(b => { b.classList.add('quiet'); b.onclick = () => run(b.dataset.fx); });
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mine = !!b.dataset.m; app.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
}

const tabs = on => `<nav>${[['play', 'Jogar', ICON.play], ['drill', 'Praticar', ICON.target], ['me', 'Perfil', ICON.me]].map(([k, t, i]) => `<button data-tab="${k}" ${k === on ? 'aria-current="page"' : ''}>${i}<span>${t}${k === 'drill' && due().length ? `<em>${due().length}</em>` : ''}</span></button>`).join('')}</nav>`;
const stats = () => `<header class="stats"><span class="c-elo">${ICON.elo}${S.elo}<small>Elo</small></span><span class="c-fire ${S.last === day() ? '' : 'off'}">${ICON.fire}${streak()}<small>${streak() === 1 ? 'dia' : 'dias'}</small></span><span class="c-xp">${ICON.bolt}${S.xp}<small>XP</small></span><button id="gear" class="plain" aria-label="Som e tema">${ICON.gear}</button></header>`;
function wire() { app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => ({ play: lobby, drill, me: profile })[b.dataset.tab]()); $('#gear').onclick = settings; }

// ---------- Jogar ----------
function lobby() {
  const p = S.pref, g = S.game;
  const group = (k, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(p[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  go(stats() + `<div class="wrap lobby">${g ? `<button id="resume" class="resume"><span class="mini">${face(RIVALS[g.rival].id)}</span><b>Voltar à partida com ${RIVALS[g.rival].name}</b>${ICON.next}</button>` : ''}
    <h1>Jogar</h1>${group('train', [[true, 'Treino'], [false, 'Valendo Elo']])}<p class="fine">${p.train ? 'O adversário avisa antes de punir um erro. Dicas, ameaças e desfazer liberados.' : 'Sem ajuda e sem voltar. O resultado muda seu Elo.'}</p>
    <div class="cards">${RIVALS.map((r, i) => `<button class="card" data-k="rival" data-v="${i}" aria-pressed="${p.rival === i}" style="--c:${r.color}"><span class="pic">${face(r.id, p.rival === i ? 'happy' : 'calm')}</span><b>${r.name}</b><span>${r.bio}</span><em>~${r.elo}</em></button>`).join('')}</div>
    <h2>Suas peças</h2>${group('side', [['w', 'Claras'], ['b', 'Escuras'], ['r', 'Sorteio']])}<h2>Seu tempo</h2>${group('time', [[5, '5 min'], [10, '10 min'], [15, '15 min'], [0, 'Livre']])}</div>
    <div class="cta">${btn('start', `Jogar com ${RIVALS[p.rival].name}`, 'green')}</div>` + tabs('play'), 'home has-cta', 'menu');
  wire(); news();
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; p[k] = k === 'side' ? v : k === 'train' ? v === 'true' : +v; save(); const y = scrollY; lobby(); scrollTo(0, y); $(`[data-k="${k}"][aria-pressed="true"]`).focus({ preventScroll: true }); });
  if (g) $('#resume').onclick = () => playGame(g);
  $('#start').onclick = async () => {
    if (S.game && !await sheet('', `<h2>Começar outra partida?</h2><p>A partida guardada com ${RIVALS[S.game.rival].name} será descartada, sem mexer no seu Elo.</p>`, [[1, 'Começar nova', 'green'], [0, 'Cancelar', 'ghost']])) return;
    newGame(p.rival, p.side === 'r' ? pick([1, -1]) : p.side === 'w' ? 1 : -1, p.time, p.train);
  };
}

// ---------- Partida ----------
const newGame = (rival, me, min, train) => playGame({ rival, me, moves: [], at: 0, clock: min ? min * 60000 : null, train, start: Chess.START });
function playGame(G) {
  const r = RIVALS[G.rival], me = G.me, start = G.start ||= Chess.START, fin = FINALS.find(f => f.id === G.fin), fresh = !G.at;
  let pos, busy = false, done = false, last = Date.now(), now_ = null, hint = 0, seeing = false, held = null, ticked = 0;
  const my = go(stage('<div class="pill"><span id="clock"></span><span id="pts"></span></div>', fin ? fin.name : `${G.train ? 'Treino' : 'Valendo Elo'} com ${r.name}`, `${G.train ? evalBar : ''}<div class="line" id="line" tabindex="0" aria-label="Lances da partida"></div>`, ''), 'play', fin ? 'study' : 'game');
  const alive = () => my === screen, box = rivalBox(r.id), say = (k, m) => box.say(pick(r.say[k]), m);
  const board = new Board($('#board'), { flip: me < 0, onMove: m => play(m, true), onPick: s => snd.fx('pick', { pan: board.pan(s) }), canMove: s => done || pos.side !== me || busy || held ? [] : Chess.legal(pos).filter(m => m.f === s) });
  const line = () => G.moves.slice(0, G.at), load = () => pos = Chess.replay(start, line()), keep = () => { S.game = done || fin ? null : G; save(); };

  function foot() {
    const f = $('.stage footer');
    if (held) { f.innerHTML = btn('back', 'Voltar lance', 'green') + btn('stay', 'Manter', 'ghost'); $('#back').onclick = () => { const k = held; held = null; k(true); }; $('#stay').onclick = () => { const k = held; held = null; k(false); }; return; }
    f.innerHTML = G.train ? sq('undo', 'Desfazer', ICON.undo) + `<button id="hint" class="btn ghost small">${ICON.bulb}Dica</button><button id="see" class="btn ghost small" aria-pressed="${seeing}">${ICON.eye}Ameaças</button>` + sq('redo', 'Refazer', ICON.redo) : `<p class="note">Sem ajuda nesta partida.</p><button id="flag" class="btn ghost small">${ICON.flag}Abandonar</button>`;
    if (!G.train) { $('#flag').onclick = () => $('#quit').click(); return; }
    const off = done || busy || pos.side !== me;
    $('#undo').disabled = off || G.at < (Chess.parse(start).side === me ? 2 : 3); $('#redo').disabled = off || G.at + 1 >= G.moves.length; $('#hint').disabled = $('#see').disabled = off;
    $('#undo').onclick = () => step(-2); $('#redo').onclick = () => step(2); $('#hint').onclick = help; $('#see').onclick = () => { seeing = !seeing; foot(); aids(); };
  }
  function hud() {
    const d = Chess.material(pos) * me, p = $('#pts'); p.className = d < 0 ? 'neg' : 'pos'; p.innerHTML = `${d < 0 ? ICON.down : ICON.up}${d < 0 ? '−' : ''}${plural(Math.abs(d), 'ponto', 'pontos')}`;
    const l = $('#line'), op = start === Chess.START && openingAt(line()); l.innerHTML = (op ? `<b>${op}</b>` : '') + sans(start, line()).map((x, i) => `${x.w || !i ? `<i>${x.n}${x.w ? '.' : '…'}</i>` : ''}<span class="${i === G.at - 1 ? 'on' : ''}">${x.t}</span>`).join('') || (fin ? `<b>${fin.tip}</b>` : '<b>Sua abertura aparece aqui</b>'); l.scrollLeft = 1e5;
    snd.tension(Chess.inCheck(pos) || (G.clock !== null && G.clock < 30000) ? 1 : 0); foot(); time();
  }
  function time() { const c = $('#clock'); if (G.clock === null) c.innerHTML = ICON.clock + 'Livre'; else { const s = Math.ceil(G.clock / 1000); c.innerHTML = `${ICON.clock}${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; c.classList.toggle('hurry', s < 30); if (s <= 10 && s !== ticked && pos.side === me && !busy) { ticked = s; snd.fx('tick'); } } }
  function aids() { const l = []; if (seeing && pos.side === me) { for (const s of Chess.loose(pos, me)) l.push([s, 'risk']); for (const s of Chess.loose(pos, -me)) l.push([s, 'prize']); if (!l.length) box.say('Nada pendurado, de nenhum lado.', 'calm'); } board.aid(l); }
  // Avalia a posição assim que chega a vez do jogador: base para dica, barra e aviso
  async function think() { hint = 0; now_ = null; board.arrow([]); aids(); if (!G.train || done) return; const at = G.at, e = await evalAt(lab, start, line(), 260); if (!alive() || G.at !== at || done) return; now_ = e; setEval(e.score); }
  function help() {
    const lib = hint ? [] : Library.moves(pos, 0).slice(0, 3);
    if (lib.length) { hint = 1; snd.fx('hint'); board.arrow(lib.map(e => [e.u, 'tip'])); const t = lib.map(e => Chess.san(pos, Chess.find(pos, e.u))); return box.say(`Isto é teoria. O livro joga ${t.length > 1 ? t.slice(0, -1).join(', ') + ' ou ' + t.at(-1) : t[0]}.`, 'happy'); }
    if (!now_) return box.say('Um segundo, estou pensando…', 'calm');
    const m = Chess.find(pos, now_.move); hint++; snd.fx('hint');
    if (hint === 1) { board.aid([[m.f, 'tip']]); box.say(m.c ? `Dá para capturar algo com ${ART[Math.abs(m.p)]}.` : Chess.inCheck(pos) ? `Resolva o xeque com ${ART[Math.abs(m.p)]}.` : `Pense em ${ART[Math.abs(m.p)]}.`, 'sly'); }
    else { board.aid([]); board.arrow([[now_.move, 'tip']]); box.say(`Eu jogaria ${Chess.san(pos, m)}.`, 'happy'); }
  }
  async function play(m, mine) {
    const u = Chess.uci(m), theory = Library.quality(pos, u), fen = Chess.fen(pos), before = Chess.material(pos), prior = now_, note = (mine ? 'Você: ' : r.name + ': ') + Chess.san(pos, m);
    G.moves = G.moves[G.at] === u ? G.moves : [...line(), u]; G.at++; board.arrow([]); board.aid([]);
    Chess.make(pos, m); const hit = board.show(pos, { move: m }); board.mark(marksOf(pos)); noise(board, m, hit, pos, (Chess.material(pos) - before) * me); live.textContent = note;
    const end = Chess.outcome(pos), chk = Chess.inCheck(pos);
    if (end) { done = true; hud(); keep(); await wait(hit + 420); if (alive()) finish(end); return; }
    if (!mine) { keep(); if (chk) say('check', 'sly'); else if (m.c) say('take', 'happy'); else if (Math.random() < .25) say('idle', 'sly'); last = Date.now(); busy = false; hud(); think(); return; }
    busy = true; hud();
    if (G.train && prior && prior.move !== u && theory !== 0 && theory !== 1) { // teoria conhecida não leva bronca
      const e = await evalAt(lab, start, line(), 220); if (!alive() || done) return;
      const loss = clip(prior.score) + clip(e.score); setEval(-e.score);
      if (loss >= 150 && -e.score < 500) {
        const q = e.move && Chess.find(pos, e.move), why = e.score > 90000 ? 'Assim eu forço o mate.' : q && q.c ? `Assim eu capturo ${YOUR[Math.abs(q.c)]}.` : q ? `Repare no que ${Chess.san(pos, q)} faz.` : 'Isso me ajuda.';
        learn(fen, prior.move, r.name); snd.fx('warn'); if (e.move) board.arrow([[e.move, 'bad']]); box.say(`${why} Quer voltar?`, 'sly', true);
        const undo = await new Promise(ok => { held = ok; foot(); }); if (!alive() || done) return; board.arrow([]);
        if (undo) { G.at--; load(); board.show(pos); board.mark(marksOf(pos)); snd.fx('move', { type: Math.abs(m.p), pan: board.pan(m.f) }, 150); busy = false; last = Date.now(); keep(); hud(); think(); box.say('Procure outro lance. Guardei este em Praticar.', 'happy'); return; }
        foot();
      }
    }
    keep(); if (chk) say('checked', 'shock'); else if (m.c) say('lost', Math.abs(m.c) > 1 ? 'shock' : 'angry'); reply();
  }
  async function reply() {
    busy = true; hud();
    const played = line(), lived = !fin && Math.random() < [0, .35, .8, 1, 0][G.rival] && Memory.get(pos), known = lived ? { u: lived.u } : !fin && (G.rival > 0 || Math.random() < .5) ? Library.pick(pos, [2, 1, 0, 0, 0][G.rival]) : null; // quanto mais forte, mais exigente com o livro
    const ask = known ? Promise.resolve({ move: known.u }) : r.uci ? Master.ask({ start, moves: played, ms: 700, elo: r.uci }).then(a => a || brain({ type: 'play', start, moves: played, level: G.rival })) : brain({ type: 'play', start, moves: played, level: fin ? 4 : G.rival });
    const [a] = await Promise.all([ask, wait(known ? 480 + Math.random() * 300 : 620)]);
    if (!alive() || done) return;
    play(Chess.find(pos, a.move), false);
  }
  function step(n) { G.at = Math.max(0, Math.min(G.moves.length, G.at + n)); load(); board.show(pos); board.mark(marksOf(pos)); snd.fx('move', { type: 1 }, 120); last = Date.now(); keep(); hud(); if (pos.side !== me) reply(); else think(); }
  async function finish(end) {
    clearInterval(ticker); done = true; held = null; keep(); hud(); board.arrow([]); board.aid([]);
    const mate = end === 'mate', won = mate && pos.side !== me, lost = (mate && !won) || end === 'time' || end === 'resign', res = won ? 1 : lost ? 0 : .5, quit = end === 'resign';
    const ok = fin ? res >= fin.goal : won; snd.tension(0); if (!mate) snd.fx(ok ? 'win' : lost ? 'lose' : 'draw', {}, 350); if (quit) { const k = me > 0 ? pos.kw : pos.kb; boom_('king-tomba', { pan: board.pan(k) }, 0); killKing(board, k, 'tomba'); }
    say(won ? 'lose' : lost ? 'win' : 'draw', won ? 'sad' : lost ? 'happy' : 'calm'); if (ok && !mate) confetti();
    const text = { mate: won ? `Xeque-mate! Você venceu ${r.name}.` : `${r.name} deu xeque-mate em você!`, time: 'Seu tempo acabou.', timedraw: 'Seu tempo acabou, mas não há material para mate: empate.', resign: 'Você abandonou a partida.', stalemate: 'Afogamento: rei sem lances e sem xeque. Empate.', material: 'Empate por falta de material.', fifty: 'Empate: 50 lances sem captura nem peão.', repetition: 'Empate por repetição de posição.' }[end];
    const old = S.elo; let xp = quit ? 0 : ok ? 30 : res ? 20 : 15;
    if (fin) { if (ok) S.fin[fin.id] = 1; } else {
      if (!G.train) S.elo = Math.max(100, S.elo + Math.round(32 * (res - 1 / (1 + 10 ** ((r.elo - S.elo) / 400)))));
      S.games.unshift({ r: G.rival, res, d: day(), elo: S.elo, casual: G.train, n: Math.ceil(G.at / 2) }); S.games.length = Math.min(200, S.games.length);
    }
    S.xp += xp; save();
    if (mate) { const kind = fate(); if (won) setTimeout(() => alive() && $('.cine') && confetti(), 500 + KILLS[kind][1]); await mateScene(board, { won, king: pos.side > 0 ? pos.kw : pos.kb, loser: pos.side, kind, sub: won ? `${r.name} não tem para onde ir.` : 'Seu rei caiu.', host: over, sound: boom_ }); if (!alive()) return; } else if (quit) await wait(calm ? 0 : 1100);
    await sheet(ok ? 'good' : lost || fin ? 'bad' : '', `<h2>${text}</h2>${fin && !ok ? `<p>${fin.tip}</p>` : ''}`, [[0, 'Continuar', ok ? 'green' : lost || fin ? 'red' : 'blue']]);
    if (!alive()) return;
    if (fin) return results({ who: r, won: ok, quit, title: ok ? 'Final dominado!' : 'Quase lá!', splash: ok ? 'Técnica limpa!' : 'De novo!', text: ok ? 'Repita outro dia: técnica some sem uso.' : fin.tip, cells: [['Total de XP', ICON.bolt, xp, 'gold'], ['Finais', ICON.star, Object.keys(S.fin).length + '/' + FINALS.length, 'mint']], again: () => playFinal(fin), back: drill });
    const moves = line();
    results({ who: r, won, quit, title: won ? 'Que partida!' : lost ? 'O que vale é aprender!' : 'Ninguém cedeu!', splash: won ? 'Xeque-mate!' : lost ? 'Essa foi difícil' : 'Empate!', text: '', cells: [['Total de XP', ICON.bolt, xp, 'gold'], ['Partidas', ICON.board, S.games.length, 'mint'], ['Elo', ICON.elo, S.elo, 'leaf', G.train ? 'treino' : (S.elo >= old ? '+' : '−') + Math.abs(S.elo - old)]], again: () => newGame(G.rival, -me, G.clock === null ? 0 : S.pref.time || 15, G.train), job: moves.length > 5 ? analyse(moves, me, r.name) : null, moves, me });
  }
  $('#quit').onclick = async () => {
    if (done) return;
    const a = fin ? await sheet('', '<h2>Sair do treino de final?</h2>', [[0, 'Continuar', 'green'], [3, 'Sair', 'ghost']]) : await sheet('', '<h2>Sair da partida?</h2><p>Guardada, ela espera você em Jogar com o relógio parado.</p>', [[0, 'Continuar jogando', 'green'], [1, 'Guardar e sair', 'ghost'], [2, 'Abandonar', 'ghost red-t']]);
    if (!alive()) return; if (a === 1) { keep(); lobby(); } if (a === 3) drill(); if (a === 2 && !done) finish('resign');
  };
  load(); board.show(pos, { instant: !fresh, deal: fresh }); if (fresh && !fin) snd.fx('deal'); board.mark(marksOf(pos)); hud(); keep();
  ticker = setInterval(() => {
    const t = Date.now(), d = t - last; last = t;
    if (G.clock === null || done || busy || pos.side !== me || G.at < 1 || $('.sheet')) return;
    G.clock = Math.max(0, G.clock - d); time();
    if (!G.clock) { const q = Chess.parse(Chess.fen(pos)); for (let s = 0; s < 128; s++) if (!(s & 0x88) && q.b[s] * me > 0 && Math.abs(q.b[s]) < 6) q.b[s] = 0; finish(Chess.bareDraw(q) ? 'timedraw' : 'time'); }
  }, 200);
  addEventListener('pagehide', () => alive() && keep(), { once: true });
  if (!fresh) box.say('Onde paramos mesmo?', 'sly');
  else { if (fin) box.say(fin.tip, 'calm'); else say('hi', 'happy'); setTimeout(() => alive() && !G.at && $('#board').insertAdjacentHTML('beforeend', `<div class="turn">${pos.side === me ? 'Sua vez!' : `${r.name} começa!`}</div>`), calm ? 0 : 420); }
  if (pos.side !== me) { busy = true; setTimeout(() => alive() && reply(), fresh ? 900 : 0); } else think();
}
const playFinal = f => playGame({ rival: 3, me: f.me, moves: [], at: 0, clock: null, train: true, start: f.fen, fin: f.id });

// ---------- Análise em segundo plano: erros viram exercícios ----------
function analyse(moves, me, who) {
  const pts = [], p = Chess.parse(); for (const u of moves) { const m = Chess.find(p, u); pts.push({ u, m, san: Chess.san(p, m), side: p.side, pos: Chess.parse(Chess.fen(p)), fen: Chess.fen(p) }); Chess.make(p, m); }
  const job = { pts, evals: [], end: Chess.parse(Chess.fen(p)), step: () => {}, done: false, found: 0, loss: i => { const a = job.evals[i], b = job.evals[i + 1]; return !a || !b ? null : a.move === pts[i].u ? 0 : Math.max(0, clip(a.score) + clip(b.score)); } };
  job.ready = (async () => {
    for (let i = 0; i <= pts.length; i++) { job.evals[i] = await evalAt(lab, Chess.START, moves.slice(0, i)); job.step(i); }
    for (let i = 0; i < pts.length; i++) if (pts[i].side === me && job.loss(i) >= 140 && ![0, 1].includes(Library.quality(pts[i].pos, pts[i].u)) && -job.evals[i + 1].score < 600) { learn(pts[i].fen, job.evals[i].move, who); job.found++; }
    // O adversário também revisa: os erros dele entram na fila de estudo
    for (let i = 0; i < pts.length; i++) if (pts[i].side !== me && job.loss(i) >= 60 && Math.abs(job.evals[i].score) < 900) Memory.queue(pts[i].fen);
    job.done = true; job.step(pts.length); study();
  })();
  return job;
}

// ---------- Resultado e ofensiva ----------
async function results({ quit, who, won, title, splash, text, cells, job, me, again, back = lobby }) {
  const first = !quit && S.last !== day(), was = streak(); if (first) { S.streak = was + 1; S.last = day(); } save();
  const my = go(`<div class="result ${won ? 'won' : ''}"><div class="band"><div class="hero">${face(who.id, won ? 'happy' : 'sly')}</div></div><p class="splash">${splash}</p><div class="end"><h1>${title}</h1><p id="txt">${job ? 'Procurando seus erros…' : text}</p><div class="cells">${cells.map(([t, i, v, c, s], k) => `<div class="cell ${c}" style="--i:${k}"><b>${t}</b><span>${i}${v}</span>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</div>${job ? btn('review', 'Revisar partida', 'text') : ''}${btn('next', 'Continuar')}${again ? btn('again', 'Jogar de novo', 'ghost') : ''}</div></div>`, 'full', 'menu');
  const leave = f => () => first ? flame(was, f) : f();
  $('#next').onclick = leave(back); if (again) $('#again').onclick = leave(again);
  if (job) {
    $('#review').onclick = leave(() => review(job, me, who));
    job.step = () => { const t = $('#txt'); if (my !== screen || !t) return; if (!job.done) { t.textContent = `Procurando seus erros… ${Math.round(job.evals.length / (job.pts.length + 1) * 100)}%`; return; } t.textContent = job.found ? `${plural(job.found, 'erro virou exercício', 'erros viraram exercícios')}.` : 'Nenhum erro grave. Partida sólida.'; if (job.found) { const n = $('#next'); n.textContent = 'Treinar esses erros'; n.onclick = leave(() => session('deck')); } };
    job.step();
  }
  if (!calm) await wait(1400); if (my !== screen) return; $('.result').classList.add('ready'); $('#next').focus({ preventScroll: true });
}
async function flame(was, then) {
  const my = go(`<div class="flame"><div class="fl">${FLAME}</div><p class="num">${was}</p><h1>${was ? 'dias de ofensiva' : 'Sua ofensiva começou!'}</h1><p>Jogue ou pratique amanhã para manter a chama acesa.</p>${btn('next', 'Continuar')}</div>`, 'full', 'menu');
  $('#next').onclick = then; await wait(calm ? 0 : 600); if (my !== screen) return; $('.flame').classList.add('lit'); $('.num').textContent = was + 1; snd.fx('good');
}

// ---------- Revisão ----------
const GRADE = [['Melhor', 'happy'], ['Boa', 'calm'], ['Imprecisão', 'sly'], ['Erro', 'sad'], ['Erro grave', 'shock']];
function review(job, me, r) {
  const { pts } = job; let at = 0, was = 0;
  const my = go(stage('<div class="bar blue"><i></i></div>', 'Revisar partida', evalBar + '<div class="line" id="line"></div>', `${sq('prev', 'Lance anterior', ICON.prev)}<button id="slip" class="btn ghost small" disabled>Próximo erro</button>${sq('fwd', 'Próximo lance', ICON.next)}`), 'play', 'study');
  const box = rivalBox(r.id), board = new Board($('#board'), { flip: me < 0, onMove() {}, canMove: () => [] });
  const gr = i => { const l = job.loss(i); return l === null ? null : l < 25 ? 0 : l < 70 ? 1 : l < 140 ? 2 : l < 280 ? 3 : 4; }, mine = () => pts.map((_, i) => i).filter(i => pts[i].side === me);
  const strip = () => { $('#line').innerHTML = pts.map((q, i) => { const g = q.side === me ? gr(i) : null; return `${i % 2 ? '' : `<i>${i / 2 + 1}.</i>`}<button class="quiet ${i === at - 1 ? 'on' : ''} ${g > 1 ? 'g' + g : ''}" data-at="${i + 1}">${q.san}</button>`; }).join(''); $('#line').querySelectorAll('button').forEach(b => b.onclick = () => show(+b.dataset.at)); const on = $('#line .on'); if (on) $('#line').scrollLeft = on.offsetLeft - 120; };
  board.show(pts[0].pos, { instant: true });
  function show(i, quiet) {
    at = Math.max(0, Math.min(pts.length, i)); const q = at ? pts[at - 1] : null, fwd = q && at === was + 1, p = at < pts.length ? pts[at].pos : job.end;
    const hit = board.show(p, { move: fwd ? q.m : null }); if (!quiet && at !== was) { if (fwd) noise(board, q.m, hit, p, 0); else snd.fx('move', {}, 120); } was = at;
    $('#prev').disabled = !at; $('#fwd').disabled = at >= pts.length; board.arrow([]); strip(); const e = job.evals[at]; if (e) setEval(e.score * p.side * me);
    if (!q) { board.mark([]); return box.say('Avance com a seta. Eu comento os seus lances.', 'calm'); }
    const g = q.side === me ? gr(at - 1) : null; board.mark([[q.m.f, 'from'], [q.m.t, g === null ? 'to' : 'g' + g]]);
    if (q.side !== me) return box.say(`Eu joguei ${q.san}.`, 'calm'); if (g === null) return box.say(`${q.san}. Ainda analisando este.`, 'sly');
    if (g > 1) { const b = job.evals[at - 1].move; board.arrow([[b, 'tip']]); box.say(`${GRADE[g][0]}. Melhor era ${Chess.san(q.pos, Chess.find(q.pos, b))}.`, GRADE[g][1]); } else box.say(g ? `${q.san}: boa jogada.` : `${q.san}: o melhor lance!`, GRADE[g][1]);
  }
  $('#prev').onclick = () => show(at - 1); $('#fwd').onclick = () => show(at + 1);
  $('#slip').onclick = () => { const bad = mine().filter(i => gr(i) > 1); if (bad.length) show((bad.find(i => i + 1 > at) ?? bad[0]) + 1); };
  const key = e => { if (my !== screen) return removeEventListener('keydown', key, true); if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); show(at + (e.key === 'ArrowLeft' ? -1 : 1)); } };
  addEventListener('keydown', key, true); $('#quit').onclick = lobby;
  job.step = i => {
    if (my !== screen) return; const b = $('.bar i'); if (b) b.style.width = (i + 1) / (pts.length + 1) * 100 + '%';
    if (job.done && b) { const n = GRADE.map((_, k) => mine().filter(x => gr(x) === k).length); $('.bar').outerHTML = `<div class="sum">${GRADE.map((g, k) => `<span class="s${k}"><b>${n[k]}</b>${g[0]}</span>`).join('')}</div>`; $('#slip').disabled = !(n[2] + n[3] + n[4]); }
    if (i === at || job.done) strip(); if (at && i === at) show(at, true);
  };
  show(0, true); job.step(job.evals.length - 1);
}

// ---------- Praticar ----------
const bank = k => PUZZLES.map((p, i) => ({ id: i, fen: p[0], k: p[1], sol: p[2] })).filter(p => k === 'mix' || p.k === k);
function drill() {
  const d = due().length, next = S.deck.length && !d ? Math.min(...S.deck.map(c => c.due)) - num() : 0;
  go(stats() + `<div class="wrap drills"><h1>Praticar</h1>
    <button id="deck" class="errs" ${d ? '' : 'disabled'}><span class="big">${d}</span><span><b>${d ? 'Seus erros para hoje' : S.deck.length ? 'Nada para hoje' : 'Seus erros aparecem aqui'}</b><small>${d ? 'Posições em que você deixou passar o melhor lance.' : S.deck.length ? `${plural(S.deck.length, 'posição volta', 'posições voltam')} ${next === 1 ? 'a partir de amanhã' : `a partir de ${next} dias`}.` : 'Jogue uma partida: cada erro vira um exercício.'}</small></span>${d ? ICON.next : ''}</button>
    <h2>Táticas</h2><div class="themes">${THEMES.map(([k, n, t, pc]) => { const b = bank(k), ok = b.filter(p => S.solved[p.id]).length; return `<button data-th="${k}"><span class="pc">${pieceSVG(pc)}</span><b>${n}</b><small>${t}</small><span class="prog" role="img" aria-label="${ok} de ${b.length} resolvidas"><i style="width:${ok / (b.length || 1) * 100}%"></i></span><small>${ok} de ${b.length}</small></button>`; }).join('')}</div>
    <h2>Aberturas</h2><div class="fins"><button id="lib"><span class="tickb"></span><b>Livro de aberturas</b><small>Explorar</small>${ICON.next}</button></div>
    <h2>Finais contra o Barão</h2><div class="fins">${FINALS.map((f, i) => `<button data-f="${i}"><span class="tickb ${S.fin[f.id] ? 'ok' : ''}">${S.fin[f.id] ? ICON.check : ''}</span><b>${f.name}</b><small>${f.goal === 1 ? 'Vencer' : 'Empatar'}</small>${ICON.next}</button>`).join('')}</div></div>` + tabs('drill'), 'home', 'menu');
  wire(); $('#lib').onclick = () => library(); $('#deck').onclick = () => session('deck'); app.querySelectorAll('[data-th]').forEach(b => b.onclick = () => session(b.dataset.th)); app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => playFinal(FINALS[b.dataset.f]));
}
function session(kind) {
  const deck = kind === 'deck', all = deck ? due().map(c => ({ fen: c.fen, sol: c.sol, card: c, k: 'deck' })) : bank(kind), list = (deck ? all : [...shuffle(all.filter(p => !S.solved[p.id])), ...shuffle(all.filter(p => S.solved[p.id]))]).slice(0, 10);
  if (!list.length) return drill();
  let i = 0, right = 0, row = 0; const who = pick(RIVALS);
  next();
  function next() {
    if (i >= list.length) return end();
    const x = list[i], first = Chess.parse(x.fen), me = first.side, mate = x.k[0] === 'm' ? +x.k[1] : 0;
    let pos = first, left = mate, lock = false, miss = false, hint = 0;
    const my = go(stage(`<div class="bar" role="progressbar" aria-valuenow="${i}" aria-valuemax="${list.length}"><i style="width:${i / list.length * 100}%"></i></div><b class="row_">${row > 1 ? `${row} seguidas` : ''}</b>`, kind === 'mix' ? 'Encontre o melhor lance' : deck ? 'Aqui você errou. E agora?' : mate ? `Mate em ${mate}` : THEMES.find(t => t[0] === kind)[1], '', `<button id="hint" class="btn ghost small">${ICON.bulb}Dica</button><button id="show" class="btn ghost small">Ver solução</button>`), 'play', 'study');
    const box = rivalBox(who.id), alive = () => my === screen;
    const board = new Board($('#board'), { flip: me < 0, onMove, onPick: s => snd.fx('pick', { pan: board.pan(s) }), canMove: s => lock || pos.side !== me ? [] : Chess.legal(pos).filter(m => m.f === s) });
    board.show(pos, { deal: true }); board.mark(marksOf(pos));
    box.say(`${me > 0 ? 'Claras' : 'Escuras'} jogam.${deck ? x.card.from ? ` Partida com ${x.card.from}.` : ' Veio das táticas.' : ''}`, 'calm');
    const key = () => left < mate ? Chess.legal(pos).find(m => Chess.keepsMate(pos, m, left)) : Chess.find(pos, x.sol);
    const fail = () => { if (!miss) { miss = true; row = 0; if (!deck) learn(x.fen, x.sol, '', 1); } };
    $('#quit').onclick = () => drill();
    $('#hint').onclick = () => { if (lock) return; const m = key(); hint++; fail(); snd.fx('hint'); if (hint === 1) { board.aid([[m.f, 'tip']]); box.say(`O lance é com ${ART[Math.abs(m.p)]}.`, 'sly'); } else { board.arrow([[Chess.uci(m), 'tip']]); } };
    $('#show').onclick = async () => { if (lock) return; fail(); lock = true; const m = key(); move(m); await wait(900); if (!alive()) return; await goOn(); await done(false, `A solução era ${Chess.san(Chess.parse(x.fen), Chess.find(Chess.parse(x.fen), x.sol))}.`); };
    function move(m) { const b = Chess.material(pos); board.arrow([]); board.aid([]); Chess.make(pos, m); const hit = board.show(pos, { move: m }); board.mark(marksOf(pos)); noise(board, m, hit, pos, (Chess.material(pos) - b) * me); if (Chess.isMate(pos)) { const k = pos.side > 0 ? pos.kw : pos.kb, kind = fate(); boom_('king-' + kind, { pan: board.pan(k) }, hit + 150); setTimeout(() => { if (board.el.isConnected) { killKing(board, k, kind); armies(board, k, pos.side, true, 300); } }, hit + 150); } return hit; }
    // mostra a continuação para o ganho ficar visível
    async function goOn() { for (let n = 0; n < 2 && !Chess.outcome(pos); n++) { const e = left < mate && n % 2 ? null : await evalAt(lab, Chess.fen(pos), [], 200); if (!alive()) return; move(e ? Chess.find(pos, e.move) : key()); await wait(850); if (!alive()) return; } }
    async function onMove(m) {
      const u = Chess.uci(m), at = Chess.fen(pos); lock = true; let ok = mate ? Chess.keepsMate(pos, m, left) : u === x.sol; move(m);
      if (!ok && !mate) { // outro lance tão bom quanto o guardado também vale
        const [a, b] = [await evalAt(lab, at, [u], 350), await evalAt(lab, at, [x.sol], 350)]; if (!alive()) return; ok = -a.score >= -b.score - 50;
      }
      if (!ok) {
        fail(); snd.fx('bad', {}, 250); const e = await evalAt(lab, Chess.fen(pos), [], 250); if (!alive()) return; await wait(350); if (!alive()) return;
        if (e.move) board.arrow([[e.move, 'bad']]); box.say(mate ? 'Ele ainda escapa.' : e.move ? `Aí vem ${Chess.san(pos, Chess.find(pos, e.move))}.` : 'Não é esse.', 'sad', true);
        const again = await sheet('bad', `<h2>${mate ? 'Ainda não é mate' : 'Há lance melhor'}</h2><p>A seta mostra a resposta.</p>`, [[1, 'Tentar de novo', 'red'], [0, 'Ver solução', 'ghost']]); if (!alive()) return;
        pos = Chess.parse(at); board.arrow([]); board.show(pos); board.mark([]); lock = false; if (!again) { await wait(350); if (alive()) $('#show').click(); } return;
      }
      if (mate && !Chess.isMate(pos)) { left--; box.say('Isso. Termine.', 'happy'); await wait(750); if (!alive()) return; const re = Chess.legal(pos).sort((a, b) => !!b.c - !!a.c)[0]; move(re); lock = false; return; }
      await wait(600); if (!alive()) return; if (!mate) await goOn(); if (!alive()) return;
      const why = { garfo: 'Um lance, dois alvos: só um escapa.', solta: 'Peça sem defesa é ponto de graça.', combo: 'Lances forçados primeiro: xeque, captura, ameaça.', deck: 'Era isso que faltava.' }[x.k] || 'Xeque-mate.';
      await done(!miss, why);
    }
    async function done(ok, why) {
      if (!alive()) return; S.tries++; if (ok) { right++; row++; S.hits++; if (!deck) S.solved[x.id] = 1; } if (deck) grade(x.card, ok); save(); i++;
      $('.bar i').style.width = i / list.length * 100 + '%'; snd.fx(ok ? 'good' : 'hint'); box.say(ok ? pick(['Muito bem!', 'Boa!', 'Exato!']) : 'Essa volta outro dia.', ok ? 'happy' : 'calm');
      await sheet(ok ? 'good' : '', `<h2>${ok ? 'Certo!' : 'Guardado para revisar'}</h2><p>${why}</p>`, [[0, 'Continuar', ok ? 'green' : 'blue']]); if (alive()) next();
    }
  }
  function end() { const xp = 5 + right * 2; S.xp += xp; save(); const all_ = right === list.length; snd.fx(right * 2 >= list.length ? 'win' : 'draw'); results({ who, won: right * 2 >= list.length, title: all_ ? 'Série perfeita!' : 'Série concluída!', splash: all_ ? 'Sem erros!' : 'Concluída!', text: all_ ? 'Aumente a dificuldade na próxima.' : 'O que você errou volta em Praticar amanhã.', cells: [['Total de XP', ICON.bolt, xp, 'gold'], ['De primeira', ICON.star, `${right}/${list.length}`, 'mint']], again: deck ? null : () => session(kind), back: drill }); if (all_) confetti(); }
}

// ---------- Perfil ----------
function profile() {
  const g = S.games, won = g.filter(x => x.res === 1).length, rated = g.filter(x => !x.casual).slice(0, 30).reverse();
  const lo = Math.min(...rated.map(x => x.elo)) - 20, hi = Math.max(...rated.map(x => x.elo)) + 20, pt = rated.map((x, i) => `${(i / Math.max(1, rated.length - 1) * 300).toFixed(1)},${(70 - (x.elo - lo) / (hi - lo) * 62).toFixed(1)}`);
  go(stats() + `<div class="wrap profile"><h1>Seu progresso</h1><div class="tiles">${[[S.elo, 'Elo estimado'], [g.length, g.length === 1 ? 'partida' : 'partidas'], [won, won === 1 ? 'vitória' : 'vitórias'], [S.tries ? Math.round(S.hits / S.tries * 100) + '%' : '–', 'táticas de primeira']].map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('')}</div>
    ${rated.length > 1 ? `<h2>Elo nas últimas ${rated.length} partidas</h2><svg class="spark" viewBox="0 0 300 76" preserveAspectRatio="none" role="img" aria-label="De ${rated[0].elo} a ${S.elo}"><polyline points="${pt.join(' ')}"/></svg>` : ''}
    <h2>Contra cada adversário</h2>${RIVALS.map((r, i) => { const a = g.filter(x => x.r === i), w = a.filter(x => x.res === 1).length, d = a.filter(x => x.res === .5).length, t = a.length || 1; return `<div class="vs"><span class="mini">${face(r.id)}</span><div><b>${r.name}</b><div class="wdl"><i class="w" style="width:${w / t * 100}%"></i><i class="d" style="width:${d / t * 100}%"></i><i class="l" style="width:${(a.length - w - d) / t * 100}%"></i></div><small>${a.length ? `${w}V ${d}E ${a.length - w - d}D` : 'Ainda não jogaram'}</small></div></div>`; }).join('')}
    <h2>Últimas partidas</h2>${g.length ? `<ul>${g.slice(0, 8).map(x => `<li><b class="r${x.res * 2}">${['Derrota', 'Empate', 'Vitória'][x.res * 2]}</b> contra ${RIVALS[x.r].name}<span>${x.casual ? 'treino, ' : ''}${plural(x.n, 'lance', 'lances')}</span></li>`).join('')}</ul>` : '<p>Nenhuma ainda. Téo está esperando com uma tangerina.</p>'}
    <p class="fine">O progresso fica salvo só neste navegador.</p><h2>Memória dos adversários</h2><p class="fine">Depois de cada partida eles reveem os próprios erros e param de repeti-los.</p><p id="mem" class="fine">${memo()}</p>${Cloud.off ? '' : `<div class="seg" role="group" aria-label="Enviar posições ao servidor"><button data-share="" aria-pressed="${!S.share}">Só neste aparelho</button><button data-share="1" aria-pressed="${S.share}">Enviar para todos</button></div><p class="fine">Enviar manda só posições do tabuleiro, nada sobre você.</p>`}${btn('give', 'Exportar o que aprenderam', 'ghost')}${btn('carry', 'Levar progresso para outro aparelho', 'ghost')}${btn('wipe', 'Apagar progresso', 'text red-t')}</div>` + tabs('me'), 'home', 'menu');
  wire(); $('#carry').onclick = carry; $('#give').onclick = give; study(); app.querySelectorAll('[data-share]').forEach(b => b.onclick = () => { S.share = !!b.dataset.share; save(); Cloud.sync(S.share); const y = scrollY; profile(); scrollTo(0, y); }); $('#wipe').onclick = async () => { if (await sheet('bad', '<h2>Apagar tudo?</h2><p>XP, Elo, ofensiva, erros guardados e partidas voltam ao zero.</p>', [[0, 'Cancelar', 'ghost'], [1, 'Apagar', 'red']])) { S = { ...structuredClone(FRESH), look: S.look, vol: S.vol }; save(); lobby(); } };
}

// Código de texto com todo o progresso: copia de um lugar, cola no outro
function carry() {
  over.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Levar progresso"><div><h2>Levar progresso</h2><p>Copie este código e cole no outro aparelho. Para trazer de lá, apague, cole o código e toque em Restaurar.</p><textarea id="code" aria-label="Código do progresso" spellcheck="false">${Backup.pack(S)}</textarea><p class="fine" id="msg" role="status"></p><div class="row">${btn('copy', 'Copiar código', 'green')}${btn('load', 'Restaurar', 'ghost')}${btn('ok', 'Fechar', 'ghost')}</div></div></div>`;
  const t = $('#code'), m = $('#msg'); $('#ok').onclick = () => { over.innerHTML = ''; }; $('#ok').focus({ preventScroll: true });
  $('#copy').onclick = async () => { t.select(); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { ok = document.execCommand('copy'); } m.textContent = ok ? 'Copiado.' : 'Selecione o texto e copie manualmente.'; };
  $('#load').onclick = async () => { const s = Backup.open(t.value, FRESH); if (!s) { snd.fx('bad'); m.textContent = 'Código incompleto ou inválido. Nada foi alterado.'; return; } if (await sheet('bad', `<h2>Trocar o progresso atual?</h2><p>Entra: ${s.xp} XP, Elo ${s.elo}, ${plural(s.games.length, 'partida', 'partidas')}. O que está aqui (${S.xp} XP, Elo ${S.elo}) será substituído.</p>`, [[0, 'Cancelar', 'ghost'], [1, 'Substituir', 'red']])) { S = s; save(); look(); snd.volume(S.vol.music, S.vol.fx); profile(); } };
}

// Aprendizado em texto, para juntar ao repositório com tools/learn.js
function give() {
  over.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Exportar aprendizado"><div><h2>O que eles aprenderam</h2><p>${Memory.size() ? 'Só posições e lances, nada sobre você. Mande este texto para entrar na próxima versão do jogo.' : 'Ainda nada. Jogue uma partida até o fim: eles estudam os erros que cometeram.'}</p>${Memory.size() ? `<textarea id="code" aria-label="Aprendizado" readonly>${Memory.dump()}</textarea>` : ''}<p class="fine" id="msg" role="status"></p><div class="row">${Memory.size() ? btn('copy', 'Copiar', 'green') : ''}${btn('ok', 'Fechar', 'ghost')}</div></div></div>`;
  $('#ok').onclick = () => { over.innerHTML = ''; }; $('#ok').focus({ preventScroll: true });
  if ($('#copy')) $('#copy').onclick = async () => { const t = $('#code'); t.select(); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { ok = document.execCommand('copy'); } $('#msg').textContent = ok ? 'Copiado.' : 'Selecione o texto e copie manualmente.'; };
}

// ---------- Livro de aberturas: explore lances e respostas ----------
function library(list = [], flip = false) {
  const my = go(`<div class="stage book"><header class="top"><button id="quit" class="plain" aria-label="Sair">${ICON.x}</button><h1>Livro de aberturas</h1></header><div id="board"></div><div class="wrap"><div class="pair"><p id="op" aria-live="polite"></p>${sq('undo', 'Voltar um lance', ICON.undo)}<button id="turn" class="btn ghost small">Girar</button></div><div class="line" id="line"></div><div class="replies" id="rep"></div></div></div>`, 'play', 'study');
  let p = Chess.replay(Chess.START, list); const board = new Board($('#board'), { flip, onMove: m => step(m), canMove: s => Chess.legal(p).filter(m => m.f === s) });
  function step(m) { const b = Chess.material(p); list = [...list, Chess.uci(m)]; Chess.make(p, m); const hit = board.show(p, { move: m }); noise(board, m, hit, p, Chess.material(p) - b); draw(); if (scrollY > 40) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }
  function draw() {
    board.mark(marksOf(p)); const l = Library.moves(p), name = Library.name(list), end = Chess.outcome(p), at = list.length;
    $('#op').textContent = list.length ? name || 'Fora do livro' : `${Library.size().toLocaleString('pt-BR')} posições conhecidas`; $('#undo').disabled = !list.length;
    $('#line').innerHTML = sans(Chess.START, list).map((x, i) => `${x.w || !i ? `<i>${x.n}${x.w ? '.' : '…'}</i>` : ''}<span class="${i === list.length - 1 ? 'on' : ''}">${x.t}</span>`).join(''); $('#line').scrollLeft = 1e5;
    board.arrow(l.filter(e => !e.q).slice(0, 3).map(e => [e.u, 'tip']));
    const row = (u, text, q, tag) => `<button class="quiet q${q}" data-u="${u}"><b>${Chess.san(p, Chess.find(p, u))}</b><span>${text}</span><em>${tag}</em></button>`, tap = () => $('#rep').querySelectorAll('[data-u]').forEach(b => b.onclick = () => step(Chess.find(p, b.dataset.u)));
    $('#rep').innerHTML = end ? '<p class="fine">Fim de jogo.</p>' : l.length ? l.map(e => row(e.u, Library.leads(e), e.q, ['Boa', 'Duvidosa', 'Ruim'][e.q])).join('') : '<p class="fine">A teoria acaba aqui. Calculando a resposta…</p>'; tap();
    if (!end && !l.length) evalAt(lab, Chess.START, list, 500, 7).then(e => { if (my !== screen || list.length !== at || !e.move || !Chess.find(p, e.move)) return; $('#rep').innerHTML = row(e.move, 'Fora do livro: cálculo do motor', 0, (e.score * p.side / 100).toLocaleString('pt-BR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })); tap(); board.arrow([[e.move, 'tip']]); });
  }
  $('#quit').onclick = drill; $('#turn').onclick = () => library(list, !flip); $('#undo').onclick = () => { list = list.slice(0, -1); p = Chess.replay(Chess.START, list); board.show(p); snd.fx('move', { type: 1 }, 120); draw(); };
  board.show(p, { instant: true }); draw();
}

function confetti() {
  if (calm) return; const c = ['#ffc800', '#00c48c', '#3db2ff', '#ff7a59', '#c77dff'], el = document.createElement('div');
  el.className = 'conf'; el.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${c[i % 5]};animation-delay:${Math.random() * .5}s;--r:${Math.random() * 900 - 450}deg;--x:${Math.random() * 120 - 60}px"></i>`).join('');
  document.body.append(el); setTimeout(() => el.remove(), 3200);
}
lobby();
// Aviso de versão nova: só na tela inicial, nunca no meio da partida
function news() {
  const w = $('.lobby'), bar = (id, t, f) => { if ($('#' + id)) return; w.insertAdjacentHTML('afterbegin', `<button id="${id}" class="resume"><span></span><b>${t}</b>${ICON.next}</button>`); $('#' + id).onclick = f; }; if (!w) return;
  if (Offline.ready) bar('news', 'Versão nova pronta. Atualizar agora', () => Offline.apply()); if (Cloud.locked) bar('enter', 'Entre de novo para receber atualizações', enter);
}
function enter() { location.href = 'entrar'; }
Offline.start(news); setTimeout(() => Master.start(() => { const v = $('#ver'); if (v) v.textContent = about(); }), 300);
setTimeout(() => Library.size(), 900); const sync = () => Cloud.sync(S.share).then(news); setTimeout(sync, 3000); addEventListener('online', sync);
}
