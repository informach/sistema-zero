import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { exploradorDobrarFolha } from './explorador/i3'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from './explorador-intermediario'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Intermediário, acampamento 3 (com as soluções). Uso exclusivo
 * do gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Jogos I09–I12 dos protótipos do canvas (`I09-Trocas`, `I10-Esquinas`, `I11-Dobrar`,
 * `I12-LaNaFrente`): falas, dicas, números e porquês de lá (o `prompt` é a fala do Zappy na
 * rodada; a dica, a do protótipo).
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
  const item = EXPLORADOR_INTERMEDIARIO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

type Marca = Readonly<{
  shape: 'bola' | 'triangulo_esquerda' | 'triangulo_direita'
  x: number
  y: number
}>
const folha = (...marks: [x: number, y: number, lado: 'E' | 'D'][]): FaiscaCardOption => ({
  kind: 'folha',
  marks: marks.map(
    ([x, y, lado]): Marca => ({
      shape: lado === 'E' ? 'triangulo_esquerda' : 'triangulo_direita',
      x,
      y,
    }),
  ),
})
/** O corte do I11 R3: um triângulo para a direita no quarto de baixo, à direita, da folha 8 × 5. */
const CORTE: Marca = { shape: 'triangulo_direita', x: 6, y: 3 }

