import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Básico, acampamento 1 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Os números, as falas, as dicas e os porquês vêm dos protótipos do canvas (`E01`…`E04`); onde o
 * protótipo e a spec divergem, vale o protótipo (E01 R2: Dedé 42 e Debinha 26, com pacotes de dez).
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

const stop = (number: number) => {
  const item = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

/**
 * Os vértices de uma forma do varal na caixa de 150 × 150, girada `rot` graus (como no
 * protótipo): quadrado ou retângulo `w × h`, o losango achatado e o triângulo.
 */
const shapePoints = (
  kind: 'quad' | 'los' | 'tri',
  rot: number,
  w = 0,
  h = 0,
): (readonly [number, number])[] => {
  const corners: [number, number][] =
    kind === 'quad'
      ? [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [w / 2, h / 2],
          [-w / 2, h / 2],
        ]
      : kind === 'los'
        ? [
            [0, -42],
            [74, 0],
            [0, 42],
            [-74, 0],
          ]
        : [
            [0, -58],
            [52, 44],
            [-52, 44],
          ]
  const a = (rot * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  return corners.map(
    ([x, y]) => [Math.round(75 + x * cos - y * sin), Math.round(75 + x * sin + y * cos)] as const,
  )
}

/** A peça L do cartão do giro e as suas parentes (girada, espelhada, T, L comprido). */
const L_MODEL = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 2],
] as const
const L_TURNED = [
  [2, 0],
  [1, 0],
  [0, 0],
  [0, 1],
] as const
const L_MIRRORED = [
  [1, 0],
  [1, 1],
  [1, 2],
  [0, 2],
] as const
const L_MIRRORED_TURNED = [
  [2, 1],
  [1, 1],
  [0, 1],
  [0, 0],
] as const
const T_PIECE = [
  [0, 0],
  [1, 0],
  [2, 0],
  [1, 1],
] as const
const L_LONG = [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
] as const

