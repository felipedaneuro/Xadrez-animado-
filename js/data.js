// Conteúdo: adversários e trilha. Cada exercício é conferido em tests/run.js.
const RIVALS = [
  { id: 'teo', name: 'Téo', elo: 400, art: 'o', bio: 'Distraído. Larga peça no caminho.', color: '#58cc70',
    say: { hi: ['Opa, chegou visita!', 'Senta aí, tem tangerina.'], take: ['Opa, essa era sua?', 'Nham. Obrigado.'], lost: ['Ih, nem vi.', 'Era de estimação!'], check: ['Xeque! Acho.', 'Xeque, com todo respeito.'], checked: ['Calma, calma…', 'Eita, meu rei!'], idle: ['Hmm, que preguiça.', 'Vou por aqui.', 'Tá gostoso o jogo.'], win: ['Ganhei? Ganhei!'], lose: ['Boa! Aceita uma tangerina?'], draw: ['Empate combina comigo.'] } },
  { id: 'zuca', name: 'Zuca', elo: 800, art: 'a', bio: 'Fala muito e ataca cedo.', color: '#ff9f2e',
    say: { hi: ['Chegou quem faltava!', 'Vou narrar essa partida.'], take: ['Peguei no bico!', 'Essa vai pra coleção.'], lost: ['Que falta de modos!', 'Isso tava no roteiro. Juro.'], check: ['Xeque, xeque, xeque!', 'Olha o rei aí!'], checked: ['Ei! Sem gritar com meu rei.', 'Ousadia, hein?'], idle: ['Anota essa jogada.', 'Tô vendo tudo daqui de cima.', 'Agora complicou, né?'], win: ['Voei alto hoje!'], lose: ['Perdi as penas, não a pose.'], draw: ['Ninguém levou. Que drama!'] } },
  { id: 'rita', name: 'Dona Rita', elo: 1200, art: 'a', bio: 'Paciente. Espera você errar.', color: '#c77dff',
    say: { hi: ['Entre. Eu já esperava.', 'Jogue sem pressa. Eu não tenho.'], take: ['Estava sem defesa, querido peão.', 'Agradeço a gentileza.'], lost: ['Boa caça.', 'Notei. Vou lembrar disso.'], check: ['Xeque. Respire.', 'Seu rei está ao meu alcance.'], checked: ['Você tem garras.', 'Interessante.'], idle: ['Silêncio também é jogada.', 'Olhe o tabuleiro todo.', 'Estou rondando.'], win: ['A paciência come cru e quente.'], lose: ['Caçada limpa. Parabéns.'], draw: ['Respeito mútuo, então.'] } },
  { id: 'barao', name: 'Barão', elo: 1600, art: 'o', bio: 'Pune qualquer peça solta.', color: '#2ec4b6',
    say: { hi: ['Ah, um desafiante.', 'Limpe os sapatos antes de perder.'], take: ['Mordida precisa.', 'Delicioso. O próximo?'], lost: ['Um sacrifício calculado. Talvez.', 'Que petulância!'], check: ['Xeque, meu caro.', 'O rei, por gentileza.'], checked: ['Meu monóculo caiu!', 'Atrevimento notável.'], idle: ['Previsível.', 'Já vi esse filme.', 'Prossiga, estou ouvindo.'], win: ['Como previsto às nove e quinze.'], lose: ['Impossível! Revanche ao amanhecer.'], draw: ['Um empate. Que deselegante.'] } }];

// star: recolher estrelas; mate: n lances; best: lance único; why: explicação após responder
const star = (piece, at, stars, walls = []) => ({ t: 'star', piece, at, stars, walls });
const mate = (fen, n, tip) => ({ t: 'mate', fen, n, tip });
const best = (ask, fen, sol, why, tip) => ({ t: 'best', ask, fen, sol, why, tip });

