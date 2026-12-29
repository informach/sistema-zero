import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { rodadaDoAno } from './explorador/ano-rodadas'
import { EXPLORADOR_AVANCADO_STOPS } from './explorador-avancado'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Avançado, acampamento 3 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Jogos V09–V12 dos protótipos do canvas “Matemática · Explorador · Avançado” (`V09-Triplo`,
 * `V10-Praca`, `V11-Metade`, `V12-Toques`): falas, dicas, números, porquês e os três cartões de
 * razão de lá (o `prompt` é a fala do Zappy na rodada; a dica, a do protótipo).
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

/** Uma rodada com o quadro do conteúdo do ano, dentro de um jogo de 1 a 18. */
const doAno = (
  prompt: string,
  hint: string | readonly string[],
  { config, solution }: ReturnType<typeof rodadaDoAno>,
) => round(prompt, hint, config, solution)

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_AVANCADO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_V3_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(9),
    slug: 'o-triplo-e-a-troca',
    rounds: [
      round(
        'O Dedé começa com o triplo da Debinha. Ela diz: se ele passar 5 para mim, ficamos iguais. Vale sempre?',
        'Teste 4 no pote da Debinha. Depois procure o que dá certo.',
        {
          mechanic: 'triplo',
          stage: 'objeto',
          passa: 5,
          inicio: 2,
          teste: 4,
          placa: {
            quem: 'debinha',
            texto: 'se um pote tem o triplo do outro, passar 5 sempre deixa iguais.',
            sim: 'Vale sempre',
            nao: 'Não vale',
          },
        },
        {
          mechanic: 'triplo',
          agree: 'Será? Ponha 4 no pote da Debinha e passe 5.',
          explanation: 'Só com 5 e 15: ficam 10 e 10. Com outros números, não!',
        },
      ),
      round(
        'A Debinha tem 1 barra. O Dedé tem o triplo: 3 barras. Passe uma barra do Dedé para a Debinha.',
        'Passar uma barra deixa iguais. Quanto vale a barra?',
        {
          mechanic: 'triplo',
          stage: 'desenho',
          passa: 6,
          cartas: [6, 12, 18, 3],
          cartasDede: [18, 12, 9, 6],
        },
        {
          mechanic: 'triplo',
          whys: [
            { value: 12, text: '12 é o que cada um fica no fim.' },
            { value: 18, text: '18 é o Dedé.' },
            { value: 3, text: 'Passar 6 é passar uma barra inteira: a barra vale 6.' },
          ],
          whysDede: [
            { value: 12, text: '12 é o fim. O Dedé tinha 3 barras.' },
            { value: 9, text: 'O Dedé tem 3 barras de 6.' },
            { value: 6, text: '6 é a Debinha. O Dedé tinha 3 barras de 6.' },
          ],
          explanation:
            'Debinha 6, Dedé 18. Passando 6, ficam 12 e 12. Vale para qualquer número que passar!',
        },
      ),
      round(
        'Um pote tem o triplo do outro. Passando 2 do maior ao menor, ficam iguais. Quantas havia no maior?',
        'O menor é uma barra. O que passa é do tamanho dela.',
        {
          mechanic: 'triplo',
          stage: 'brinquedo',
          passa: 2,
          inicio: 1,
          card: {
            options: numbers(2, 4, 6, 8, 3),
            toyPrompt: 'Mude o pote da Debinha e toque em Passar 2. Ache quando ficam iguais.',
          },
        },
        {
          mechanic: 'triplo',
          explanation: 'Isso! A barra vale 2. O maior tinha 3 barras: 6.',
          card: {
            answer: 2,
            reasons: [
              '2 é o menor: a barra vale 2.',
              '4 é o que cada um fica no fim.',
              '',
              'O maior tem 3 barras de 2.',
              '3 é quantas barras o maior tem.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(10),
    slug: 'caminhos-que-passam-pela-praca',
    rounds: [
      round(
        'Só para a direita ou para cima. Ache todos os caminhos da casa à escola que passam pela praça.',
        [
          'Primeiro chegue à praça por um lado. Depois saia pelos dois.',
          'Conte os jeitos até a praça. Quantos jeitos de sair há para cada um?',
        ],
        {
          mechanic: 'praca',
          stage: 'objeto',
          cols: 2,
          rows: 2,
          praca: [1, 1],
          porque: {
            pergunta: 'Por que são 4?',
            itens: [
              '2 + 2',
              '2 jeitos até a praça; 2 depois de cada',
              'Porque a praça fica no meio',
            ],
          },
        },
        {
          mechanic: 'praca',
          porque: {
            certo: 1,
            falas: [
              'Somar não: cada começo vai com cada fim.',
              'Cada jeito de chegar combina com cada jeito de sair: 2 e 2 dão 4.',
              'Mude a praça de lugar e o número muda. O que conta são os jeitos.',
            ],
          },
          explanation: 'Dois jeitos de chegar à praça, dois de sair: 4 caminhos.',
        },
      ),
      round(
        'As esquinas da borda já têm 1. Toque nas outras: cada uma soma a de baixo com a da esquerda.',
        [
          'Cada esquina soma a de baixo com a da esquerda.',
          'Primeiro ache quantos passam pela praça. Depois tire do total.',
        ],
        {
          mechanic: 'praca',
          stage: 'desenho',
          cols: 4,
          rows: 2,
          praca: [3, 1],
          cartas: [7, 8, 15, 6],
        },
        {
          mechanic: 'praca',
          whys: [
            { value: 8, text: '8 são os que passam pela praça. A pergunta é os que evitam.' },
            { value: 15, text: '15 são todos os caminhos.' },
            { value: 6, text: 'Passam 8: os 4 jeitos de chegar combinam com os 2 de sair.' },
          ],
          explanation: 'Passam 4 × 2 = 8. Todos são 15. Evitam 15 − 8 = 7.',
        },
      ),
      round(
        'Malha 3 por 2, só para a direita ou para cima: quantos caminhos da casa à escola passam pela praça?',
        'Conte os jeitos de chegar à praça e os jeitos de sair.',
        {
          mechanic: 'praca',
          stage: 'brinquedo',
          cols: 3,
          rows: 2,
          praca: [2, 1],
          card: {
            options: numbers(6, 10, 4, 5, 3),
            toyPrompt: 'Toque em Só pela praça. Depois toque nas esquinas até a escola.',
          },
        },
        {
          mechanic: 'praca',
          explanation: 'Isso! 3 jeitos de chegar à praça e 2 de sair: 6.',
          card: {
            answer: 0,
            reasons: [
              '',
              '10 são todos os caminhos.',
              '4 são os que evitam a praça.',
              'Não é 3 + 2: cada jeito de chegar vai com cada jeito de sair.',
              '3 são só os jeitos de chegar à praça.',
            ],
          },
        },
      ),
    ],
  },
  {
    ...stop(11),
    slug: 'metade-do-retangulo',
    rounds: [
      round(
        'Um retângulo de 4 por 3. Toque nele para contar os quadradinhos. Depois corte na diagonal.',
        [
          'Corte e ponha um triângulo em cima do outro.',
          'Junte os dois triângulos. Que figura eles formam?',
        ],
        {
          mechanic: 'metade',
          stage: 'objeto',
          base: 4,
          altura: 3,
          cartas: [6, 12, 7, 3],
          porque: {
            pergunta: 'Por que é a metade?',
            itens: [
              'Porque o triângulo tem 3 lados',
              'Porque eu contei 6 quadradinhos inteiros',
              'Dois triângulos iguais formam o retângulo',
            ],
          },
        },
        {
          mechanic: 'metade',
          whys: [
            { value: 12, text: '12 é o retângulo inteiro.' },
            { value: 7, text: 'Os pedaços cortados juntam: dá 6.' },
            { value: 3, text: '3 é a altura.' },
          ],
          porque: {
            certo: 2,
            falas: [
              'Não é o número de lados. É que dois iguais fecham o retângulo.',
              'Há quadradinhos cortados no meio. Por isso o encaixe prova.',
              'Dois iguais fazem o retângulo de 12: cada um tem 6.',
            ],
          },
          explanation: 'Dois triângulos iguais fazem o retângulo de 12: cada um tem 6.',
        },
      ),
      doAno(
        'Cortei dois retângulos iguais ao meio, cada um de um jeito. Ponha uma metade em cima da outra.',
        [
          'Mova a figura amarela até cobrir o máximo da azul.',
          'Conte os quadradinhos que ficaram de fora em cada figura.',
        ],
        rodadaDoAno(
          {
            tipo: 'sobrepor',
            colunas: 8,
            linhas: 5,
            fixa: {
              nome: 'azul',
              cor: 'azul',
              casas: [
                [0, 0],
                [1, 0],
                [0, 1],
                [1, 1],
                [0, 2],
                [1, 2],
              ],
              lugar: [5, 1],
            },
            anda: {
              nome: 'amarela',
              cor: 'amarelo',
              casas: [
                [0, 0],
                [1, 0],
                [2, 0],
                [0, 1],
                [1, 1],
                [0, 2],
              ],
              lugar: [0, 0],
            },
          },
          'Isso! Sobra 1 quadradinho de cada uma. As duas têm 6: a forma mudou, o tamanho não.',
          {
            depois: 'Olhe o que ficou de fora. Qual das duas figuras ocupa mais lugar?',
            cartas: [
              ['a azul', 'Ficou 1 quadradinho azul de fora. Conte também o amarelo.'],
              ['a amarela', 'Ficou 1 quadradinho amarelo de fora. Conte também o azul.'],
              ['as duas ocupam o mesmo', ''],
            ],
          },
        ),
      ),
      doAno(
        'Um retângulo tem 4 quadradinhos de um lado e 3 do outro. Qual pedaço é a metade dele?',
        'Conte os quadradinhos do retângulo. Depois reparta em duas partes iguais.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 12, alvo: 6, colunas: 4 },
          'Isso! O retângulo tem 12 quadradinhos. A metade tem 6, mesmo com outra forma.',
          {
            cartao: {
              brinquedo: 'Pinte metade do retângulo e conte os quadradinhos pintados.',
              opcoes: [
                [
                  {
                    label: 'a cruz',
                    cells: [
                      [1, 0],
                      [0, 1],
                      [1, 1],
                      [2, 1],
                      [1, 2],
                    ],
                  },
                  'A cruz tem 5 quadradinhos. Falta 1 para a metade.',
                ],
                [
                  {
                    label: 'a letra U',
                    cells: [
                      [0, 0],
                      [2, 0],
                      [0, 1],
                      [2, 1],
                      [0, 2],
                      [1, 2],
                      [2, 2],
                    ],
                  },
                  'A letra U tem 7 quadradinhos. Passou da metade.',
                ],
                [
                  {
                    label: 'o degrau',
                    cells: [
                      [0, 0],
                      [1, 0],
                      [0, 1],
                      [1, 1],
                      [2, 1],
                      [3, 1],
                    ],
                  },
                  '',
                ],
                [
                  {
                    label: 'a faixa',
                    cells: [
                      [0, 0],
                      [1, 0],
                      [2, 0],
                      [3, 0],
                      [0, 1],
                      [1, 1],
                      [2, 1],
                      [3, 1],
                    ],
                  },
                  'A faixa tem 8 quadradinhos. São duas das três fileiras.',
                ],
                [
                  {
                    label: 'o quadrado',
                    cells: [
                      [0, 0],
                      [1, 0],
                      [0, 1],
                      [1, 1],
                    ],
                  },
                  'O quadrado tem 4 quadradinhos. É a terça parte.',
                ],
              ],
            },
          },
        ),
      ),
    ],
  },
  {
    ...stop(12),
    slug: 'toques-e-intervalos',
    rounds: [
      round(
        'O sinal toca 7 vezes, de 3 em 3 segundos. O Dedé diz: 7 vezes 3, passam 21 segundos. Está certo?',
        [
          'Conte os espaços entre os toques, não os toques.',
          'Conte os toques e os espaços entre eles. São iguais?',
        ],
        {
          mechanic: 'toques',
          stage: 'objeto',
          toques: 7,
          segundos: 3,
          placa: {
            quem: 'dede',
            texto: 'é só fazer 7 vezes 3. Passam 21 segundos.',
          },
          cartas: [18, 21, 24, 15],
          porque: {
            pergunta: 'Por que não é 7 vezes 3?',
            itens: [
              'Entre 7 toques há 6 intervalos',
              'Porque o último toque é mais curto',
              'Porque 3 segundos é pouco',
            ],
          },
        },
        {
          mechanic: 'toques',
          agree: 'Será? Toque o sino 7 vezes.',
          whys: [
            { value: 21, text: 'Esse é o do Dedé: ele contou um intervalo a mais.' },
            { value: 24, text: 'Contou 8 intervalos: entre 7 toques há 6.' },
            { value: 15, text: 'Faltou um intervalo: são 6.' },
          ],
          porque: {
            certo: 0,
            falas: [
              'Seis intervalos de 3 segundos: 18.',
              'Todos os toques são iguais. Conte os intervalos.',
              'Com 10 segundos também seriam 6 intervalos.',
            ],
          },
          explanation: 'Entre 7 toques há 6 intervalos: 6 vezes 3, 18 segundos.',
        },
      ),
      round(
        'Toque em cada linha da tabela: quantos intervalos há entre os toques?',
        'Compare os números de cada linha da tabela.',
        {
          mechanic: 'toques',
          stage: 'desenho',
          toques: 8,
          segundos: 4,
          linhas: [2, 3, 4, 5],
          longe: 100,
          cartasLonge: [99, 100, 101, 50],
          cartas: [28, 32, 36, 12],
        },
        {
          mechanic: 'toques',
          whysLonge: [
            { value: 100, text: 'Olhe a tabela: os intervalos são sempre um a menos.' },
            { value: 101, text: 'Um a mais não: um a menos.' },
            { value: 50, text: 'Não é a metade: é um a menos.' },
          ],
          whys: [
            { value: 32, text: '8 × 4 conta um intervalo a mais.' },
            { value: 36, text: 'Contou 9 intervalos.' },
            { value: 12, text: 'Somou 8 e 4.' },
          ],
          explanation: '7 intervalos de 4 segundos: 28.',
        },
      ),
      round(
        'Um sinal toca 5 vezes, de 6 em 6 segundos. Quanto tempo passa do primeiro ao último toque?',
        'Conte os intervalos entre 5 toques.',
        {
          mechanic: 'toques',
          stage: 'brinquedo',
          toques: 5,
          segundos: 6,
          card: {
            options: numbers(30, 24, 36, 11, 6),
            toyPrompt: 'Toque o sino 5 vezes e veja os intervalos de 6 segundos.',
          },
        },
        {
          mechanic: 'toques',
          explanation: 'Isso! Entre 5 toques há 4 intervalos: 24 segundos.',
          card: {
            answer: 1,
            reasons: [
              '5 × 6 conta um intervalo a mais: entre 5 toques há 4.',
              '',
              'Contou 6 intervalos. São 4.',
              'Somou 5 e 6.',
              '6 é um intervalo só.',
            ],
          },
        },
      ),
    ],
  },
]
