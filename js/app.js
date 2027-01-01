{
const app = $('#app'), over = $('#over'), live = $('#live');
const NODES = UNITS.flatMap((u, a) => u.nodes.map(n => ({ ...n, unit: a })));
const pick = a => a[Math.random() * a.length | 0];
const plural = (n, a, b) => `${n} ${Math.abs(n) === 1 ? a : b}`;

// ---------- Progresso (fica só neste navegador) ----------
const FRESH = { xp: 0, elo: 400, streak: 0, last: '', open: 0, done: {}, games: [], sound: true, game: null, pref: { rival: 0, side: 'w', time: 15 } };
let S = structuredClone(FRESH);
try { S = { ...S, ...JSON.parse(localStorage.getItem('xadrez-animado') || '{}') }; } catch {}
const save = () => { try { localStorage.setItem('xadrez-animado', JSON.stringify(S)); } catch {} };
const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const streak = () => S.last === day() || S.last === day(1) ? S.streak : 0;

// ---------- Som ----------
let audio;
function tone(notes) {
  if (!S.sound) return;
  try {
    audio ||= new AudioContext(); if (audio.state === 'suspended') audio.resume();
    for (const [f, at, len, type = 'sine', vol = .16] of notes) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, t); if (type === 'triangle') o.frequency.exponentialRampToValueAtTime(f * .6, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
    }
  } catch {}
}
const SFX = {
  move: () => tone([[330, 0, .09, 'triangle', .3]]), take: () => tone([[220, 0, .13, 'triangle', .4], [150, .03, .14, 'square', .06]]),
  check: () => tone([[660, 0, .1], [880, .09, .16]]), good: () => tone([[523, 0, .12], [784, .1, .25]]), bad: () => tone([[260, 0, .14, 'triangle'], [190, .12, .25, 'triangle']]),
  win: () => tone([[523, 0, .15], [659, .12, .15], [784, .24, .15], [1047, .36, .5]]), lose: () => tone([[392, 0, .2], [330, .18, .2], [262, .36, .5]])
};

// ---------- Motor em segundo plano ----------
const brain = (() => {
  let w, n = 0; const open = new Map(), local = d => new Promise(ok => setTimeout(() => ok(Chess.handle(d)), 30));
  const fall = () => { w = null; for (const [, j] of open) local(j.d).then(j.ok); open.clear(); };
  try {
    w = new Worker(URL.createObjectURL(new Blob([`const E=(${ChessEngine})();onmessage=e=>postMessage({id:e.data.id,r:E.handle(e.data)})`], { type: 'text/javascript' })));
    w.onmessage = e => { const j = open.get(e.data.id); open.delete(e.data.id); if (j) j.ok(e.data.r); };
    w.onerror = fall;
  } catch { w = null; }
  return d => w ? new Promise(ok => { d.id = ++n; open.set(n, { d, ok }); w.postMessage(d); }) : local(d);
})();

// ---------- Peças de interface ----------
const btn = (id, text, cls = 'blue') => `<button id="${id}" class="btn ${cls}">${text}</button>`;
let screen = 0, ticker;
function go(html, cls) { screen++; clearInterval(ticker); over.innerHTML = ''; app.className = cls; app.innerHTML = html; scrollTo(0, 0); return screen; }
function sheet(kind, html, buttons) {
  return new Promise(ok => {
    over.innerHTML = `<div class="sheet ${kind}" role="dialog" aria-modal="true"><div>${html}<div class="row">${buttons.map(([v, t, c], i) => `<button class="btn ${c}" data-i="${i}">${t}</button>`).join('')}</div></div></div>`;
    const list = over.querySelectorAll('button'); list[0].focus({ preventScroll: true });
    list.forEach(b => b.onclick = () => { over.innerHTML = ''; ok(buttons[b.dataset.i][0]); });
  });
}
function rivalBox(id) {
  const r = RIVALS.find(x => x.id === id), face_ = $('#face'), bub = $('#say'); let run = 0;
  const mood = m => { face_.innerHTML = face(id, m); };
  mood('calm');
  return {
    async say(text, m = 'calm') {
      const me = ++run; mood(m); live.textContent = `${r.name}: ${text}`;
      bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
      if (calm) bub.textContent = text;
      else for (let i = 1; i <= text.length; i++) { if (me !== run || !bub.isConnected) return; bub.innerHTML = '<span></span><span class="ghost"></span>'; bub.firstChild.textContent = text.slice(0, i); bub.lastChild.textContent = text.slice(i); await wait(24); }
      await wait(1600); if (me === run && m !== 'calm') mood('calm');
    }
  };
}
const stage = (top, title, foot, cls = '') => `<div class="stage ${cls}"><header class="top"><button id="quit" class="plain" aria-label="Sair">${ICON.x}</button>${top}</header>
  <h1>${title}</h1><div class="rival"><div id="face"></div><p id="say"></p></div><div id="board"></div><footer>${foot}</footer></div>`;

