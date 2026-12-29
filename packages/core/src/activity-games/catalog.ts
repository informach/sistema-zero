import { faiscaMirrorCells, faiscaRotateCells } from './geometry'
import type { FAISCA_PICTURES, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial da biblioteca Matemática · Faísca · Básico (proposta aprovada no Canvas).
 * Contém as soluções: uso exclusivo do gerador de manifesto, dos testes e da prévia local.
 * Nunca importe este arquivo em código que vai para o navegador.
 */
export type FaiscaCatalogRound = Readonly<{
  prompt: string
  hints: readonly string[]
  config: FaiscaGameConfig
  solution: FaiscaGameSolution
}>

export type FaiscaCatalogActivity = Readonly<{
  number: number
  slug: string
  title: string
  skill: string
  island: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
  /** Para pais e crianças: lógica, raciocínio e resolver problemas. */
  home: string
  rounds: readonly [FaiscaCatalogRound, FaiscaCatalogRound, FaiscaCatalogRound]
}>

export { FAISCA_BASICO_ISLANDS } from './basico'

const round = (
  prompt: string,
  hint: string,
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({ prompt, hints: [hint], config, solution })

const L_PIECE = [
  [0, 0],
  [1, 0],
  [0, 1],
] as const
const T_PIECE = [
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 1],
] as const
const S_PIECE = [
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 2],
] as const
/** As duas partes do quadrado 3 × 3: seis casas em volta e o cantinho de três que falta. */
const MOLDURA_PIECE = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [2, 1],
  [0, 2],
] as const
const CANTINHO_PIECE = [
  [0, 0],
  [0, 1],
  [1, 1],
] as const
const shifted = (cells: readonly (readonly [number, number])[], dx: number, dy: number) =>
  cells.map(([x, y]) => [x + dx, y + dy] as const)

const MONSTERS = [
  { id: 'a', color: 'azul', eyes: 1, horns: true },
  { id: 'b', color: 'azul', eyes: 2, horns: false },
  { id: 'c', color: 'verde', eyes: 1, horns: false },
  { id: 'd', color: 'verde', eyes: 2, horns: true },
  { id: 'e', color: 'rosa', eyes: 2, horns: true },
  { id: 'f', color: 'rosa', eyes: 1, horns: false },
] as const

const items = (
  picture: (typeof FAISCA_PICTURES)[number],
  points: readonly (readonly [number, number])[],
  prefix: string = picture,
) => points.map(([x, y], index) => ({ id: `${prefix}-${index + 1}`, picture, x, y }))

