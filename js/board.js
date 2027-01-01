// Tabuleiro: desenha, anima e recebe toque, arraste ou teclado.
const Chess = ChessEngine();
const $ = (s, el = document) => el.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['', 'peão', 'cavalo', 'bispo', 'torre', 'dama', 'rei'];

class Board {
  constructor(el, { onMove, canMove, onPick = () => {}, flip = false }) {
    Object.assign(this, { el, onMove, canMove, onPick, flip, men: new Map(), pos: null, sel: -1, moves: [], cur: 116, locked: false });
    el.className = 'board'; el.tabIndex = 0;
    el.setAttribute('role', 'application');
    el.setAttribute('aria-label', 'Tabuleiro. Setas movem o cursor, Enter seleciona.');
    el.innerHTML = '<div class="marks"></div><div class="aid"></div><div class="dots"></div><div class="men"></div><svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="fx"></div>';
    for (const k of ['marks', 'aid', 'dots', 'men', 'arrows', 'fx']) this['$' + k] = $('.' + k, el);
    for (let i = 0; i < 8; i++) this.$dots.insertAdjacentHTML('beforebegin', `<i class="co ${i % 2 ? 'hi' : ''}" style="left:${i * 12.5}%;bottom:0">${'abcdefgh'[flip ? 7 - i : i]}</i><i class="co r ${i % 2 ? '' : 'hi'}" style="top:${i * 12.5}%;right:0">${flip ? i + 1 : 8 - i}</i>`);
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.drag && this.track(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => this.drop(true));
    el.addEventListener('keydown', e => this.keyed(e));
  }
  xy(s) { const r = s >> 4, f = s & 7; return this.flip ? [7 - f, 7 - r] : [f, r]; }
  pan(s) { return (this.xy(s)[0] - 3.5) / 5; }
  at(e) {
    const b = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.width * 8);
    return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : this.flip ? (7 - y) * 16 + 7 - x : y * 16 + x;
  }
  cell(s, cls, html = '') { const [x, y] = this.xy(s); return `<div class="${cls}" style="left:${x * 12.5}%;top:${y * 12.5}%">${html}</div>`; }
  rest(s) { const [x, y] = this.xy(s); return `translate(${x * 100}%,${y * 100}%)`; }

  // Leva as peças da tela até a posição pedida, reaproveitando cada uma.
  // Devolve em quantos ms ocorre o contato, para som e poeira entrarem juntos.
  show(pos, { move = null, instant = false, deal = false } = {}) {
    this.pos = pos; this.pick(-1);
    const old = this.men, now = new Map(); let hit = 0;
    const want = []; for (let s = 0; s < 128; s++) if (!(s & 0x88) && pos.b[s]) want.push(s);
    const use = (from, to, late = 0) => {
      const m = old.get(from); old.delete(from); now.set(to, m);
      if (from === to) return 0;
      return this.travel(m, from, to, instant, late);
    };
    if (move && old.has(move.f) && pos.b[move.t]) {
      const m = old.get(move.f), v = pos.b[move.t], [x1, y1] = this.xy(move.f), [x2, y2] = this.xy(move.t);
      const gone = move.fl === 2 ? (move.f & 0x70) | (move.t & 7) : move.t, prey = old.get(gone);
      if (prey && move.c) old.delete(gone);
      hit = use(move.f, move.t);
      if (prey && move.c) { prey.el.classList.add('prey'); knocked(prey.el, x2 - x1, y2 - y1, hit); if (!instant && Math.abs(move.p) > 3) this.shake(x2 - x1, y2 - y1, hit); }
      if (m.v !== v) { m.v = v; setTimeout(() => { $('.bod', m.el).innerHTML = pieceSVG(v); anim($('.bod', m.el), [tf(0, 0, 0, .3, 1.5), { ...tf(0, -14, 0, 1.35, 1.2), offset: .5 }, tf(0, 0)], { duration: 420, easing: 'ease-out' }); if (!instant) this.ring(move.t); }, instant ? 0 : hit); }
      if (move.fl > 2) { const r = move.fl === 3 ? [move.t + 1, move.t - 1] : [move.t - 2, move.t + 1]; if (old.has(r[0])) { old.get(r[0]).hop = true; use(r[0], r[1], 120); } }
    }
    const left = want.filter(s => !now.has(s) && !(old.has(s) && old.get(s).v === pos.b[s] && (use(s, s), true)));
    for (const s of left) {
      const from = [...old].filter(([, m]) => m.v === pos.b[s]).sort((a, b) => Math.abs(a[0] - s) - Math.abs(b[0] - s))[0];
      if (from) { hit = Math.max(hit, use(from[0], s)); continue; }
      const el = document.createElement('div'), [x, y] = this.xy(s); el.className = 'man';
      el.innerHTML = `<div class="shd"></div><div class="bod">${pieceSVG(pos.b[s])}</div>`; el.style.transform = this.rest(s); this.$men.append(el); now.set(s, { el, v: pos.b[s] });
      if (deal) { const delay = x * 32 + (y > 3 ? 90 : 0); anim($('.bod', el), [{ ...tf(0, -130, 0, .8), opacity: 0 }, { ...tf(0, 0, 0, 1.15, .82), opacity: 1, offset: .7 }, tf(0, 0)], { duration: 380, delay, easing: 'cubic-bezier(.3,0,.5,1)' }); anim($('.shd', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay }); }
      else if (!instant) anim($('.bod', el), [{ ...tf(0, 0, 0, .2), opacity: 0 }, tf(0, 0)], { duration: 200, easing: 'ease-out' });
    }
    for (const m of old.values()) { const a = instant ? null : anim(m.el, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' }); setTimeout(() => m.el.remove(), a ? 160 : 0); }
    this.men = now; return hit;
  }
  travel(m, from, to, instant, late) {
    const el = m.el, b = this.el.getBoundingClientRect(), c = b.width / 8 || 1, r = el.getBoundingClientRect(), x0 = r.left - b.left, y0 = r.top - b.top, held = m.held;
    el.getAnimations({ subtree: true }).forEach(a => a.cancel());
    el.classList.remove('held'); m.held = false; $('.bod', el).style.transform = '';
    el.style.transform = this.rest(to); el.style.zIndex = ''; if (instant || calm) return 0;
    const [x, y] = this.xy(to), dx = x - x0 / c, dy = y - y0 / c, type = m.hop ? 2 : Math.abs(m.v), g = GAIT[type], n = Math.max(Math.abs(dx), Math.abs(dy));
    m.hop = false; el.style.zIndex = 5; clearTimeout(m.z);
    // Solta com o dedo: só assenta. O trajeto já foi feito à mão.
    const dur = held ? 110 : g.base + g.per * n;
    anim(el, [{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${x * c}px,${y * c}px)` }], { duration: dur, delay: late, easing: held ? 'ease-out' : g.ease });
    m.z = setTimeout(() => el.style.zIndex = '', dur + late + 40);
    if (held) { anim($('.bod', el), [tf(0, -32, 0, 1.45), { ...tf(0, 2, 0, 1.14, .84), offset: .6 }, tf(0, 0)], { duration: 240, easing: 'ease-out' }); return 90; }
    if (late) setTimeout(() => body(type, $('.bod', el), $('.shd', el), dur, dx), late); else body(type, $('.bod', el), $('.shd', el), dur, dx);
    if (type === 5 && n > 1.5) for (let i = 1; i < 4; i++) { const t = i / 4, gx = x0 / c + dx * t, gy = y0 / c + dy * t; this.flash(`<div class="echo" style="left:${gx * 12.5}%;top:${gy * 12.5}%">${pieceSVG(m.v)}</div>`, [{ opacity: 0 }, { opacity: .34, offset: .15 }, { opacity: 0 }], 300, dur * t * .55); }
    if (type === 4 || type === 2) setTimeout(() => this.el.isConnected && this.puff(to, 0, type === 4 ? 4 : 5, .6), dur * g.hit);
    return dur * g.hit + late;
  }
  flash(html, frames, duration, delay = 0) { this.$fx.insertAdjacentHTML('beforeend', html); const el = this.$fx.lastElementChild; anim(el, frames, { duration, delay, fill: 'both' }); setTimeout(() => el.remove(), calm ? 0 : duration + delay); }
  shake(dx, dy, delay) { const d = Math.hypot(dx, dy) || 1, x = dx / d * 5, y = dy / d * 5; anim(this.el, [{ transform: 'none' }, { transform: `translate(${x}px,${y}px)` }, { transform: `translate(${-x * .5}px,${-y * .5}px)` }, { transform: 'none' }], { duration: 190, delay }); }
  ring(s, cls = '') { this.flash(this.cell(s, 'ring ' + cls), [{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(2.1)', opacity: 0 }], 620); }
  tremble(s) { const m = this.men.get(s); if (!m) return; this.ring(s, 'red'); anim($('.bod', m.el), [0, -7, 7, -6, 5, -3, 0].map(r => tf(r * .5, 0, r)), { duration: 420 }); }
  settle(s, side) { // mate: rei tomba e o exército dele se curva em onda
    const k = this.men.get(s), [x, y] = this.xy(s); if (k) k.el.classList.add('fall');
    for (const [q, m] of this.men) { if (q === s || m.v * side < 0) continue; const [a, b] = this.xy(q); anim($('.bod', m.el), [tf(0, 0), tf(0, 5, a < x ? 11 : -11, .96)], { duration: 320, delay: 300 + Math.hypot(a - x, b - y) * 60, easing: 'ease-out', fill: 'both' }); }
  }

  mark(list) { this.$marks.innerHTML = list.map(([s, c]) => this.cell(s, 'mark ' + c)).join(''); }
  aid(list) { this.$aid.innerHTML = list.map(([s, c]) => this.cell(s, 'mark ' + c)).join(''); }
  arrow(list) {
    this.$arrows.innerHTML = list.map(([u, c]) => {
      const [x1, y1] = this.xy(Chess.sq(u)), [x2, y2] = this.xy(Chess.sq(u.slice(2))), a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
      return `<path class="${c}" transform="translate(${x1 + .5} ${y1 + .5}) rotate(${a * 180 / Math.PI})" d="M.28-.09H${L - .42}V-.27L${L - .04} 0 ${L - .42} .27V.09H.28z"/>`;
    }).join('');
  }
  puff(s, pts, n = 9, k = 1) {
    const bits = calm ? '' : Array.from({ length: n }, (_, i) => { const a = i / n * 6.28 + .3, d = (60 + i % 3 * 16) * k; return `<b style="--x:${Math.cos(a) * d}%;--y:${Math.sin(a) * d * .8}%;--s:${(.7 + i % 3 * .25) * k}"></b>`; }).join('');
    this.$fx.insertAdjacentHTML('beforeend', this.cell(s, 'puff', bits + (pts ? `<em class="${pts > 0 ? 'good' : 'bad'}">${pts > 0 ? '+' : '−'}${Math.abs(pts)}</em>` : '')));
    const el = this.$fx.lastElementChild; setTimeout(() => el.remove(), 1100);
  }

  pick(s) {
    const was = this.men.get(this.sel); if (was) was.el.classList.remove('sel');
    this.sel = s; this.moves = s < 0 ? [] : this.canMove(s);
    const m = this.men.get(s); if (m) m.el.classList.add('sel');
    const seen = new Set();
    this.$dots.innerHTML = (s < 0 ? '' : this.cell(s, 'here')) + this.moves.filter(x => !seen.has(x.t) && seen.add(x.t)).map(x => this.cell(x.t, x.c ? 'take' : 'dot')).join('');
  }
  down(e) {
    if (this.locked || e.button > 0 || this.drag) return;
    const s = this.at(e); if (s < 0) return;
    this.el.classList.remove('keys');
    if (this.sel >= 0 && this.moves.some(m => m.t === s)) return this.send(s);
    if (!this.canMove(s).length) return this.pick(-1);
    const again = this.sel === s, m = this.men.get(s); this.pick(s); this.onPick(s);
    this.drag = { s, m, el: m.el, bod: $('.bod', m.el), x: e.clientX, y: e.clientY, px: e.clientX, on: false, again, lean: 0, box: this.el.getBoundingClientRect() };
    try { this.el.setPointerCapture(e.pointerId); } catch {}
  }
  track(e) {
    const d = this.drag, c = d.box.width / 8;
    if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.on = true; d.el.classList.add('held');
    d.lean += (Math.max(-18, Math.min(18, (e.clientX - d.px) * 1.6)) - d.lean) * .3; d.px = e.clientX; // inclina com a velocidade
    d.el.style.transform = `translate(${e.clientX - d.box.left - c / 2}px,${e.clientY - d.box.top - c * .55}px)`;
    if (!calm) d.bod.style.transform = `translateY(-32%) rotate(${d.lean}deg) scale(1.45)`;
    const s = this.at(e); if (s === d.over) return; d.over = s;
    const old = $('.over', this.$dots); if (old) old.remove();
    if (this.moves.some(m => m.t === s)) this.$dots.insertAdjacentHTML('beforeend', this.cell(s, 'over'));
  }
  up(e) {
    const d = this.drag; if (!d) return;
    const s = this.at(e), ok = d.on && this.moves.some(m => m.t === s);
    if (ok) { this.drag = null; d.m.held = true; this.send(s); } else { this.drop(d.on); if (!d.on && d.again) this.pick(-1); }
  }
  drop(back) { // volta em mola para a casa de origem
    const d = this.drag; if (!d) return; this.drag = null;
    const from = d.el.style.transform, tilt = d.bod.style.transform; d.el.classList.remove('held'); d.el.style.transform = this.rest(d.s); d.bod.style.transform = '';
    const o = $('.over', this.$dots); if (o) o.remove();
    if (back) { anim(d.el, [{ transform: from }, { transform: this.rest(d.s) }], { duration: 280, easing: 'cubic-bezier(.3,1.35,.5,1)' }); anim(d.bod, [{ transform: tilt || 'none' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); }
  }
  async send(t) {
    const list = this.moves.filter(m => m.t === t), f = this.sel, man = this.men.get(f); let m = list[0];
    if (list.length > 1) {
      this.locked = true; const pr = await this.promote(t); this.locked = false; m = list.find(x => x.pr === pr);
      if (!m) { if (man.held) { man.held = false; man.el.classList.remove('held'); man.el.style.transform = this.rest(f); $('.bod', man.el).style.transform = ''; } return this.pick(f); }
    }
    this.pick(-1); this.onMove(m);
  }
  promote(t) {
    return new Promise(ok => {
      const side = this.pos.side, [x, y] = this.xy(t), el = document.createElement('div');
      el.className = 'promo'; el.style.cssText = `left:${Math.min(4, Math.max(0, x - 1.5)) * 12.5}%;${y < 4 ? 'top' : 'bottom'}:13.5%`;
      el.innerHTML = [5, 2, 4, 3].map(v => `<button data-v="${v}" aria-label="Promover a ${NAMES[v]}">${pieceSVG(v * side)}</button>`).join('');
      this.el.append(el); $('button', el).focus();
      const end = v => { el.remove(); removeEventListener('pointerdown', off, true); ok(v); };
      const off = e => { if (!el.contains(e.target)) { e.stopPropagation(); end(0); } };
      el.addEventListener('pointerdown', e => e.stopPropagation());
      el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') end(0); });
      el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) end(+b.dataset.v); });
      setTimeout(() => addEventListener('pointerdown', off, true));
    });
  }
  keyed(e) {
    const go = { ArrowUp: -16, ArrowDown: 16, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (this.locked || e.target !== this.el) return;
    if (go) {
      e.preventDefault(); this.el.classList.add('keys');
      const n = this.cur + (this.flip ? -go : go); if (!(n & 0x88)) this.cur = n;
      const v = this.pos.b[this.cur];
      $('#live').textContent = Chess.name(this.cur) + (v ? `, ${NAMES[Math.abs(v)]} ${v > 0 ? 'claro' : 'escuro'}` : ', vazia');
      const old = $('.cursor', this.$fx); if (old) old.remove();
      this.$fx.insertAdjacentHTML('beforeend', this.cell(this.cur, 'cursor'));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.moves.some(m => m.t === this.cur)) this.send(this.cur); else { this.pick(this.canMove(this.cur).length ? this.cur : -1); if (this.sel >= 0) this.onPick(this.sel); }
    } else if (e.key === 'Escape') this.pick(-1);
  }
}