// ---------- Casa: a trilha ----------
const tabs = on => `<nav>${[['home', 'Trilha', ICON.home], ['play', 'Jogar', ICON.play], ['me', 'Perfil', ICON.me]].map(([k, t, i]) => `<button data-tab="${k}" ${k === on ? 'aria-current="page"' : ''}>${i}<span>${t}</span></button>`).join('')}</nav>`;
const stats = () => `<header class="stats"><span class="c-elo" title="Elo estimado">${ICON.elo}${S.elo}<small>Elo</small></span><span class="c-fire ${S.last === day() ? '' : 'off'}" title="Ofensiva">${ICON.fire}${streak()}<small>${streak() === 1 ? 'dia' : 'dias'}</small></span><span class="c-xp" title="Experiência">${ICON.bolt}${S.xp}<small>XP</small></span><button id="snd" class="plain" aria-label="${S.sound ? 'Desligar' : 'Ligar'} som">${S.sound ? ICON.sound : ICON.mute}</button></header>`;
function wire() {
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => ({ home, play: lobby, me: profile })[b.dataset.tab]());
  const s = $('#snd'); if (s) s.onclick = () => { S.sound = !S.sound; save(); s.innerHTML = S.sound ? ICON.sound : ICON.mute; s.setAttribute('aria-label', (S.sound ? 'Desligar' : 'Ligar') + ' som'); SFX.move(); };
}
const PIC = { rook: 4, bishop: 3, queen: 5, knight: 2, king: 6 };
function home() {
  let i = 0;
  const bend = [0, 52, 78, 52, 0, -52, -78];
  go(stats() + (S.game ? `<div class="wrap"><button id="resume" class="resume"><span class="mini">${face(RIVALS[S.game.rival].id)}</span><b>Voltar à partida com ${RIVALS[S.game.rival].name}</b>${ICON.next}</button></div>` : '') + UNITS.map((u, a) => {
    const first = i, locked = first > S.open;
    const list = u.nodes.map((n, k) => {
      const id = i++, done = S.done[id], open = id <= S.open, x = bend[k % 7] * (a % 2 ? -1 : 1);
      const art = n.k === 'chest' ? CHEST(done) : n.k === 'game' ? `<span class="mini">${face(RIVALS[n.rival].id, done ? 'happy' : 'calm')}</span>` : pieceSVG(PIC[n.icon]);
      return `<div class="step ${id === S.open ? 'first' : ''}" style="--dx:${x}px">${id === S.open ? '<span class="here">Começar</span>' : ''}<button class="node ${n.k} ${open ? '' : 'shut'} ${done ? 'done' : ''} ${id === S.open ? 'now' : ''}" data-n="${id}" aria-label="${n.title}${done ? ', concluído' : open ? '' : ', bloqueado'}">${art}${done ? `<span class="tick">${done === 2 ? ICON.star : ICON.check}</span>` : ''}</button></div>`;
    }).join('');
    return `<section style="--c:${u.color};--d:${u.deep}" class="${locked ? 'locked' : ''}"><div class="banner"><p>Unidade ${a + 1}</p><h2>${u.title}</h2>${locked ? `<button class="jump" data-j="${first}">Pular para cá</button>` : ''}</div>
      <div class="path"><div class="host ${a % 2 ? 'right' : ''}">${face(RIVALS[u.host].id, locked ? 'calm' : 'happy')}</div>${list}</div></section>`;
  }).join('') + tabs('home'), 'home');
  wire();
  if (S.game) $('#resume').onclick = () => playGame(S.game);
  app.querySelectorAll('[data-j]').forEach(b => b.onclick = async () => {
    if (await sheet('', '<h2>Pular para esta unidade?</h2><p>As lições anteriores ficam abertas para você voltar quando quiser.</p>', [[1, 'Pular', 'green'], [0, 'Cancelar', 'ghost']])) { S.open = +b.dataset.j; save(); home(); }
  });
  app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => openNode(+b.dataset.n));
  const now = $('.now'); if (now && S.open) { const r = now.getBoundingClientRect(); scrollTo(0, r.top + scrollY - innerHeight / 2); }
}
async function openNode(id) {
  const n = NODES[id];
  if (id > S.open) { SFX.bad(); await sheet('', `<h2>${n.title}</h2><p>Termine as etapas anteriores ou use “Pular para cá” na unidade.</p>`, [[0, 'Entendi', 'blue']]); return; }
  if (n.k === 'chest') {
    if (S.done[id]) return sheet('', '<h2>Baú já aberto</h2><p>O próximo está na unidade seguinte.</p>', [[0, 'Entendi', 'blue']]);
    SFX.win(); S.xp += 20; finish(id, 1); home(); confetti();
    return sheet('good', '<h2>Você achou 20 XP!</h2>', [[0, 'Continuar', 'green']]);
  }
  const game = n.k === 'game', r = RIVALS[n.rival];
  const ok = await sheet('', `<h2>${n.title}</h2><p>${game ? `${r.bio} Força aproximada: ${r.elo}.` : plural(n.ex.length, 'exercício', 'exercícios') + ' curtos.'}</p>`, [[1, S.done[id] ? 'Refazer' : `Começar +${game ? 30 : 15} XP`, 'green'], [0, 'Agora não', 'ghost']]);
  if (ok) game ? newGame(n.rival, 1, 15, id) : lesson(id);
}
function finish(id, v) { S.done[id] = Math.max(S.done[id] || 0, v); S.open = Math.min(NODES.length - 1, Math.max(S.open, id + 1)); save(); }

