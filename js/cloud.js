// Troca com o servidor do jogo, quando a página vem dele. Sem rede ou sem servidor, nada muda na partida.
const Cloud = (() => {
  let off = !/^https?:$/.test(location.protocol) || window.top !== window, running = false, locked = false;
  async function sync(share) {
    if (off || running || !navigator.onLine) return 0; running = true; let got = 0;
    try {
      for (let i = 0; i < 5; i++) { const r = await fetch('api/base?desde=' + Memory.mark()); locked = r.status === 401; if (locked) break; if (!r.ok || !/json/.test(r.headers.get('content-type'))) { off = true; break; } const d = await r.json(); got += Memory.merge(d.linhas, d.ate, d.de); if (d.ate >= d.total) break; }
      if (share && !off && !locked) { const l = Memory.unsent(); if (l.length) { const r = await fetch('api/aprendizado', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'XADREZM1\n' + l.map(x => x[1]).join('\n') }); if (r.ok) Memory.sent(l.map(x => x[0])); } }
    } catch {} running = false; return got;
  }
  return { sync, get off() { return off; }, get locked() { return locked; } }; // locked: o acesso venceu ou a senha mudou
})();