const UNITS = [
  { title: 'Como as peças andam', color: '#00c48c', deep: '#00916a', host: 0, nodes: [
    { k: 'lesson', icon: 'rook', title: 'A torre', ex: [star('R', 'a1', ['a6', 'f6']), star('R', 'd4', ['d8', 'h8', 'h2']), star('R', 'a1', ['c1', 'c7', 'g7'], ['a4', 'e1', 'c8'])] },
    { k: 'lesson', icon: 'bishop', title: 'O bispo', ex: [star('B', 'c1', ['g5', 'e7']), star('B', 'f1', ['b5', 'e8']), star('B', 'd4', ['a7', 'h2', 'f8'], ['e5', 'c3'])] },
    { k: 'lesson', icon: 'queen', title: 'A dama', ex: [star('Q', 'd1', ['d7', 'h3']), star('Q', 'a1', ['a8', 'h8', 'e5']), star('Q', 'e4', ['b7', 'g7', 'g1'], ['e6', 'd4', 'f3'])] },
    { k: 'lesson', icon: 'knight', title: 'O cavalo', ex: [star('N', 'b1', ['c3', 'd5']), star('N', 'e4', ['f6', 'g8', 'e7']), star('N', 'g1', ['f3', 'e5', 'f7', 'h8'], ['g2', 'f2', 'h2'])] },
    { k: 'lesson', icon: 'king', title: 'Rei e peão', ex: [star('K', 'e1', ['e2', 'f3', 'g4']),
      best('Capture com o peão:', '4k3/8/8/3rp3/4P3/8/8/4K3 w - - 0 1', ['e4d5'], 'O peão anda para a frente, mas captura na diagonal.', 'Olhe as duas casas na diagonal do peão.'),
      best('Promova o peão:', '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1', ['e7e8q'], 'Na última fileira o peão vira outra peça. Quase sempre, dama.', 'Falta uma casa.')] },
    { k: 'chest', title: 'Baú' },
    { k: 'game', rival: 0, title: 'Partida com Téo' }] },
  { title: 'Xeque-mate em um lance', color: '#3db2ff', deep: '#1b7fc4', host: 1, nodes: [
    { k: 'lesson', icon: 'rook', title: 'Mate de torre', ex: [mate('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 1, 'O rei está preso atrás dos próprios peões.'), mate('7k/8/6K1/8/8/8/8/R7 w - - 0 1', 1, 'Seu rei já tirou as casas da frente.'), mate('6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', 1, 'Uma torre fecha a 7ª fileira. E a outra?')] },
    { k: 'lesson', icon: 'queen', title: 'Mate de dama', ex: [mate('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', 1, 'Dama colada no rei, com apoio.'), mate('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 1, 'f7 é a casa mais fraca das pretas.'), mate('5rk1/5ppp/8/6N1/8/3Q4/5PPP/6K1 w - - 0 1', 1, 'O cavalo protege a casa da dama.')] },
    { k: 'lesson', icon: 'knight', title: 'Cavalo e bispos', ex: [mate('6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', 1, 'O rei está sufocado pelas próprias peças.'), mate('7k/8/6K1/8/2B5/8/3B4/8 w - - 0 1', 1, 'Um bispo já vigia g8. Use o outro.'), mate('7k/R7/5N2/8/8/8/8/6K1 w - - 0 1', 1, 'O cavalo apoia a torre em h7.')] },
    { k: 'chest', title: 'Baú' },
    { k: 'game', rival: 1, title: 'Partida com Zuca' }] },
  { title: 'Garfos, cravadas e espetos', color: '#c77dff', deep: '#8e44cc', host: 2, nodes: [
    { k: 'lesson', icon: 'knight', title: 'Garfos', ex: [
      best('Ataque duas peças de uma vez:', 'r3k3/pp6/8/3N4/8/8/PP6/4K3 w - - 0 1', ['d5c7'], 'Xeque no rei e ataque à torre: ela não tem como fugir.', 'Procure um xeque de cavalo.'),
      best('Ataque duas peças de uma vez:', '3q3k/6pp/8/4N3/8/8/6PP/6K1 w - - 0 1', ['e5f7'], 'O cavalo ataca rei e dama. O rei precisa sair primeiro.', 'Qual casa toca h8 e d8?'),
      best('Peão também faz garfo:', '4k3/5ppp/8/2b1n3/8/2P5/3P1PPP/6K1 w - - 0 1', ['d2d4'], 'Um peão ataca bispo e cavalo ao mesmo tempo.', 'Empurre duas casas.')] },
    { k: 'lesson', icon: 'bishop', title: 'Cravadas', ex: [
      best('Crave a dama:', '4k3/3q1ppp/8/8/P7/3B4/1P3PPP/6K1 w - - 0 1', ['d3b5'], 'A dama não sai da diagonal: o rei está atrás dela.', 'Dama e rei estão na mesma diagonal.'),
      best('Crave a dama:', '4k3/pp3ppp/4q3/8/8/8/5PPP/R2R2K1 w - - 0 1', ['d1e1'], 'Na coluna e, a dama está presa na frente do rei.', 'Dama e rei estão na mesma coluna.')] },
    { k: 'lesson', icon: 'rook', title: 'Espetos', ex: [
      best('Dê xeque e ganhe o que está atrás:', '4q3/8/8/4k3/8/8/5PPP/R5K1 w - - 0 1', ['a1e1'], 'O rei sai da coluna e a dama fica para a torre.', 'O rei está na frente da dama.'),
      best('Dê xeque e ganhe o que está atrás:', '8/1r6/8/3k4/8/8/4B1PP/6K1 w - - 0 1', ['e2f3'], 'O rei sai da diagonal e a torre cai.', 'Rei e torre estão na mesma diagonal.')] },
    { k: 'chest', title: 'Baú' },
    { k: 'game', rival: 2, title: 'Partida com Dona Rita' }] },
  { title: 'Mate em dois lances', color: '#ff7a59', deep: '#c94a2b', host: 3, nodes: [
    { k: 'lesson', icon: 'rook', title: 'Escadinha', ex: [mate('6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', 2, 'Primeiro feche a 7ª fileira.'), mate('2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', 2, 'Troque na 8ª: sua torre chega depois.')] },
    { k: 'lesson', icon: 'queen', title: 'Sacrifício', ex: [mate('5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1', 2, 'Entregue a dama para sufocar o rei.'), mate('7k/8/4K3/8/8/8/8/6Q1 w - - 0 1', 2, 'Traga o rei. A dama termina o serviço.'),
      best('Promova com inteligência:', '8/2q1P1k1/8/8/8/8/6PP/6K1 w - - 0 1', ['e7e8n'], 'Virar cavalo dá xeque e ataca a dama. Virar dama deixaria dama contra dama.', 'Dama nem sempre é a melhor promoção.')] },
    { k: 'chest', title: 'Baú' },
    { k: 'game', rival: 3, title: 'Partida com Barão' }] }];
if (typeof module !== 'undefined') module.exports = { UNITS, RIVALS };
