import { FAISCA_AVANCADO_STOPS } from './avancado'
import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial da biblioteca Matemática · Faísca · Avançado (proposta do canvas de
 * 16/12/2026, com os 13 protótipos jogáveis). Treze jogos de três rodadas: a primeira ensina o
 * modo novo (o mínimo, inventar, achar todos), a segunda mostra quando o Zappy erra (ou pede todos
 * os jeitos) e a terceira é o cartão de desafio, no formato das olimpíadas. Onde o protótipo e a
 * spec divergem, vale o protótipo.
 * Contém as soluções: uso exclusivo do gerador de manifesto, dos testes e da prévia local.
 * Nunca importe este arquivo em código que vai para o navegador.
 */
const round = (
  prompt: string,
  /** A dica; na rodada que troca de pedido no meio, uma lista: a do primeiro e a do segundo. */
  hint: string | readonly string[],
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({
  prompt,
  hints: typeof hint === 'string' ? [hint] : hint,
  config,
  solution,
})

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

/** Porquês das cartas erradas fora do cartão (valor da carta → fala do Zappy). */
const whys = (...items: [number, string][]) => items.map(([value, text]) => ({ value, text }))

/** O que vem da trilha pública: título, habilidade, ilha e o texto para a família. */
const stop = (number: number) => {
  const item = FAISCA_AVANCADO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  const island = item.island
  if (island !== 1 && island !== 2 && island !== 3)
    throw new Error(`Ilha fora do Avançado: ${number}`)
  return { number, title: item.title, skill: item.skill, island, home: item.home }
}

/** A figura que cresce: o canto, `n - 1` casas para cima e `n - 1` para o lado. */
const growing = (n: number) => {
  const base = n - 1
  return [
    [0, base] as const,
    ...Array.from({ length: base }, (_, i) => [0, base - 1 - i] as const),
    ...Array.from({ length: base }, (_, i) => [i + 1, base] as const),
  ]
}

const rect = (w: number, h: number) =>
  Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)] as const)

const ROW_OF_FOUR = [
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
] as const
const CROSS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [1, 2],
] as const

