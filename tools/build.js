// node tools/build.js — refaz sw.js (lista e versão do cache) e dist/xadrez-animado.html (jogo inteiro em um arquivo).
// Rode depois de qualquer mudança; `node tests/run.js pacote` acusa se esquecer.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f));
function build() {
  const html = read('index.html').toString(), js = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), files = ['index.html', 'css/style.css', ...js, 'vendor/stockfish/stockfish.js', 'vendor/stockfish/stockfish.wasm', 'vendor/stockfish/Copying.txt', 'fonts/nunito.woff2', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
  const h = crypto.createHash('sha256'); for (const f of files) h.update(f).update(read(f)); const id = h.digest('hex').slice(0, 12);
  const sw = `// Gerado por tools/build.js. Guarda o jogo inteiro no aparelho; a versão nova só entra quando a pessoa aceita.
const CACHE = 'xadrez-animado-${id}', FILES = ${JSON.stringify(files)};
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('xadrez-animado-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => e.data === 'troca' && skipWaiting());
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  if (u.pathname === new URL('entrar', registration.scope).pathname) return e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then(c => c.match('index.html')))); // tela de senha: sempre do servidor
  const home = e.request.mode === 'navigate'; e.respondWith(caches.open(CACHE).then(c => c.match(home ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
`;
  const css = read('css/style.css').toString().replace('../fonts/nunito.woff2', () => 'data:font/woff2;base64,' + read('fonts/nunito.woff2').toString('base64'));
  const one = html.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n/g, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).toString().replace(/<\/script/gi, '<\\/script')}</script>`);
  const sf = `<script type="text/plain" id="sf-js">${read('vendor/stockfish/stockfish.js').toString().replace(/<\/script/gi, '<\\/script')}</script>\n<script type="text/plain" id="sf-wasm">${read('vendor/stockfish/stockfish.wasm').toString('base64')}</script>\n`, at = one.indexOf('<script>');
  return { 'sw.js': sw, 'dist/xadrez-animado.html': one.slice(0, at) + sf + one.slice(at) };
}
module.exports = build;
if (require.main === module) { fs.mkdirSync(path.join(root, 'dist'), { recursive: true }); for (const [f, t] of Object.entries(build())) { fs.writeFileSync(path.join(root, f), t); console.log(f, (t.length / 1024).toFixed(0) + ' KB'); } }
