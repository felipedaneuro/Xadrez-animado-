// Gerado por tools/build.js. Guarda o jogo inteiro no aparelho; a versão nova só entra quando a pessoa aceita.
const CACHE = 'xadrez-animado-1049c7d653ef', FILES = ["index.html","css/style.css","js/version.js","js/engine.js","js/data.js","js/puzzles.js","js/book.js","js/library.js","js/learned.js","js/memory.js","js/offline.js","js/cloud.js","js/art.js","js/motion.js","js/sound.js","js/board.js","js/master.js","js/drama.js","js/app.js","vendor/stockfish/stockfish.js","vendor/stockfish/stockfish.wasm","vendor/stockfish/Copying.txt","fonts/nunito.woff2","manifest.webmanifest","icons/180.png","icons/192.png","icons/512.png"];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('xadrez-animado-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => e.data === 'troca' && skipWaiting());
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  if (u.pathname === new URL('entrar', registration.scope).pathname) return e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then(c => c.match('index.html')))); // tela de senha: sempre do servidor
  const home = e.request.mode === 'navigate'; e.respondWith(caches.open(CACHE).then(c => c.match(home ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