export const FAISCA_BASICO_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    number: 1,
    slug: 'cada-passarinho-no-seu-ninho',
    title: 'Cada passarinho no seu ninho',
    skill: 'Contar um a um',
    island: 1,
    home: 'Ligar cada coisa a um lugar é a base de contar sem pular nem repetir. Pergunte: como você sabe que não contou duas vezes?',
    rounds: [
      round(
        'Leve cada passarinho para um ninho. Quantos passarinhos estão nos ninhos?',
        'Leve um passarinho de cada vez para um ninho.',
        { mechanic: 'ninhos', birds: 4, nests: 4, question: 'nos_ninhos', options: [3, 4, 5] },
        {
          mechanic: 'ninhos',
          answer: 4,
          explanation: 'Isso! Quatro passarinhos, um em cada ninho.',
        },
      ),
      round(
        'Agora são mais passarinhos. Encha os ninhos! Quantos passarinhos ficaram sem ninho?',
        'Encha os ninhos. Quem ficou no chão?',
        { mechanic: 'ninhos', birds: 5, nests: 4, question: 'sem_ninho', options: [0, 1, 2] },
        {
          mechanic: 'ninhos',
          answer: 1,
          explanation: 'Isso! Cinco passarinhos e quatro ninhos: um ficou sem ninho.',
        },
      ),
      round(
        'Encha os ninhos e veja quem sobrou. Quantos ninhos faltam para todos?',
        'Cada passarinho no chão precisa de mais um ninho.',
        { mechanic: 'ninhos', birds: 6, nests: 4, question: 'ninhos_faltam', options: [1, 2, 3] },
        {
          mechanic: 'ninhos',
          answer: 2,
          explanation: 'Isso! Dois passarinhos no chão, então faltam dois ninhos.',
        },
      ),
    ],
  },
  {
    number: 2,
    slug: 'o-barquinho-dos-sapos',
    title: 'O barquinho dos sapos',
    skill: 'Juntar e retirar',
    island: 1,
    home: 'Prever antes de ver treina pensar na mudança, não só contar. Peça para a criança dizer o número antes de os sapos pularem.',
    rounds: [
      round(
        'Dois sapos vão pular para o barco. Quantos vão ficar no barco?',
        'Conte os sapos do barco. Depois conte os que vão chegar.',
        { mechanic: 'barquinho', start: 3, moves: [{ dir: 'in', count: 2 }], options: [4, 5, 6] },
        { mechanic: 'barquinho', answer: 5, explanation: 'Isso! Três e mais dois dá cinco sapos.' },
      ),
      round(
        'Dois sapos vão sair do barco. Quantos vão ficar?',
        'Quem tem a seta vai sair do barco.',
        { mechanic: 'barquinho', start: 5, moves: [{ dir: 'out', count: 2 }], options: [2, 3, 4] },
        { mechanic: 'barquinho', answer: 3, explanation: 'Isso! Cinco, saem dois, ficam três.' },
      ),
      round(
        'Três entram e três saem, ao mesmo tempo. Quantos ficam no barco?',
        'Olhe bem: quantos entram e quantos saem?',
        {
          mechanic: 'barquinho',
          start: 4,
          moves: [
            { dir: 'in', count: 3 },
            { dir: 'out', count: 3 },
          ],
          options: [3, 4, 7],
        },
        {
          mechanic: 'barquinho',
          answer: 4,
          explanation: 'Isso! Entraram três e saíram três: continua com quatro.',
        },
      ),
    ],
  },
  {
    number: 3,
    slug: 'a-balanca-das-macas',
    title: 'A balança das maçãs',
    skill: 'Deixar igual',
    island: 1,
    home: 'Igualar grupos prepara para a ideia de metade e de diferença. Pergunte: dava para fazer com menos passadas?',
    rounds: [
      round(
        'Passe maçãs de um prato para o outro até a balança ficar reta.',
        'Leve uma maçã do lado que desceu para o lado que subiu.',
        { mechanic: 'balanca', left: 5, right: 3 },
        { mechanic: 'balanca', explanation: 'Balança reta! Quatro de cada lado.' },
      ),
      round(
        'Agora tem mais maçãs! Deixe a balança reta de novo.',
        'Passe uma de cada vez e olhe a balança.',
        { mechanic: 'balanca', left: 6, right: 2 },
        { mechanic: 'balanca', explanation: 'Balança reta! Quatro de cada lado.' },
      ),
      round(
        'Deixe a balança reta passando o MENOR número de maçãs.',
        'Conte quantas sobram de um lado. Passe só a metade.',
        { mechanic: 'balanca', left: 7, right: 3, maxMoves: 2 },
        { mechanic: 'balanca', explanation: 'Só duas passadas! Cinco de cada lado.' },
      ),
    ],
  },
  {
    number: 4,
    slug: 'o-colar-que-se-repete',
    title: 'O colar que se repete',
    skill: 'Padrões',
    island: 1,
    home: 'Achar o pedaço que se repete é o começo de prever o que vem depois. Cantem juntos o padrão em voz alta.',
    rounds: [
      round(
        'Que conta vem agora? Toque nas contas de baixo.',
        'Diga em voz alta: sol, lua, sol, lua… E agora?',
        {
          mechanic: 'colar',
          colors: ['amarelo', 'azul'],
          beads: ['amarelo', 'azul', 'amarelo', 'azul', 'amarelo', 'azul', null, null, null],
          cut: false,
        },
        {
          mechanic: 'colar',
          block: ['amarelo', 'azul'],
          explanation: 'Isso! Sol, lua, sol, lua…',
        },
      ),
      round(
        'Complete o colar. Depois corte onde o pedaço que se repete termina.',
        'Repita junto: sol, lua, lua. Sol, lua, lua…',
        {
          mechanic: 'colar',
          colors: ['amarelo', 'azul', 'rosa'],
          beads: ['amarelo', 'azul', 'azul', 'amarelo', 'azul', 'azul', null, null, null],
          cut: true,
        },
        {
          mechanic: 'colar',
          block: ['amarelo', 'azul', 'azul'],
          cutAfter: 3,
          explanation: 'Isso! O pedaço tem três contas: sol, lua, lua.',
        },
      ),
      round(
        'Uma folha caiu no colar! Quais contas estão embaixo dela?',
        'Comece do início e vá contando até chegar na folha.',
        {
          mechanic: 'colar',
          colors: ['amarelo', 'azul', 'rosa'],
          beads: ['amarelo', 'azul', 'rosa', 'amarelo', null, null, 'amarelo', 'azul', 'rosa'],
          leaf: [4, 5],
          cut: false,
        },
        {
          mechanic: 'colar',
          block: ['amarelo', 'azul', 'rosa'],
          explanation: 'Isso! Embaixo da folha estavam a lua e a estrela.',
        },
      ),
    ],
  },
  {
    number: 5,
    slug: 'gira-e-encaixa',
    title: 'Gira e encaixa',
    skill: 'Formas que giram',
    island: 2,
    home: 'Girar uma forma na cabeça é uma habilidade de visualização. Pergunte antes de girar: quantas vezes vai precisar?',
    rounds: [
      round(
        'Gire a peça e encaixe no buraco.',
        'Olhe a ponta da peça. Gire até ela ficar como no buraco.',
        {
          mechanic: 'encaixe',
          piece: L_PIECE,
          holes: [{ id: 'buraco', cells: shifted(faiscaRotateCells(L_PIECE, 3), 2, 1) }],
          startTurns: 0,
        },
        {
          mechanic: 'encaixe',
          hole: 'buraco',
          explanation: 'Encaixou! A peça girou e ficou igual ao buraco.',
        },
      ),
      round(
        'Gire a peça até ela caber no buraco. Conte os giros com o Zappy!',
        'Gire uma vez e olhe. Ainda não? Gire de novo.',
        {
          mechanic: 'encaixe',
          piece: T_PIECE,
          holes: [{ id: 'buraco', cells: shifted(faiscaRotateCells(T_PIECE, 2), 1, 2) }],
          startTurns: 0,
        },
        {
          mechanic: 'encaixe',
          hole: 'buraco',
          explanation: 'Isso! Foram dois giros. A peça ficou de cabeça para baixo.',
        },
      ),
      round(
        'Duas peças parecidas. Só uma cabe no buraco!',
        'Gire as duas. Só uma consegue ficar igual ao buraco.',
        {
          mechanic: 'encaixe',
          pieces: [
            { id: 'laranja', cells: S_PIECE },
            { id: 'roxa', cells: faiscaMirrorCells(S_PIECE) },
          ],
          holes: [{ id: 'buraco', cells: shifted(faiscaRotateCells(S_PIECE, 1), 1, 1) }],
          startTurns: 0,
        },
        {
          mechanic: 'encaixe',
          hole: 'buraco',
          piece: 'laranja',
          explanation: 'Isso! A roxa é espelhada: girando, ela nunca cabe no buraco.',
        },
      ),
    ],
  },
  {
    number: 6,
    slug: 'zappy-volta-pra-casa',
    title: 'Zappy volta pra casa',
    skill: 'Caminhos',
    island: 2,
    home: 'Planejar os passos antes de andar é pensar como quem programa. Peça para a criança mostrar o caminho com o dedo primeiro.',
    rounds: [
      round(
        'Monte as setas para o Zappy chegar em casa.',
        'Conte os quadrados até a casa.',
        {
          mechanic: 'caminho',
          columns: 7,
          rows: 4,
          start: { x: 0, y: 1 },
          home: { x: 3, y: 1 },
          rocks: [],
          maxCommands: 10,
        },
        { mechanic: 'caminho', goal: 'reach', explanation: 'Chegou! Três setas para a direita.' },
      ),
      round(
        'Cuidado com as pedras! Monte o caminho.',
        'As pedras não deixam passar. Por onde dá?',
        {
          mechanic: 'caminho',
          columns: 7,
          rows: 4,
          start: { x: 0, y: 3 },
          home: { x: 2, y: 0 },
          rocks: [
            { x: 1, y: 3 },
            { x: 1, y: 2 },
          ],
          maxCommands: 10,
        },
        { mechanic: 'caminho', goal: 'reach', explanation: 'Chegou! Você desviou das pedras.' },
      ),
      round(
        'Ache o caminho MAIS CURTO até a casa.',
        'Tem dois caminhos. Conte as setas de cada um.',
        {
          mechanic: 'caminho',
          columns: 7,
          rows: 4,
          start: { x: 0, y: 1 },
          home: { x: 4, y: 1 },
          rocks: [
            { x: 2, y: 1 },
            { x: 2, y: 2 },
          ],
          maxCommands: 10,
        },
        {
          mechanic: 'caminho',
          goal: 'shortest',
          explanation: 'Isso! Seis setas: o caminho mais curto.',
        },
      ),
    ],
  },
  {
    number: 7,
    slug: 'duas-pecas-um-quadrado',
    title: 'Duas peças, um quadrado',
    skill: 'Montar figuras',
    island: 2,
    home: 'Ver uma figura como soma de partes ajuda a contar áreas e a resolver quebra-cabeças. Pergunte: e se a peça girasse?',
    rounds: [
      round(
        'Arraste as duas peças para cobrir o quadrado.',
        'Uma peça em cima, outra embaixo.',
        {
          mechanic: 'montagem',
          target: [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ],
          pieces: [
            {
              id: 'verde',
              cells: [
                [0, 0],
                [1, 0],
              ],
              color: 'verde',
            },
            {
              id: 'laranja',
              cells: [
                [0, 0],
                [1, 0],
              ],
              color: 'laranja',
            },
          ],
        },
        {
          mechanic: 'montagem',
          reference: [
            { id: 'verde', x: 0, y: 0, turns: 0 },
            { id: 'laranja', x: 0, y: 1, turns: 0 },
          ],
          explanation: 'Isso! Duas peças formaram um quadrado.',
        },
      ),
      round(
        'Outras peças! Cubra o quadrado de novo.',
        'Ponha a peça grande primeiro. Onde sobra um buraquinho?',
        {
          mechanic: 'montagem',
          target: [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ],
          pieces: [
            {
              id: 'azul',
              cells: [
                [0, 0],
                [0, 1],
                [1, 1],
              ],
              color: 'azul',
            },
            { id: 'amarela', cells: [[0, 0]], color: 'amarelo' },
          ],
        },
        {
          mechanic: 'montagem',
          reference: [
            { id: 'azul', x: 0, y: 0, turns: 0 },
            { id: 'amarela', x: 1, y: 0, turns: 0 },
          ],
          explanation: 'Isso! A peça grande e o quadradinho cobriram tudo.',
        },
      ),
      round(
        'Agora o quadrado é grande. Cubra com as duas peças. Se precisar, gire uma delas.',
        'Ponha a peça verde primeiro. Olhe o buraco que sobra. Gire a roxa até ficar igual a ele.',
        {
          mechanic: 'montagem',
          target: Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3)] as const),
          pieces: [
            { id: 'verde', cells: MOLDURA_PIECE, color: 'verde' },
            { id: 'roxa', cells: faiscaRotateCells(CANTINHO_PIECE, 3), color: 'roxo' },
          ],
        },
        {
          mechanic: 'montagem',
          reference: [
            { id: 'verde', x: 0, y: 0, turns: 0 },
            { id: 'roxa', x: 1, y: 1, turns: 1 },
          ],
          explanation: 'Isso! Duas peças formaram um quadrado grande.',
        },
      ),
    ],
  },
  {
    number: 8,
    slug: 'qual-cobrinha-e-maior',
    title: 'Qual cobrinha é maior?',
    skill: 'Medir',
    island: 2,
    home: 'Para comparar tamanhos, as duas coisas começam do mesmo lugar. Brinque de medir objetos da casa encostados na parede.',
    rounds: [
      round(
        'Encoste as duas cobrinhas na parede. Qual é a maior?',
        'Leve as duas cobrinhas até a parede. Toque nas setas.',
        {
          mechanic: 'medir',
          snakes: [
            { id: 'verde', color: 'verde', length: 5, offset: 3 },
            { id: 'laranja', color: 'laranja', length: 7, offset: 1 },
          ],
          asks: ['maior'],
          askBeforeAligning: false,
        },
        {
          mechanic: 'medir',
          bigger: 'laranja',
          explanation: 'Isso! A laranja tem sete blocos, a verde tem cinco.',
        },
      ),
      round(
        'A jarra cheia enche quatro copos. O balde cheio enche seis copos. Onde cabe mais água?',
        'Conte os copos da jarra. Depois conte os copos do balde.',
        {
          mechanic: 'pergunta',
          cena: {
            quadros: [
              { tipo: 'medida', vasilha: 'jarra', copos: 4 },
              { tipo: 'medida', vasilha: 'balde', copos: 6 },
            ],
          },
          cartas: [
            { fala: 'Na jarra.', desenho: { tipo: 'figuras', itens: [{ figura: 'jarra' }] } },
            { fala: 'No balde.', desenho: { tipo: 'figuras', itens: [{ figura: 'balde' }] } },
            {
              fala: 'Nos dois cabe igual.',
              desenho: { tipo: 'figuras', itens: [{ figura: 'jarra' }, { figura: 'balde' }] },
            },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 1,
          porques: [
            'A jarra é alta, mas enche só quatro copos.',
            '',
            'Um enche quatro copos e o outro enche seis. Não é igual.',
          ],
          explanation: 'Isso! O balde enche seis copos, a jarra enche quatro. No balde cabe mais.',
        },
      ),
      round(
        'Qual cobrinha é maior? Olhe bem! Depois encoste as duas na parede.',
        'Para comparar, as duas começam no mesmo lugar.',
        {
          mechanic: 'medir',
          snakes: [
            { id: 'verde', color: 'verde', length: 5, offset: 5 },
            { id: 'laranja', color: 'laranja', length: 7, offset: 0 },
          ],
          asks: ['maior', 'diferenca'],
          askBeforeAligning: true,
          options: [1, 2, 3],
        },
        {
          mechanic: 'medir',
          bigger: 'laranja',
          difference: 2,
          explanation:
            'Isso! A verde ia mais longe, mas a laranja é maior: tem dois blocos a mais.',
        },
      ),
    ],
  },
  {
    number: 9,
    slug: 'o-que-vem-primeiro',
    title: 'O que vem primeiro?',
    skill: 'Tempo e sequência',
    island: 3,
    home: 'Ordenar acontecimentos é contar uma história com começo, meio e fim. Peça para a criança contar a história com as figuras.',
    rounds: [
      round(
        'Arrume o dia do Zappy, do amanhecer até a noite. Toque na figura que vem primeiro. Depois toque na casinha 1.',
        'O dia começa quando o sol nasce. O Zappy está tomando café. Ache essa figura.',
        {
          mechanic: 'sequencia',
          cards: [
            { id: 'tarde', picture: 'tarde' },
            { id: 'noite', picture: 'noite' },
            { id: 'manha', picture: 'manha' },
            { id: 'meiodia', picture: 'meiodia' },
          ],
          slots: 4,
        },
        {
          mechanic: 'sequencia',
          order: ['manha', 'meiodia', 'tarde', 'noite'],
          explanation: 'Isso! Manhã, meio-dia, tarde e noite.',
        },
      ),
      round(
        'Conte a história da borboleta. Ela começa num ovinho bem pequeno, na folha. Uma figura não é dessa história!',
        'Do ovinho na folha sai uma lagarta. Que figura vem depois dela?',
        {
          mechanic: 'sequencia',
          cards: [
            { id: 'casulo', picture: 'casulo' },
            { id: 'pintinho', picture: 'pintinho' },
            { id: 'borboleta', picture: 'borboleta' },
            { id: 'ovos', picture: 'ovinhos' },
            { id: 'lagarta', picture: 'lagarta' },
          ],
          slots: 4,
        },
        {
          mechanic: 'sequencia',
          order: ['ovos', 'lagarta', 'casulo', 'borboleta'],
          explanation:
            'Isso! Ovinhos, lagarta, casulo e borboleta. O pintinho é de outra história.',
        },
      ),
      round(
        'São três horas: hora do lanche. O ponteiro pequeno mostra a hora. Qual relógio mostra três horas?',
        'Ache o número três no relógio. O ponteiro pequeno e rosa aponta para ele.',
        {
          mechanic: 'pergunta',
          cena: { quadros: [{ tipo: 'numero', valor: 3 }] },
          cartas: [
            {
              fala: 'O ponteiro pequeno está no doze.',
              desenho: { tipo: 'relogio', hora: 12, minuto: 15 },
            },
            {
              fala: 'O ponteiro pequeno está no nove.',
              desenho: { tipo: 'relogio', hora: 9, minuto: 0 },
            },
            {
              fala: 'O ponteiro pequeno está no três.',
              desenho: { tipo: 'relogio', hora: 3, minuto: 0 },
            },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 2,
          porques: [
            'Nesse, quem está no três é o ponteiro grande. Olhe o pequeno.',
            'Nesse, o ponteiro pequeno está no nove: são nove horas.',
            '',
          ],
          explanation: 'Isso! O ponteiro pequeno está no três e o grande no doze: três horas.',
        },
      ),
    ],
  },
  {
    number: 10,
    slug: 'quem-e-o-monstrinho',
    title: 'Quem é o monstrinho?',
    skill: 'Pistas',
    island: 3,
    home: 'Eliminar o que não serve é um jeito poderoso de pensar. Pergunte: por que você riscou esse?',
    rounds: [
      round(
        'Quem é o monstrinho escondido? Ele é verde e tem chifres. Toque para riscar quem não é.',
        'Primeiro risque os que não são verdes.',
        {
          mechanic: 'pistas',
          monsters: MONSTERS,
          clues: [
            { id: 'verde', about: 'cor', color: 'verde', yes: true },
            { id: 'chifres', about: 'chifres', yes: true },
          ],
          askUseless: false,
        },
        { mechanic: 'pistas', hidden: 'd', explanation: 'Achou! Verde e com chifres.' },
      ),
      round(
        'Agora são três pistas. Toque numa pista para ouvir, e risque quem não combina.',
        'Toque numa pista e risque quem não combina com ela.',
        {
          mechanic: 'pistas',
          monsters: MONSTERS,
          clues: [
            { id: 'nao-rosa', about: 'cor', color: 'rosa', yes: false },
            { id: 'um-olho', about: 'olhos', eyes: 1, yes: true },
            { id: 'sem-chifres', about: 'chifres', yes: false },
          ],
          askUseless: false,
        },
        {
          mechanic: 'pistas',
          hidden: 'c',
          explanation: 'Achou! Não é rosa, tem um olho e não tem chifres.',
        },
      ),
      round(
        'Quatro pistas! Mas atenção: uma delas não ajuda em nada.',
        'Uma pista não tira ninguém. Qual?',
        {
          mechanic: 'pistas',
          monsters: MONSTERS,
          clues: [
            { id: 'boca', about: 'boca', yes: true },
            { id: 'dois-olhos', about: 'olhos', eyes: 2, yes: true },
            { id: 'nao-verde', about: 'cor', color: 'verde', yes: false },
            { id: 'chifres', about: 'chifres', yes: true },
          ],
          askUseless: true,
        },
        {
          mechanic: 'pistas',
          hidden: 'e',
          useless: 'boca',
          explanation: 'Achou! E todo monstrinho tem boca: essa pista não tirou ninguém.',
        },
      ),
    ],
  },
  {
    number: 11,
    slug: 'o-que-vai-sair-do-saquinho',
    title: 'O que vai sair do saquinho?',
    skill: 'Chance',
    island: 3,
    home: 'Com certeza, pode ser e não tem como são as primeiras ideias de chance. Brinquem com um saquinho de verdade e prevejam juntos.',
    rounds: [
      round(
        'O Zappy vai tirar uma coisa do saquinho sem olhar. Vai sair estrela?',
        'Olhe bem dentro do saquinho: o que tem lá?',
        {
          mechanic: 'sorteio',
          bag: ['estrela', 'estrela', 'estrela'],
          questions: [{ target: 'estrela' }, { target: 'lua' }],
          draws: 3,
        },
        {
          mechanic: 'sorteio',
          answers: ['certeza', 'impossivel'],
          explanation:
            'Isso! Só tem estrela: vai sair estrela com certeza, e lua não tem como sair.',
        },
      ),
      round(
        'E agora, com estrelas e luas? Vai sair estrela?',
        'Tem estrelas e tem luas lá dentro...',
        {
          mechanic: 'sorteio',
          bag: ['estrela', 'lua', 'estrela', 'lua'],
          questions: [{ target: 'estrela' }],
          draws: 3,
        },
        {
          mechanic: 'sorteio',
          answers: ['pode'],
          explanation: 'Isso! Pode sair estrela, e pode sair lua.',
        },
      ),
      round(
        'Deixe o saquinho de um jeito que só saia estrela.',
        'Toque nas luas para tirar do saquinho.',
        {
          mechanic: 'sorteio',
          bag: ['lua', 'estrela', 'lua', 'estrela', 'lua'],
          questions: [],
          arrange: 'estrela',
          draws: 3,
        },
        {
          mechanic: 'sorteio',
          answers: [],
          explanation: 'Isso! Sem luas no saquinho, só pode sair estrela.',
        },
      ),
    ],
  },
  {
    number: 12,
    slug: 'mostre-do-seu-jeito',
    title: 'Mostre do seu jeito',
    skill: 'Desenhar o raciocínio',
    island: 3,
    home: 'Desenhar é um jeito de explicar o que pensou, sem precisar escrever. Peça para a criança contar o que desenhou.',
    rounds: [
      round(
        'Toque em duas maçãs para fazer uma rodinha. Se quiser, desenhe com o dedo.',
        'Escolha duas maçãs. Depois mais duas, até acabar.',
        {
          mechanic: 'desenho',
          items: items('maca', [
            [140, 190],
            [290, 230],
            [520, 170],
            [700, 250],
            [220, 440],
            [600, 450],
          ]),
          rule: { kind: 'grupos', size: 2, askRemainder: false },
        },
        { mechanic: 'desenho', explanation: 'Isso! Três rodinhas de duas maçãs.' },
      ),
      round(
        'Os amigos votaram no bicho preferido. Cada carinha é um voto. Qual bicho teve mais votos?',
        'Olhe a coluna mais alta. Se quiser, conte as carinhas de cada bicho.',
        {
          mechanic: 'pergunta',
          cena: {
            quadros: [
              {
                tipo: 'grafico',
                colunas: [
                  { figura: 'gato', quantas: 4 },
                  { figura: 'cachorro', quantas: 3 },
                  { figura: 'coelho', quantas: 5 },
                ],
              },
            ],
          },
          cartas: [
            { fala: 'O gato.', desenho: { tipo: 'figuras', itens: [{ figura: 'gato' }] } },
            { fala: 'O cachorro.', desenho: { tipo: 'figuras', itens: [{ figura: 'cachorro' }] } },
            { fala: 'O coelho.', desenho: { tipo: 'figuras', itens: [{ figura: 'coelho' }] } },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 2,
          porques: [
            'O gato teve quatro votos. Tem uma coluna mais alta.',
            'O cachorro teve três votos. É a coluna mais baixa.',
            '',
          ],
          explanation: 'Isso! O coelho teve cinco votos. A coluna dele é a mais alta.',
        },
      ),
      round(
        'Tem mais gatinhos ou mais peixinhos? Ligue cada gatinho a um peixinho.',
        'Toque em um gatinho e depois em um peixinho.',
        {
          mechanic: 'desenho',
          items: [
            ...items('gato', [
              [300, 160],
              [420, 160],
              [540, 160],
              [660, 160],
              [780, 160],
            ]),
            ...items('peixe', [
              [100, 440],
              [360, 440],
              [620, 440],
              [880, 440],
            ]),
          ],
          rule: { kind: 'pares', from: 'gato', to: 'peixe' },
        },
        {
          mechanic: 'desenho',
          more: 'gato',
          explanation:
            'Isso! Um gatinho ficou sem peixe: tem mais gatinhos, mesmo os peixes ocupando mais espaço.',
        },
      ),
    ],
  },
  {
    number: 13,
    slug: 'quantos-cubinhos',
    title: 'Quantos cubinhos?',
    skill: 'Desafio extra em 3D',
    island: 3,
    home: 'Contar o que não se vê pede imaginar o espaço. Montem torres com blocos e contem juntos, inclusive os de baixo.',
    rounds: [
      round(
        'Quantos cubinhos tem nessa torre? Você pode girar e separar.',
        'Conte os de baixo, depois os de cima.',
        {
          mechanic: 'cubos3d',
          cubes: [
            [0, 0, 0],
            [1, 0, 0],
            [2, 0, 0],
            [1, 1, 0],
          ],
          options: [3, 4, 5],
        },
        {
          mechanic: 'cubos3d',
          answer: 4,
          explanation: 'Isso! Três embaixo e um em cima: quatro cubinhos.',
        },
      ),
      round(
        'Uma barra tem dez cubinhos. Quantos cubinhos tem aqui ao todo?',
        'A barra já tem dez. Conte os soltos a partir dela: onze, doze…',
        {
          mechanic: 'pergunta',
          cena: { quadros: [{ tipo: 'dezena', barras: 1, soltos: 3 }] },
          cartas: [
            { fala: 'Quatro.', desenho: { tipo: 'numero', valor: 4, so: true } },
            { fala: 'Treze.', desenho: { tipo: 'numero', valor: 13, so: true } },
            { fala: 'Trinta e um.', desenho: { tipo: 'numero', valor: 31, so: true } },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 1,
          porques: [
            'Você contou a barra como um. Ela tem dez cubinhos!',
            '',
            'Trinta e um tem três barras de dez. Aqui só tem uma.',
          ],
          explanation: 'Isso! Dez da barra e mais três soltos: treze cubinhos.',
        },
      ),
      round(
        'Um cubão! Quantos cubinhos tem? Cuidado com o que está escondido.',
        'Gire a torre e olhe por trás.',
        {
          mechanic: 'cubos3d',
          // Falta o de baixo, atrás e à esquerda (z 1 é o fundo): de frente, parece ter oito.
          cubes: [
            [0, 0, 0],
            [1, 0, 0],
            [0, 1, 0],
            [1, 1, 0],
            [1, 0, 1],
            [0, 1, 1],
            [1, 1, 1],
          ],
          options: [6, 7, 8],
        },
        {
          mechanic: 'cubos3d',
          answer: 7,
          explanation: 'Isso! Seriam oito, mas falta um atrás: sete cubinhos.',
        },
      ),
    ],
  },
]