// ---------- Jogar ----------
function lobby() {
  const p = S.pref;
  const group = (k, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(p[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  go(stats() + `<div class="wrap lobby"><h1>Escolha o adversário</h1><div class="cards">${RIVALS.map((r, i) => `<button class="card" data-k="rival" data-v="${i}" aria-pressed="${p.rival === i}" style="--c:${r.color}"><span class="pic">${face(r.id, p.rival === i ? 'happy' : 'calm')}</span><b>${r.name}</b><span>${r.bio}</span><em>~${r.elo}</em></button>`).join('')}</div>
    <h2>Suas peças</h2>${group('side', [['w', 'Claras'], ['b', 'Escuras'], ['r', 'Sorteio']])}<h2>Seu tempo</h2>${group('time', [[5, '5 min'], [15, '15 min'], [0, 'Sem relógio']])}
    ${btn('start', 'Jogar', 'green')}</div>` + tabs('play'), 'home flat');
  wire();
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; p[k] = k === 'side' ? b.dataset.v : +b.dataset.v; save(); const y = scrollY; lobby(); scrollTo(0, y); $(`[data-k="${k}"][aria-pressed="true"]`).focus({ preventScroll: true }); });
  $('#start').onclick = async () => {
    if (S.game && !await sheet('', `<h2>Começar outra partida?</h2><p>A partida guardada com ${RIVALS[S.game.rival].name} será descartada, sem mexer no seu Elo.</p>`, [[1, 'Começar nova', 'green'], [0, 'Cancelar', 'ghost']])) return;
    newGame(p.rival, p.side === 'r' ? pick([1, -1]) : p.side === 'w' ? 1 : -1, p.time, null);
  };
}

// ---------- Partida ----------
const newGame = (rival, me, min, node) => playGame({ rival, me, moves: [], at: 0, clock: min ? min * 60000 : null, casual: false, node });
function playGame(G) {
  const r = RIVALS[G.rival], me = G.me;
  let pos, busy = false, done = false, last = Date.now();
  const my = go(stage(`<div class="pill"><span id="clock"></span><span id="pts"></span></div>`, 'Jogue uma partida de xadrez:', `<button id="undo" class="sq" aria-label="Desfazer jogada">${ICON.undo}</button><p id="note"></p><button id="redo" class="sq" aria-label="Refazer jogada">${ICON.redo}</button>`), 'play');
  const alive = () => my === screen;
  const box = rivalBox(r.id), say = (k, m) => box.say(pick(r.say[k]), m);
  const board = new Board($('#board'), { flip: me < 0, onMove: m => play(m, true), canMove: s => done || pos.side !== me || busy ? [] : Chess.legal(pos).filter(m => m.f === s) });
  const line = () => G.moves.slice(0, G.at);
  const load = () => pos = Chess.replay(Chess.START, line());
  const keep = () => { S.game = done ? null : G; save(); };

  function hud() {
    const d = Chess.material(pos) * me, p = $('#pts');
    p.className = d < 0 ? 'neg' : 'pos'; p.innerHTML = `${d < 0 ? ICON.down : ICON.up}${d < 0 ? '−' : ''}${plural(Math.abs(d), 'ponto', 'pontos')}`;
    $('#undo').disabled = done || busy || G.at < (me > 0 ? 1 : 2); $('#redo').disabled = done || busy || G.at >= G.moves.length;
    $('#note').textContent = G.casual ? 'Você desfez uma jogada: esta partida não conta para o Elo.' : '';
    time();
  }
  function time() { const c = $('#clock'); if (G.clock === null) c.innerHTML = ICON.clock + 'Livre'; else { const s = Math.ceil(G.clock / 1000); c.innerHTML = `${ICON.clock}${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; c.classList.toggle('hurry', s < 30); } }
  function marks() {
    const list = [], u = pos.stack.length && pos.stack[pos.stack.length - 1].m;
    if (u) list.push([u.f, 'from'], [u.t, 'to']);
    if (Chess.inCheck(pos)) list.push([pos.side > 0 ? pos.kw : pos.kb, 'check']);
    board.mark(list);
  }
  async function play(m, mine) {
    const u = Chess.uci(m), before = Chess.material(pos);
    G.moves = [...line(), u]; G.at++;
    const text = Chess.san(pos, m); Chess.make(pos, m);
    board.show(pos, { move: m }); marks();
    const gain = (Chess.material(pos) - before) * me, chk = Chess.inCheck(pos);
    setTimeout(() => { if (m.c || m.pr) board.puff(m.t, gain); (chk ? SFX.check : m.c ? SFX.take : SFX.move)(); }, 190);
    live.textContent = (mine ? 'Você: ' : r.name + ': ') + text;
    const end = Chess.outcome(pos);
    if (end) { done = true; hud(); keep(); await wait(500); if (alive()) over_(end); return; }
    keep();
    if (mine) { if (chk) say('checked', 'shock'); else if (m.c) say('lost', Math.abs(m.c) > 1 ? 'shock' : 'angry'); reply(); }
    else { if (chk) say('check', 'sly'); else if (m.c) say('take', 'happy'); else if (Math.random() < .28) say('idle', 'sly'); }
    last = Date.now(); hud();
  }
  async function reply() {
    busy = true; hud();
    const [a] = await Promise.all([brain({ type: 'play', start: Chess.START, moves: line(), level: G.rival }), wait(650)]);
    if (!alive() || done) return;
    busy = false; play(Chess.find(pos, a.move), false);
  }
  function step(n) { G.at = Math.max(0, Math.min(G.moves.length, G.at + n)); load(); board.show(pos); marks(); SFX.move(); last = Date.now(); keep(); hud(); if (pos.side !== me) reply(); }
  async function over_(end) {
    clearInterval(ticker); done = true; keep();
    const mate = end === 'mate', won = mate && pos.side !== me, lost = (mate && !won) || end === 'time' || end === 'resign';
    const res = won ? 1 : lost ? 0 : .5;
    if (mate) board.topple(pos.side > 0 ? pos.kw : pos.kb);
    say(won ? 'lose' : lost ? 'win' : 'draw', won ? 'sad' : lost ? 'happy' : 'calm'); (won ? SFX.win : lost ? SFX.lose : SFX.good)();
    if (won) confetti();
    const text = { mate: won ? `Xeque-mate! Você venceu ${r.name}.` : `${r.name} deu xeque-mate em você!`, time: 'Seu tempo acabou.', timedraw: 'Seu tempo acabou, mas não há material para mate: empate.', resign: 'Você abandonou a partida.', stalemate: 'Afogamento: rei sem lances e sem xeque. Empate.', material: 'Empate por falta de material.', fifty: 'Empate: 50 lances sem captura nem peão.', repetition: 'Empate por repetição de posição.' }[end];
    const old = S.elo, diff = G.casual ? 0 : Math.round(32 * (res - 1 / (1 + 10 ** ((r.elo - S.elo) / 400))));
    S.elo = Math.max(100, S.elo + diff);
    const xp = end === 'resign' ? 0 : won ? 30 : res ? 20 : 15; S.xp += xp;
    S.games.unshift({ r: G.rival, res, d: day(), elo: S.elo, casual: G.casual, n: Math.ceil(G.at / 2) }); S.games.length = Math.min(200, S.games.length);
    if (G.node !== null && end !== 'resign') finish(G.node, won ? 2 : 1); save();
    await sheet(won ? 'good' : lost ? 'bad' : '', `<h2>${text}</h2>`, [[0, 'Continuar', won ? 'green' : lost ? 'red' : 'blue']]);
    if (!alive()) return;
    const moves = line();
    results({ who: r, won, quit: end === 'resign', title: won ? 'Que partida!' : lost ? 'O que vale é aprender!' : 'Ninguém cedeu!', splash: won ? 'Xeque-mate!' : lost ? 'Essa foi difícil' : 'Empate!', text: moves.length > 3 ? 'Veja lance a lance onde a partida virou.' : 'Partida curta. A próxima conta a história.', cells: [['Total de XP', ICON.bolt, xp, '#ffc800'], ['Partidas', ICON.board, S.games.length, '#00dca0'], ['Elo', ICON.elo, S.elo, '#58cc70', G.casual ? 'sem efeito' : (S.elo >= old ? '+' : '−') + Math.abs(S.elo - old)]], review: moves.length > 3 ? () => review(moves, me, r) : null });
  }
  $('#undo').onclick = () => { G.casual = true; step(pos.side === me ? -2 : -1); };
  $('#redo').onclick = () => step(Math.min(2, G.moves.length - G.at));
  $('#quit').onclick = async () => {
    const a = await sheet('', '<h2>Sair da partida?</h2><p>Guardada, ela espera você na trilha com o relógio parado.</p>', [[0, 'Continuar jogando', 'green'], [1, 'Guardar e sair', 'ghost'], [2, 'Abandonar', 'ghost red-t']]);
    if (!alive()) return;
    if (a === 1) home(); if (a === 2 && !done) over_('resign');
  };
  load(); board.show(pos, { instant: true }); marks(); hud(); keep();
  ticker = setInterval(() => {
    const now = Date.now(), d = now - last; last = now;
    if (G.clock === null || done || busy || pos.side !== me || G.at < 1) return;
    G.clock = Math.max(0, G.clock - d); time();
    if (!G.clock) { const q = Chess.parse(Chess.fen(pos)); for (let s = 0; s < 128; s++) if (!(s & 0x88) && q.b[s] * me > 0 && Math.abs(q.b[s]) < 6) q.b[s] = 0; over_(Chess.bareDraw(q) ? 'timedraw' : 'time'); }
  }, 250);
  addEventListener('pagehide', () => alive() && keep(), { once: true });
  if (!G.at) { say('hi', 'happy'); $('#board').insertAdjacentHTML('beforeend', `<div class="turn">${me > 0 ? 'Sua vez!' : `${r.name} começa!`}</div>`); } else box.say('Onde paramos mesmo?', 'sly');
  if (pos.side !== me) reply();
}

// ---------- Lição ----------
function lesson(id) {
  const n = NODES[id], host = RIVALS[UNITS[n.unit].host], queue = n.ex.map(x => ({ ...x })), total = queue.length;
  let hits = 0, slips = 0;
  next();
  function next() {
    if (!queue.length) return complete();
    const x = queue[0], star = x.t === 'star', ask = star ? 'Recolha todas as estrelas:' : x.t === 'mate' ? (x.n === 1 ? 'Dê mate em um lance:' : 'Dê mate em dois lances:') : x.ask;
    const my = go(stage(`<div class="bar" role="progressbar" aria-valuenow="${hits}" aria-valuemax="${total}"><i style="width:${hits / total * 100}%"></i></div>`, ask, `<button id="hint" class="btn ghost small">${ICON.bulb} Dica</button>`), 'play');
    const box = rivalBox(host.id), alive = () => my === screen;
    let pos, stars, used = 0, left = x.n, lock = false;
    if (star) {
      const grid = Chess.parse('8/8/8/8/8/8/8/8 w - - 0 1');
      grid.b[Chess.sq(x.at)] = ' PNBRQK'.indexOf(x.piece); x.walls.forEach(w => grid.b[Chess.sq(w)] = 1);
      pos = Chess.parse(Chess.fen(grid)); stars = new Set(x.stars.map(Chess.sq));
    } else pos = Chess.parse(x.fen);
    const kind = star ? ' PNBRQK'.indexOf(x.piece) : 0, par = star ? shortest(pos, Chess.sq(x.at), [...stars]) : null;
    const board = new Board($('#board'), { onMove, canMove: s => lock || pos.side < 0 || (star && pos.b[s] !== kind) ? [] : Chess.legal(pos).filter(m => m.f === s) });
    const draw = () => { if (star) board.mark([...stars].map(s => [s, 'star'])); else if (Chess.inCheck(pos)) board.mark([[pos.side > 0 ? pos.kw : pos.kb, 'check']]); else board.mark([]); if (star) $('.marks', board.el).querySelectorAll('.star').forEach(e => e.innerHTML = ICON.star); };
    board.show(pos, { instant: true }); draw();
    box.say(x.retry ? 'Essa de novo. Agora vai.' : star ? `Dá para fazer em ${plural(par.length, 'jogada', 'jogadas')}.` : x.t === 'mate' ? 'As claras jogam.' : 'Procure o lance mais forte.', x.retry ? 'sly' : 'calm');
    $('#quit').onclick = async () => { if (!hits || await sheet('', '<h2>Sair da lição?</h2><p>O progresso desta lição será perdido.</p>', [[0, 'Continuar', 'green'], [1, 'Sair', 'ghost']])) home(); };
    $('#hint').onclick = () => {
      if (lock) return;
      if (!star) return box.say(x.tip, 'sly');
      const p = shortest(pos, [...board.men].find(([, m]) => m.v === kind)[0], [...stars]); board.arrow([[Chess.name(p[0].f) + Chess.name(p[0].t), '#ffc800']]); box.say('Comece por aqui.', 'happy');
    };
    async function onMove(m) {
      board.arrow([]);
      const good = star || (x.t === 'mate' ? Chess.keepsMate(pos, m, left) : x.sol.includes(Chess.uci(m)));
      const gain = Chess.material(pos); Chess.make(pos, m); if (star) pos = Chess.parse(Chess.fen(pos).replace(' b ', ' w '));
      board.show(pos, { move: m }); (m.c ? SFX.take : SFX.move)(); if (m.c) board.puff(m.t, Chess.material(pos) - gain);
      if (star) { used++; if (stars.delete(m.t)) { board.puff(m.t, 0); SFX.good(); } draw(); if (!stars.size) end(true, used > par.length ? `Você usou ${used} jogadas. Dava em ${par.length}.` : `Caminho perfeito: ${plural(used, 'jogada', 'jogadas')}.`); return; }
      draw();
      if (!good) return end(false);
      if (x.t === 'mate' && !Chess.isMate(pos)) {
        lock = true; left--; box.say('Isso. Agora termine.', 'happy'); await wait(700); if (!alive()) return;
        const re = Chess.legal(pos).sort((a, b) => !!b.c - !!a.c)[0]; Chess.make(pos, re); board.show(pos, { move: re }); SFX.move(); draw(); lock = false; return;
      }
      if (x.t === 'mate') board.topple(pos.kb);
      end(true, x.why || 'Xeque-mate.');
    }
    async function end(ok, text) {
      lock = true; await wait(450); if (!alive()) return;
      queue.shift();
      if (ok) { hits++; $('.bar i').style.width = hits / total * 100 + '%'; SFX.good(); box.say(pick(['Muito bem!', 'Boa!', 'Exato!']), 'happy'); }
      else { slips++; queue.push({ ...x, retry: true }); SFX.bad(); box.say(pick(['Quase…', 'Ainda não.']), 'sad'); }
      await sheet(ok ? 'good' : 'bad', `<h2>${ok ? 'Certo!' : 'Não é esse lance'}</h2><p>${ok ? text : x.tip + ' O exercício volta no fim da lição.'}</p>`, [[0, 'Continuar', ok ? 'green' : 'red']]);
      if (alive()) next();
    }
  }
  function complete() {
    const xp = 15 + (slips ? 0 : 5), acc = Math.round(total / (total + slips) * 100); S.xp += xp; finish(id, slips ? 1 : 2); SFX.win();
    results({ who: host, won: true, title: slips ? 'Lição concluída!' : 'Lição perfeita!', splash: slips ? 'Concluída!' : 'Sem erros!', text: n.title + ': você já pode usar isso na próxima partida.', cells: [['Total de XP', ICON.bolt, xp, '#ffc800'], ['Precisão', ICON.star, acc + '%', '#00dca0']] }); confetti();
  }
}
// Menor sequência que passa por todas as estrelas (busca em largura)
function shortest(pos, from, stars) {
  const all = (1 << stars.length) - 1, seen = new Set([from + ':0']); let row = [{ s: from, k: 0, path: [] }];
  const v = pos.b[from], grid = Chess.parse(Chess.fen(pos).replace(/ [wb] .*/, ' w - - 0 1')); grid.b[from] = 0;
  while (row.length) {
    const nx = [];
    for (const c of row) {
      grid.b[c.s] = v; if (v === 6) grid.kw = c.s; const list = Chess.legal(grid).filter(m => m.f === c.s); grid.b[c.s] = 0;
      for (const m of list) { const i = stars.indexOf(m.t), k = i < 0 ? c.k : c.k | 1 << i, q = m.t + ':' + k; if (seen.has(q)) continue; seen.add(q); const path = [...c.path, m]; if (k === all) return path; nx.push({ s: m.t, k, path }); }
    }
    row = nx;
  }
  return null;
}

// ---------- Resultado e ofensiva ----------
async function results({ quit, who, won, title, splash, text, cells, review }) {
  const first = !quit && S.last !== day(); let was = streak();
  if (first) { S.streak = was + 1; S.last = day(); } save();
  const my = go(`<div class="result ${won ? 'won' : ''}"><div class="band"><div class="hero">${face(who.id, won ? 'happy' : 'sly')}</div></div><p class="splash">${splash}</p><div class="end"><h1>${title}</h1><p>${text}</p><div class="cells">${cells.map(([t, i, v, c, s], k) => `<div class="cell" style="--c:${c};--i:${k}"><b>${t}</b><span>${i}${v}</span>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</div>${review ? btn('review', 'Revisar partida +30 XP', 'text') : ''}${btn('next', 'Continuar')}</div></div>`, 'full');
  const el = $('.result'); if (!calm) await wait(1500); if (my !== screen) return;
  el.classList.add('ready'); $('#next').focus({ preventScroll: true });
  const leave = f => () => first ? flame(was, f) : f();
  $('#next').onclick = leave(home); if (review) $('#review').onclick = leave(review);
}
async function flame(was, then) {
  const my = go(`<div class="flame"><div class="fl">${FLAME}</div><p class="num">${was}</p><h1>${was ? 'dias de ofensiva' : 'Sua ofensiva começou!'}</h1><p>Jogue ou estude amanhã para manter a chama acesa.</p>${btn('next', 'Continuar')}</div>`, 'full');
  $('#next').onclick = then; await wait(calm ? 0 : 700); if (my !== screen) return;
  $('.flame').classList.add('lit'); $('.num').textContent = was + 1; SFX.win();
}

// ---------- Revisão ----------
const GRADE = [['Melhor', '#58cc02', 'happy'], ['Boa', '#00c48c', 'calm'], ['Imprecisão', '#ffc800', 'sly'], ['Erro', '#ff9600', 'sad'], ['Erro grave', '#ff4b4b', 'shock']];
async function review(moves, me, r) {
  const pts = [], p = Chess.parse(); let at = 0;
  for (const u of moves) { const m = Chess.find(p, u); pts.push({ u, m, san: Chess.san(p, m), side: p.side, pos: Chess.parse(Chess.fen(p)) }); Chess.make(p, m); }
  const finalPos = Chess.parse(Chess.fen(p)), evals = [];
  const my = go(stage(`<div class="bar blue"><i style="width:0"></i></div>`, 'Revise sua partida:', `<button id="prev" class="sq" aria-label="Lance anterior">${ICON.prev}</button><div class="mid"><button id="slip" class="btn ghost small" disabled>Próximo erro</button><span id="where"></span></div><button id="fwd" class="sq" aria-label="Próximo lance">${ICON.next}</button>`, 'rev'), 'play');
  const box = rivalBox(r.id), board = new Board($('#board'), { flip: me < 0, onMove() {}, canMove: () => [] });
  board.show(pts[0].pos, { instant: true });
  const grade = i => {
    const a = evals[i], b = evals[i + 1]; if (!a || !b) return null;
    if (a.move === pts[i].u) return 0;
    const c = v => Math.max(-1200, Math.min(1200, v)), loss = c(a.score) + c(b.score);
    return loss < 25 ? 0 : loss < 70 ? 1 : loss < 140 ? 2 : loss < 280 ? 3 : 4;
  };
  function show(i) {
    at = Math.max(0, Math.min(pts.length, i));
    const q = at ? pts[at - 1] : null; board.show(at < pts.length ? pts[at].pos : finalPos, { move: q && at === was + 1 ? q.m : null }); was = at;
    $('#where').textContent = at ? `${Math.ceil(at / 2)}${q.side > 0 ? '.' : '…'} ${q.san}` : 'Início'; $('#prev').disabled = !at; $('#fwd').disabled = at >= pts.length;
    board.arrow([]); if (!q) { board.mark([]); return box.say(`Vamos ver seus ${Math.ceil(pts.length / 2)} lances. Avance com a seta.`, 'calm'); }
    const g = q.side === me ? grade(at - 1) : null; board.mark([[q.m.f, 'from'], [q.m.t, 'to' + (g === null ? '' : ' g' + g)]]);
    if (q.side !== me) return box.say(`Eu joguei ${q.san}.`, 'calm');
    if (g === null) return box.say(`${q.san}. Ainda estou analisando este.`, 'sly');
    const bestMove = evals[at - 1].move;
    if (g > 1) { board.arrow([[bestMove, '#58cc02']]); const best_ = Chess.san(q.pos, Chess.find(q.pos, bestMove)); box.say(`${GRADE[g][0]}. Melhor era ${best_}.`, GRADE[g][2]); }
    else box.say(g ? `${q.san}: boa jogada.` : `${q.san}: o melhor lance!`, GRADE[g][2]);
  }
  let was = 0; show(0);
  const mine = () => pts.map((x, i) => i).filter(i => pts[i].side === me);
  $('#prev').onclick = () => show(at - 1); $('#fwd').onclick = () => { SFX.move(); show(at + 1); };
  $('#slip').onclick = () => { const bad = mine().filter(i => grade(i) > 1); if (bad.length) show((bad.find(i => i + 1 > at) ?? bad[0]) + 1); };
  const key = e => { if (my !== screen) return removeEventListener('keydown', key); if (e.target.closest('.sheet')) return; if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); } };
  addEventListener('keydown', key, true);
  $('#quit').onclick = home;
  for (let i = 0; i <= pts.length; i++) {
    evals[i] = await brain({ type: 'eval', start: Chess.START, moves: moves.slice(0, i), depth: 5, ms: 220 }); if (my !== screen) return;
    $('.bar i').style.width = (i + 1) / (pts.length + 1) * 100 + '%';
    if (at && i === at && pts[at - 1].side === me) show(at);
  }
  const sum = GRADE.map((g, k) => [g, mine().filter(i => grade(i) === k).length]);
  $('#slip').disabled = !(sum[2][1] + sum[3][1] + sum[4][1]); S.xp += 30; save(); SFX.good();
  $('.bar').outerHTML = `<div class="sum">${sum.map(([g, n]) => `<span style="--c:${g[1]}" title="${g[0]}"><b>${n}</b>${g[0]}</span>`).join('')}</div>`;
}

// ---------- Perfil ----------
function profile() {
  const g = S.games, won = g.filter(x => x.res === 1).length;
  go(stats() + `<div class="wrap profile"><h1>Seu progresso</h1><div class="tiles">${[[S.elo, 'Elo estimado'], [g.length, g.length === 1 ? 'partida' : 'partidas'], [won, won === 1 ? 'vitória' : 'vitórias'], [Object.keys(S.done).length + '/' + NODES.length, 'etapas']].map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('')}</div>
    <h2>Contra cada adversário</h2>${RIVALS.map((r, i) => { const a = g.filter(x => x.r === i), w = a.filter(x => x.res === 1).length, d = a.filter(x => x.res === .5).length, t = a.length || 1; return `<div class="vs"><span class="mini">${face(r.id)}</span><div><b>${r.name}</b><div class="wdl"><i style="width:${w / t * 100}%;background:#58cc02"></i><i style="width:${d / t * 100}%;background:#8fa3b0"></i><i style="width:${(a.length - w - d) / t * 100}%;background:#ff4b4b"></i></div><small>${a.length ? `${w}V ${d}E ${a.length - w - d}D` : 'Ainda não jogaram'}</small></div></div>`; }).join('')}
    <h2>Últimas partidas</h2>${g.length ? `<ul>${g.slice(0, 8).map(x => `<li><b class="r${x.res * 2}">${['Derrota', 'Empate', 'Vitória'][x.res * 2]}</b> contra ${RIVALS[x.r].name}<span>${x.n} lances</span></li>`).join('')}</ul>` : '<p>Nenhuma ainda. Téo está esperando com uma tangerina.</p>'}
    <p class="fine">O progresso fica salvo só neste navegador.</p>${btn('wipe', 'Apagar progresso', 'text red-t')}</div>` + tabs('me'), 'home flat');
  wire();
  $('#wipe').onclick = async () => { if (await sheet('bad', '<h2>Apagar tudo?</h2><p>XP, Elo, ofensiva e partidas voltam ao zero.</p>', [[0, 'Cancelar', 'ghost'], [1, 'Apagar', 'red']])) { S = structuredClone(FRESH); save(); home(); } };
}

function confetti() {
  if (calm) return; const c = ['#ffc800', '#00dca0', '#3db2ff', '#ff7a59', '#c77dff'];
  const el = document.createElement('div'); el.className = 'conf'; el.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${c[i % 5]};animation-delay:${Math.random() * .5}s;--r:${Math.random() * 900 - 450}deg;--x:${Math.random() * 120 - 60}px"></i>`).join('');
  document.body.append(el); setTimeout(() => el.remove(), 3200);
}
if (!calm) $('#snow').innerHTML = Array.from({ length: 22 }, () => `<i style="left:${Math.random() * 100}%;--s:${3 + Math.random() * 5}px;animation-duration:${9 + Math.random() * 10}s;animation-delay:${-Math.random() * 18}s"></i>`).join('');
home();
}
