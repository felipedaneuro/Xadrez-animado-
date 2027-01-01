// Gera js/book.js a partir de github.com/lichess-org/chess-openings (CC0).
// 1) node tools/book.js nota <pasta com a..e.tsv> <parte> <partes> <ms> > notas-N.json   (roda em paralelo)
// 2) node tools/book.js monta <pasta com a..e.tsv> notas-*.json > js/book.js
const fs = require('fs'), path = require('path'), E = require('../js/engine.js')(), { OPENINGS } = require('../js/data.js');
const [, , mode, dir, ...rest] = process.argv, key = p => E.fen(p).split(' ').slice(0, 3).join(' ');
function san(p, t) { // notação inglesa → lance
  t = t.replace(/[+#?!]/g, ''); const L = E.legal(p);
  if (/^O-O/.test(t)) return L.find(m => m.fl > 2 && (m.t & 7) === (t === 'O-O' ? 6 : 2));
  const [, k, f, r, to, pr] = /^([NBRQK]?)([a-h]?)([1-8]?)x?([a-h][1-8])(?:=([NBRQ]))?$/.exec(t), v = ' NBRQK'.indexOf(k || ' ') + 1;
  const c = L.filter(m => Math.abs(m.p) === v && E.name(m.t) === to && (!f || E.name(m.f)[0] === f) && (!r || E.name(m.f)[1] === r) && (!pr || Math.abs(m.pr) === ' PNBRQ'.indexOf(pr)));
  if (c.length !== 1) throw Error(`${t}: ${c.length} lances em ${E.fen(p)}`); return c[0];
}
// Nomes em português: termos traduzidos e tipo na frente ("Scotch Game" → "Partida Escocesa")
const WORD = { Sicilian: 'Siciliana', French: 'Francesa', Italian: 'Italiana', Scotch: 'Escocesa', English: 'Inglesa', Dutch: 'Holandesa', Slav: 'Eslava', 'Semi-Slav': 'Semieslava', Scandinavian: 'Escandinava', Vienna: 'Vienense', 'Ruy Lopez': 'Abertura Espanhola', Russian: 'Russa', Hungarian: 'Húngara', Polish: 'Polonesa', Indian: 'Índia', "King's Indian": 'Índia do Rei', "Queen's Indian": 'Índia da Dama', 'Nimzo-Indian': 'Nimzoíndia', 'Bogo-Indian': 'Bogoíndia', 'Old Indian': 'Índia Antiga', "King's": 'do Rei', "Queen's": 'da Dama', "Bishop's": 'do Bispo', "King's Knight": 'do Cavalo do Rei', "King's Pawn": 'do Peão do Rei', "Queen's Pawn": 'do Peão da Dama', 'Three Knights': 'dos Três Cavalos', 'Four Knights': 'dos Quatro Cavalos', 'Two Knights': 'dos Dois Cavalos', Modern: 'Moderna', Classical: 'Clássica', Advance: 'do Avanço', Exchange: 'das Trocas', Accelerated: 'Acelerada', Closed: 'Fechada', Open: 'Aberta', Symmetrical: 'Simétrica', Dragon: 'Dragão', Berlin: 'Berlinense', London: 'Londres', Catalan: 'Catalã', Budapest: 'Budapeste', Orthodox: 'Ortodoxa', Main: 'Principal', Normal: 'Normal', Old: 'Antiga', Center: 'do Centro', Elephant: 'Elefante', Hedgehog: 'Ouriço', Stonewall: 'Stonewall', Fianchetto: 'do Fianqueto', Danish: 'Dinamarquês', Portuguese: 'Portuguesa', Spanish: 'Espanhola', Swedish: 'Sueca', Norwegian: 'Norueguesa', Austrian: 'Austríaca', American: 'Americana', Brazilian: 'Brasileira', Hippopotamus: 'Hipopótamo', Knight: 'do Cavalo', Wing: 'da Ala', 'Poisoned Pawn': 'do Peão Envenenado', Retreat: 'do Recuo', Yugoslav: 'Iugoslava', Czech: 'Tcheca', 'Accelerated Dragon': 'do Dragão Acelerado', Reversed: 'Invertida', Latvian: 'Letão', Pawn: 'do Peão', Bishop: 'do Bispo', Castling: 'do Roque', "King's English": 'Inglesa do Rei', "King's Bishop": 'do Bispo do Rei', 'Anglo-Indian': 'Anglo-Índia', 'Anglo-Scandinavian': 'Anglo-Escandinava', 'Closed Sicilian': 'Siciliana Fechada', 'Fried Liver': 'Fígado Frito' };
const KIND = { Defense: 'Defesa', Opening: 'Abertura', Variation: 'Variante', Gambit: 'Gambito', Attack: 'Ataque', System: 'Sistema', Game: 'Partida', Countergambit: 'Contragambito', Counterattack: 'Contra-ataque', Line: 'Linha', Formation: 'Formação', Setup: 'Esquema', Trap: 'Armadilha', Declined: '', Accepted: '' }, MALE = /^(Gambito|Ataque|Sistema|Contra|Esquema)/;
const male = w => w.replace(/^Dinamarquês$/, 'Dinamarquês').replace(/^(Siciliana|Francesa|Italiana|Escocesa|Inglesa|Holandesa|Eslava|Escandinava|Vienense|Russa|Húngara|Polonesa|Moderna|Clássica|Acelerada|Fechada|Aberta|Simétrica|Catalã|Ortodoxa|Antiga|Portuguesa|Espanhola|Sueca|Norueguesa|Austríaca|Americana|Brasileira|Iugoslava|Tcheca|Invertida)$/, x => ({ Catalã: 'Catalão' })[x] || x.replace(/([nlgc])esa$/, '$1ês').replace(/a$/, 'o'));
const WHOLE = { "Queen's Gambit Declined": 'Gambito da Dama Recusado', "Queen's Gambit Accepted": 'Gambito da Dama Aceito', "King's Gambit Accepted": 'Gambito do Rei Aceito', "King's Gambit Declined": 'Gambito do Rei Recusado', 'Ruy Lopez': 'Abertura Espanhola', 'Petrov\'s Defense': 'Defesa Petrov', 'Russian Game': 'Defesa Petrov', 'Fried Liver Attack': 'Ataque Fígado Frito', 'London System': 'Sistema Londres', 'Italian Game': 'Abertura Italiana', "King's Pawn Game": 'Abertura do Peão do Rei', "Queen's Pawn Game": 'Abertura do Peão da Dama', 'Danish Gambit': 'Gambito Dinamarquês', "Main Line": 'Linha Principal', 'Réti Opening': 'Abertura Réti', 'Grünfeld Defense': 'Defesa Grünfeld', 'Dutch Defense': 'Defesa Holandesa' };
function part(s) {
  s = s.trim().replace(/^with /, 'com ').replace(/^without /, 'sem ').replace(/\b([NRQK])(x?[a-h][1-8])\b/g, (_, k, r) => ({ N: 'C', R: 'T', Q: 'D', K: 'R' })[k] + r); if (WHOLE[s]) return WHOLE[s]; if (WORD[s]) return WORD[s];
  let end = ''; const d = / (Accepted|Declined|Deferred)$/.exec(s); if (d) { s = s.slice(0, d.index); end = { Accepted: ' Aceito', Declined: ' Recusado', Deferred: ' Adiado' }[d[1]]; if (WHOLE[s]) return WHOLE[s] + (MALE.test(WHOLE[s]) ? end : end.replace(/o$/, 'a')); }
  const k = Object.keys(KIND).find(k => KIND[k] && s.endsWith(' ' + k)); if (!k) return s + end;
  const head = s.slice(0, -k.length - 1), t = KIND[k], w = WORD[head] || head; return `${t} ${MALE.test(t) ? male(w) : w}${MALE.test(t) ? end : end.replace(/o$/, 'a')}`;
}
const pt = n => { const [a, b] = n.split(': '), v = b && b.split(', ').map(part); return part(a) + (v ? ': ' + v.join(', ') : ''); };

const lines = [], seen = new Map(); // posição → lances do livro
const add = (p, m) => { const k = key(p); if (!seen.has(k)) seen.set(k, { fen: E.fen(p), to: new Set() }); if (m) seen.get(k).to.add(E.uci(m)); };
for (const f of 'abcde') for (const row of fs.readFileSync(path.join(dir, f + '.tsv'), 'utf8').trim().split('\n').slice(1)) {
  const [, name, pgn] = row.split('\t'), p = E.parse(), out = [];
  for (const t of pgn.trim().split(/\s+/)) { if (/^\d+\./.test(t)) continue; const m = san(p, t); add(p, m); out.push(E.uci(m)); E.make(p, m); } add(p); lines.push([pt(name), out]);
}
for (const [n, l] of OPENINGS) { const p = E.parse(), out = typeof l === 'string' ? l.split(' ') : l; for (const u of out) { const m = E.find(p, u); add(p, m); E.make(p, m); } add(p); lines.push([n, out, 1]); }
if (mode === 'nota') {
  const [i, n, ms] = rest.map(Number), all = [...seen], o = {};
  (async () => { const sf = require('./uci.js')(); for (let j = i; j < all.length; j += n) { const [k, v] = all[j], p = E.parse(v.fen); o[k] = E.outcome(p) ? 0 : (await sf.ask(v.fen, ms)).score; } sf.quit(); console.log(JSON.stringify(o)); })();
} else if (mode === 'monta') {
  const ev = Object.assign({}, ...rest.map(f => JSON.parse(fs.readFileSync(f)))), count = [0, 0, 0];
  const by = new Map(); for (const [n, l, own] of lines) { const s = l.join(' '); if (!by.has(s) || own) by.set(s, n); }
  const keys = [...by.keys()].sort(); let prev = [], t = '', names = [], id = new Map(), marks = new Map();
  for (const s of keys) {
    const l = s.split(' '); let c = 0; while (c < l.length && c < prev.length && l[c] === prev[c]) c++;
    const p = E.replay(E.START, l.slice(0, c)); let u = '';
    for (const x of l.slice(c)) { const a = ev[key(p)]; E.make(p, E.find(p, x)); const loss = a + ev[key(p)], q = loss >= 140 ? 2 : loss >= 70 ? 1 : 0; if (!Number.isFinite(loss)) throw Error('sem nota ' + s); count[q]++; u += x + ['', '?', '#'][q]; }
    const n = by.get(s); if (!id.has(n)) { id.set(n, names.length); names.push(n); } t += `${c}${u},${id.get(n).toString(36)};`; prev = l;
  }
  process.stdout.write(`// Livro de aberturas. Gerado por tools/book.js; não edite à mão.\n// Linhas: github.com/lichess-org/chess-openings (CC0). Cada registro: lances herdados da linha anterior, lances novos, nome.\n// "?" = lance duvidoso e "#" = lance ruim, segundo o Stockfish 19 leve.\nconst BOOK_NAMES = ${JSON.stringify(names.join('|'))};\nconst BOOK_LINES = ${JSON.stringify(t)};\nif (typeof module !== 'undefined') module.exports = { BOOK_NAMES, BOOK_LINES };\n`);
  console.error(keys.length, 'linhas', seen.size, 'posições', names.length, 'nomes; lances bons/duvidosos/ruins', count);
} else if (mode === 'nomes') console.log([...new Set(lines.map(l => l[0]))].filter((_, i) => i % 37 === 0).join('\n'), '\n', seen.size, 'posições');
