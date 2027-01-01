# Xadrez animado

Jogo de xadrez em português para aprender jogando: partidas contra quatro adversários, aviso antes de punir um erro, revisão, táticas e finais. Temas claro e escuro, trilha e efeitos sonoros próprios.

Abra `index.html` no navegador. Não há build nem dependências (a fonte Nunito vem do Google Fonts).

- `js/engine.js`: regras, busca e tabela exata de rei e peão contra rei (roda em Web Workers)
- `js/data.js`: adversários, aberturas, finais e temas
- `js/puzzles.js`: táticas geradas por `tools/mine.js` e reunidas por `tools/merge.js`
- `js/art.js`: peças, personagens e ícones em SVG
- `js/motion.js`: gesto de cada peça (Web Animations API)
- `js/sound.js`: trilha e efeitos sintetizados em Web Audio
- `js/drama.js`: capturas por valor da peça, cinco quedas do rei e cenas de xeque-mate
- `js/board.js`: tabuleiro, toque, arraste e teclado
- `js/app.js`: telas, partida, treino, revisão e progresso (localStorage)

Testes: `node tests/run.js`, ou uma parte por vez em paralelo: `regras`, `livro`, `cores`, `taticas0`, `taticas1`, `taticas2`, `finais`, `niveis`.

Peças, personagens, música e sons são originais. Projeto sem vínculo com o Duolingo.

Para ouvir e ver cada efeito sem jogar: ajustes (na tela inicial) → Testar sons e cenas.
