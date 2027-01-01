// node tools/merge.js arquivos.json… > js/puzzles.js — junta, tira repetidas e equilibra os temas
const E = require('../js/engine.js')(), seen = new Set(), cap = { m1: 40, m2: 50, garfo: 50, solta: 30, combo: 60 }, n = {};
const all = process.argv.slice(2).flatMap(f => JSON.parse(require('fs').readFileSync(f, 'utf8') || '[]'));
const ok = all.filter(([fen, k, u]) => { const id = fen.split(' ')[0]; if (seen.has(id) || (n[k] = n[k] || 0) >= cap[k]) return false; seen.add(id); n[k]++; return E.find(E.parse(fen), u); });
console.log('// Gerado por tools/mine.js: posições de partidas do motor, com solução única conferida.\n// [posição, tema, solução]\nconst PUZZLES = [\n' + ok.map(x => JSON.stringify(x)).join(',\n') + '];\nif (typeof module !== \'undefined\') module.exports = PUZZLES;');
console.error(n);
