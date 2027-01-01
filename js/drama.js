// Cenas dramáticas: capturas por valor da peça, cinco fins para o rei e o palco do xeque-mate.
const KILLS = { tomba: ['Tomba', 900], explode: ['Explode', 1250], racha: ['Racha ao meio', 1200], afunda: ['Afunda', 1350], raio: ['Raio', 1350] };
// Fogos: instante (ms após o golpe), posição x e y na tela. O som usa a mesma lista.
const ROCKETS = [[0, .5, .2], [420, .2, .3], [700, .82, .24], [1080, .36, .14], [1350, .68, .34], [1750, .14, .18], [1980, .88, .4], [2250, .5, .12]];

// Parte a peça em cacos: n fatias irregulares do mesmo desenho, cada uma com sua trajetória
function shatter(board, s, v, { n = 10, power = 1.6, delay = 0, fall = 1, dx = 0, dy = 0, life = 760 } = {}) {
  if (calm) return;
  const cut = Array.from({ length: n }, (_, i) => (i + (Math.random() - .5) * .6) / n * Math.PI * 2), cx = 44 + Math.random() * 12, cy = 46 + Math.random() * 12;
  cut.forEach((a, i) => {
    const b = i + 1 < n ? cut[i + 1] : cut[0] + Math.PI * 2, mid = (a + b) / 2, at = k => `${(cx + Math.cos(k) * 95).toFixed(1)}% ${(cy + Math.sin(k) * 95).toFixed(1)}%`;
    const d = power * (55 + Math.random() * 60), x = Math.cos(mid) * d + dx * 70, y = Math.sin(mid) * d * .8 + dy * 50, r = (Math.random() - .5) * 620;
    board.flash(board.cell(s, 'shard', pieceSVG(v)).replace('style="', `style="clip-path:polygon(${cx}% ${cy}%,${at(a)},${at(mid)},${at(b)});`),
      [{ transform: 'none', opacity: 1 }, { transform: `translate(${x * .75}%,${y * .75 - 25}%) rotate(${r * .6}deg)`, opacity: 1, offset: .5, easing: 'ease-in' }, { transform: `translate(${x}%,${y + 80 * fall}%) rotate(${r}deg) scale(.5)`, opacity: 0 }], life + Math.random() * 260, delay, 'ease-out');
  });
}

// Captura: o estrago cresce com o valor da peça perdida
function impact(board, prey, s, dx, dy, hit) {
  const t = Math.abs(prey.v), d = Math.hypot(dx, dy) || 1, x = dx / d, y = dy / d;
  prey.el.classList.add('prey');
  if (calm || t < 4) { knocked(prey.el, dx, dy, hit); if (t > 1) board.shake(dx, dy, hit, t === 1 ? 3 : 5); return; }
  setTimeout(() => prey.el.remove(), hit);
  if (t === 4) { shatter(board, s, prey.v, { n: 9, power: 1.1, fall: 1.7, delay: hit, dx: x * .5, dy: y * .5, life: 820 }); board.shake(0, 1, hit, 8); setTimeout(() => board.el.isConnected && board.puff(s, 0, 12, 1.1), hit); }
  else {
    shatter(board, s, prey.v, { n: 18, power: 2.5, delay: hit, dx: x, dy: y, life: 1050 }); board.shake(dx, dy, hit, 13);
    board.flash(board.cell(s, 'nova'), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .2 }, { transform: 'scale(4.6)', opacity: 0 }], 720, hit);
    board.flash('<div class="veil"></div>', [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 0 }], 1100, hit); setTimeout(() => board.el.isConnected && board.ring(s), hit + 90);
  }
}

