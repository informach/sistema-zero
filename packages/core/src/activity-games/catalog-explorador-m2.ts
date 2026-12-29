import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Básico, acampamento 2 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * E05–E08 seguem os protótipos do canvas (`E05-FitaRegua`, `E06-Robo`, `E07-Fotos`,
 * `E08-Tabela`). Desvios já combinados: no E05 R1 a fita rosa é a que começa mais longe da parede
 * (parece maior); no E08 R2 o gráfico de figurinhas é deitado (uma linha por fruta).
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

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

/** Porquês das cartas erradas fora do cartão (valor da carta → fala do Zappy). */
const whys = (...items: [number, string][]) => items.map(([value, text]) => ({ value, text }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_M2_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(5),
    slug: 'a-fita-e-a-regua',
    rounds: [
      round(
        'Qual fita é mais comprida? Toque nela.',
        'Encoste as duas fitas na parede. Ou meça com clipes.',
        {
          mechanic: 'fitas',
          stage: 'objeto',
          ribbons: [
            { color: 'rosa', length: 7, start: 4 },
            { color: 'azul', length: 9, start: 1 },
          ],
        },
        {
          mechanic: 'fitas',
          answer: 1,
          explanation: 'Isso! Na parede, a azul passa: 9 clipes contra 7.',
        },
      ),
      round(
        'A fita está em cima da régua. Quanto mede a fita?',
        'Leve a fita para o zero. Ou conte os espaços a partir do 3.',
        {
          mechanic: 'fitas',
          stage: 'desenho',
          ruler: { size: 12, object: 'fita', from: 3, to: 8 },
          options: [5, 8, 11, 3],
        },
        {
          mechanic: 'fitas',
          answer: 5,
          whys: whys(
            [8, 'Oito é onde ela termina. Conte os espaços a partir do 3.'],
            [11, 'Somou 3 e 8. Conte os espaços.'],
            [3, 'Três é onde ela começa. Conte os espaços.'],
          ),
          explanation: 'Isso! Do 3 ao 8 são 5 espaços. A fita mede 5.',
        },
      ),
      round(
        'O lápis começa no 2 e termina no 9. Quanto mede?',
        'Leve o lápis para o zero e veja onde a ponta chega.',
        {
          mechanic: 'fitas',
          stage: 'brinquedo',
          ruler: { size: 12, object: 'lapis', from: 2, to: 9 },
          options: [7, 9, 8],
          card: {
            options: numbers(9, 7, 11, 2, 8),
            toyPrompt: 'Arraste o lápis para o zero. Depois toque na carta certa.',
          },
        },
        {
          mechanic: 'fitas',
          answer: 7,
          whys: whys(
            [9, 'Leu só a ponta. Conte os espaços a partir do começo do lápis.'],
            [8, 'Contou as marcas, não os espaços. Conte os espaços.'],
          ),
          explanation: 'Isso! Do 2 ao 9 são 7 espaços: o lápis mede 7.',
          card: {
            answer: 1,
            reasons: reasons(
              'Leu só a ponta.',
              '',
              'Somou 2 e 9.',
              'Dois é onde ele começa.',
              'Contou as marcas, não os espaços.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(6),
    slug: 'para-onde-o-robo-vai',
    rounds: [
      round(
        'Monte o caminho do robô até a padaria. Depois toque em Andar.',
        'Primeiro suba até a fila da padaria. Depois vire para o lado da mão verde.',
        {
          mechanic: 'robo',
          stage: 'objeto',
          grid: { columns: 5, rows: 4 },
          robot: { at: [0, 3], facing: 'cima' },
          goal: [3, 0],
        },
        {
          mechanic: 'robo',
          explanation: 'Chegou na padaria! Subiu até a fila dela e virou para a mão verde.',
        },
      ),
      round(
        'O robô vem na sua direção. Ele vai: frente, vira à direita, frente. Onde ele para?',
        'Olhe a mão verde do robô. Ele vira para o lado dela.',
        {
          mechanic: 'robo',
          stage: 'desenho',
          grid: { columns: 5, rows: 4 },
          robot: { at: [2, 0], facing: 'baixo' },
          program: ['frente', 'direita', 'frente'],
          spots: [
            [1, 1],
            [2, 2],
            [3, 1],
          ],
        },
        {
          mechanic: 'robo',
          spot: 0,
          explanation: 'Isso! Ele virou para a mão verde: a sua esquerda.',
        },
      ),
      round(
        'A seta aponta para cima. Ela dá 3 quartos de volta para a direita. Para onde ela aponta?',
        'Toque em Um quarto de volta e veja a seta girar. Conte até três.',
        {
          mechanic: 'robo',
          stage: 'brinquedo',
          arrow: { from: 'cima', turns: 3 },
          card: {
            options: [
              { kind: 'seta', arrow: 'esquerda' },
              { kind: 'seta', arrow: 'direita' },
              { kind: 'seta', arrow: 'baixo' },
              { kind: 'seta', arrow: 'cima' },
              { kind: 'seta', arrow: 'diagonal' },
            ],
            toyPrompt: 'Gire a seta com Um quarto de volta. Conte três e toque em Pronto.',
          },
        },
        {
          mechanic: 'robo',
          explanation: 'Isso! Três quartos para a direita: a seta aponta para a esquerda.',
          card: {
            answer: 0,
            reasons: reasons(
              '',
              'Essa é com um quarto de volta.',
              'Com dois quartos.',
              'Com quatro quartos, volta ao começo.',
              'Um quarto de volta não deixa a seta torta.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(7),
    slug: 'sem-esquecer-sem-repetir',
    rounds: [
      round(
        'Tire todas as fotos diferentes: cada bicho com um chapéu. Sem esquecer, sem repetir!',
        'Faça todas as fotos do gato primeiro. Depois as do cachorro.',
        {
          mechanic: 'album',
          stage: 'objeto',
          animals: ['gato', 'cachorro'],
          hats: ['vermelho', 'azul', 'amarelo'],
        },
        {
          mechanic: 'album',
          answer: 6,
          explanation: 'Seis fotos! Dois bichos, cada um com três chapéus.',
        },
      ),
      round(
        'Toque nas casas: sorvete que pode tem certo, o proibido tem xis. Quantos sorvetes dá para fazer?',
        'Toque em cada casa: certo ou proibido? Conte as certas.',
        {
          mechanic: 'album',
          stage: 'desenho',
          flavors: ['morango', 'chocolate', 'limao'],
          cones: ['simples', 'chocolate'],
          forbidden: [[0, 1]],
          options: [5, 6, 3, 2],
        },
        {
          mechanic: 'album',
          answer: 5,
          whys: whys(
            [6, 'Olhe a placa: morango na casquinha de chocolate não pode!'],
            [3, 'Três são os sabores. Cada sabor pode ir em mais de uma casquinha.'],
            [2, 'Dois são as casquinhas. Conte as casas com sorvete que pode.'],
          ),
          explanation: 'Isso! Seis casas, menos a proibida: cinco sorvetes.',
        },
      ),
      round(
        'Há 4 bichos e 3 chapéus. Quantas fotos diferentes dá para tirar?',
        'Toque em todas as casas da tabela. Conte as fotos.',
        {
          mechanic: 'album',
          stage: 'brinquedo',
          animals: ['gato', 'cachorro', 'coelho', 'urso'],
          hats: ['vermelho', 'azul', 'amarelo'],
          options: [7, 10, 12],
          card: {
            options: numbers(7, 12, 4, 3, 10),
            toyPrompt: 'Toque em cada casa da tabela para tirar a foto. Depois conte.',
          },
        },
        {
          mechanic: 'album',
          answer: 12,
          whys: whys(
            [7, 'Sete é somar. Conte as fotos da tabela.'],
            [10, 'Conte de novo: são 4 linhas de 3.'],
          ),
          explanation: 'Isso! Quatro bichos, cada um com três chapéus: doze fotos.',
          card: {
            answer: 1,
            reasons: reasons(
              'Somou. Cada bicho usa cada chapéu!',
              '',
              'Só contou os bichos.',
              'Só os chapéus.',
              'Faltam fotos: faça a tabela.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(8),
    slug: 'a-tabela-da-turma',
    rounds: [
      round(
        'Cada cartão é o voto de uma criança. Leve cada cartão para a coluna da fruta.',
        [
          'Olhe a fruta de cada cartão e leve para a coluna dela.',
          'Ache a coluna mais alta. Depois veja quanto ela passa da banana.',
        ],
        {
          mechanic: 'grafico',
          stage: 'objeto',
          fruits: ['maca', 'banana', 'uva', 'laranja'],
          votes: [0, 1, 2, 0, 3, 1, 0, 2, 1, 0],
          versus: 1,
          options: [1, 4, 3],
        },
        {
          mechanic: 'grafico',
          answer: 1,
          whys: whys(
            [4, 'Quatro são os votos da maçã. Compare as duas colunas.'],
            [3, 'Três são os votos da banana. Quanto a maçã passa dela?'],
          ),
          explanation: 'Isso! A maçã ganhou por um voto: 4 contra 3.',
        },
      ),
      round(
        'Cada figurinha vale duas crianças. Na turma, 8 escolheram banana. Complete a banana.',
        'Conte de 2 em 2 a cada figurinha: 2, 4, 6, 8.',
        {
          mechanic: 'grafico',
          stage: 'desenho',
          pictogram: {
            scale: 2,
            rows: [
              { fruit: 'maca', stickers: 3 },
              { fruit: 'banana', stickers: 0 },
              { fruit: 'uva', stickers: 2 },
            ],
            fill: 1,
            children: 8,
            bank: 9,
          },
        },
        {
          mechanic: 'grafico',
          answer: 4,
          explanation: 'Quatro figurinhas: 2, 4, 6, 8 crianças!',
        },
      ),
      round(
        'Quantas crianças escolheram bola?',
        'Toque na coluna da bola e junte as duas casas.',
        {
          mechanic: 'grafico',
          stage: 'brinquedo',
          table: { columns: ['bola', 'pipa', 'jogo'], girls: [5, 3, 4], boys: [6, 2, 3], ask: 0 },
          options: [5, 6, 11],
          card: {
            options: numbers(5, 6, 11, 23, 1),
            toyPrompt: 'Toque na coluna da bola. Junte as meninas e os meninos.',
          },
        },
        {
          mechanic: 'grafico',
          answer: 11,
          whys: whys(
            [5, 'Cinco são só as meninas. E os meninos?'],
            [6, 'Seis são só os meninos. E as meninas?'],
          ),
          explanation: 'Isso! Cinco meninas e seis meninos: onze crianças.',
          card: {
            answer: 2,
            reasons: reasons(
              'Só as meninas.',
              'Só os meninos.',
              '',
              'Somou a turma toda.',
              'Fez a diferença: a pergunta é quantas.',
            ),
          },
        },
      ),
    ],
  },
]
