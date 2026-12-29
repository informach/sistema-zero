import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Básico, acampamento 3 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Jogos E09–E12 dos protótipos do canvas (`E09-Balanca`, `E10-Caminhos`, `E11-Cobrir`,
 * `E12-Crescem`): falas, dicas, números e porquês de lá. Onde o protótipo e a spec divergem, vale
 * o protótipo (E10 R1: a padaria fica no cruzamento (3, 1), a 5 quarteirões do Zappy).
 */
const round = (
  prompt: string,
  /** A dica; com mais de uma parte na rodada, uma lista: a da primeira, a da segunda… */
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

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

const rect = (x0: number, y0: number, w: number, h: number) =>
  Array.from({ length: w * h }, (_, i) => [x0 + (i % w), y0 + Math.floor(i / w)] as const)

export const EXPLORADOR_M3_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(9),
    slug: 'a-balanca-dos-pesos-escondidos',
    rounds: [
      round(
        'Os dois sacos são iguais. Quanto pesa cada saco? Tire cubos, mas a balança tem que ficar reta.',
        'Tire um cubo de cada lado ao mesmo tempo. A balança fica reta.',
        {
          mechanic: 'pesos',
          stage: 'objeto',
          hidden: 'saco',
          count: 2,
          leftCubes: 3,
          rightCubes: 11,
        },
        { mechanic: 'pesos', answer: 4, explanation: 'Quatro e quatro! Cada saco pesa 4 cubos.' },
      ),
      round(
        'Uma melancia pesa o mesmo que três laranjas. Equilibre as duas melancias só com laranjas.',
        'Cada melancia pesa 3 laranjas. São duas melancias.',
        { mechanic: 'pesos', stage: 'desenho', hidden: 'melao', count: 2, per: 3, basket: 9 },
        { mechanic: 'pesos', answer: 6, explanation: 'Seis laranjas! Três para cada melancia.' },
      ),
      round(
        'Três bolas iguais pesam o mesmo que 12 cubos. Quanto pesa uma bola?',
        'Toque em cada bola, uma de cada vez, até acabar os cubos.',
        {
          mechanic: 'pesos',
          stage: 'brinquedo',
          hidden: 'bola',
          count: 3,
          rightCubes: 12,
          card: {
            options: numbers(4, 9, 12, 3, 36),
            toyPrompt:
              'Abra as bolas: toque numa bola para pôr um cubo dentro. Reparta os 12 igualmente.',
          },
        },
        {
          mechanic: 'pesos',
          answer: 4,
          explanation: 'Isso! Doze repartido em três bolas iguais: quatro.',
          card: {
            answer: 0,
            reasons: [
              '',
              'Tirou 3 de 12.',
              'Doze são as três bolas juntas.',
              'Três é o número de bolas.',
              'Multiplicou em vez de repartir.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(10),
    slug: 'caminhos-na-cidade',
    rounds: [
      round(
        'Leve o Zappy até a padaria. Só vale ir para a direita ou para cima. Toque nos cruzamentos.',
        'Toque no cruzamento ao lado do Zappy. Só vale ir para a direita ou para cima.',
        {
          mechanic: 'ruas',
          stage: 'objeto',
          cols: 5,
          rows: 4,
          start: [0, 3],
          goal: [3, 1],
          only: true,
          works: [],
          ask: 'caminhos',
          ways: 2,
        },
        {
          mechanic: 'ruas',
          steps: 5,
          explanation: 'Dois caminhos diferentes. Os dois com cinco quarteirões!',
        },
      ),
      round(
        'Agora a padaria é longe e há ruas em obras. Ache o caminho mais curto. Pode ir para qualquer lado.',
        'Conte os quarteirões. Evite voltar para trás.',
        {
          mechanic: 'ruas',
          stage: 'desenho',
          cols: 5,
          rows: 4,
          start: [0, 3],
          goal: [4, 0],
          only: false,
          works: [
            [
              [2, 3],
              [3, 3],
            ],
            [
              [1, 0],
              [2, 0],
            ],
          ],
          ask: 'curto',
          ways: 1,
        },
        {
          mechanic: 'ruas',
          steps: 7,
          explanation: 'Sete quarteirões: o caminho mais curto, sem passar nas obras!',
        },
      ),
      round(
        'Indo só para a direita e para cima, quantos caminhos levam de A até B?',
        'Onde o caminho sobe? No começo, no meio ou no fim.',
        {
          mechanic: 'ruas',
          stage: 'brinquedo',
          cols: 3,
          rows: 2,
          start: [0, 1],
          goal: [2, 0],
          only: true,
          works: [],
          ask: 'caminhos',
          ways: 3,
          card: {
            options: numbers(2, 3, 4, 6, 1),
            toyPrompt: 'Desenhe os caminhos de A até B. Cada caminho novo fica guardado.',
          },
        },
        {
          mechanic: 'ruas',
          steps: 3,
          explanation: 'Isso! Três caminhos: sobe no começo, no meio ou no fim.',
          card: {
            answer: 1,
            reasons: [
              'Faltou um: o que sobe primeiro.',
              '',
              'Algum caminho se repetiu.',
              'Algum caminho se repetiu.',
              'Há mais de um!',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(11),
    slug: 'cobrir-sem-buraco',
    rounds: [
      round(
        'Cubra o retângulo com as três peças: sem buraco e sem sobrar. Toque na peça e depois no lugar.',
        'A barra azul está em pé. Gire para ela deitar.',
        {
          mechanic: 'cobrir',
          stage: 'objeto',
          board: [6, 4],
          target: rect(1, 1, 4, 2),
          pieces: [
            { id: 'i', name: 'azul comprida', color: 'azul', cells: rect(0, 0, 1, 3) },
            {
              id: 'l',
              name: 'laranja em L',
              color: 'laranja',
              cells: [
                [0, 0],
                [0, 1],
                [1, 1],
              ],
            },
            { id: 'd', name: 'amarela de dois', color: 'amarelo', cells: rect(0, 0, 2, 1) },
          ],
        },
        {
          mechanic: 'cobrir',
          answer: 8,
          explanation: 'Cobriu tudo: sem buraco, sem sobrar e sem pôr em cima!',
        },
      ),
      round(
        'Qual figura ocupa mais lugar? Toque nos quadradinhos para contar. Depois escolha.',
        'Não olhe a altura. Conte os quadradinhos de cada uma.',
        {
          mechanic: 'cobrir',
          stage: 'desenho',
          board: [5, 6],
          figures: [
            { name: 'alta', color: 'azul', cells: rect(0, 0, 1, 6) },
            {
              name: 'larga',
              color: 'laranja',
              cells: [
                [0, 0],
                [1, 0],
                [2, 0],
                [3, 0],
                [4, 0],
                [2, 1],
                [2, 2],
              ],
            },
          ],
        },
        {
          mechanic: 'cobrir',
          answer: 1,
          explanation: 'Isso! A laranja tem 7 quadradinhos. A azul tem só 6.',
        },
      ),
      round(
        'Um retângulo de 4 por 3 quadradinhos perdeu um pedaço de 2 por 1. Quantos quadradinhos sobraram?',
        'Conte só os quadradinhos cheios.',
        {
          mechanic: 'cobrir',
          stage: 'brinquedo',
          board: [4, 3],
          cut: [
            [2, 0],
            [3, 0],
          ],
          options: [12, 10, 2],
          card: {
            options: numbers(12, 10, 2, 14, 9),
            toyPrompt: 'Toque em cada quadradinho que sobrou para contar.',
          },
        },
        {
          mechanic: 'cobrir',
          answer: 10,
          explanation: 'Isso! Doze menos dois: sobram dez.',
          card: {
            answer: 1,
            reasons: [
              'Esqueceu o pedaço que saiu.',
              '',
              'Dois é o que saiu.',
              'Somou em vez de tirar.',
              'Conte de novo: saíram só 2.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(12),
    slug: 'padroes-que-crescem',
    rounds: [
      round(
        'As torres crescem: 2, 4, 6 cubos. Monte a figura 4 com os cubos da cesta.',
        'Olhe a tabela: 2, 4, 6... quanto aumenta?',
        { mechanic: 'torres', stage: 'objeto', shown: 3, target: 4, start: 2, step: 2, basket: 12 },
        {
          mechanic: 'torres',
          answer: 8,
          explanation: 'Isso! Oito cubos. Cada figura ganha dois: 2, 4, 6, 8.',
        },
      ),
      round(
        'Cada figura tem um quadrado de palitos a mais. Monte a figura 4: toque nos tracejados.',
        [
          'O quadrado novo usa o palito do vizinho. Quantos palitos ele precisa?',
          'Olhe a tabela: 4, 7, 10. Quantos palitos chegam a cada figura?',
        ],
        {
          mechanic: 'torres',
          stage: 'desenho',
          shown: 3,
          target: 4,
          start: 4,
          step: 3,
          options: [16, 13, 12],
        },
        {
          mechanic: 'torres',
          answer: 13,
          explanation: 'Isso! Treze palitos: 4, 7, 10, 13. Cada quadrado novo usa só três.',
        },
      ),
      round(
        'Na figura 1 há 3 bolinhas, na 2 há 5, na 3 há 7. Quantas bolinhas na figura 5?',
        'Comece do 7 e conte de 2 em 2.',
        {
          mechanic: 'torres',
          stage: 'brinquedo',
          shown: 3,
          target: 5,
          start: 3,
          step: 2,
          options: [10, 11, 9],
          card: {
            options: numbers(10, 11, 9, 15, 12),
            toyPrompt: 'Toque em Próxima figura até chegar na figura 5. Depois escolha a carta.',
          },
        },
        {
          mechanic: 'torres',
          answer: 11,
          explanation: 'Isso! 7, 9, 11: onze bolinhas.',
          card: {
            answer: 1,
            reasons: [
              'Dobrou o 5. Cada figura ganha duas!',
              '',
              'Nove é a figura 4.',
              'Pulou de três em três.',
              'Quase: comece do 7 e conte de 2 em 2.',
            ],
          },
        },
      ),
    ],
  },
]