export const FAISCA_AVANCADO_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(1),
    slug: 'ninguem-fica-de-fora',
    rounds: [
      round(
        'Sente as sete crianças. Cabem duas em cada carrinho. Use o menor número de carrinhos.',
        'Encha cada carrinho antes de usar outro.',
        {
          mechanic: 'ninhos',
          theme: 'carrinhos',
          birds: 7,
          nests: 6,
          perNest: 2,
          question: 'minimo',
        },
        {
          mechanic: 'ninhos',
          answer: 4,
          explanation: 'Isso! Quatro carrinhos. Menos que isso, alguém fica de fora.',
        },
      ),
      round(
        'A fila de cima é mais comprida. Eu acho que ela tem mais crianças. Está certo?',
        'Toque numa criança de cima e numa de baixo para fazer um par.',
        {
          mechanic: 'filas',
          top: 5,
          bottom: 6,
          longer: 'top',
          claim: 'A fila de cima tem mais crianças.',
        },
        {
          mechanic: 'filas',
          explanation: 'Isso! Sobrou uma embaixo: embaixo tem mais. Eu me enganei!',
        },
      ),
      round(
        'Dez crianças vão passear. Cada carro leva três. Quantos carros, no mínimo, para ninguém ficar de fora?',
        'Encha os carros de três em três: 3, 6, 9... e a décima?',
        {
          mechanic: 'ninhos',
          theme: 'carrinhos',
          birds: 10,
          nests: 5,
          perNest: 3,
          question: 'minimo',
          card: {
            options: numbers(3, 4, 5, 7, 10),
            toyPrompt: 'Sente as dez crianças nos carros, enchendo um de cada vez.',
          },
        },
        {
          mechanic: 'ninhos',
          answer: 4,
          explanation: 'Isso! Quatro carros: três cheios e um com a décima criança.',
          card: {
            answer: 1,
            reasons: reasons(
              'Três carros levam só nove. Uma criança fica de fora!',
              '',
              'Com cinco sobra carro vazio. Dá com menos.',
              'Sete carros é demais.',
              'Dez seria um carro para cada criança.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(2),
    slug: 'o-elevador-da-debinha',
    rounds: [
      round(
        'O elevador saiu com duas pessoas. Faça ele chegar com cinco.',
        'Do 2 até o 5 faltam 3. Quantos entram em cada andar?',
        {
          mechanic: 'barquinho',
          theme: 'elevador',
          start: 2,
          goal: 'criar',
          target: 5,
          floors: 2,
          ways: 2,
          capacity: 8,
        },
        {
          mechanic: 'barquinho',
          answer: 5,
          explanation: 'Dois jeitos diferentes! Os dois chegam com 5.',
        },
      ),
      round(
        'No fim, o elevador tem 6 pessoas. No 1º andar saíram 2. No 2º andar entraram 3. Quantas havia no começo?',
        'Aperte Voltar o filme. Quem entrou sai. Quem saiu volta.',
        {
          mechanic: 'barquinho',
          theme: 'elevador',
          start: 6,
          ask: 'inicio',
          moves: [
            { dir: 'out', count: 2 },
            { dir: 'in', count: 3 },
          ],
          options: [1, 5, 7, 11],
        },
        {
          mechanic: 'barquinho',
          answer: 5,
          whys: whys(
            [1, 'Voltando o filme, quem saiu volta a entrar!'],
            [7, 'Os três que entraram no 2º andar saem quando o filme volta.'],
            [11, 'Somou tudo. Os três que entraram têm que sair!'],
          ),
          explanation: 'Isso! Havia 5. Saíram 2: 3. Entraram 3: 6.',
        },
      ),
      round(
        'Numa parada, desceram três e subiram cinco. Agora há nove. Quantos havia antes?',
        'Volte o filme: os 5 que subiram descem e os 3 que desceram voltam.',
        {
          mechanic: 'barquinho',
          theme: 'elevador',
          start: 9,
          ask: 'inicio',
          stops: [{ in: 5, out: 3 }],
          options: [1, 7, 9, 11],
          card: {
            options: numbers(7, 11, 9, 17, 1),
            toyPrompt: 'Aperte Voltar o filme. Depois escolha uma carta.',
          },
        },
        {
          mechanic: 'barquinho',
          answer: 7,
          explanation: 'Isso! Havia sete. Desceram três: quatro. Subiram cinco: nove.',
          card: {
            answer: 0,
            reasons: reasons(
              '',
              'Ao contrário: quem subiu desce, quem desceu sobe.',
              'Nove é agora. E antes?',
              'Somou tudo.',
              'Fez a mesma conta de ida.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(3),
    slug: 'as-balancas-do-mercado',
    rounds: [
      round(
        'Olhe as duas balanças pequenas. Ponha maçãs até a balança grande ficar reta.',
        'Melancia vale dois abacaxis. E cada abacaxi vale duas maçãs.',
        {
          mechanic: 'balanca',
          left: 4,
          right: 0,
          fruits: { theme: 'frutas', left: [1, 0, 0], basket: [0, 0, 6] },
        },
        {
          mechanic: 'balanca',
          explanation:
            'Isso! Quatro maçãs: a melancia vale dois abacaxis, e cada abacaxi vale duas maçãs.',
        },
      ),
      round(
        'Agora a melancia tem uma maçã junto. Equilibre usando o MENOR número de frutas.',
        'Abacaxi pesa como duas maçãs. Use abacaxis para gastar menos frutas.',
        {
          mechanic: 'balanca',
          left: 5,
          right: 0,
          fruits: { theme: 'frutas', left: [1, 0, 1], basket: [0, 3, 6] },
          fewest: true,
        },
        {
          mechanic: 'balanca',
          explanation: 'Isso! Só três frutas: dois abacaxis e uma maçã.',
        },
      ),
      round(
        'Olhe as duas balanças com cadeado. Quantas caixas pequenas pesam como a caixa grande?',
        'A grande vale duas médias. Cada média vale três pequenas.',
        {
          mechanic: 'balanca',
          left: 6,
          right: 0,
          fruits: { theme: 'caixas', left: [1, 0, 0], basket: [0, 0, 8] },
          card: {
            options: numbers(5, 6, 3, 2, 9),
            toyPrompt: 'Ponha caixas pequenas no prato até a balança ficar reta.',
          },
        },
        {
          mechanic: 'balanca',
          explanation: 'Isso! Seis pequenas: cada média vale três, e a grande vale duas médias.',
          card: {
            answer: 1,
            reasons: reasons(
              'Cinco é dois mais três. Cada média vale três!',
              '',
              'Três é uma média só.',
              'Dois é em médias.',
              'Nove seria com três médias.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(4),
    slug: 'a-figura-que-cresce',
    rounds: [
      round(
        'Olhe as figuras 1, 2 e 3. Pinte a figura 4 na malha.',
        'Compare a figura 2 com a 3: o que ela ganhou?',
        {
          mechanic: 'malha',
          columns: 5,
          rows: 5,
          shown: [growing(1), growing(2), growing(3)],
          label: 4,
          target: growing(4),
          rule: 'Cada figura ganha UM em cima e UM do lado.',
        },
        {
          mechanic: 'malha',
          explanation: 'Isso! Sete: um em cima e um do lado a mais que a figura 3.',
        },
      ),
      round(
        'Pinte as três primeiras contas com duas cores. O colar repete sozinho.',
        [
          'Escolha uma cor e toque em uma conta. Troque a cor antes da última.',
          'Conte 1, 2, 3, 1, 2, 3, 1. A 7ª é igual a qual conta do bloco?',
        ],
        {
          mechanic: 'colar',
          colors: ['vermelho', 'azul', 'amarelo'],
          beads: [null, null, null],
          cut: false,
          create: { length: 9, position: 7, color: 'vermelho', colors: 2 },
          ways: 2,
        },
        {
          mechanic: 'colar',
          block: ['vermelho', 'azul', 'azul'],
          explanation: 'Dois colares diferentes! Nos dois, a 1ª conta do bloco é vermelha.',
        },
      ),
      round(
        'Figura 1, um quadradinho. Figura 2, três. Figura 3, cinco. Quantos quadradinhos terá a figura 5?',
        'Pinte a figura 4 de cabeça e depois ponha mais um em cima e um do lado.',
        {
          mechanic: 'malha',
          columns: 5,
          rows: 5,
          shown: [growing(1), growing(2), growing(3)],
          label: 5,
          target: growing(5),
          rule: 'Cada figura ganha UM em cima e UM do lado.',
          card: {
            options: numbers(7, 8, 9, 10, 11),
            toyPrompt: 'Pinte a figura 5 na malha.',
          },
        },
        {
          mechanic: 'malha',
          explanation: 'Isso! Nove: 1, 3, 5, 7, 9. Cada figura ganha dois.',
          card: {
            answer: 2,
            reasons: reasons(
              'Sete é a figura 4.',
              'Oito? Os números pulam de dois: 1, 3, 5, 7...',
              '',
              'Não é o dobro: cresce dois de cada vez.',
              'Onze já é a figura 6.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(5),
    slug: 'quantos-quadrados-voce-ve',
    rounds: [
      round(
        'Ache todos os quadrados, pequenos e grandes. Encaixe a moldura em cada um.',
        'Ponha a moldura pequena em cada casa. E a grande?',
        {
          mechanic: 'molduras',
          columns: 2,
          rows: 2,
          frames: [
            [1, 1],
            [2, 2],
          ],
          noun: 'quadrado',
        },
        { mechanic: 'molduras', explanation: 'Cinco! Quatro pequenos e um grande.' },
      ),
      round(
        'Agora ache TODAS as fileiras: de uma casa, de duas e de três.',
        'Primeiro todas de um. Depois todas de dois. Depois a de três.',
        {
          mechanic: 'molduras',
          columns: 3,
          rows: 1,
          frames: [
            [1, 1],
            [2, 1],
            [3, 1],
          ],
          noun: 'fileira',
        },
        { mechanic: 'molduras', explanation: 'Seis! Três de um, duas de dois e uma de três.' },
      ),
      round(
        'Quantos quadrados há nesta figura? Conte os pequenos e os grandes.',
        'Primeiro os pequenos. Depois procure os quadrados grandes.',
        {
          mechanic: 'molduras',
          columns: 3,
          rows: 2,
          frames: [
            [1, 1],
            [2, 2],
          ],
          noun: 'quadrado',
          card: {
            options: numbers(6, 7, 8, 9, 10),
            toyPrompt: 'Use as molduras e guarde todos os quadrados.',
          },
        },
        {
          mechanic: 'molduras',
          explanation: 'Isso! Oito: seis pequenos e dois grandes.',
          card: {
            answer: 2,
            reasons: reasons(
              'Seis são só os pequenos. E os grandes?',
              'Tem mais de um quadrado grande!',
              '',
              'Nove é demais. Aqui não cabe quadrado de três.',
              'Dez é demais. Contou algum duas vezes?',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(6),
    slug: 'o-programa-com-defeito',
    rounds: [
      round(
        'Olhe as setas que eu pus. Eu acho que elas me levam para casa. Está certo?',
        'Ande com o dedo seta por seta. Onde bate?',
        {
          mechanic: 'caminho',
          columns: 5,
          rows: 4,
          start: { x: 0, y: 3 },
          home: { x: 4, y: 2 },
          rocks: [
            { x: 2, y: 2 },
            { x: 1, y: 0 },
          ],
          maxCommands: 5,
          given: ['right', 'right', 'up', 'right', 'up'],
          fix: true,
          claim: 'As setas levam o Zappy para casa.',
        },
        {
          mechanic: 'caminho',
          goal: 'reach',
          explanation: 'Isso! Só a terceira seta estava errada.',
        },
      ),
      round(
        'Ache TODOS os caminhos de exatamente três setas até a casa. Guarde cada um.',
        'A seta para cima pode ir no começo, no meio ou no fim.',
        {
          mechanic: 'caminho',
          columns: 5,
          rows: 4,
          start: { x: 1, y: 2 },
          home: { x: 3, y: 1 },
          rocks: [
            { x: 0, y: 0 },
            { x: 4, y: 3 },
          ],
          maxCommands: 3,
          goal: 'todos',
          length: 3,
        },
        {
          mechanic: 'caminho',
          goal: 'reach',
          explanation: 'Três caminhos! A seta para cima no começo, no meio ou no fim.',
        },
      ),
      round(
        'Andando só para a direita e para cima, quantos caminhos diferentes levam até a casa?',
        'Comece pelos caminhos das beiradas. Depois os de zigue-zague.',
        {
          mechanic: 'caminho',
          columns: 5,
          rows: 4,
          start: { x: 1, y: 3 },
          home: { x: 3, y: 1 },
          rocks: [{ x: 0, y: 0 }],
          maxCommands: 4,
          goal: 'todos',
          length: 4,
          card: {
            options: numbers(2, 4, 5, 6, 8),
            toyPrompt: 'Monte caminhos de quatro setas e guarde cada um.',
          },
        },
        {
          mechanic: 'caminho',
          goal: 'reach',
          explanation: 'Isso! Seis caminhos: dois pelas beiradas e quatro em zigue-zague.',
          card: {
            answer: 3,
            reasons: reasons(
              'Tem mais que os dois das beiradas.',
              'Faltam os que fazem zigue-zague.',
              'Falta um. Teste no brinquedo!',
              '',
              'Oito é demais. Algum se repetiu?',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(7),
    slug: 'da-ou-nao-da',
    rounds: [
      round(
        'Cubra a figura com dominós. Depois cubra de OUTRO jeito.',
        'Comece pelos cantos. Um canto só tem um jeito de ser coberto?',
        {
          mechanic: 'dominos',
          cells: [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
            [2, 1],
            [3, 1],
            [2, 2],
            [3, 2],
          ],
          ways: 2,
        },
        {
          mechanic: 'dominos',
          explanation: 'Dois jeitos diferentes! A mesma figura, outros dominós.',
        },
      ),
      round(
        'A figura tem nove casas. Eu acho que não dá para cobrir tudo com dominós. Está certo?',
        'Cada dominó cobre duas casas. Conte de dois em dois: 2, 4, 6, 8... e 9?',
        { mechanic: 'dominos', cells: rect(3, 3), claim: 'Não dá para cobrir tudo com dominós.' },
        {
          mechanic: 'dominos',
          explanation:
            'Isso! Eu acertei: o dominó cobre de dois em dois. Com nove casas, sempre sobra uma.',
        },
      ),
      round(
        'Qual destas figuras NÃO dá para cobrir com dominós?',
        'Conte as casas de cada figura. Dá para fazer pares?',
        {
          mechanic: 'dominos',
          cells: CROSS,
          card: {
            options: [
              { kind: 'figura', label: 'quadrado de quatro', cells: rect(2, 2) },
              { kind: 'figura', label: 'fila de quatro', cells: rect(4, 1) },
              {
                kind: 'figura',
                label: 'L de seis',
                cells: [
                  [0, 0],
                  [0, 1],
                  [0, 2],
                  [1, 2],
                  [2, 2],
                  [3, 2],
                ],
              },
              { kind: 'figura', label: 'cruz de cinco', cells: CROSS },
              { kind: 'figura', label: 'retângulo de seis', cells: rect(3, 2) },
            ],
            toyPrompt: 'Escolha uma figura e tente cobrir com dominós.',
          },
        },
        {
          mechanic: 'dominos',
          explanation: 'Isso! A cruz tem cinco casas. Dominó cobre de dois em dois: sempre sobra.',
          card: {
            answer: 3,
            reasons: reasons(
              'Essa dá: olhe os pares.',
              'Essa dá: olhe os pares.',
              'Essa dá: olhe os pares.',
              '',
              'Essa dá: olhe os pares.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(8),
    slug: 'a-regua-quebrada',
    rounds: [
      round(
        'A régua quebrou e começa no 3. Quanto mede a fita?',
        'Não conte as marcas. Conte os pulinhos de uma marca até a outra.',
        {
          mechanic: 'regua',
          start: 3,
          end: 10,
          from: 3,
          to: 7,
          object: 'fita',
          options: [3, 4, 7, 10],
        },
        {
          mechanic: 'regua',
          answer: 4,
          whys: whys(
            [3, 'Três é onde a fita começa. Conte os pulinhos!'],
            [7, 'Sete é onde a fita acaba. Conte os pulinhos!'],
            [10, 'Dez é o fim da régua, não da fita.'],
          ),
          explanation: 'Isso! Do 3 ao 7 são 4 pulinhos. A fita mede 4.',
        },
      ),
      round(
        'As duas figuras têm quatro quadradinhos. Eu acho que a volta das duas é igual. Está certo?',
        'Toque em cada lado da borda. A formiga conta a volta.',
        {
          mechanic: 'contorno',
          figures: [
            { id: 'quadrado', name: 'o quadrado', cells: rect(2, 2) },
            { id: 'fila', name: 'a fila', cells: rect(4, 1) },
          ],
          claim: 'A volta das duas figuras é igual.',
        },
        {
          mechanic: 'contorno',
          explanation: 'Isso! A fila: 10 pedacinhos. O quadrado: 8. Eu me enganei!',
        },
      ),
      round(
        'A régua quebrou e começa no 4. O lápis vai do 4 ao 9. Quanto mede o lápis?',
        'Comece no 4 e pule até o 9. Quantos pulinhos?',
        {
          mechanic: 'regua',
          start: 4,
          end: 12,
          from: 4,
          to: 9,
          object: 'lapis',
          card: {
            options: numbers(4, 5, 6, 9, 13),
            toyPrompt: 'Toque nos pulinhos do lápis, do 4 até o 9.',
          },
        },
        {
          mechanic: 'regua',
          answer: 5,
          explanation: 'Isso! Do 4 ao 9 são cinco pulinhos. O lápis mede 5.',
          card: {
            answer: 1,
            reasons: reasons(
              'Quatro é onde o lápis começa.',
              '',
              'Seis conta as marcas. Conte os pulinhos!',
              'Nove é onde o lápis acaba.',
              'Somou o começo e o fim.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(9),
    slug: 'quantas-noites-faltam',
    rounds: [
      round(
        'Hoje é quinta. O aniversário é na segunda. Quantas noites faltam?',
        'Conte as luas entre hoje e o aniversário. Não conte os dias!',
        {
          mechanic: 'noites',
          days: [2, 3, 4, 5, 6, 0, 1, 2],
          ask: 'noites',
          today: 2,
          event: 6,
          options: [3, 4, 5],
        },
        {
          mechanic: 'noites',
          answer: 4,
          whys: whys(
            [5, 'Cinco são os dias, contando hoje. Conte as luas!'],
            [3, 'Três é pouco. Conte as luas até a segunda.'],
          ),
          explanation: 'Isso! Quatro noites: de quinta para sexta, sábado, domingo e segunda.',
        },
      ),
      round(
        'Estamos em março. A festa é daqui a dois meses. Em que mês é a festa?',
        'Depois de março vem abril. E depois?',
        {
          mechanic: 'pergunta',
          cena: { quadros: [{ tipo: 'mes', numero: 3 }], setas: true, falta: true },
          cartas: [
            { fala: 'Abril.', desenho: { tipo: 'mes', numero: 4 } },
            { fala: 'Maio.', desenho: { tipo: 'mes', numero: 5 } },
            { fala: 'Janeiro.', desenho: { tipo: 'mes', numero: 1 } },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 1,
          porques: [
            'Abril é daqui a um mês. Ande mais um.',
            '',
            'Janeiro já passou. A festa ainda vai chegar: ande para a frente.',
          ],
          explanation: 'Isso! Abril, maio: dois meses depois de março é maio.',
        },
      ),
      round(
        'Ontem foi sexta. Que dia vai ser depois de amanhã?',
        'Se ontem foi sexta, hoje é o dia seguinte. Ande um dia de cada vez.',
        {
          mechanic: 'noites',
          days: [3, 4, 5, 6, 0, 1, 2, 3],
          ask: 'dia',
          today: 2,
          steps: 3,
          card: {
            options: [
              { kind: 'dia', day: 6 },
              { kind: 'dia', day: 0 },
              { kind: 'dia', day: 1 },
              { kind: 'dia', day: 2 },
              { kind: 'dia', day: 5 },
            ],
            toyPrompt: 'Toque em ontem, hoje, amanhã e depois de amanhã.',
          },
        },
        {
          mechanic: 'noites',
          answer: 0,
          explanation: 'Isso! Ontem sexta, hoje sábado, amanhã domingo. Depois de amanhã: segunda.',
          card: {
            answer: 2,
            reasons: reasons(
              'Sábado é hoje!',
              'Domingo é amanhã. E depois?',
              '',
              'Terça passou um dia.',
              'Sexta foi ontem.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(10),
    slug: 'a-pista-que-falta',
    rounds: [
      round(
        'Escolhi um monstrinho. Faça só DUAS perguntas e descubra qual é.',
        'Escolha perguntas que tiram monstrinhos. Todos têm boca!',
        {
          mechanic: 'pistas',
          monsters: [
            { id: 'a', color: 'azul', eyes: 2, horns: true },
            { id: 'b', color: 'rosa', eyes: 2, horns: false },
            { id: 'c', color: 'azul', eyes: 2, horns: false },
            { id: 'd', color: 'rosa', eyes: 2, horns: true },
          ],
          clues: [
            { id: 'chifre', about: 'chifres', yes: true },
            { id: 'azul', about: 'cor', color: 'azul', yes: false },
            { id: 'boca', about: 'boca', yes: true },
          ],
          askUseless: false,
          choose: 2,
        },
        {
          mechanic: 'pistas',
          hidden: 'd',
          explanation: 'Isso! Com duas perguntas você achou o meu monstrinho.',
        },
      ),
      round(
        'Só tem uma pista. Eu acho que dá para arrumar os bichos de mais de um jeito. Está certo?',
        'Ponha o gato na casa amarela ou na verde. Guarde. Depois troque.',
        {
          mechanic: 'casas',
          mode: 'casas',
          items: ['gato', 'cachorro', 'coelho'],
          clues: [{ item: 'gato', rule: 'nao_em', slot: 0 }],
          goal: 'criar',
          ways: 2,
          claim: 'Dá para arrumar os bichos de mais de um jeito.',
        },
        {
          mechanic: 'casas',
          slots: [1, 0, 2],
          explanation: 'Isso! Eu acertei: a pista serve para mais de um jeito. Falta outra pista.',
        },
      ),
      round(
        'Debinha está no meio. Dedé não está perto da janela. Quem está perto da janela?',
        'Ponha Debinha no meio primeiro. Onde Dedé pode sentar?',
        {
          mechanic: 'casas',
          mode: 'cadeiras',
          items: ['dede', 'debinha', 'zappy'],
          clues: [
            { item: 'debinha', rule: 'em', slot: 1 },
            { item: 'dede', rule: 'nao_em', slot: 0 },
          ],
          card: {
            options: [
              { kind: 'pessoas', ids: ['debinha'] },
              { kind: 'pessoas', ids: ['dede'] },
              { kind: 'pessoas', ids: ['zappy'] },
              { kind: 'pessoas', ids: ['dede', 'zappy'] },
              { kind: 'pessoas', ids: [] },
            ],
            toyPrompt: 'Sente os três seguindo as pistas.',
          },
        },
        {
          mechanic: 'casas',
          slots: [2, 1, 0],
          explanation: 'Isso! Debinha no meio, Dedé longe da janela. Sobra Zappy perto da janela.',
          card: {
            answer: 2,
            reasons: reasons(
              'Debinha está no meio.',
              'Dedé não está perto da janela.',
              '',
              'Dedé não pode: a pista diz que ele não está perto da janela.',
              'Dá sim: só sobra uma cadeira para Zappy.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(11),
    slug: 'as-meias-no-escuro',
    rounds: [
      round(
        'Monte uma caixa. A estrela TALVEZ saia. A lua NUNCA sai.',
        'Ponha uma estrela e mais uma coisa que não seja lua.',
        {
          mechanic: 'sorteio',
          bag: ['estrela', 'lua', 'coracao'],
          questions: [],
          draws: 0,
          build: { may: 'estrela', never: 'lua', max: 8 },
          ways: 2,
        },
        {
          mechanic: 'sorteio',
          answers: [],
          explanation: 'Isso! Duas caixas diferentes, as duas certas.',
        },
      ),
      round(
        'Olhe a gaveta. Vou tirar sem olhar. Quantas meias tiro para sair com certeza um par da mesma cor?',
        'Toque em: E se der azar? Veja as duas primeiras.',
        {
          mechanic: 'sorteio',
          bag: ['azul', 'azul', 'azul', 'vermelho', 'vermelho', 'vermelho'],
          questions: [],
          draws: 6,
          worst: 'par',
          theme: 'meias',
          options: [2, 3, 4],
        },
        {
          mechanic: 'sorteio',
          answers: [],
          count: 3,
          whys: whys(
            [2, 'Com duas, pode sair uma de cada cor!'],
            [4, 'Com três já tem par! Quatro é demais.'],
          ),
          explanation:
            'Isso! Três. Com azar, as duas primeiras são diferentes. A terceira faz par.',
        },
      ),
      round(
        'Olhe a caixa. Vou tirar sem olhar. Quantas bolas tiro para sair com certeza uma de cada cor?',
        'E se saírem todas as azuis antes?',
        {
          mechanic: 'sorteio',
          bag: ['vermelho', 'vermelho', 'azul', 'azul', 'azul'],
          questions: [],
          draws: 5,
          worst: 'cores',
          theme: 'bolas',
          card: {
            options: numbers(2, 3, 4, 5, 6),
            toyPrompt: 'Toque em: E se der azar? Veja o que sai.',
          },
        },
        {
          mechanic: 'sorteio',
          answers: [],
          count: 4,
          explanation: 'Isso! Quatro. Com azar, saem as três azuis. A quarta é vermelha.',
          card: {
            answer: 2,
            reasons: reasons(
              'Podem sair duas azuis.',
              'E se saírem as três azuis?',
              '',
              'Com quatro já dá.',
              'Só há cinco bolas!',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(12),
    slug: 'todas-as-bandeiras',
    rounds: [
      round(
        'Faça TODAS as bandeiras de duas listras, uma em cima e uma embaixo, com cores diferentes.',
        'Fique com uma cor em cima e troque só a de baixo.',
        {
          mechanic: 'combinacoes',
          theme: 'bandeiras',
          rows: ['vermelha', 'azul', 'amarela'],
          columns: ['vermelha', 'azul', 'amarela'],
        },
        { mechanic: 'combinacoes', explanation: 'Seis bandeiras! A tabela encheu: são todas.' },
      ),
      round(
        'Olhe o meu álbum. Eu acho que ainda falta foto diferente. Está certo?',
        'Olhe quem está na frente em cada foto.',
        {
          mechanic: 'fotos',
          animals: ['gato', 'cachorro', 'coelho'],
          album: [
            [1, 0, 2],
            [0, 1, 2],
            [2, 1, 0],
            [0, 2, 1],
          ],
          claim: 'Ainda falta foto diferente no álbum.',
        },
        { mechanic: 'fotos', explanation: 'Isso! Eu acertei: faltavam duas fotos.' },
      ),
      round(
        'Quatro amigos. Cada um bate um toca-aqui com cada outro, uma vez. Quantos toca-aqui?',
        'Comece por um amigo: ele bate com os outros três. Depois o próximo.',
        {
          mechanic: 'tocaaqui',
          people: 4,
          card: {
            options: numbers(4, 6, 8, 12, 16),
            toyPrompt: 'Ligue dois amigos para cada toca-aqui. Não repita!',
          },
        },
        {
          mechanic: 'tocaaqui',
          explanation: 'Isso! Seis: três, mais dois, mais um.',
          card: {
            answer: 1,
            reasons: reasons(
              'Quatro são os amigos.',
              '',
              'Oito é demais: conte as linhas.',
              'Contou cada toca-aqui duas vezes.',
              'Ninguém bate com ele mesmo!',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(13),
    slug: 'visto-de-cima',
    rounds: [
      round(
        'Olhe a construção. Pinte na malha o que se vê de CIMA. A faixa amarela é a frente.',
        'Toque em Ver de cima. Pinte cada casa que tem cubinho.',
        {
          mechanic: 'cubos3d',
          cubes: [
            [0, 0, 2],
            [1, 0, 2],
            [1, 1, 2],
            [1, 0, 1],
            [2, 0, 0],
          ],
          view: 'cima',
        },
        {
          mechanic: 'cubos3d',
          answer: 4,
          explanation: 'Isso! De cima são quatro casas. A torre vira uma casa só.',
        },
      ),
      round(
        'Quais moldes dobram numa caixa? Marque TODOS.',
        'Dobre cada molde. Olhe se fecha tudo, sem buraco.',
        {
          mechanic: 'moldes',
          nets: [
            [...ROW_OF_FOUR, [1, 0], [1, 2]],
            [...ROW_OF_FOUR, [0, 0], [1, 0]],
            [...ROW_OF_FOUR, [0, 0], [2, 2]],
          ],
        },
        { mechanic: 'moldes', explanation: 'Isso! Dois moldes viram caixa. O outro não fecha.' },
      ),
      round(
        'Esta construção tem seis cubinhos. Qual é a vista de cima? A faixa amarela é a frente.',
        'Gire para ver lá atrás. E a torre, de cima, ocupa quantas casas?',
        {
          mechanic: 'cubos3d',
          cubes: [
            [0, 0, 0],
            [0, 0, 1],
            [1, 0, 1],
            [1, 1, 1],
            [1, 0, 2],
            [2, 0, 2],
          ],
          view: 'cima',
          card: {
            options: [
              {
                kind: 'vista',
                cells: [
                  [2, 0],
                  [2, 1],
                  [1, 1],
                  [1, 2],
                  [0, 2],
                ],
              },
              {
                kind: 'vista',
                cells: [
                  [0, 1],
                  [1, 1],
                  [1, 2],
                  [2, 2],
                ],
              },
              {
                kind: 'vista',
                cells: [
                  [0, 2],
                  [1, 2],
                  [2, 2],
                  [1, 1],
                ],
              },
              {
                kind: 'vista',
                cells: [
                  [0, 0],
                  [0, 1],
                  [1, 1],
                  [1, 2],
                  [2, 2],
                ],
              },
              {
                kind: 'vista',
                cells: [
                  [0, 0],
                  [0, 1],
                  [1, 1],
                  [1, 2],
                  [2, 2],
                  [2, 1],
                ],
              },
            ],
            toyPrompt: 'Gire a construção e pinte a vista de cima.',
          },
        },
        {
          mechanic: 'cubos3d',
          answer: 5,
          explanation: 'Isso! Cinco casas: a torre, de cima, ocupa uma casa só.',
          card: {
            answer: 3,
            reasons: reasons(
              'Essa está trocada: a direita foi para a esquerda.',
              'Esqueceu o cubinho lá de trás.',
              'Essa é a vista de frente, não de cima.',
              '',
              'De cima, a torre ocupa uma casa só.',
            ),
          },
        },
      ),
    ],
  },
]
