// Acesso por senha. A senha vem só da variável SENHA_ACESSO; sem ela (ou curta demais) o jogo inteiro fica bloqueado.
// O navegador recebe um cookie assinado, nunca a senha. Trocar a senha ou apagar /data/chave.txt derruba todos os acessos.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const MIN = 12, DAY = 864e5, DAYS = 180, RENEW = 7, NAME = '__Host-xadrez', WINDOW = 15 * 6e4, PER_IP = 8, TOTAL = 60;
module.exports = function auth(dir, send) {
  const pass = clean(process.env.SENHA_ACESSO || ''), ready = [...pass].length >= MIN; delete process.env.SENHA_ACESSO; // o processo do Stockfish não a herda
  if (!ready) console.error(`SENHA_ACESSO ${pass ? `tem menos de ${MIN} caracteres` : 'não foi definida'}: o jogo fica bloqueado até ela ser cadastrada.`);
  const mac = (k, t) => crypto.createHmac('sha256', k).update(t).digest(), seed = key(path.join(dir, 'chave.txt')), secret = mac(seed, 'sessao:' + pass), same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);
  const sign = t => mac(secret, t).toString('base64url'), issue = () => { const t = `${Date.now().toString(36)}.${crypto.randomBytes(12).toString('base64url')}`; return `${NAME}=${t}.${sign(t)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`; };
  // Idade do acesso em ms, ou -1 se não houver acesso válido
  function age(req) {
    if (!ready) return -1; const c = (req.headers.cookie || '').split(/; */).find(x => x.startsWith(NAME + '=')), m = c && /^([0-9a-z]{6,12})\.([\w-]{16})\.([\w-]{43})$/.exec(c.slice(NAME.length + 1)); if (!m) return -1;
    if (!same(Buffer.from(m[3]), Buffer.from(sign(`${m[1]}.${m[2]}`)))) return -1; const a = Date.now() - parseInt(m[1], 36); return a >= 0 && a < DAYS * DAY ? a : -1;
  }
  const fails = new Map(); let total = 0; setInterval(() => { fails.clear(); total = 0; }, WINDOW).unref(); // só em memória
  function login(req, res, form) {
    if (!ready) return page(res, 503); const site = req.headers['sec-fetch-site']; if (site && site !== 'same-origin') return send(res, 403, 'origem recusada');
    const who = req.headers['cf-connecting-ip'] || req.socket.remoteAddress, n = fails.get(who) || 0; if (n >= PER_IP || total >= TOTAL) return page(res, 429);
    const typed = clean(new URLSearchParams(form).get('senha') || ''); if (!same(mac(seed, typed), mac(seed, pass))) { fails.set(who, n + 1); total++; return page(res, 401, 'Senha incorreta. Tente de novo.'); }
    fails.delete(who); send(res, 303, '', { Location: '/entrar?ok=1', 'Set-Cookie': issue() });
  }
  function page(res, code, note = '', head = {}) {
    const open = code !== 503, text = { 429: 'Muitas tentativas. Espere 15 minutos e tente de novo.', 503: 'O acesso ainda não foi configurado neste servidor.' }[code] || note;
    send(res, code, HTML(open, text), { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'", ...(code === 429 && { 'Retry-After': '900' }), ...head });
  }
  return { age, login, page, get ready() { return ready; }, renew: a => a > RENEW * DAY ? { 'Set-Cookie': issue() } : {} };
};
function clean(s) { return s.normalize('NFC').trim(); } // teclado de celular costuma deixar espaço no fim
function key(file) {
  if (fs.existsSync(file)) { const k = Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'base64url'); if (k.length === 32) return k; }
  const k = crypto.randomBytes(32); fs.writeFileSync(file + '.tmp', k.toString('base64url'), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); return k;
}
const HTML = (open, text) => `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Entrar no Xadrez animado</title><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="icon" href="/icons/192.png">
<style>@font-face{font-family:Nunito;src:url(/fonts/nunito.woff2) format('woff2');font-weight:200 1000;font-display:swap}
:root{color-scheme:light dark}*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-content:center;justify-items:center;padding:24px;background:light-dark(#fff,#151b20);color:light-dark(#26343d,#f1f7fb);font:600 17px/1.5 Nunito,system-ui,sans-serif}
main{width:min(340px,calc(100vw - 48px))}img{display:block;width:88px;height:88px;border-radius:20px;margin:0 auto 18px}h1{font-size:28px;line-height:1.2;font-weight:900;margin:0 0 22px;text-align:center}label{display:block;font-weight:800;margin-bottom:6px}
input[type=password]{width:100%;height:52px;padding:0 14px;border:2px solid light-dark(#7d919e,#7590a1);border-radius:15px;background:transparent;color:inherit;font:inherit}button{width:100%;min-height:50px;margin-top:16px;border:0;border-radius:15px;background:#58cc02;box-shadow:0 4px 0 #439b02;color:#0d1a22;font:900 17px Nunito,system-ui,sans-serif;cursor:pointer}button:active{transform:translateY(4px);box-shadow:none}
:focus-visible{outline:3px solid light-dark(#004f8f,#ffd633);outline-offset:2px}p{margin:12px 0 0;text-align:center}.bad{color:light-dark(#b00020,#ff8f8f)}</style></head>
<body><main><img src="/icons/192.png" alt=""><h1>Xadrez animado</h1>${open ? `<form method="post" action="/entrar"><input type="text" name="usuario" value="xadrez" autocomplete="username" hidden><label for="s">Senha</label><input id="s" type="password" name="senha" autocomplete="current-password" required autofocus${text ? ' aria-describedby="e"' : ''}><button>Entrar</button></form>` : ''}${text ? `<p id="e" role="alert" class="bad">${text}</p>` : ''}</main></body></html>`;
