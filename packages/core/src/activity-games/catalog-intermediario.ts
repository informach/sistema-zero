import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { faiscaPlacedCells } from './geometry'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial da biblioteca Matemática · Faísca · Intermediário (proposta aprovada no
 * Canvas). Treze jogos de três rodadas: a primeira ensina a combinação de duas condições, a segunda
 * muda uma coisa (a pegadinha) e a terceira é o cartão de desafio, no formato das olimpíadas.
 * Contém as soluções: uso exclusivo do gerador de manifesto, dos testes e da prévia local.
 * Nunca importe este arquivo em código que vai para o navegador.
 */
const round = (
  prompt: string,
  hint: string,
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({ prompt, hints: [hint], config, solution })

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

const T_PIECE = [
  [0, 0],
  [1, 0],
  [2, 0],
  [1, 1],
] as const
const J_PIECE = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
] as const
const S_PIECE = [
  [1, 0],
  [2, 0],
  [0, 1],
  [1, 1],
] as const
const L_PIECE = [
  [2, 0],
  [0, 1],
  [1, 1],
  [2, 1],
] as const
const P_PIECE = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [1, 1],
] as const
const SMALL_L = [
  [0, 0],
  [0, 1],
  [1, 1],
] as const
const square = (x0: number, y0: number, w: number, h: number) =>
  Array.from({ length: w * h }, (_, i) => [x0 + (i % w), y0 + Math.floor(i / w)] as const)
/**
 * O buraco do cartão 7: um L no canto de cima, à direita, do quadrado 4×4 de (1,1) a (4,4) (como
 * na proposta). É a peça L girada três vezes; a J (espelhada) não cabe.
 */
const HOLE_POSE = { id: 'd', x: 3, y: 1, turns: 3 } as const
const HOLE = faiscaPlacedCells(L_PIECE, HOLE_POSE)
const isHole = ([x, y]: readonly [number, number]) => HOLE.some(([a, b]) => a === x && b === y)

