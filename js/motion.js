// Movimento das peças. Cada tipo tem peso e gesto próprios; tudo usa só transform e opacity.
// A casca (.man) viaja pelo tabuleiro; o corpo (.bod) salta, inclina e amassa; a sombra (.shd) fica no chão.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim = (el, frames, o) => calm || !el ? null : el.animate(frames, { fill: 'backwards', easing: 'linear', ...o });
const tf = (x, y, r = 0, sx = 1, sy = sx) => ({ transform: `translate(${x}%,${y}%) rotate(${r}deg) scale(${sx},${sy})` });

// base + porCasa*distância = duração em ms; hit = fração do trajeto em que há contato
const GAIT = [null,
  { base: 150, per: 45, ease: 'cubic-bezier(.35,0,.25,1)', hit: .8 },
  { base: 350, per: 0, ease: 'cubic-bezier(.45,.05,.45,.95)', hit: .9 },
  { base: 175, per: 34, ease: 'cubic-bezier(.3,0,.1,1)', hit: .74 },
  { base: 210, per: 40, ease: 'cubic-bezier(.6,0,.15,1)', hit: .8 },
  { base: 185, per: 30, ease: 'cubic-bezier(.25,0,.1,1)', hit: .7 },
  { base: 310, per: 20, ease: 'cubic-bezier(.45,0,.4,1)', hit: .85 }];

function body(type, el, shd, dur, dx) {
  const s = Math.sign(dx) || 1, K = {
    1: [tf(0, 0), { ...tf(0, -12, 0, .94, 1.1), offset: .35 }, { ...tf(0, 0, 0, 1.12, .84), offset: .84 }, tf(0, 0)],
    2: [tf(0, 0), { ...tf(0, 4, 0, 1.12, .86), offset: .12 }, { ...tf(0, -62, s * 9, 1.24), offset: .5 }, { ...tf(0, -8, s * -5, 1.05), offset: .8 }, { ...tf(0, 2, 0, 1.18, .78), offset: .9 }, tf(0, 0)],
    3: [tf(0, 0), { ...tf(0, -6, s * 13), offset: .3 }, { ...tf(0, -3, s * -6), offset: .78 }, tf(0, 0)],
    4: [tf(0, 0), { ...tf(0, 0, s * -6, .97, 1.03), offset: .25 }, { ...tf(0, 0, s * 9, 1.05, .95), offset: .82 }, { ...tf(0, 0, s * -3), offset: .92 }, tf(0, 0)],
    5: [tf(0, 0), { ...tf(0, -16, s * 7, 1.14), offset: .35 }, { ...tf(0, -5, s * -3, 1.05), offset: .8 }, tf(0, 0)],
    6: [tf(0, 0), { ...tf(0, -5, -7), offset: .25 }, { ...tf(0, 0, 0), offset: .5 }, { ...tf(0, -5, 7), offset: .75 }, tf(0, 0)] }[type];
  anim(el, K, { duration: dur * 1.12 });
  const up = { 2: .5, 5: .78, 1: .88 }[type];
  if (up) anim(shd, [{ transform: 'none', opacity: 1 }, { transform: `translate(${type === 2 ? 10 : 4}%,${type === 2 ? 8 : 3}%) scale(${up})`, opacity: .5, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: dur });
}

// Peça capturada é arremessada na direção do golpe
function knocked(el, dx, dy, delay) {
  const d = Math.hypot(dx, dy) || 1, x = dx / d, y = dy / d, spin = (x >= 0 ? 1 : -1) * 260;
  const a = anim(el.querySelector('.bod'), [tf(0, 0), { ...tf(x * 55, y * 40 - 45, spin * .45, .95), offset: .45 }, { ...tf(x * 105, y * 85 - 10, spin, .45), opacity: 0 }], { duration: 430, delay, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'both' });
  anim(el.querySelector('.shd'), [{ opacity: 1 }, { opacity: 0 }], { duration: 180, delay, fill: 'both' });
  setTimeout(() => el.remove(), a ? delay + 430 : 0);
}