export const EXPLORADOR_M1_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(1),
    slug: 'a-loja-de-figurinhas',
    rounds: [
      round(
        'Quantas figurinhas há na mesa? Dê um palpite. Depois guarde de 10 em 10 e escolha o número.',
        'Toque nas figurinhas: elas vão para o envelope aberto. Cada envelope fecha com 10.',
        {
          mechanic: 'figurinhas',
          stage: 'objeto',
          loose: 34,
          palpite: [10, 30, 100],
          envelopes: 4,
          options: [34, 43, 7, 30],
        },
        {
          mechanic: 'figurinhas',
          answer: 34,
          whys: [
            { value: 43, text: 'Olhe de novo: os envelopes cheios vêm antes das soltas.' },
            { value: 7, text: 'Sete é contar os grupos. Cada envelope vale dez!' },
            { value: 30, text: 'Trinta são os envelopes. E as soltas?' },
          ],
          explanation: 'Isso! Três dezenas e quatro soltas: trinta e quatro.',
        },
      ),
      round(
        'Dedé tem 42 figurinhas. Debinha tem 26. Dê figurinhas da loja para Debinha até ela ter o mesmo que Dedé.',
        'Dê primeiro os pacotes de dez. Depois as soltas.',
        {
          mechanic: 'figurinhas',
          stage: 'desenho',
          goal: 42,
          have: 26,
          shop: { tens: 3, ones: 9 },
        },
        {
          mechanic: 'figurinhas',
          answer: 42,
          explanation: 'Agora os dois têm 42! Debinha ganhou 16: uma dezena e seis.',
        },
      ),
      round(
        'Qual número tem 4 dezenas e 13 unidades?',
        'Junte dez das soltas num envelope. Quantos envelopes ficam?',
        {
          mechanic: 'figurinhas',
          stage: 'brinquedo',
          loose: 13,
          envelopes: 5,
          full: 4,
          card: {
            options: numbers(413, 43, 53, 17, 50),
            toyPrompt: 'Guarde as 13 soltas no envelope aberto. Quantas dezenas ficam?',
          },
        },
        {
          mechanic: 'figurinhas',
          answer: 53,
          explanation: 'Isso! Cinquenta e três: treze soltas viram uma dezena e três.',
          card: {
            answer: 2,
            reasons: reasons(
              'Escreveu um do lado do outro. Treze soltas fecham mais um envelope!',
              'Esqueceu que dez das treze viram um envelope.',
              '',
              'Somou quatro e treze. Cada envelope vale dez!',
              'Quase! Sobram três soltas.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(2),
    slug: 'o-trem-que-se-repete',
    rounds: [
      round(
        'Estrela, bola, bola… Complete o trem até o vagão 12.',
        'Diga em voz alta: estrela, bola, bola. Estrela, bola, bola…',
        {
          mechanic: 'trem',
          stage: 'objeto',
          cars: 12,
          given: ['estrela', 'bola', 'bola', 'estrela', 'bola', 'bola'],
          tray: ['estrela', 'bola'],
        },
        {
          mechanic: 'trem',
          pattern: ['estrela', 'bola', 'bola'],
          explanation: 'Isso! Estrela, bola, bola até o fim do trem.',
        },
      ),
      round(
        'O sapo volta de 5 em 5, do 40 até o 0. Arraste as cartas para os buracos.',
        'Conte cinco risquinhos para trás, a partir do 35.',
        {
          mechanic: 'trem',
          stage: 'desenho',
          line: { step: 5, end: 40, hidden: [30, 15], volta: true },
          options: [15, 31, 30, 14],
        },
        {
          mechanic: 'trem',
          explanation: 'Isso! 40, 35, 30, 25, 20, 15, 10, 5, 0. Voltando de cinco em cinco!',
        },
      ),
      round(
        'Estrela, bola, quadrado se repetem. Que figura está no vagão 12?',
        'Toque em Marcar blocos. Cada bloco tem 3 vagões.',
        {
          mechanic: 'trem',
          stage: 'brinquedo',
          cars: 12,
          given: ['estrela', 'bola', 'quadrado', 'estrela', 'bola', 'quadrado'],
          tray: ['estrela', 'bola', 'quadrado'],
          card: {
            options: (['estrela', 'bola', 'quadrado', 'triangulo', 'coracao'] as const).map(
              (shape) => ({ kind: 'forma', shape }),
            ),
            toyPrompt: 'Complete o trem até o vagão 12. Use Marcar blocos se quiser.',
          },
        },
        {
          mechanic: 'trem',
          pattern: ['estrela', 'bola', 'quadrado'],
          explanation: 'Isso! Quatro blocos de três: o vagão 12 é o último, o quadrado.',
          card: {
            answer: 2,
            reasons: reasons(
              'O 12 fecha o 4º bloco: é o último do bloco.',
              'A bola é o 11.',
              '',
              'Essa figura nem está no trem!',
              'Essa figura nem está no trem!',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(3),
    slug: 'gira-olha-e-reconhece',
    rounds: [
      round(
        'Leve todos os quadrados para a caixa. Toque numa forma para ver os lados.',
        'Toque numa forma: os risquinhos mostram os lados iguais.',
        {
          mechanic: 'formas',
          stage: 'objeto',
          shapes: [
            { id: 'r2', color: 'amarelo', points: shapePoints('quad', 8, 112, 84) },
            { id: 'q2', color: 'rosa', points: shapePoints('quad', 45, 96, 96) },
            { id: 't1', color: 'verde', points: shapePoints('tri', 12) },
            { id: 'q1', color: 'azul', points: shapePoints('quad', 0, 104, 104) },
            { id: 'l1', color: 'laranja', points: shapePoints('los', 0) },
            { id: 'q3', color: 'roxo', points: shapePoints('quad', 20, 70, 70) },
            { id: 'r1', color: 'vermelho', points: shapePoints('quad', -12, 132, 70) },
          ],
        },
        {
          mechanic: 'formas',
          squares: ['q2', 'q1', 'q3'],
          explanation: 'Isso! Três quadrados, mesmo girados ou pequenos.',
        },
      ),
      round(
        'Qual sólido deixou cada marca? Leve cada sólido para a sua marca.',
        'Olhe a parte de baixo de cada sólido. É ela que carimba.',
        {
          mechanic: 'formas',
          stage: 'desenho',
          solids: [
            { kind: 'cone', size: 70 },
            { kind: 'cubo', size: 100 },
            { kind: 'cilindro', size: 110 },
          ],
          stamps: [
            { id: 'esquerda', shape: 'circulo', size: 70 },
            { id: 'meio', shape: 'quadrado', size: 100 },
            { id: 'direita', shape: 'circulo', size: 110 },
          ],
        },
        {
          mechanic: 'formas',
          explanation: 'Isso! Cubo no quadrado, cilindro no círculo grande, cone no pequeno.',
        },
      ),
      round(
        'Qual destas é a mesma peça, só que girada?',
        'Toque em Girar até o modelo ficar igual a uma peça.',
        {
          mechanic: 'formas',
          stage: 'brinquedo',
          model: L_MODEL,
          card: {
            options: [
              { kind: 'figura', cells: L_TURNED, label: 'peça deitada com o pé embaixo' },
              { kind: 'figura', cells: L_MIRRORED, label: 'L ao contrário' },
              { kind: 'figura', cells: L_MIRRORED_TURNED, label: 'L ao contrário deitado' },
              { kind: 'figura', cells: T_PIECE, label: 'peça em T' },
              { kind: 'figura', cells: L_LONG, label: 'L comprido' },
            ],
            toyPrompt: 'Toque em Girar. Quando o modelo ficar igual a uma peça, toque nela.',
          },
        },
        {
          mechanic: 'formas',
          explanation: 'Isso! É a mesma peça, só que girada.',
          card: {
            answer: 0,
            reasons: reasons(
              '',
              'Essa foi virada no espelho. Girar não faz isso.',
              'Essa foi virada no espelho. Girar não faz isso.',
              'Tem outro formato.',
              'Tem um quadradinho a mais.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(4),
    slug: 'desenhe-a-historia',
    rounds: [
      round(
        'Debinha tem 8 balas. Dedé tem 3 a mais. Dê balas a Dedé.',
        'Dê balas a Dedé até a linha de Debinha. Depois, mais 3.',
        { mechanic: 'historia', stage: 'objeto', first: 8, more: 3, max: 14 },
        {
          mechanic: 'historia',
          answer: 11,
          explanation: 'Isso! As 8 de Debinha e mais 3: Dedé tem 11.',
        },
      ),
      round(
        'Juntos têm 12 balas. Dedé tem 2 a mais que Debinha. Quantas tem cada um?',
        'Toque no mais e no menos de Debinha. Olhe a linha do 12.',
        { mechanic: 'historia', stage: 'desenho', total: 12, more: 2, max: 10 },
        {
          mechanic: 'historia',
          answer: 5,
          explanation: 'Isso! Debinha tem 5, Dedé tem 7. Juntos, 12.',
        },
      ),
      round(
        'Duas caixas iguais e mais 4 balas somam 12 balas. Quantas balas há em cada caixa?',
        'As duas caixas sempre têm o mesmo número. Junte com as 4 até dar 12.',
        {
          mechanic: 'historia',
          stage: 'brinquedo',
          total: 12,
          loose: 4,
          boxes: 2,
          max: 8,
          card: {
            options: numbers(8, 4, 6, 16, 3),
            toyPrompt: 'Toque no mais e no menos. As duas caixas mudam juntas. Chegue no 12.',
          },
        },
        {
          mechanic: 'historia',
          answer: 4,
          explanation: 'Isso! 4 e 4 são 8. Com as 4 soltas, 12.',
          card: {
            answer: 1,
            reasons: reasons(
              'Oito são as duas caixas juntas.',
              '',
              'Esqueceu das 4 soltas.',
              'Somou em vez de tirar.',
              'Com 3 em cada, daria 10.',
            ),
          },
        },
      ),
    ],
  },
]
