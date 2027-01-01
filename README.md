# Xadrez animado

Jogo de xadrez em português para aprender jogando: partidas contra cinco adversários, aviso antes de punir um erro, revisão, táticas e finais. Temas claro e escuro, trilha e efeitos sonoros próprios.

Abra `index.html` no navegador. Não há dependências e nada é buscado na internet: fonte, livro e motor vêm no pacote.

- `js/engine.js`: regras, busca e tabela exata de rei e peão contra rei (roda em Web Workers)
- Erros dos adversários (`human` em `js/engine.js`): Téo não vê peça solta, Zuca esquece o próprio rei, Dona Rita não vê garfo nem sacrifício. Nada é sorteado entre lances ruins; eles escolhem o melhor do que enxergaram
- `js/data.js`: adversários, aberturas, finais e temas
- `js/book.js`, `js/library.js`: livro com 3.873 linhas de abertura (lichess-org/chess-openings, CC0), avaliadas pelo Stockfish
- `js/learned.js`, `js/memory.js`: posições estudadas a fundo; a memória cresce com as partidas de cada aparelho
- `js/offline.js`, `js/cloud.js`: instalação, atualização, transporte do progresso e troca com o servidor
- `js/puzzles.js`: táticas geradas por `tools/mine.js` e reunidas por `tools/merge.js`
- `js/master.js`, `vendor/stockfish/`: Stockfish 19 leve, usado na análise, nas dicas, no estudo e no Mestre Jabuti; sem ele, responde `js/engine.js`
- `js/art.js`: peças, personagens e ícones em SVG
- `js/motion.js`: gesto de cada peça (Web Animations API)
- `js/sound.js`: trilha e efeitos sintetizados em Web Audio
- `js/drama.js`: capturas por valor da peça, cinco quedas do rei e cenas de xeque-mate
- `js/board.js`: tabuleiro, toque, arraste e teclado
- `js/app.js`: telas, partida, treino, revisão e progresso (localStorage)

Testes: `node tests/run.js`, ou uma parte por vez em paralelo: `regras`, `livro`, `cores`, `taticas0`, `taticas1`, `taticas2`, `finais`, `niveis`, `humanos`, `biblioteca`, `memoria`, `progresso`, `pacote`, `stockfish`, `senha`. `tools/check.js` confere as táticas no Stockfish.

Peças, personagens, música e sons são originais. Projeto sem vínculo com o Duolingo.

Para ouvir e ver cada efeito sem jogar: ajustes (na tela inicial) → Testar sons e cenas.

## Publicar uma versão

1. Mude o que quiser e suba o número em `js/version.js`.
2. Rode `node tools/build.js`, que refaz `sw.js` e `dist/xadrez-animado.html` (o jogo inteiro em um arquivo).
3. Rode os testes e faça o push. Quem instalou vê "Versão nova pronta" na tela inicial.

## Servidor

`Dockerfile` e `server/server.js` entregam o jogo instalável e recebem posições de quem ativou o envio. Node puro, sem banco externo.

- **Senha:** cadastre `SENHA_ACESSO` (12 caracteres ou mais) no painel da hospedagem, nunca no repositório. Sem ela, ou se for curta, o jogo fica bloqueado e só `/api/saude` responde. No Coolify, deixe a variável disponível só em execução (não no build) e marcada como literal
- O acesso dura 180 dias por navegador e se renova com o uso. Trocar a senha derruba todos. Quem já instalou continua jogando sem internet, mas precisa entrar de novo para atualizar e sincronizar
- Abertos sem senha: saúde, tela de entrada (`/` sem acesso responde 200 com ela; o resto, 401), manifesto, ícones e fonte. O cookie exige `https`; por `http` só funciona em `localhost`
- `/data/chave.txt` assina os acessos: não publique
- Porta 3000; volume persistente em `/data`; saúde em `/api/saude`
- `THINK_MS` e `REST_MS` (padrão 4000 cada): tempo de estudo por posição e descanso entre elas
- O servidor ignora o lance recebido e calcula o seu, então um envio malicioso não altera as respostas

Para trazer o que o servidor aprendeu ao repositório: entre no jogo, salve `/api/base.txt` pelo navegador e rode `node tools/learn.js junta base.txt`.

## Licenças de terceiros

Stockfish.js 19.0.2 (GPL v3): texto em `vendor/stockfish/Copying.txt` e origem do código em `vendor/stockfish/LEIA-ME.md`. Quem redistribuir o jogo com ele precisa cumprir a GPL v3.
Nunito: SIL OFL 1.1 (`fonts/LICENSE-Nunito.txt`). Nomes de aberturas: lichess-org/chess-openings, CC0.