export const EXPLORADOR_I3_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(9),
    slug: 'a-balanca-das-trocas',
    rounds: [
      round(
        'Equilibre só com morangos. Toque numa fruta da esquerda para trocar pela dica.',
        'Toque no abacaxi para trocar pela dica.',
        {
          mechanic: 'trocas',
          stage: 'objeto',
          dicas: [
            { de: 'abacaxi', para: ['maca', 'maca'] },
            { de: 'maca', para: ['morango', 'morango', 'morango'] },
          ],
          esquerda: ['abacaxi', 'maca'],
          cesta: 'morango',
        },
        {
          mechanic: 'trocas',
          answer: 9,
          whys: [
            { value: 3, text: 'Três é só a maçã. E o abacaxi?' },
            { value: 6, text: 'Seis é só o abacaxi.' },
          ],
          explanation: 'Abacaxi vale 6 morangos, maçã vale 3: são 9!',
        },
      ),
      round(
        'Os sacos são iguais. Tire o mesmo dos dois lados até sobrar um saco sozinho.',
        [
          'Primeiro tire um saco de cada lado.',
          'O saco sozinho pesa o mesmo que os cubos do outro prato. Conte os cubos.',
        ],
        {
          mechanic: 'trocas',
          stage: 'desenho',
          esquerda: ['saco', 'saco', 'cubo', 'cubo', 'cubo', 'cubo', 'cubo'],
          direita: ['saco', ...Array.from({ length: 12 }, () => 'cubo' as const)],
          options: [12, 7, 17, 5],
        },
        {
          mechanic: 'trocas',
          answer: 7,
          whys: [
            { value: 12, text: 'Doze era antes de tirar os 5.' },
            { value: 17, text: 'Somou em vez de tirar.' },
            { value: 5, text: 'Cinco são os cubos soltos da esquerda.' },
          ],
          explanation: 'Tirei um saco e cinco cubos de cada lado: um saco vale 7.',
        },
      ),
      round(
        'Uma bola pesa o mesmo que 2 cubos. Uma estrela pesa o mesmo que 1 bola e 1 cubo. Quantos cubos pesam 2 estrelas?',
        'Troque cada estrela por bola e cubo. Depois, cada bola por 2 cubos.',
        {
          mechanic: 'trocas',
          stage: 'brinquedo',
          dicas: [
            { de: 'bola', para: ['cubo', 'cubo'] },
            { de: 'estrela', para: ['bola', 'cubo'] },
          ],
          esquerda: ['estrela', 'estrela'],
          cesta: 'cubo',
          card: {
            options: numbers(3, 6, 4, 2, 5),
            toyPrompt:
              'Toque numa estrela ou numa bola para trocar pela dica. Depois ponha cubos na direita até equilibrar.',
          },
        },
        {
          mechanic: 'trocas',
          answer: 6,
          explanation: 'Isso! Cada estrela vale 3 cubos. Duas estrelas: 6.',
          card: {
            answer: 1,
            reasons: [
              'Três é uma estrela só. São duas!',
              '',
              'Cada estrela também tem um cubo a mais.',
              'Dois é o que pesa uma bola.',
              'Faltou um cubo: troque tudo por cubos.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(10),
    slug: 'contar-pelas-esquinas',
    rounds: [
      round(
        'Ache TODOS os caminhos mais curtos de A até B, só para a direita e para cima.',
        'Organize: primeiro os que começam subindo.',
        { mechanic: 'esquinas', stage: 'objeto', cols: 2, rows: 2 },
        {
          mechanic: 'esquinas',
          answer: 6,
          explanation: 'Seis caminhos! Três sobem primeiro, três vão para a direita primeiro.',
        },
      ),
      round(
        'As esquinas da borda já têm 1. Toque numa esquina: quantos caminhos chegam nela?',
        'Cada esquina soma as duas que chegam nela.',
        { mechanic: 'esquinas', stage: 'desenho', cols: 3, rows: 2 },
        { mechanic: 'esquinas', answer: 10, explanation: 'Dez caminhos, sem desenhar nenhum!' },
      ),
      round(
        'Indo só para a direita e para cima, quantos caminhos curtos levam de A até B?',
        'Cada esquina soma as duas que chegam nela. Comece pelas da borda, que valem 1.',
        {
          mechanic: 'esquinas',
          stage: 'brinquedo',
          cols: 4,
          rows: 2,
          card: {
            options: numbers(6, 15, 8, 10, 12),
            toyPrompt: 'Toque nas esquinas. Cada uma soma as duas que chegam nela. Vá até o B.',
          },
        },
        {
          mechanic: 'esquinas',
          answer: 15,
          explanation: 'Isso! Somando pelas esquinas, 15 caminhos.',
          card: {
            answer: 1,
            reasons: [
              'Seis é o tamanho de cada caminho, não quantos são.',
              '',
              'Somou 4, 2 e 2. Conte pelas esquinas.',
              'Dez é para 3 quarteirões para a direita. Aqui são 4.',
              'Faltam caminhos: confira a última esquina.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(11),
    slug: 'dobrar-cortar-e-abrir',
    rounds: [
      round(
        'O papel está dobrado em 4. Fure para ficar igual ao modelo quando abrir. Depois toque em Abrir.',
        'Cada furo atravessa as quatro camadas.',
        {
          mechanic: 'dobrar',
          stage: 'objeto',
          modelo: [
            [0, 0],
            [-2, -2],
            [2, -2],
            [-2, 2],
            [2, 2],
          ],
        },
        {
          mechanic: 'dobrar',
          answer: 5,
          explanation: 'Um furo na dobra dupla vira um só, no meio. O outro vira quatro!',
        },
      ),
      round(
        'De um retângulo de 8 por 5, cortei um pedaço de 3 por 2. A Debinha diz que sobraram 34. Está certo?',
        'Conte as fileiras de 8.',
        {
          mechanic: 'dobrar',
          stage: 'desenho',
          retangulo: [8, 5],
          pedaco: [3, 2],
          placa: { quem: 'debinha', texto: 'sobraram 34.' },
          options: [34, 40, 6, 46],
        },
        {
          mechanic: 'dobrar',
          answer: 34,
          whys: [
            { value: 40, text: 'Quarenta é o retângulo inteiro. Falta tirar o pedaço.' },
            { value: 6, text: 'Seis é o pedaço que saiu.' },
            { value: 46, text: 'Somou o pedaço em vez de tirar.' },
          ],
          agree: 'Isso! Agora mostre: conte o retângulo e tire o pedaço.',
          falaCerta: true,
          explanation: 'Cinco fileiras de 8 são 40. Menos o pedaço de 6: 34. A Debinha acertou!',
        },
      ),
      round(
        'Dobro a folha ao meio duas vezes e corto um triângulo assim. Quando abro, como fica?',
        'Cada dobra espelha o furo para o outro lado.',
        {
          mechanic: 'dobrar',
          stage: 'brinquedo',
          corte: CORTE,
          card: {
            options: [
              { kind: 'folha', marks: exploradorDobrarFolha(CORTE) },
              folha([1, 3, 'E'], [6, 3, 'D']),
              folha([1, 1, 'D'], [6, 1, 'D'], [1, 3, 'D'], [6, 3, 'D']),
              folha([6, 3, 'D']),
              folha([0, 2, 'D'], [2, 2, 'D'], [4, 2, 'D'], [6, 2, 'D']),
            ],
            toyPrompt: 'Abra uma dobra de cada vez e veja os furos.',
          },
        },
        {
          mechanic: 'dobrar',
          answer: 4,
          explanation: 'Isso! Cada dobra espelha o triângulo: são quatro.',
          card: {
            answer: 0,
            reasons: [
              '',
              'Essa é com uma dobra só.',
              'Copiou para o lado: na dobra, o furo fica espelhado.',
              'O corte passa por todas as camadas.',
              'Os furos ficam um em cada parte da folha.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(12),
    slug: 'a-figura-la-na-frente',
    rounds: [
      round(
        'A primeira casinha tem 4 palitos. Cada nova, encostada, ganha 3. Quantos palitos para 10 casinhas?',
        'Olhe a tabela: de uma para a outra, chegam 3.',
        {
          mechanic: 'lanafrente',
          stage: 'objeto',
          start: 4,
          step: 3,
          target: 10,
          options: [31, 40, 30, 34],
        },
        {
          mechanic: 'lanafrente',
          answer: 31,
          whys: [
            {
              value: 40,
              text: 'Assim cada casinha teria 4 sozinha. Vizinhas dividem uma parede!',
            },
            { value: 30, text: 'Faltou um palito: a 1ª casinha tem 4.' },
            { value: 34, text: 'Contou uma casinha a mais.' },
          ],
          explanation: 'A primeira tem 4, as outras 9 ganham 3 cada: 31.',
        },
      ),
      round(
        'O trem azul tem 10 vagões e ganha 2 por dia. O verde tem 4 e ganha 5 por dia. Em que dia ficam do mesmo tamanho?',
        'Ande um dia de cada vez e compare.',
        {
          mechanic: 'lanafrente',
          stage: 'desenho',
          trens: [
            { start: 10, step: 2 },
            { start: 4, step: 5 },
          ],
          dias: 5,
        },
        { mechanic: 'lanafrente', answer: 2, explanation: 'No dia 2 os dois têm 14!' },
      ),
      round(
        'A figura 1 tem 1 quadradinho, a 2 tem 3, a 3 tem 5. Qual figura tem 19 quadradinhos?',
        'Cada figura ganha 2 quadradinhos. Ande na tabela até 19.',
        {
          mechanic: 'lanafrente',
          stage: 'brinquedo',
          start: 1,
          step: 2,
          target: 19,
          card: {
            options: numbers(9, 10, 19, 38, 20),
            toyPrompt: 'Toque em mais uma figura e olhe a tabela até chegar a 19 quadradinhos.',
          },
        },
        {
          mechanic: 'lanafrente',
          answer: 10,
          explanation: 'Isso! A figura 10 tem 19 quadradinhos.',
          card: {
            answer: 1,
            reasons: [
              'A figura 9 tem 17.',
              '',
              'Dezenove é a quantidade, não o número da figura.',
              'Dobrou o 19.',
              'A figura 20 tem 39.',
            ],
          },
        },
      ),
    ],
  },
]