// Devolve a duração em ms até o rei estar fora de combate
function killKing(board, s, kind) {
  const m = board.men.get(s), [, ms] = KILLS[kind]; if (!m) return 0;
  const bod = $('.bod', m.el), gone = t => setTimeout(() => m.el.style.visibility = 'hidden', calm ? 0 : t); m.el.classList.remove('scared');
  if (calm) { m.el.classList.add('fall'); return 0; }
  if (kind === 'tomba') { m.el.classList.add('fall'); setTimeout(() => { if (board.el.isConnected) { board.puff(s, 0, 8, .9); board.shake(0, 1, 0, 6); } }, 560); }
  if (kind === 'explode') {
    anim(bod, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => tf(i % 2 ? 4 : -4, 0, i % 2 ? 4 : -4, 1 + i * .05)), { duration: 620, easing: 'ease-in', fill: 'both' }); gone(620);
    shatter(board, s, m.v, { n: 20, power: 3.4, delay: 620, life: 1100 }); board.shake(1, 1, 620, 15);
    for (const [k, d] of [[5.5, 0], [3.2, 110]]) board.flash(board.cell(s, 'nova'), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .18 }, { transform: `scale(${k})`, opacity: 0 }], 800, 620 + d);
    setTimeout(() => board.el.isConnected && board.puff(s, 0, 16, 2), 640);
  }
  if (kind === 'racha') {
    const zig = [[52, 0], [44, 18], [57, 34], [43, 52], [56, 70], [47, 86], [52, 100]], p = l => l.map(q => q.join('% ') + '%').join(',');
    board.flash(board.cell(s, 'split', `<svg viewBox="0 0 100 100"><polyline points="${zig.map(q => q.join()).join(' ')}" pathLength="1"/></svg>`), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)', offset: .55 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: .9 }, { opacity: 0 }], 560);
    anim(bod, [0, -3, 3, -3, 3, 0].map(x => tf(x, 0, x)), { duration: 480 }); gone(500);
    for (const k of [-1, 1]) board.flash(board.cell(s, 'shard half', pieceSVG(m.v)).replace('style="', `style="transform-origin:${k < 0 ? 30 : 70}% 88%;clip-path:polygon(${p(zig)},${k < 0 ? '0% 100%,0% 0%' : '100% 100%,100% 0%'});`), [{ transform: 'none' }, { transform: `translate(${k * 14}%,0) rotate(${k * 24}deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${k * 34}%,6%) rotate(${k * 92}deg)`, offset: .62 }, { transform: `translate(${k * 33}%,3%) rotate(${k * 84}deg)`, offset: .72, opacity: 1 }, { transform: `translate(${k * 34}%,6%) rotate(${k * 90}deg)`, opacity: 1, offset: .9 }, { transform: `translate(${k * 34}%,6%) rotate(${k * 90}deg)`, opacity: 0 }], 2200, 500);
  }
  if (kind === 'afunda') {
    gone(0); board.$aid.innerHTML = board.cell(s, 'pit'); anim(board.$aid.firstChild, [{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: .3 }, { transform: 'scale(1)', offset: .78 }, { transform: 'scale(0)' }], { duration: 1700, fill: 'both' });
    board.flash(board.cell(s, 'sink', `<div>${pieceSVG(m.v)}</div>`), [{ opacity: 1 }, { opacity: 1 }], 1400); anim(board.$fx.lastElementChild.firstChild, [tf(0, 0), { ...tf(0, -14, 9), offset: .18 }, { ...tf(0, 12, -10), offset: .4 }, { ...tf(0, 38, 9), offset: .62 }, tf(0, 125, -6, .8)], { duration: 1250, easing: 'ease-in', fill: 'both' });
  }
  if (kind === 'raio') {
    const [x, y] = board.xy(s), X = x * 12.5 + 6.25, Y = y * 12.5 + 7; let pts = `${X + 9},-12`; for (let i = 1; i < 6; i++) pts += ` ${(X + (i % 2 ? -1 : 1) * (2.5 + Math.random() * 4)).toFixed(1)},${(-12 + (Y + 12) * i / 6).toFixed(1)}`;
    board.flash(`<svg class="bolt" viewBox="0 0 100 100"><polyline points="${pts} ${X},${Y}"/></svg>`, [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: .35, offset: .3 }, { opacity: 1, offset: .42 }, { opacity: 0 }], 520, 250);
    board.flash('<div class="veil white"></div>', [{ opacity: 0 }, { opacity: .8, offset: .15 }, { opacity: 0 }], 600, 250); board.shake(0, 1, 260, 12);
    setTimeout(() => m.el.classList.add('burnt'), 320); anim(bod, [tf(0, 0), tf(3, 0, 3), tf(-3, 0, -3), { ...tf(0, 4, 0, 1, .9), opacity: 1 }, { ...tf(0, 10, 0, 1.05, .1), opacity: 0 }], { duration: 950, delay: 400, fill: 'both' });
    for (let i = 0; i < 14; i++) board.flash(board.cell(s, 'ash'), [{ transform: `translate(${(Math.random() - .5) * 60}%,0) scale(1)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(${(Math.random() - .5) * 190}%,${-90 - Math.random() * 170}%) scale(.3)`, opacity: 0 }], 1000 + Math.random() * 500, 650 + i * 40);
  }
  return ms;
}

