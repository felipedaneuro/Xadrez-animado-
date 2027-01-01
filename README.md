# Xadrez animado

Jogo de xadrez em português, com trilha de lições, adversários animados e revisão de partida.

Abra `index.html` no navegador. Não há build nem dependências (a fonte Nunito vem do Google Fonts).

- `js/engine.js`: regras completas e busca (roda num Web Worker)
- `js/data.js`: adversários e exercícios da trilha
- `js/art.js`: peças, personagens e ícones em SVG
- `js/board.js`: tabuleiro, animações, toque, arraste e teclado
- `js/app.js`: telas, partida, lições, revisão e progresso (localStorage)

Testes, que podem rodar em paralelo:

    node tests/run.js regras
    node tests/run.js trilha
    node tests/run.js niveis

Peças e personagens são desenhos originais. Projeto sem vínculo com o Duolingo.