export const FAISCA_INTERMEDIARIO_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    number: 1,
    slug: 'duas-minhocas-para-cada-filhote',
    title: 'Duas minhocas para cada filhote',
    skill: 'Contar de dois em dois',
    island: 1,
    home: 'Quando cada um ganha dois, contar de dois em dois é mais rápido e seguro. Pergunte: quantos faltam para todos comerem?',
    rounds: [
      round(
        'Cada filhote come DUAS minhocas. Dê comida para todos.',
        'Dê uma minhoca para cada filhote. Depois, mais uma para cada.',
        {
          mechanic: 'ninhos',
          theme: 'filhotes',
          birds: 6,
          nests: 3,
          perNest: 2,
          question: 'alimentar',
        },
        {
          mechanic: 'ninhos',
          answer: 6,
          explanation: 'Isso! Três filhotes, duas minhocas cada: seis minhocas.',
        },
      ),
      round(
        'Agora são 4 filhotes e só 6 minhocas. Dê comida e diga: quantas minhocas faltam?',
        'Encha os ninhos. Quantos buraquinhos ficaram vazios?',
        {
          mechanic: 'ninhos',
          theme: 'filhotes',
          birds: 6,
          nests: 4,
          perNest: 2,
          question: 'faltam',
          options: [1, 2, 3],
        },
        {
          mechanic: 'ninhos',
          answer: 2,
          explanation: 'Isso! Com seis minhocas, três filhotes comem. Faltaram duas.',
        },
      ),
      round(
        'Cada filhote come duas minhocas. Quantas minhocas para os cinco filhotes?',
        'Conte de dois em dois: dois, quatro, seis...',
        {
          mechanic: 'ninhos',
          theme: 'filhotes',
          birds: 12,
          nests: 5,
          perNest: 2,
          question: 'total',
          options: [8, 10, 12],
          card: {
            options: numbers(5, 7, 8, 10, 12),
            toyPrompt: 'Dê duas minhocas para cada filhote. Depois conte as minhocas nos ninhos.',
          },
        },
        {
          mechanic: 'ninhos',
          answer: 10,
          explanation: 'Isso! Dez minhocas: duas, quatro, seis, oito, dez.',
          card: {
            answer: 3,
            reasons: reasons(
              'Cinco dá uma minhoca para cada. Cada um come duas!',
              'Com sete, ainda tem filhote com fome.',
              'Com oito, um filhote fica com fome.',
              '',
              'Com doze, sobram minhocas.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 2,
    slug: 'o-onibus-da-debinha',
    title: 'O ônibus da Debinha',
    skill: 'Entra, sai e volta o filme',
    island: 1,
    home: 'Prever a viagem e depois voltar o filme treina pensar de trás para frente. Pergunte: e antes de a gente entrar, quantos havia?',
    rounds: [
      round(
        'Olhe as paradas. Quantas pessoas no fim da viagem? Escolha uma carta.',
        'Olhe as placas: quem entra e quem sai em cada parada.',
        {
          mechanic: 'barquinho',
          theme: 'onibus',
          start: 3,
          stops: [
            { in: 2, out: 0 },
            { in: 0, out: 1 },
          ],
          options: [3, 4, 5, 6],
        },
        {
          mechanic: 'barquinho',
          answer: 4,
          explanation: 'Isso! Tinha três. Entraram dois: cinco. Saiu um: ficaram quatro.',
        },
      ),
      round(
        'Na parada 1, entram três e saem três. Quantas pessoas no fim?',
        'Na parada 1, entram três e saem três. Mudou alguma coisa?',
        {
          mechanic: 'barquinho',
          theme: 'onibus',
          start: 4,
          stops: [
            { in: 3, out: 3 },
            { in: 1, out: 0 },
          ],
          options: [4, 5, 7, 8],
        },
        {
          mechanic: 'barquinho',
          answer: 5,
          explanation:
            'Isso! Entraram três e saíram três: continuou quatro. Depois entrou um: cinco.',
        },
      ),
      round(
        'No fim da viagem há seis pessoas. Na última parada entraram duas e ninguém saiu. Quantas havia antes?',
        'Volte o filme: tire do ônibus as duas que entraram.',
        {
          mechanic: 'barquinho',
          theme: 'onibus',
          ask: 'inicio',
          start: 6,
          stops: [{ in: 2, out: 0 }],
          options: [2, 4, 6],
          card: {
            options: numbers(2, 4, 6, 8, 3),
            toyPrompt: 'Aperte Voltar o filme e veja as duas pessoas saírem. Quantas ficam?',
          },
        },
        {
          mechanic: 'barquinho',
          answer: 4,
          explanation: 'Isso! Eram quatro: quatro e mais duas dão seis.',
          card: {
            answer: 1,
            reasons: reasons(
              'Dois são os que entraram. E quantas já estavam lá?',
              '',
              'Seis é o fim da viagem. E antes?',
              'Oito seria depois de entrar mais duas.',
              'Volte o filme: tire só as duas que entraram.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 3,
    slug: 'a-balanca-da-melancia',
    title: 'A balança da melancia',
    skill: 'Trocar uma coisa por outra',
    island: 1,
    home: 'Se uma melancia pesa como três maçãs, dá para trocar uma pela outra. Brinquem de trocas: uma moeda grande vale quantas pequenas?',
    rounds: [
      round(
        'Uma melancia pesa como três maçãs. Ponha maçãs e deixe a balança reta!',
        'Olhe a balancinha de cima: uma melancia vale três maçãs.',
        { mechanic: 'balanca', melons: { count: 1, weight: 3 }, left: 0, right: 0, basket: 6 },
        { mechanic: 'balanca', explanation: 'Isso! Uma melancia pesa como três maçãs.' },
      ),
      round(
        'Agora tem melancia e duas maçãs. Deixe a balança reta!',
        'Do lado da melancia também tem maçãs. Conte todas.',
        { mechanic: 'balanca', melons: { count: 1, weight: 3 }, left: 2, right: 0, basket: 8 },
        {
          mechanic: 'balanca',
          explanation: 'Isso! Melancia e duas maçãs: três e mais duas, cinco.',
        },
      ),
      round(
        'Uma melancia pesa o mesmo que três maçãs. Duas melancias pesam o mesmo que quantas maçãs?',
        'Cada melancia vale três maçãs. Conte de três em três.',
        {
          mechanic: 'balanca',
          melons: { count: 2, weight: 3 },
          left: 0,
          right: 0,
          basket: 9,
          card: {
            options: numbers(2, 3, 5, 6, 9),
            toyPrompt: 'Ponha maçãs no prato até a balança ficar reta.',
          },
        },
        {
          mechanic: 'balanca',
          explanation: 'Isso! Seis maçãs: três e mais três.',
          card: {
            answer: 3,
            reasons: reasons(
              'Dois é o número de melancias. Cada uma vale três maçãs.',
              'Três maçãs equilibram uma melancia só.',
              'Cinco ainda é leve. Conte de três em três.',
              '',
              'Nove seria para três melancias.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 4,
    slug: 'o-trem-das-figuras',
    title: 'O trem das figuras',
    skill: 'Padrões longe da vista',
    island: 1,
    home: 'Achar o pedaço que se repete permite saber o que vem lá longe, sem desenhar tudo. Pergunte: e no vagão dez, o que vai?',
    rounds: [
      round(
        'O trem repete as figuras. O que tem no vagão da bandeira?',
        'Diga em voz alta: sol, lua, sol, lua... até a bandeira.',
        {
          mechanic: 'colar',
          colors: ['amarelo', 'azul', 'rosa'],
          beads: ['amarelo', 'azul', 'amarelo', 'azul'],
          cut: false,
          train: { wagons: 6, flag: 6 },
        },
        {
          mechanic: 'colar',
          block: ['amarelo', 'azul'],
          explanation: 'Isso! Sol, lua, sol, lua, sol, lua: o vagão seis leva lua.',
        },
      ),
      round(
        'Agora o pedaço é maior. O que tem no vagão da bandeira?',
        'Onde o trem recomeça? Depois continue a conta até a bandeira.',
        {
          mechanic: 'colar',
          colors: ['amarelo', 'azul', 'rosa'],
          beads: ['amarelo', 'azul', 'azul', 'amarelo', 'azul'],
          cut: false,
          train: { wagons: 7, flag: 7 },
        },
        {
          mechanic: 'colar',
          block: ['amarelo', 'azul', 'azul'],
          explanation: 'Isso! Sol, lua, lua, sol, lua, lua, sol: o vagão sete leva sol.',
        },
      ),
      round(
        'O trem repete sol, lua, lua. Quantas luas há nos nove primeiros vagões?',
        'Cada pedaço sol, lua, lua tem duas luas.',
        {
          mechanic: 'colar',
          colors: ['amarelo', 'azul'],
          beads: ['amarelo', 'azul', 'azul'],
          cut: false,
          train: { wagons: 9, countOf: 'azul' },
          card: {
            options: numbers(3, 4, 5, 6, 9),
            toyPrompt: 'Toque no túnel para abrir. Depois toque em cada lua para contar.',
          },
        },
        {
          mechanic: 'colar',
          block: ['amarelo', 'azul', 'azul'],
          explanation: 'Isso! Seis luas: duas em cada pedaço, três pedaços.',
          card: {
            answer: 3,
            reasons: reasons(
              'Três são os sóis. E as luas?',
              'Quatro é pouco. Cada pedaço tem duas luas.',
              'Quase! Conte de novo, pedaço por pedaço.',
              '',
              'Nove são todos os vagões, com os sóis.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 5,
    slug: 'a-borboleta-do-espelho',
    title: 'A borboleta do espelho',
    skill: 'Espelho e simetria',
    island: 2,
    home: 'No espelho, a figura fica virada, não copiada. Dobrem um papel, façam um furinho e abram juntos para ver.',
    rounds: [
      round(
        'Pinte a outra asa igual no espelho.',
        'Olhe um quadradinho pintado. Quantas casas ele está longe do meio?',
        {
          mechanic: 'espelho',
          mode: 'pintar',
          columns: 3,
          rows: 4,
          colors: ['rosa'],
          cells: [
            { x: 0, y: 0, color: 'rosa' },
            { x: 1, y: 1, color: 'rosa' },
            { x: 2, y: 1, color: 'rosa' },
          ],
          marks: [],
        },
        {
          mechanic: 'espelho',
          explanation: 'Isso! No espelho, o que está perto do meio fica perto do meio.',
        },
      ),
      round(
        'Agora com duas cores. Escolha a cor e pinte.',
        'Faça uma cor de cada vez. Conte as casas a partir do meio.',
        {
          mechanic: 'espelho',
          mode: 'pintar',
          columns: 3,
          rows: 4,
          colors: ['rosa', 'azul'],
          cells: [
            { x: 1, y: 0, color: 'rosa' },
            { x: 0, y: 1, color: 'rosa' },
            { x: 2, y: 1, color: 'azul' },
            { x: 1, y: 2, color: 'azul' },
            { x: 2, y: 3, color: 'rosa' },
          ],
          marks: [],
        },
        {
          mechanic: 'espelho',
          explanation: 'Isso! Duas cores, cada uma no lugar do espelho.',
        },
      ),
      round(
        'Dobro o papel ao meio e faço os furos assim. Quando abro, como fica?',
        'O furo perto da dobra fica perto da dobra dos dois lados.',
        {
          mechanic: 'espelho',
          mode: 'dobra',
          columns: 3,
          rows: 3,
          colors: ['rosa'],
          cells: [],
          marks: [
            { shape: 'bola', x: 2, y: 0 },
            { shape: 'triangulo_direita', x: 0, y: 2 },
          ],
          card: {
            options: [
              {
                kind: 'folha',
                marks: [
                  { shape: 'bola', x: 2, y: 0 },
                  { shape: 'triangulo_direita', x: 0, y: 2 },
                ],
              },
              {
                kind: 'folha',
                marks: [
                  { shape: 'bola', x: 2, y: 0 },
                  { shape: 'bola', x: 5, y: 0 },
                  { shape: 'triangulo_direita', x: 0, y: 2 },
                  { shape: 'triangulo_direita', x: 3, y: 2 },
                ],
              },
              {
                kind: 'folha',
                marks: [
                  { shape: 'bola', x: 2, y: 0 },
                  { shape: 'bola', x: 3, y: 0 },
                  { shape: 'triangulo_direita', x: 0, y: 2 },
                  { shape: 'triangulo_esquerda', x: 5, y: 2 },
                ],
              },
              {
                kind: 'folha',
                marks: [
                  { shape: 'bola', x: 2, y: 0 },
                  { shape: 'bola', x: 0, y: 0 },
                  { shape: 'triangulo_direita', x: 0, y: 2 },
                  { shape: 'triangulo_direita', x: 2, y: 2 },
                ],
              },
              {
                kind: 'folha',
                marks: [
                  { shape: 'bola', x: 2, y: 0 },
                  { shape: 'triangulo_esquerda', x: 3, y: 0 },
                  { shape: 'triangulo_direita', x: 0, y: 2 },
                  { shape: 'bola', x: 5, y: 2 },
                ],
              },
            ],
            toyPrompt: 'Toque em Abrir o papel e olhe onde aparecem os furos.',
          },
        },
        {
          mechanic: 'espelho',
          explanation: 'Isso! Cada furo aparece dos dois lados, como num espelho.',
          card: {
            answer: 2,
            reasons: reasons(
              'Ao abrir, o outro lado também foi furado!',
              'Esse foi copiado igual. No espelho fica virado.',
              '',
              'Os furos ficaram todos de um lado só.',
              'Olhe bem: a bolinha e o triângulo trocaram de lugar.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 6,
    slug: 'zappy-passa-pela-maca',
    title: 'Zappy passa pela maçã',
    skill: 'Caminhos com paradas',
    island: 2,
    home: 'Chegar passando por um lugar obriga a planejar o caminho inteiro. Peça para a criança mostrar com o dedo antes de montar as setas.',
    rounds: [
      round(
        'Leve o Zappy para casa, mas passando pela maçã.',
        'Primeiro leve o Zappy até a maçã. Depois até a casa.',
        {
          mechanic: 'caminho',
          columns: 5,
          rows: 4,
          start: { x: 0, y: 3 },
          home: { x: 4, y: 3 },
          rocks: [],
          maxCommands: 10,
          waypoints: [{ x: 2, y: 1, picture: 'maca' }],
        },
        {
          mechanic: 'caminho',
          goal: 'reach',
          explanation: 'Isso! Ir direto era mais curto, mas a maçã ficava para trás.',
        },
      ),
      round(
        'Pegue a maçã E a flor, com o MENOR número de setas.',
        'Visite a maçã e a flor. Conte as setas de cada caminho.',
        {
          mechanic: 'caminho',
          columns: 5,
          rows: 4,
          start: { x: 0, y: 1 },
          home: { x: 4, y: 1 },
          rocks: [
            { x: 1, y: 2 },
            { x: 3, y: 2 },
          ],
          maxCommands: 12,
          waypoints: [
            { x: 2, y: 0, picture: 'maca' },
            { x: 2, y: 3, picture: 'flor' },
          ],
        },
        {
          mechanic: 'caminho',
          goal: 'shortest',
          explanation: 'Isso! Maçã, flor e casa com o menor número de setas.',
        },
      ),
      round(
        'O Zappy segue estas setas: direita, direita, cima, cima, direita. Onde ele para?',
        'Ponha o dedo no Zappy e ande uma casa por seta.',
        {
          mechanic: 'caminho',
          columns: 7,
          rows: 5,
          start: { x: 0, y: 2 },
          rocks: [],
          maxCommands: 5,
          given: ['right', 'right', 'up', 'up', 'right'],
          card: {
            options: [
              { kind: 'casa', x: 2, y: 0 },
              { kind: 'casa', x: 3, y: 4 },
              { kind: 'casa', x: 3, y: 0 },
              { kind: 'casa', x: 4, y: 0 },
              { kind: 'casa', x: 3, y: 1 },
            ],
            toyPrompt: 'As setas já estão prontas. Aperte Voar e veja onde o Zappy para.',
          },
        },
        {
          mechanic: 'caminho',
          goal: 'reach',
          explanation: 'Isso! Ele para na casa C.',
          card: {
            answer: 2,
            reasons: reasons(
              'Falta a última seta para a direita!',
              'A seta para cima sobe, não desce.',
              '',
              'Conte de novo as setas para a direita: são três.',
              'São duas setas para cima, não uma.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 7,
    slug: 'a-peca-que-sobra',
    title: 'A peça que sobra',
    skill: 'Escolher as peças que servem',
    island: 2,
    home: 'Nem toda peça serve: contar os quadradinhos ajuda a escolher antes de testar. Pergunte: por que essa sobrou?',
    rounds: [
      round(
        'Cubra o lugar tracejado. Nem todas as peças servem.',
        'Conte os quadradinhos do lugar. Quais peças somam isso?',
        {
          mechanic: 'montagem',
          target: square(2, 2, 3, 2),
          spare: true,
          pieces: [
            { id: 'a', cells: SMALL_L, color: 'laranja' },
            { id: 'b', cells: SMALL_L, color: 'azul' },
            {
              id: 'c',
              cells: [
                [0, 0],
                [1, 0],
              ],
              color: 'amarelo',
            },
          ],
        },
        {
          mechanic: 'montagem',
          reference: [
            { id: 'a', x: 2, y: 2, turns: 0 },
            { id: 'b', x: 3, y: 2, turns: 2 },
          ],
          explanation: 'Isso! As duas peças em L cobrem o retângulo. O dominó sobrou.',
        },
      ),
      round(
        'O cantinho cinza já está ocupado. Cubra o resto.',
        'O lugar tem oito quadradinhos. Procure peças que somem oito.',
        {
          mechanic: 'montagem',
          target: square(2, 1, 3, 3).filter(([x, y]) => !(x === 2 && y === 1)),
          blocked: [[2, 1]],
          spare: true,
          pieces: [
            {
              id: 'a',
              cells: [
                [0, 0],
                [1, 0],
              ],
              color: 'amarelo',
            },
            { id: 'b', cells: SMALL_L, color: 'laranja' },
            {
              id: 'c',
              cells: [
                [0, 0],
                [1, 0],
                [2, 0],
              ],
              color: 'roxo',
            },
            { id: 'd', cells: square(0, 0, 2, 2), color: 'rosa' },
          ],
        },
        {
          mechanic: 'montagem',
          reference: [
            { id: 'c', x: 4, y: 1, turns: 1 },
            { id: 'b', x: 2, y: 2, turns: 0 },
            { id: 'a', x: 3, y: 1, turns: 1 },
          ],
          explanation: 'Isso! L, barrinha e dominó: oito quadradinhos. O quadrado não cabia.',
        },
      ),
      round(
        'Qual peça completa o quadrado?',
        'Gire a peça na cabeça. Ela fica igual ao buraco?',
        {
          mechanic: 'montagem',
          target: HOLE,
          blocked: square(1, 1, 4, 4).filter((cell) => !isHole(cell)),
          spare: true,
          pieces: [
            { id: 'a', cells: T_PIECE, color: 'rosa' },
            { id: 'b', cells: J_PIECE, color: 'azul' },
            { id: 'c', cells: S_PIECE, color: 'amarelo' },
            { id: 'd', cells: L_PIECE, color: 'laranja' },
            { id: 'e', cells: P_PIECE, color: 'roxo' },
          ],
          card: {
            options: [
              { kind: 'peca', cells: T_PIECE, color: 'rosa' },
              { kind: 'peca', cells: J_PIECE, color: 'azul' },
              { kind: 'peca', cells: S_PIECE, color: 'amarelo' },
              { kind: 'peca', cells: L_PIECE, color: 'laranja' },
              { kind: 'peca', cells: P_PIECE, color: 'roxo' },
            ],
            toyPrompt: 'Arraste as peças até o buraco. Toque na peça para girar.',
          },
        },
        {
          mechanic: 'montagem',
          reference: [HOLE_POSE],
          explanation: 'Isso! A peça laranja só precisava girar.',
          card: {
            answer: 3,
            reasons: reasons(
              'O T tem uma ponta no meio. O buraco não tem.',
              'Essa é a peça espelhada. Girar não deixa ela igual ao buraco.',
              'O zigue-zague não forma o L do buraco.',
              '',
              'Essa tem cinco quadradinhos. O buraco tem quatro.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 8,
    slug: 'medir-com-dois-blocos',
    title: 'Medir com dois blocos',
    skill: 'Medir com blocos diferentes',
    island: 2,
    home: 'Seis pequenos podem ser menos que quatro grandes: o número depende do bloco. Meçam a mesa com palmos de tamanhos diferentes.',
    rounds: [
      round(
        'Cubra a fita de cima com blocos pequenos e a de baixo com grandes. Quantos grandes couberam?',
        'Ponha os blocos um depois do outro, sem buraco.',
        {
          mechanic: 'medir',
          snakes: [
            { id: 'cima', color: 'verde', length: 6, offset: 0 },
            { id: 'baixo', color: 'laranja', length: 6, offset: 0 },
          ],
          units: [1, 2],
          fill: true,
          asks: ['quantos'],
          askBeforeAligning: false,
          options: [2, 3, 4],
        },
        {
          mechanic: 'medir',
          count: 3,
          explanation: 'Isso! Seis pequenos ou três grandes cobrem a mesma fita.',
        },
      ),
      round(
        'A verde mede 4 blocos grandes. A laranja mede 6 pequenos. Qual é mais comprida?',
        'Um bloco grande vale dois pequenos. Meça as duas com o pequeno.',
        {
          mechanic: 'medir',
          snakes: [
            { id: 'verde', color: 'verde', length: 8, offset: 0, coiled: true },
            { id: 'laranja', color: 'laranja', length: 6, offset: 0 },
          ],
          units: [2, 1],
          asks: ['maior'],
          askBeforeAligning: false,
        },
        {
          mechanic: 'medir',
          bigger: 'verde',
          explanation:
            'Isso! A verde tem quatro grandes, que são oito pequenos. A laranja tem seis.',
        },
      ),
      round(
        'A formiga anda pelas linhas. Qual caminho é o mais comprido?',
        'Conte os pedacinhos de cada caminho, um por um.',
        {
          mechanic: 'medir',
          asks: [],
          askBeforeAligning: false,
          trails: [
            {
              id: 'a',
              color: 'azul',
              points: [0, 1, 2, 3, 4, 5].map((x) => ({ x, y: 2 })),
            },
            {
              id: 'b',
              color: 'laranja',
              points: [0, 1, 2, 3, 4, 5, 6].map((x) => ({ x, y: 1 })),
            },
            {
              id: 'c',
              color: 'verde',
              points: [
                { x: 0, y: 3 },
                { x: 1, y: 3 },
                { x: 1, y: 2 },
                { x: 2, y: 2 },
                { x: 2, y: 1 },
                { x: 3, y: 1 },
                { x: 3, y: 0 },
                { x: 4, y: 0 },
              ],
            },
            {
              id: 'd',
              color: 'rosa',
              points: [
                { x: 0, y: 0 },
                { x: 0, y: 1 },
                { x: 0, y: 2 },
                { x: 0, y: 3 },
                { x: 1, y: 3 },
                { x: 2, y: 3 },
                { x: 3, y: 3 },
              ],
            },
            {
              id: 'e',
              color: 'roxo',
              points: [
                { x: 1, y: 3 },
                { x: 2, y: 3 },
                { x: 3, y: 3 },
                { x: 3, y: 2 },
                { x: 3, y: 1 },
                { x: 3, y: 0 },
              ],
            },
          ],
          card: {
            options: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ kind: 'trilha', id })),
            toyPrompt: 'Toque em cada caminho. A formiga conta os pedacinhos.',
          },
        },
        {
          mechanic: 'medir',
          explanation: 'Isso! O caminho C tem sete pedacinhos.',
          card: {
            answer: 2,
            reasons: reasons(
              'O A tem cinco pedacinhos.',
              'O B é retinho e parece maior, mas tem seis pedacinhos.',
              '',
              'O D tem seis pedacinhos.',
              'O E tem cinco pedacinhos.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 9,
    slug: 'a-roda-dos-dias',
    title: 'A roda dos dias',
    skill: 'Dias da semana em roda',
    island: 3,
    home: 'Os dias andam em roda: depois de sábado vem domingo de novo. Pergunte: se ontem foi domingo, que dia é amanhã?',
    rounds: [
      round(
        'Hoje é segunda. A natação é daqui a dois dias. Toque no dia da natação.',
        'Ande com o Zappy duas vezes e veja onde ele para.',
        { mechanic: 'roda', start: 1, label: 'hoje', steps: 2 },
        {
          mechanic: 'roda',
          answer: 3,
          explanation: 'Isso! De segunda, dois dias depois: terça, quarta.',
        },
      ),
      round(
        'Hoje é sexta. A festa é daqui a três dias. Toque no dia da festa.',
        'Depois do sábado vem o domingo. A roda continua!',
        { mechanic: 'roda', start: 5, label: 'hoje', steps: 3 },
        {
          mechanic: 'roda',
          answer: 1,
          explanation: 'Isso! Sábado, domingo, segunda. A semana dá a volta!',
        },
      ),
      round(
        'Ontem foi domingo. Que dia vai ser amanhã?',
        'Se ontem foi domingo, que dia é hoje?',
        {
          mechanic: 'roda',
          start: 0,
          label: 'ontem',
          steps: 2,
          card: {
            options: [0, 1, 2, 3, 6].map((day) => ({ kind: 'dia', day })),
            toyPrompt: 'O Zappy está no domingo, que foi ontem. Ande e toque no dia de amanhã.',
          },
        },
        {
          mechanic: 'roda',
          answer: 2,
          explanation: 'Isso! Ontem domingo, hoje segunda, amanhã terça.',
          card: {
            answer: 2,
            reasons: reasons(
              'Domingo foi ontem!',
              'Segunda é hoje! E amanhã?',
              '',
              'Quarta é depois de amanhã.',
              'Sábado foi antes de ontem.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 10,
    slug: 'quem-mora-em-cada-casa',
    title: 'Quem mora em cada casa?',
    skill: 'Juntar duas pistas',
    island: 3,
    home: 'Usar duas pistas ao mesmo tempo, inclusive as que dizem “não”, é o coração da lógica. Pergunte: o que essa pista proíbe?',
    rounds: [
      round(
        'Cada bicho mora numa casa. Ouça as pistas e leve cada um para a sua casa.',
        'Comece pela pista que diz certinho onde o bicho mora.',
        {
          mechanic: 'casas',
          mode: 'casas',
          items: ['gato', 'cachorro', 'coelho'],
          clues: [
            { item: 'gato', rule: 'em', slot: 1 },
            { item: 'coelho', rule: 'nao_em', slot: 2 },
          ],
        },
        {
          mechanic: 'casas',
          slots: [1, 2, 0],
          explanation: 'Isso! O gato na amarela. O coelho não podia na verde: foi para a azul.',
        },
      ),
      round(
        'Agora as duas pistas dizem NÃO. Onde cada bicho pode morar?',
        'Nas pontas ficam a azul e a verde. Onde o cachorro pode morar?',
        {
          mechanic: 'casas',
          mode: 'casas',
          items: ['coelho', 'gato', 'cachorro'],
          clues: [
            { item: 'cachorro', rule: 'nao_pontas' },
            { item: 'gato', rule: 'nao_em', slot: 2 },
          ],
        },
        {
          mechanic: 'casas',
          slots: [2, 0, 1],
          explanation:
            'Isso! O cachorro no meio. O gato não na verde: azul. Sobrou a verde para o coelho.',
        },
      ),
      round(
        'Ana é mais alta que Bia. Bia é mais alta que Caio. Quem é o mais baixo?',
        'Quem é mais alta que todo mundo? Comece por ela.',
        {
          mechanic: 'casas',
          mode: 'fila',
          items: ['caio', 'ana', 'bia'],
          clues: [
            { item: 'ana', rule: 'antes', other: 'bia' },
            { item: 'bia', rule: 'antes', other: 'caio' },
          ],
          card: {
            options: [
              { kind: 'pessoas', ids: ['ana'] },
              { kind: 'pessoas', ids: ['bia'] },
              { kind: 'pessoas', ids: ['caio'] },
              { kind: 'pessoas', ids: ['bia', 'caio'] },
              { kind: 'pessoas', ids: [] },
            ],
            toyPrompt:
              'Ponha as três crianças em fila, da mais alta para a mais baixa. Use as pistas.',
          },
        },
        {
          mechanic: 'casas',
          slots: [2, 0, 1],
          explanation: 'Isso! O Caio é o mais baixo. Ana passa a Bia, e a Bia passa o Caio.',
          card: {
            answer: 2,
            reasons: reasons(
              'A Ana é a mais alta de todas!',
              'A Bia é mais alta que o Caio.',
              '',
              'A pista diz que a Bia é MAIS alta que o Caio.',
              'Dá sim! Junte as duas pistas.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 11,
    slug: 'os-dois-saquinhos',
    title: 'Os dois saquinhos',
    skill: 'Comparar chances',
    island: 3,
    home: 'Mais estrelas que luas é mais chance, não certeza. Brinquem com dois saquinhos de verdade e pensem: e se der azar?',
    rounds: [
      round(
        'Em qual saquinho é mais fácil tirar uma estrela? Toque nele.',
        'Conte as estrelas de cada saquinho.',
        {
          mechanic: 'sorteio',
          bag: ['estrela', 'estrela', 'estrela', 'lua'],
          compareWith: ['estrela', 'lua', 'lua', 'lua'],
          questions: [],
          draws: 0,
        },
        {
          mechanic: 'sorteio',
          answers: [],
          pick: 0,
          explanation: 'Isso! No saquinho A tem mais estrelas: é mais fácil tirar estrela.',
        },
      ),
      round(
        'Arrume o saquinho para estrela e lua terem a MESMA chance. Toque para tirar ou pôr.',
        'Tire estrelas ou ponha luas até ficar o mesmo tanto.',
        {
          mechanic: 'sorteio',
          bag: ['estrela', 'estrela', 'estrela', 'estrela', 'lua'],
          equalize: ['lua', 'lua', 'lua'],
          questions: [],
          draws: 0,
        },
        {
          mechanic: 'sorteio',
          answers: [],
          explanation: 'Isso! Mesmo tanto de estrelas e de luas: mesma chance.',
        },
      ),
      round(
        'No saquinho há três luas e uma estrela. Sem olhar, quantas preciso tirar para ter CERTEZA de pegar a estrela?',
        'Pense no azar: e se saírem todas as luas antes?',
        {
          mechanic: 'sorteio',
          bag: ['lua', 'estrela', 'lua', 'lua'],
          guarantee: 'estrela',
          questions: [],
          draws: 4,
          card: {
            options: numbers(1, 2, 3, 4, 5),
            toyPrompt: 'Tire sem olhar, uma de cada vez. E se der azar?',
          },
        },
        {
          mechanic: 'sorteio',
          answers: [],
          explanation: 'Isso! Quatro. Mesmo com azar, as três luas saem e a quarta é a estrela.',
          card: {
            answer: 3,
            reasons: reasons(
              'Com uma só, pode sair lua!',
              'Com duas, podem sair duas luas.',
              'E se as três primeiras forem luas?',
              '',
              'Cinco não dá: só tem quatro coisas no saquinho.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 12,
    slug: 'todas-as-roupas-do-zappy',
    title: 'Todas as roupas do Zappy',
    skill: 'Combinar sem esquecer nenhuma',
    island: 3,
    home: 'Arrumar as escolhas numa tabela ajuda a não esquecer e a não repetir. Montem juntos todas as combinações de lanche da semana.',
    rounds: [
      round(
        'Vista o Zappy de todos os jeitos e tire uma foto de cada. Sem repetir!',
        'Fique com um chapéu e troque só a camiseta.',
        {
          mechanic: 'combinacoes',
          theme: 'roupas',
          rows: ['cartola', 'bone'],
          columns: ['amarela', 'verde'],
        },
        {
          mechanic: 'combinacoes',
          explanation: 'Isso! Dois chapéus e duas camisetas: quatro fotos.',
        },
      ),
      round(
        'Chegou mais uma camiseta! Tire todas as fotos diferentes.',
        'Uma linha do álbum para cada chapéu. Encha a linha toda.',
        {
          mechanic: 'combinacoes',
          theme: 'roupas',
          rows: ['cartola', 'bone'],
          columns: ['amarela', 'verde', 'roxa'],
        },
        {
          mechanic: 'combinacoes',
          explanation: 'Isso! Dois chapéus e três camisetas: seis fotos.',
        },
      ),
      round(
        'Cada sorvete tem um sabor e uma cobertura. Há três sabores e duas coberturas. Quantos sorvetes diferentes?',
        'Um sabor de cada vez, com cada cobertura.',
        {
          mechanic: 'combinacoes',
          theme: 'sorvete',
          rows: ['morango', 'chocolate', 'menta'],
          columns: ['granulado', 'calda'],
          card: {
            options: numbers(3, 5, 6, 8, 9),
            toyPrompt: 'Monte cada sorvete e tire uma foto. O álbum mostra quantos são.',
          },
        },
        {
          mechanic: 'combinacoes',
          explanation: 'Isso! Seis: cada sabor com as duas coberturas.',
          card: {
            answer: 2,
            reasons: reasons(
              'Três são só os sabores.',
              'Três mais dois conta as coisas, não os sorvetes.',
              '',
              'Oito é demais: tem sorvete repetido.',
              'Nove é demais: só tem duas coberturas.',
            ),
          },
        },
      ),
    ],
  },
  {
    number: 13,
    slug: 'quantos-faltam-para-o-cubao',
    title: 'Quantos faltam para o cubão?',
    skill: 'Desafio extra em 3D',
    island: 3,
    home: 'Contar o que falta, inclusive o escondido, pede imaginar o espaço. Montem um cubo com blocos e tirem alguns: quantos faltam?',
    rounds: [
      round(
        'Quantos cubinhos faltam para virar um cubão? Os buracos estão tracejados.',
        'Olhe os buracos tracejados. Ponha um cubinho em cada.',
        {
          mechanic: 'cubos3d',
          target: [2, 2, 2],
          cubes: [
            [0, 0, 0],
            [1, 0, 0],
            [0, 0, 1],
            [1, 0, 1],
            [0, 1, 1],
            [1, 1, 1],
          ],
          options: [1, 2, 3],
        },
        {
          mechanic: 'cubos3d',
          answer: 2,
          explanation: 'Isso! O cubão tem oito. Tinha seis: faltavam dois.',
        },
      ),
      round(
        'Agora um bloco comprido. Quantos faltam? Gire para ver atrás.',
        'Gire o bloco. Tem buraco atrás também!',
        {
          mechanic: 'cubos3d',
          target: [3, 2, 2],
          cubes: [
            [0, 0, 0],
            [1, 0, 0],
            [2, 0, 0],
            [0, 0, 1],
            [1, 0, 1],
            [2, 0, 1],
            [0, 1, 1],
            [1, 1, 1],
          ],
          options: [3, 4, 5],
        },
        {
          mechanic: 'cubos3d',
          answer: 4,
          explanation: 'Isso! O bloco tem doze. Tinha oito: faltavam quatro, um deles lá atrás.',
        },
      ),
      round(
        'Quantos cubinhos faltam para esta construção virar o cubão?',
        'Embaixo está cheio. Conte os buracos de cima.',
        {
          mechanic: 'cubos3d',
          target: [2, 2, 2],
          cubes: [
            [0, 0, 0],
            [1, 0, 0],
            [0, 0, 1],
            [1, 0, 1],
            [0, 1, 1],
          ],
          options: [2, 3, 4],
          card: {
            options: numbers(2, 3, 4, 5, 7),
            toyPrompt: 'Gire e ponha um cubinho em cada buraco. Conte quantos você pôs.',
          },
        },
        {
          mechanic: 'cubos3d',
          answer: 3,
          explanation: 'Isso! O cubão tem oito. Já tinha cinco. Faltam três.',
          card: {
            answer: 1,
            reasons: reasons(
              'Olhe a camada de cima: tem mais buraco.',
              '',
              'Já tem um cubinho em cima, lá no fundo.',
              'Cinco é quantos já tem.',
              'Sete faltaria se tivesse só um.',
            ),
          },
        },
      ),
    ],
  },
]