// Exército vencedor salta em ondas; o vencido desaba a partir do rei
function armies(board, s, loser, glad, at) {
  const [x, y] = board.xy(s);
  for (const [q, m] of board.men) {
    if (q === s) continue; const [a, b] = board.xy(q), d = Math.hypot(a - x, b - y), bod = $('.bod', m.el), side = a < x ? -1 : 1;
    if (m.v * loser > 0) anim(bod, glad ? [tf(0, 0), tf(0, 6, -side * 12, .95)] : [tf(0, 0), { ...tf(0, 0, side * 14), offset: .3 }, { ...tf(0, 4, side * 94), offset: .8 }, tf(0, 4, side * 86)], { duration: glad ? 360 : 620, delay: at + d * (glad ? 50 : 150), easing: 'ease-in', fill: 'both' });
    else if (glad) anim(bod, [tf(0, 0), { ...tf(0, 5, 0, 1.14, .82), offset: .18 }, { ...tf(0, -46, side * 9, .96, 1.08), offset: .5 }, { ...tf(0, 3, 0, 1.14, .84), offset: .84 }, tf(0, 0)], { duration: 520, delay: at + (a + b) * 55, iterations: 5 });
    else anim(bod, [tf(0, 0), tf(0, -6, 0, 1.16)], { duration: 1600, delay: at + 200, easing: 'ease-out', fill: 'both' });
  }
}

function sky(cv, won, at) { // fogos na vitória, cinza caindo na derrota
  const g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, bits = []; cv.width = W * k; cv.height = H * k; g.scale(k, k); g.lineCap = 'round';
  const hues = ['#ffd633', '#ff6b6b', '#4dd2ff', '#8ee000', '#d79bff', '#ffffff'], t0 = performance.now(); let next = 0, last = t0;
  if (!won) for (let i = 0; i < 70; i++) bits.push({ x: Math.random() * W, y: Math.random() * H - H * .6, vx: 0, vy: 30 + Math.random() * 60, r: 1 + Math.random() * 2.6, c: i % 5 ? '#8d8083' : '#ff5a36', w: Math.random() * 6 });
  (function frame(t) {
    if (!cv.isConnected) return; const dt = Math.min(.034, (t - last) / 1000), now = t - t0 - at; last = t; g.clearRect(0, 0, W, H);
    while (won && next < ROCKETS.length && now >= ROCKETS[next][0]) {
      const [, x, y] = ROCKETS[next], c = hues[next % 6], c2 = hues[(next + 2) % 6], big = next % 3 === 0 ? 1.35 : 1; next++;
      for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, v = (i % 3 ? 190 + Math.random() * 130 : 110) * big; bits.push({ x: x * W, y: y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.4, c: i % 3 ? c : c2, life: 1 }); }
    }
    for (const b of bits) {
      if (won) { b.vx *= 1 - 1.5 * dt; b.vy = b.vy * (1 - 1.5 * dt) + 120 * dt; b.life -= dt * .72; if (b.life <= 0) continue; } else if (now > -500) { b.vx = Math.sin(t / 700 + b.w) * 16; if (b.y > H) b.y = -10; } else continue;
      b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = won ? Math.min(1, b.life * 1.6) : .75; g.strokeStyle = b.c; g.lineWidth = b.r; g.beginPath(); g.moveTo(b.x - b.vx * .05, b.y - b.vy * (won ? .05 : .02)); g.lineTo(b.x, b.y); g.stroke();
    }
    for (let i = bits.length; won && i--;) if (bits[i].life <= 0) bits.splice(i, 1);
    requestAnimationFrame(frame);
  })(t0);
}

