import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import { visEntreFala } from '../src/activity-games/explorador/w3'
import { W3_AULAS } from '../src/activity-games/explorador/w3-aulas'
import { WR3_AULAS } from '../src/activity-games/explorador/wr3-aulas'
import { WR4_AULAS } from '../src/activity-games/explorador/wr4-aulas'
import { CASOS_WV7 } from '../src/activity-games/explorador/wv7-casos'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * O módulo 7 do Visionário (aulas 30 a 35) com o caso próprio (`wv7-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa passa, os erros típicos dão a fala exata, a
 * previsão e a fronteira têm a forma certa e jogam até a festa, nada da solução vai para a tela,
 * nenhuma dica, retorno, previsão ou fala fixa diz uma resposta que ainda falta, nenhum caso repete
 * o de outra faixa ou de outra aula do Visionário, o `semAntecipar` da raiz só muda com o campo e o
 * protótipo (`AULAS_VISIONARIO_BASE`) continua o mesmo.
 */

type Patch = Record<string, unknown>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly { valor: number; fala: string }[]
  outro?: string
}>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  tema: string
  plano: readonly string[]
  semAntecipar?: boolean
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao?: unknown
  porque?: unknown
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro: readonly Lacuna[]
  faixas?: readonly { de: number; ate: number; fala: string }[]
  abaixo?: string
  acima?: string
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const AULAS = [30, 31, 32, 33, 34, 35] as const
const MECANICA: Readonly<Record<number, string>> = {
  30: 'aula_con_aros',
  31: 'aula_arq_sistema',
  32: 'aula_inv_maquina',
  33: 'aula_vis_separadores',
  34: 'aula_vis_entre_quadrados',
  35: 'aula_con_guardar',
}

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula}-${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ aula, m, chave: `${aula}-${m}`, item: momento(aula, m) })),
  )
const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

const cheias = (n: number, cabe: number, total: number, resto: readonly number[] = []) => [
  ...Array<number>(n).fill(cabe),
  ...resto,
  ...Array<number>(total - n - resto.length).fill(0),
]

/** O caminho de cada momento, do primeiro gesto à jogada que acerta o brinquedo (a última). */
const CAMINHO: Readonly<Record<string, readonly Patch[]>> = {
  '30-1': [
    { regiao: 1 },
    { regiao: 1, registro: [33] },
    { regiao: 1, registro: [33, 25] },
    { regiao: 1, registro: [33, 25, 72] },
  ],
  '30-2': [{ regiao: 1 }, { regiao: 1, registro: [119] }],
  '31-1': [{ tirou: true }, { tirou: true, registro: [24] }, { tirou: true, registro: [24, 15] }],
  '31-2': [{ tirou: true }, { tirou: true, registro: [27] }, { tirou: true, registro: [27, 19] }],
  '32-1': [
    { desfeitos: [1], registro: [null, null, null] },
    { desfeitos: [1], registro: [25, null, null] },
    { desfeitos: [1, 0], registro: [25, null, null] },
    { desfeitos: [1, 0], registro: [25, 75, null] },
    { desfeitos: [1, 0], registro: [25, 75, 39] },
  ],
  '32-2': [{ desfeitos: [1] }, { desfeitos: [1, 0] }, { desfeitos: [1, 0], registro: [29] }],
  '33-1': [
    { seps: [1, null] },
    { lista: [[1, 4]] },
    {
      lista: [
        [1, 4],
        [4, 5],
      ],
    },
    {
      lista: [
        [1, 4],
        [4, 5],
        [0, 5],
      ],
    },
    {
      lista: [
        [1, 4],
        [4, 5],
        [0, 5],
      ],
      registro: [15],
    },
  ],
  '33-2': [
    { seps: [1, null] },
    { seps: [1, 3], montou: true },
    { seps: [1, 3], montou: true, registro: [10] },
  ],
  '34-1': [
    { lado: 4 },
    { lado: 13 },
    { lado: 11 },
    { lado: 11, registro: [10] },
    { lado: 11, registro: [10], intervalo: 'entre' },
  ],
  '34-2': [{ lado: 5 }, { lado: 15 }, { lado: 15, registro: [14] }],
  '35-1': [
    { caixas: cheias(1, 6, 9) },
    { caixas: cheias(8, 6, 9) },
    { caixas: cheias(8, 6, 9), registro: [2] },
    { caixas: cheias(8, 6, 9, [2]), registro: [2] },
    { caixas: cheias(8, 6, 9, [2]), registro: [2, 9] },
  ],
  '35-2': [
    { caixas: cheias(3, 4, 9) },
    { caixas: cheias(7, 4, 9) },
    { caixas: cheias(7, 4, 9, [1]) },
    { caixas: cheias(7, 4, 9, [1]), registro: [8] },
  ],
}
const vence = (chave: string): Patch => CAMINHO[chave]?.at(-1) ?? {}

/** As falas exatas da mecânica no caminho (antes do registro certo), uma por passo. */
const FALAS_DO_CAMINHO: Readonly<Record<string, readonly string[]>> = {
  '30-1': [
    'Isso: os 14 ficam no meio. Quantos usam só A? 47 − 14.',
    'Isso: 33 só A. E só B? 39 − 14.',
    'Isso: 25 só B. Agora todos: 33 + 14 + 25.',
  ],
  '30-2': ['Isso: os 38 no meio. Quantos usam pelo menos um? Digite o total.'],
  '31-1': [
    'A parte igual saiu: sobrou 1 inteiro. Complete: 63 − 39 = ?',
    'Isso: o inteiro custa 24. Na 2ª: 24 + reduzido = 39. Reduzido = 39 − 24 = ?',
  ],
  '31-2': ['Sobrou 1 inteiro. Quanto custa o inteiro?', 'Isso: 27. E o reduzido? Olhe a 2ª barra.'],
  '32-1': [
    'Desfazer o + 14 é tirar 14. Quanto é 39 − 14?',
    'Isso: antes do + 14 era 25. Agora desfaça o ÷ 3.',
    'Desfazer o ÷ 3 é multiplicar por 3. Quanto é 25 × 3?',
    'A entrada é 75? Confira: rode a máquina para a frente. 75 ÷ 3 + 14 é quanto?',
  ],
  '32-2': [
    'O × 4 foi desfeito. Guarde o resultado de cabeça e desfaça o − 6.',
    'Os dois passos foram desfeitos. Qual era a entrada? Faça as contas e digite.',
  ],
  '33-1': [
    '4 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
    'Nova: 1, 2, 1. Cada fila é uma distribuição. Monte outra.',
    'Nova: 4, 0, 0. Cada fila é uma distribuição. Monte outra.',
    'Listar todas daria trabalho. Conte sem listar: 6 posições, escolha 2. 6 × 5 ÷ 2 = ?',
  ],
  '33-2': [
    'Agora 3 peças e 5 posições. Monte uma fila com os 2 separadores.',
    'Esta fila é a distribuição 1, 1, 1. Quantas filas diferentes existem?',
  ],
  '34-1': [
    'São 16; faltam 104 para 120.',
    'Passou: 169 é bem mais que 120. Tire uma borda.',
    '121 passou de 120. Sem a borda amarela sobra um quadrado de 100, que cabe. Qual é √100?',
    'Isso. Agora compare 120 com o quadrado que cabe e com o que passou: entre quais inteiros fica √120?',
  ],
  '34-2': [
    '25 quadradinhos. Ainda não passou de 200.',
    '225 passou de 200. √200 fica entre quais inteiros? Digite o menor.',
  ],
  '35-1': [
    'Guarde as 50 peças. Cabem 6 em cada caixa. Toque numa caixa para encher.',
    'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
    'Sobraram 2. E elas? Elas também precisam de caixa.',
    'Todas guardadas! Quantas caixas você usou? Escreva no registro.',
  ],
  '35-2': [
    'Guarde as 29 peças. Cabem 4 em cada caixa. Toque numa caixa para encher.',
    'Não dá mais uma caixa cheia. Quantas caixas para guardar todas as 29?',
    'Todas guardadas! Quantas caixas você usou?',
  ],
}

/** Erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '30-1': [
    [{ regiao: 0 }, 'Quem usa os dois fica dentro dos dois aros.'],
    [{ regiao: 1, registro: [47] }, '47 conta também os 14 do meio. Só A é sem eles.'],
    [{ regiao: 1, registro: [33, 39] }, '39 conta também os 14 do meio. Só B é sem eles.'],
    [{ regiao: 1, registro: [33, 25, 86] }, 'Os 14 do meio foram contados duas vezes.'],
    [{ regiao: 1, registro: [33, 25, 58] }, 'Faltou o meio: os 14 que usam os dois.'],
    [{ regiao: 1, registro: [33, 25, 44] }, 'Tirou o meio duas vezes: o meio conta uma vez.'],
    [{ regiao: 1, registro: [33, 25, 70] }, 'Some as três regiões, cada uma uma vez.'],
  ],
  '30-2': [
    [{ regiao: 1, registro: [157] }, 'Os 38 do meio foram contados duas vezes.'],
    [
      { regiao: 1, registro: [81] },
      'O meio saiu duas vezes, ou ficou de fora: os 38 contam uma vez.',
    ],
    [{ regiao: 1, registro: [195] }, 'Somar o meio de novo piora: os 38 já estão no 85 e no 72.'],
    [{ regiao: 1, registro: [120] }, 'Conte cada região uma vez: só A, o meio e só B.'],
  ],
  '31-1': [
    [
      { tirou: true, registro: [21] },
      'Dividir 63 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [{ tirou: true, registro: [39] }, '39 é a 2ª barra toda: inteiro mais reduzido.'],
    [{ tirou: true, registro: [30] }, 'Olhe o que sobrou na 1ª barra: 63 menos 39.'],
    [{ tirou: true, registro: [24, 63] }, 'Tire, não some: 39 − 24.'],
    [
      { tirou: true, registro: [24, 21] },
      '21 seria o preço se os três fossem iguais. Confira na 2ª barra: inteiro + reduzido = 39.',
    ],
  ],
  '31-2': [
    [{ tirou: true, registro: [46] }, '46 é a 2ª barra toda: inteiro mais reduzido.'],
    [{ tirou: true, registro: [27, 27] }, '27 é o inteiro. O reduzido é o resto da 2ª barra.'],
    [{ tirou: true, registro: [27, 20] }, 'Na 2ª barra: inteiro + reduzido = 46. Tire o inteiro.'],
  ],
  '32-1': [
    [{ desfeitos: [1], registro: [53, null, null] }, 'Desfazer o + 14 é tirar 14, não somar.'],
    [
      { desfeitos: [1], registro: [13, null, null] },
      'O ÷ 3 foi o 1º passo. Do fim para o começo, o + 14 vem antes.',
    ],
    [
      { desfeitos: [1, 0], registro: [25, 22, null] },
      'Desfazer o ÷ 3 é multiplicar por 3, não tirar 3.',
    ],
    [{ desfeitos: [1, 0], registro: [25, 76, null] }, 'Pense: que número dividido por 3 dá 25?'],
    [
      { desfeitos: [1, 0], registro: [25, 75, 25] },
      'Falta o + 14: 75 ÷ 3 dá 25, e depois soma 14.',
    ],
    [{ desfeitos: [1, 0], registro: [25, 75, 11] }, 'A máquina soma 14 no fim, não tira.'],
  ],
  '32-2': [
    [{ desfeitos: [1, 0], registro: [23] }, '23 é o meio do caminho: falta desfazer o − 6.'],
    [{ desfeitos: [1, 0], registro: [17] }, 'Desfazer o − 6 é somar 6, não tirar.'],
    [
      { desfeitos: [1, 0], registro: [98] },
      '92 + 6 desfaz o − 6 primeiro. O último passo foi × 4.',
    ],
    [
      { desfeitos: [1, 0], registro: [86] },
      '92 − 6 desfaz na ordem da máquina. O último passo foi × 4.',
    ],
    [
      { desfeitos: [1, 0], registro: [30] },
      'Desfaça os dois passos, do fim para o começo, e confira.',
    ],
  ],
  '33-1': [
    [
      {
        lista: [
          [1, 4],
          [4, 5],
          [0, 5],
        ],
        registro: [30],
      },
      '6 × 5 = 30 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    ],
    [
      {
        lista: [
          [1, 4],
          [4, 5],
          [0, 5],
        ],
        registro: [3],
      },
      '3 seria sem caixa vazia. Aqui vale: a fila 4, 0, 0 também conta.',
    ],
    [
      {
        lista: [
          [1, 4],
          [4, 5],
          [0, 5],
        ],
        registro: [36],
      },
      '6 × 6 deixa os 2 separadores na mesma posição. Não pode.',
    ],
    [
      {
        lista: [
          [1, 4],
          [4, 5],
          [0, 5],
        ],
        registro: [81],
      },
      '81 = 3 × 3 × 3 × 3 seria com peças diferentes, cada uma escolhendo a caixa. Aqui as peças são iguais.',
    ],
    [
      {
        lista: [
          [1, 4],
          [4, 5],
          [0, 5],
        ],
        registro: [6],
      },
      '6 = 4 × 3 ÷ 2 escolhe entre 4 posições. Os separadores também ocupam lugar: a fila tem 6 posições.',
    ],
    [
      {
        lista: [
          [1, 4],
          [4, 5],
          [0, 5],
        ],
        registro: [14],
      },
      'Cada fila é uma escolha de 2 posições entre 6. Confira a conta da tela.',
    ],
  ],
  '33-2': [
    [
      { seps: [1, 3], montou: true, registro: [20] },
      '5 × 4 = 20 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [1] },
      'Caixa vazia vale: a fila 3, 0, 0 também conta. 1 é sem caixa vazia.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [27] },
      '27 = 3 × 3 × 3 seria com peças diferentes. Aqui as peças são iguais.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [25] },
      '5 × 5 deixa os 2 separadores na mesma posição. Não pode.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [15] },
      '15 era com 4 peças, em 6 posições. Agora são 5 posições.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [3] },
      '3 = 3 × 2 ÷ 2 escolhe entre as 3 peças. Os separadores também ocupam lugar: são 5 posições.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [12] },
      'São 5 posições. Escolha 2 para os separadores e não conte a mesma fila duas vezes.',
    ],
  ],
  '34-1': [
    [
      { lado: 11, registro: [11] },
      '11 × 11 = 121 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
    ],
    [{ lado: 11, registro: [50] }, '100 ÷ 2 = 50 é a metade, não a raiz. 50 × 50 = 2.500.'],
    [{ lado: 11, registro: [60] }, '60 é a metade de 120, não a raiz. 60 × 60 = 3.600.'],
    [{ lado: 11, registro: [9] }, 'Com lado 9 seriam 9 × 9 = 81, não 100. Conte a fila de cima.'],
    [
      { lado: 11, registro: [40] },
      'A raiz de 100 é o lado do quadrado que cabe. Conte a fila de cima.',
    ],
    [
      { lado: 11, registro: [10], intervalo: 'abaixo' },
      'Confira: o quadrado que cabe ainda é menor que 120. A raiz pode ficar abaixo do lado dele?',
    ],
    [
      { lado: 11, registro: [10], intervalo: 'acima' },
      'Confira: o quadrado amarelo já passa de 120. A raiz pode passar do lado dele?',
    ],
  ],
  '34-2': [
    [
      { lado: 15, registro: [15] },
      '15 × 15 = 225 já passa de 200: a raiz fica antes de 15. Esse é o maior.',
    ],
    [
      { lado: 15, registro: [20] },
      '20 × 20 = 400, o dobro de 200. A raiz de 200 não é o dobro da raiz de 100.',
    ],
    [
      { lado: 15, registro: [13] },
      '13 × 13 = 169 cabe em 200, mas um quadrado maior ainda cabe. Há um inteiro maior.',
    ],
    [
      { lado: 15, registro: [16] },
      '16 × 16 = 256 passa bem de 200. Olhe o quadrado que passou primeiro.',
    ],
    [{ lado: 15, registro: [0] }, 'Sem a borda amarela o quadrado cabe em 200. Conte o lado dele.'],
  ],
  '35-1': [
    [{ caixas: cheias(8, 6, 9), registro: [48] }, '48 já estão nas caixas. Quantas ficaram fora?'],
    [
      { caixas: cheias(8, 6, 9), registro: [8] },
      '8 são as caixas cheias. Quantas peças ficaram fora?',
    ],
    [
      { caixas: cheias(8, 6, 9, [2]), registro: [2, 8] },
      'As 2 peças que sobraram também precisam de caixa.',
    ],
    [{ caixas: cheias(8, 6, 9, [2]), registro: [2, 50] }, '50 são as peças, não as caixas.'],
  ],
  '35-2': [
    [{ caixas: cheias(7, 4, 9), registro: [7] }, 'Sobrou peça fora. Ela também precisa de caixa.'],
    [{ caixas: cheias(7, 4, 9, [1]), registro: [7] }, 'A caixa da sobra também conta.'],
    [{ caixas: cheias(7, 4, 9, [1]), registro: [9] }, 'A 9ª ficaria vazia.'],
    [{ caixas: cheias(7, 4, 9, [1]), registro: [29] }, '29 são as peças, não as caixas.'],
  ],
}

/** O passo do Visionário: a previsão que acontece, o caso que testa e a condição certa. */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; caso: number; certa: number }>>> =
  {
    '30-1': { previsao: 1, caso: 0, certa: 1 },
    '30-2': { previsao: 1, caso: 0, certa: 2 },
    '31-1': { previsao: 0, caso: 1, certa: 1 },
    '31-2': { previsao: 0, caso: 1, certa: 1 },
    '32-1': { previsao: 0, caso: 0, certa: 2 },
    '32-2': { previsao: 0, caso: 1, certa: 1 },
    '33-1': { previsao: 0, caso: 1, certa: 1 },
    '33-2': { previsao: 1, caso: 1, certa: 0 },
    '34-1': { previsao: 1, caso: 1, certa: 2 },
    '34-2': { previsao: 1, caso: 1, certa: 2 },
    '35-1': { previsao: 1, caso: 1, certa: 2 },
    '35-2': { previsao: 0, caso: 1, certa: 0 },
  }

/** As respostas de cada momento (as lacunas e o resultado), dados do problema fora. */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '30-1': [33, 25, 72],
  '30-2': [119],
  '31-1': [24, 15],
  '31-2': [27, 19],
  '32-1': [25, 75],
  '32-2': [29],
  '33-1': [15],
  '33-2': [10],
  '34-1': [10],
  '34-2': [14],
  '35-1': [2, 9],
  '35-2': [8],
}

/** Os números de um texto (inteiros e decimais com vírgula; o ponto do milhar junta). */
const numerosDe = (texto: string) =>
  new Set(
    [...texto.replaceAll(/(\d)\.(\d{3})/g, '$1$2').matchAll(/\d+(?:,\d+)?/g)].map((m) => m[0]),
  )
const semResposta = (texto: string, proibidas: readonly number[], onde: string) => {
  const ditos = numerosDe(texto)
  for (const n of proibidas)
    expect(`${onde}: ${ditos.has(String(n)) ? `diz ${n}` : 'ok'}`).toBe(`${onde}: ok`)
}
/** As respostas das lacunas `desde` em diante (as de antes já estão na tela). */
const respostas = (chave: string, desde = 0) => (RESPOSTAS[chave] ?? []).slice(desde)

/** O caso: a config sem o que é só da faixa (como o `registros/repetidos.ts`). */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
  'semAntecipar',
])
const caso = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(item.config).filter(([k]) => !SO_DA_FAIXA.has(k))),
  )

describe('Visionário, módulo 7 (aulas 30 a 35): o caso próprio', () => {
  test('as seis aulas estão no catálogo do Visionário, com a mecânica e o caso do wv7-casos', () => {
    expect(Object.keys(CASOS_WV7).map(Number)).toEqual([...AULAS])
    for (const { aula, m, item } of todos()) {
      const meu = CASOS_WV7[aula]?.[m - 1]
      if (!meu) throw new Error(`Sem caso: ${aula}-${m}`)
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(item.prompt).toBe(meu.prompt as string)
      if (meu.hints) expect(item.hints).toEqual(meu.hints)
      // Nem o porquê do Inventor nem a revisão do Arquiteto: o Visionário testa a fronteira.
      expect(cfg(item).revisao).toBeUndefined()
      expect(cfg(item).porque).toBeUndefined()
    }
    // A 34 e a 35 escondem o que ainda falta (`semAntecipar`); as outras não precisam.
    for (const m of [1, 2] as const) expect(cfg(momento(35, m)).semAntecipar).toBe(true)
    expect(cfg(momento(34, 1)).semAntecipar).toBe(true)
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(`${chave}: ${faiscaGameSolutionIssue(config, solution)}`).toBe(`${chave}: null`)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      const learner = JSON.stringify(
        toLearnerActivityInteraction(
          ActivityInteractionDefinitionSchema.parse({
            version: ACTIVITY_INTERACTION_VERSION,
            kind: 'faisca_game',
            prompt: item.prompt,
            hints: item.hints,
            config: item.config,
            solution: item.solution,
          }),
        ),
      )
      expect(learner).not.toContain('"solution"')
      for (const privado of [
        'explanation',
        'falas',
        'falasCasos',
        'erros',
        'certo',
        'certa',
        'outro',
        'filas',
        'menor',
        'faixas',
        'abaixo',
        'acima',
        'realce',
      ])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).fronteira.afirmacao)
    }
  })

  test('a previsão e a fronteira têm a forma certa; a fala da condição certa é a festa', () => {
    for (const { chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const passo = PASSO[chave]
      if (!passo) throw new Error(chave)
      expect(s.previsao).toBe(passo.previsao)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.fronteira.casos).toHaveLength(3)
      expect(c.fronteira.condicoes).toHaveLength(3)
      expect(s.fronteira.caso).toBe(passo.caso)
      expect(s.fronteira.certa).toBe(passo.certa)
      expect(s.fronteira.falasCasos).toHaveLength(3)
      expect(s.fronteira.falasCasos[s.fronteira.caso]).toContain('A afirmação cai!')
      for (const [i, fala] of s.fronteira.falasCasos.entries())
        if (i !== s.fronteira.caso) expect(fala).not.toContain('A afirmação cai!')
      expect(s.fronteira.falas[s.fronteira.certa]).toBe(s.explanation)
      for (const [i, fala] of s.fronteira.falas.entries())
        if (i !== s.fronteira.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
    }
  })

  test('o caminho certo dá as falas da mecânica; a previsão, o caso e a condição certa passam com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item)
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const caminho = CAMINHO[chave] ?? []
      const falas = FALAS_DO_CAMINHO[chave] ?? []
      expect(falas).toHaveLength(caminho.length - 1)
      for (const [i, passo] of caminho.slice(0, -1).entries())
        expect(check(item, { ...passo, previsao: s.previsao })).toMatchObject({
          result: 'not_yet',
          feedback: falas[i],
        })
      const jogada = vence(chave)
      // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
      expect(check(item, jogada).marks).toEqual(['previsao'])
      const pronto = { ...jogada, previsao: s.previsao }
      expect(check(item, pronto)).toEqual({
        result: 'not_yet',
        feedback: cfg(item).fronteira.pedido ?? K_FRONTEIRA_PEDIDO,
        summary: expect.any(String),
        marks: ['fronteira', 'previsao-certa'],
      })
      const outra = s.previsao === 0 ? 1 : 0
      expect(check(item, { ...jogada, previsao: outra }).marks).toEqual([
        'fronteira',
        'previsao-diferente',
      ])
      // Os casos que não testam: a fala de cada um; o caso decide na hora.
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.caso)) {
        expect(decides(item, pronto, { ...pronto, fronteiraCaso: i })).toBe(true)
        expect(check(item, { ...pronto, fronteiraCaso: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.fronteira.falasCasos[i],
          marks: ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...pronto, fronteiraCaso: s.fronteira.caso }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: s.fronteira.falasCasos[s.fronteira.caso],
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.certa))
        expect(check(item, { ...achou, fronteiraCondicao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.fronteira.falas[i],
        })
      const certa = { ...achou, fronteiraCondicao: s.fronteira.certa }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // Antes do brinquedo certo, tocar na fronteira não adianta.
      expect(check(item, { previsao: s.previsao, fronteiraCaso: s.fronteira.caso }).result).toBe(
        'not_yet',
      )
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a fronteira', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: sol(item).previsao })
        expect(`${chave}: ${result.result} ${result.feedback}`).toBe(`${chave}: not_yet ${fala}`)
        expect(result.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('nenhuma dica, previsão, retorno ou fala fixa diz uma resposta que ainda falta', () => {
    for (const { item, chave } of todos()) {
      const todas = respostas(chave)
      for (const dica of item.hints) semResposta(dica, todas, `${chave} dica`)
      const { pergunta, opcoes } = cfg(item).previsao
      semResposta([pergunta, ...opcoes].join(' | '), todas, `${chave} previsão`)
      const s = sol(item)
      // Cada lacuna: o porquê de um número errado e o `outro` não dizem a resposta dela nem das seguintes.
      for (const [i, lacuna] of s.registro.entries()) {
        const proibidas = respostas(chave, i)
        for (const erro of lacuna.erros ?? [])
          semResposta(erro.fala, proibidas, `${chave} lacuna ${i} erro ${erro.valor}`)
        if (lacuna.outro) semResposta(lacuna.outro, proibidas, `${chave} lacuna ${i} outro`)
      }
      for (const f of s.faixas ?? []) semResposta(f.fala, todas, `${chave} faixa`)
      // Os cartões do intervalo não dizem os dois inteiros (10 e 11).
      for (const fala of [s.abaixo, s.acima].filter((f): f is string => Boolean(f)))
        semResposta(fala, [10, 11], `${chave} cartão`)
      // O caminho certo, passo a passo: a fala da mecânica não adianta a lacuna que falta.
      for (const passo of (CAMINHO[chave] ?? []).slice(0, -1)) {
        const avaliado = check(item, { ...passo, previsao: s.previsao })
        const preenchidas = ((passo.registro as readonly (number | null)[]) ?? []).filter(
          (v) => v !== null,
        ).length
        semResposta(avaliado.feedback, respostas(chave, preenchidas), `${chave} passo`)
      }
    }
    // Na 34, a fala que pede o intervalo não diz os dois inteiros do cartão certo.
    const cabe = check(momento(34, 1), { lado: 11, registro: [10], previsao: 1 })
    semResposta(cabe.feedback, [10, 11], '34-1 intervalo')
  })

  test.skipIf(!REVER_DO_VISIONARIO[30])(
    'o "No vídeo:" é o da fonte dos vídeos, sem algarismo nem resposta (depois do rever_no_core.py)',
    () => {
      for (const { aula, m, item, chave } of todos()) {
        expect(item.rever).toBe(REVER_DO_VISIONARIO[aula]?.[m - 1] as string)
        expect(item.rever.startsWith('No vídeo: ')).toBe(true)
        expect(`${chave}: ${/\d/.test(item.rever)}`).toBe(`${chave}: false`)
      }
    },
  )

  test('o caso é diferente do de todos os momentos das outras faixas e das outras aulas do Visionário', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR as never,
        construtor: AULAS_CONSTRUTOR as never,
        inventor: AULAS_INVENTOR as never,
        arquiteto: AULAS_ARQUITETO as never,
        realizador: AULAS_REALIZADOR as never,
        visionario: AULAS_VISIONARIO as never,
      }
    for (const { chave, item } of todos()) {
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(outras))
        for (const [aula, par] of Object.entries(catalogo))
          for (const [i, outro] of par.entries())
            if (
              !(faixa === 'visionario' && `${aula}-${i + 1}` === chave) &&
              outro.config.mechanic === item.config.mechanic &&
              caso(outro) === caso(item)
            )
              iguais.push(`${faixa}/${aula}/${i + 1}`)
      expect(`${chave}: ${iguais}`).toBe(`${chave}: `)
    }
    // Os números também não são os do protótipo (de onde o Realizador parte).
    for (const { aula, m, item } of todos()) {
      const base = AULAS_VISIONARIO_BASE[aula]?.[m - 1]
      if (!base) throw new Error(`Sem protótipo: ${aula}-${m}`)
      expect(caso(item)).not.toBe(caso(base))
      expect(sol(item).explanation).not.toBe(sol(base).explanation)
      expect(cfg(item).fronteira.afirmacao).not.toBe(cfg(base).fronteira.afirmacao)
    }
  })

  test('o `semAntecipar` da raiz: com o campo, a fala do intervalo aponta o que comparar; sem ele, como antes', () => {
    const item = momento(34, 1)
    const lido = { lado: 11, registro: [10], previsao: 1 }
    expect(check(item, lido).feedback).toBe(
      'Isso. Agora compare 120 com o quadrado que cabe e com o que passou: entre quais inteiros fica √120?',
    )
    const { semAntecipar: _s, ...semCampo } = item.config as unknown as Record<string, unknown>
    const antigo = { ...item, config: semCampo as unknown as AulaFaiscaMomento['config'] }
    expect(check(antigo, lido).feedback).toBe(
      'Isso: 10 × 10 = 100 cabe e 11 × 11 = 121 passa. Entre quais inteiros fica √120?',
    )
    expect(visEntreFala.cabe({ momento: 1, numero: 37 })).toBe(
      'Isso: 6 × 6 = 36 cabe e 7 × 7 = 49 passa. Entre quais inteiros fica √37?',
    )
    // O protótipo (e o Realizador, que parte dele) não liga o campo: a fala é a de antes.
    const base = AULAS_VISIONARIO_BASE[34]?.[0]
    if (!base) throw new Error('Sem o protótipo da 34')
    expect(cfg(base).semAntecipar).toBeUndefined()
    expect(check(base, { lado: 7, registro: [6], previsao: 1 }).feedback).toBe(
      'Isso: 6 × 6 = 36 cabe e 7 × 7 = 49 passa. Entre quais inteiros fica √37?',
    )
    expect(FaiscaGameConfigSchema.safeParse({ ...item.config, semAntecipar: false }).success).toBe(
      false,
    )
  })

  test('o `pedidoCurto` da raiz: a fala do começo em duas linhas é o prompt; sem o campo, como antes', () => {
    const item = momento(34, 1)
    const config = item.config as unknown as Parameters<typeof visEntreFala.comeco>[0]
    expect(config.pedidoCurto).toBe(true)
    expect(item.prompt).toBe(visEntreFala.comeco(config))
    expect(item.prompt).toBe(
      'Cresça o quadrado até passar de 120: toque em + borda ou arraste o canto.',
    )
    expect(item.prompt.length).toBeLessThanOrEqual(90)
    // Com o quadrado de volta ao lado 1, a fala do começo volta a ser a do prompt.
    expect(check(item, { lado: 1, previsao: 1 }).feedback).toBe(item.prompt)
    // Sem o campo (o protótipo e o Realizador), a fala de antes.
    const { pedidoCurto: _p, ...semCampo } = config
    expect(visEntreFala.comeco(semCampo)).toBe(
      '√120: cresça o quadrado até passar de 120 quadradinhos. Toque em + borda, ou arraste o canto.',
    )
    expect(cfg(AULAS_VISIONARIO_BASE[34]?.[0] as AulaFaiscaMomento)).not.toHaveProperty(
      'pedidoCurto',
    )
    // Só o momento 1 tem o pedido curto, e o campo só aceita `true`.
    const m2 = momento(34, 2)
    const comCurto = FaiscaGameConfigSchema.safeParse({ ...m2.config, pedidoCurto: true })
    expect(comCurto.success).toBe(false)
    expect(JSON.stringify(comCurto.error?.issues)).toContain('O pedido curto é do momento 1.')
    expect(FaiscaGameConfigSchema.safeParse({ ...item.config, pedidoCurto: false }).success).toBe(
      false,
    )
  })

  test('o protótipo (AULAS_VISIONARIO_BASE) continua o mesmo', () => {
    for (const aula of [30, 31, 32])
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR3_AULAS[aula] as never)
    expect(AULAS_VISIONARIO_BASE[35]).toBe(WR4_AULAS[35] as never)
    for (const aula of [33, 34]) expect(AULAS_VISIONARIO_BASE[aula]).toBe(W3_AULAS[aula] as never)
    for (const aula of AULAS) expect(AULAS_VISIONARIO[aula]).not.toBe(AULAS_VISIONARIO_BASE[aula])
    const base = (aula: number, m: 1 | 2) =>
      AULAS_VISIONARIO_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(30, 1)).toMatchObject({ a: 13, b: 11, ab: 3 })
    expect(base(30, 2)).toMatchObject({ a: 15, b: 12, ab: 5 })
    expect(base(31, 1)).toMatchObject({ inteiro: 11, reduzido: 6 })
    expect(base(31, 2)).toMatchObject({ inteiro: 13, reduzido: 8 })
    expect(base(32, 1)).toMatchObject({ saida: 17 })
    expect(base(32, 2)).toMatchObject({ saida: 33 })
    expect(base(33, 1)).toMatchObject({ pecas: 6, listar: 3 })
    expect(base(33, 2)).toMatchObject({ pecas: 5 })
    expect(base(34, 1)).toMatchObject({ numero: 37 })
    expect(base(34, 2)).toMatchObject({ numero: 90 })
    expect(base(35, 1)).toMatchObject({ pecas: 31, cabe: 5 })
    expect(base(35, 2)).toMatchObject({ pecas: 47, cabe: 6 })
    for (const aula of AULAS)
      for (const m of [1, 2] as const) expect(base(aula, m).semAntecipar).toBeUndefined()
  })
})
