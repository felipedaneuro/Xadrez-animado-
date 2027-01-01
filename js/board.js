// Tabuleiro: desenha, anima e recebe toque, arraste ou teclado.
const Chess = ChessEngine();
const $ = (s, el = document) => el.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = ['', 'peão', 'cavalo', 'bispo', 'torre', 'dama', 'rei'];

class Board {
  constructor(el, { onMove, canMove, flip = false }) {
    Object.assign(this, { el, onMove, canMove, flip, men: new Map(), pos: null, sel: -1, moves: [], cur: 116, locked: false });
    el.className = 'board'; el.tabIndex = 0;
    el.setAttribute('role', 'application');
    el.setAttribute('aria-label', 'Tabuleiro. Setas movem o cursor, Enter seleciona.');
    el.innerHTML = '<div class="marks"></div><div class="dots"></div><div class="men"></div><svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="fx"></div>';
    for (let i = 0; i < 8; i++) {
      el.insertAdjacentHTML('beforeend', `<i class="co" style="left:${i * 12.5}%;bottom:0">${'abcdefgh'[flip ? 7 - i : i]}</i><i class="co r" style="top:${i * 12.5}%;right:0">${flip ? i + 1 : 8 - i}</i>`);
    }
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.drag && this.track(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => this.drop());
    el.addEventListener('keydown', e => this.keyed(e));
  }
  xy(s) { const r = s >> 4, f = s & 7; return this.flip ? [7 - f, 7 - r] : [f, r]; }
  at(e) {
    const b = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8);
    return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : this.flip ? (7 - y) * 16 + 7 - x : y * 16 + x;
  }
  cell(s, cls, html = '') { const [x, y] = this.xy(s); return `<div class="${cls}" style="left:${x * 12.5}%;top:${y * 12.5}%">${html}</div>`; }
  place(el, s) { const [x, y] = this.xy(s); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }

  // Leva as peças da tela até a posição pedida, reaproveitando cada uma.
  show(pos, { move = null, instant = false } = {}) {
    this.pos = pos; this.pick(-1);
    const box = $('.men', this.el), old = this.men, now = new Map();
    box.classList.toggle('still', instant);
    const want = [];
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && pos.b[s]) want.push(s);
    const use = (from, to) => { const m = old.get(from); old.delete(from); now.set(to, m); if (from !== to) { this.place(m.el, to); this.lift(m.el); } };
    if (move && old.has(move.f) && pos.b[move.t]) {
      const m = old.get(move.f), v = pos.b[move.t];
      if (m.v !== v) { m.v = v; setTimeout(() => m.el.innerHTML = pieceSVG(v), instant ? 0 : 200); }
      const hit = old.get(move.t); if (hit) { old.delete(move.t); this.fade(hit.el); }
      use(move.f, move.t);
    }
    const left = want.filter(s => !now.has(s) && !(old.has(s) && old.get(s).v === pos.b[s] && (use(s, s), true)));
    for (const s of left) {
      const from = [...old].filter(([, m]) => m.v === pos.b[s]).sort((a, b) => Math.abs(a[0] - s) - Math.abs(b[0] - s))[0];
      if (from) use(from[0], s);
      else {
        const el = document.createElement('div'); el.className = 'man'; el.innerHTML = pieceSVG(pos.b[s]);
        this.place(el, s); box.append(el); now.set(s, { el, v: pos.b[s] });
      }
    }
    for (const m of old.values()) this.fade(m.el);
    this.men = now;
  }
  lift(el) { el.classList.add('go'); setTimeout(() => el.classList.remove('go'), 260); }
  fade(el) { el.classList.add('out'); setTimeout(() => el.remove(), 260); }

  mark(list) { this.base = list; $('.marks', this.el).innerHTML = list.map(([s, c]) => this.cell(s, 'mark ' + c)).join(''); }
  arrow(list) {
    $('.arrows', this.el).innerHTML = list.map(([u, c]) => {
      const [x1, y1] = this.xy(Chess.sq(u)), [x2, y2] = this.xy(Chess.sq(u.slice(2))), a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
      return `<path transform="translate(${x1 + .5} ${y1 + .5}) rotate(${a * 180 / Math.PI})" d="M.25-.1H${L - .4}V-.28L${L} 0 ${L - .4} .28V.1H.25z" fill="${c}"/>`;
    }).join('');
  }
  puff(s, pts) {
    const bits = calm ? '' : Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.28 + .3, d = 60 + i % 3 * 14; return `<b style="--x:${Math.cos(a) * d}%;--y:${Math.sin(a) * d}%;--s:${.7 + i % 3 * .25}"></b>`; }).join('');
    const box = $('.fx', this.el); box.insertAdjacentHTML('beforeend', this.cell(s, 'puff', bits + (pts ? `<em class="${pts > 0 ? 'good' : 'bad'}">${pts > 0 ? '+' : '−'}${Math.abs(pts)}</em>` : '')));
    const el = box.lastElementChild; setTimeout(() => el.remove(), 1100);
  }
  topple(s) { const m = this.men.get(s); if (m) m.el.classList.add('fall'); }

  pick(s) {
    const was = this.men.get(this.sel); if (was) was.el.classList.remove('sel');
    this.sel = s; this.moves = s < 0 ? [] : this.canMove(s);
    const m = this.men.get(s); if (m) m.el.classList.add('sel');
    const seen = new Set();
    $('.dots', this.el).innerHTML = this.moves.filter(x => !seen.has(x.t) && seen.add(x.t)).map(x => this.cell(x.t, x.c ? 'take' : 'dot')).join('');
  }
  down(e) {
    if (this.locked || e.button > 0) return;
    const s = this.at(e); if (s < 0) return;
    this.el.classList.remove('keys');
    if (this.sel >= 0 && this.moves.some(m => m.t === s)) return this.send(s);
    if (!this.canMove(s).length) return this.pick(-1);
    const again = this.sel === s; this.pick(s);
    this.drag = { s, el: this.men.get(s).el, x: e.clientX, y: e.clientY, on: false, again };
    try { this.el.setPointerCapture(e.pointerId); } catch {}
  }
  track(e) {
    const d = this.drag;
    if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.on = true; d.el.classList.add('held');
    const b = this.el.getBoundingClientRect(), c = b.width / 8;
    d.el.style.transform = `translate(${e.clientX - b.left - c / 2}px,${e.clientY - b.top - c * .75}px)`;
  }
  up(e) {
    const d = this.drag; if (!d) return;
    const s = this.at(e), on = d.on; this.drop();
    if (on && this.moves.some(m => m.t === s)) this.send(s);
    else if (!on && d.again) this.pick(-1);
  }
  drop() { const d = this.drag; if (!d) return; this.drag = null; d.el.classList.remove('held'); this.place(d.el, d.s); }
  async send(t) {
    const list = this.moves.filter(m => m.t === t), f = this.sel; this.pick(-1);
    let m = list[0];
    if (list.length > 1) { this.locked = true; const pr = await this.promote(t); this.locked = false; m = list.find(x => x.pr === pr); if (!m) return this.pick(f); }
    this.onMove(m);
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
    const step = { ArrowUp: -16, ArrowDown: 16, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (this.locked || e.target !== this.el) return;
    if (step) {
      e.preventDefault(); this.el.classList.add('keys');
      const n = this.cur + (this.flip ? -step : step); if (!(n & 0x88)) this.cur = n;
      const v = this.pos.b[this.cur];
      $('#live').textContent = Chess.name(this.cur) + (v ? `, ${NAMES[Math.abs(v)]} ${v > 0 ? 'claro' : 'escuro'}` : ', vazia');
      const old = $('.cursor', this.el); if (old) old.remove();
      $('.fx', this.el).insertAdjacentHTML('beforeend', this.cell(this.cur, 'cursor'));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.moves.some(m => m.t === this.cur)) this.send(this.cur); else this.pick(this.canMove(this.cur).length ? this.cur : -1);
    } else if (e.key === 'Escape') this.pick(-1);
  }
}