// Xeque-mate. Resolve quando a cena acaba ou a pessoa toca para pular.
function mateScene(board, { won, king, loser, kind, sub, host, sound }) {
  const stage = $('.stage'), r = board.el.getBoundingClientRect(), [x, y] = board.xy(king), X = r.left + (x + .5) * r.width / 8, Y = r.top + (y + .5) * r.width / 8, pre = calm ? 0 : 450, word = won ? 'Xeque-mate!' : 'Xeque-mate';
  host.innerHTML = `<div class="cine ${won ? 'won' : 'lost'}" style="--x:${X}px;--y:${Y}px;--w:${Y > innerHeight * .42 ? 20 : 58}%"><div class="dim"></div><div class="glare"></div><canvas></canvas><div class="word"><h2 aria-label="${word}">${[...word].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}</h2><p>${sub}</p></div></div>`;
  const el = host.firstChild, slam = pre + (calm ? 0 : KILLS[kind][1]), end = calm ? 1400 : slam + (won ? 3300 : 3500), timers = [], later = (f, t) => timers.push(setTimeout(() => el.isConnected && f(), t));
  sound('hush', {}, 0); sound('king-' + kind, { pan: board.pan(king) }, pre); sound(won ? 'triumph' : 'doom', {}, slam);
  if (!calm) {
    stage.style.transformOrigin = `${X - stage.getBoundingClientRect().left}px ${Y - stage.getBoundingClientRect().top}px`;
    anim(stage, [{ transform: 'none' }, { transform: 'scale(1.16)', offset: .45 }, { transform: 'scale(1.16)', offset: .8 }, { transform: 'none' }], { duration: slam + 250, easing: 'ease-in-out' });
    sky($('canvas', el), won, slam);
  }
  later(() => killKing(board, king, kind), pre); armies(board, king, loser, won, slam);
  later(() => {
    el.classList.add('slam'); board.shake(0, 1, 0, won ? 9 : 14);
    if (!won) { stage.classList.add('mourn'); if (!calm) board.$fx.insertAdjacentHTML('beforeend', cracks(x, y)); }
  }, slam);
  return new Promise(ok => {
    const t0 = Date.now(), done = () => { timers.forEach(clearTimeout); removeEventListener('keydown', skip, true); if (!el.isConnected) return ok(); sound('hush-end', {}, 0); const a = anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }); setTimeout(() => { el.remove(); ok(); }, a ? 260 : 0); };
    const skip = e => { if (Date.now() - t0 < 700) return; if (e.key) { e.preventDefault(); e.stopPropagation(); } if (!board.men.get(king)?.el.matches('.fall') && !calm) board.men.get(king).el.style.visibility = 'hidden'; done(); };
    el.addEventListener('pointerup', skip); addEventListener('keydown', skip, true); timers.push(setTimeout(done, end));
  });
}
function cracks(x, y) { // rachaduras que partem da casa do rei
  const X = x * 12.5 + 6.25, Y = y * 12.5 + 6.25;
  return `<svg class="cracks" viewBox="0 0 100 100">${Array.from({ length: 8 }, (_, i) => { let a = i / 8 * 6.283 + Math.random() * .5, px = X, py = Y, p = `M${X} ${Y}`; for (let j = 0; j < 7; j++) { a += (Math.random() - .5) * .95; const l = 6 + Math.random() * 8; px += Math.cos(a) * l; py += Math.sin(a) * l; p += `L${px.toFixed(1)} ${py.toFixed(1)}`; if (j === 3) p += `l${(Math.cos(a + .8) * 9).toFixed(1)} ${(Math.sin(a + .8) * 9).toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}`; } return `<path pathLength="1" d="${p}"/>`; }).join('')}</svg>`;
}
