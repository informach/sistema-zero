import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR, AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR4_AULAS } from '../src/activity-games/explorador/rr4-aulas'
import { CASOS_RV11 } from '../src/activity-games/explorador/rv11-casos'
import { visEntreFala, visSepFala } from '../src/activity-games/explorador/w3'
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
 * O módulo 11 do Realizador (aulas 62 a 68) com o caso próprio (`rv11-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa passa, os erros típicos dão a fala exata, a
 * previsão e a situação nova têm a forma certa e jogam até a festa, nada da solução vai para a
 * tela, nenhuma dica, retorno, previsão ou fala fixa diz uma resposta que ainda falta, nenhum caso
 * repete o de outra faixa, de um protótipo ou de outra aula do Realizador, a fila longa
 * (`filaLonga`) e o `semAntecipar` da raiz só mudam com o campo e o protótipo
 * (`AULAS_REALIZADOR_BASE`) continua o mesmo.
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
  fronteira?: unknown
  situacao: Readonly<{
    contexto: string
    pedido?: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  tabela?: readonly Lacuna[]
  faixas?: readonly { de: number; ate: number; fala: string }[]
  abaixo?: string
  acima?: string
  ladoErrado?: string
  negativa?: string
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const AULAS = [62, 63, 64, 65, 66, 67, 68] as const
const MECANICA: Readonly<Record<number, string>> = {
  62: 'aula_arq_raiz',
  63: 'aula_arq_sistema',
  64: 'aula_vis_funcional',
  65: 'aula_vis_reta3d',
  66: 'aula_inv_piramide',
  67: 'aula_vis_separadores',
  68: 'aula_vis_entre_quadrados',
}

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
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

const e = (x: number, y: number, valor: number | null = null) => ({ x, y, valor })
const LISTA_67 = [
  [1, 4],
  [4, 5],
  [0, 8],
]

/** O caminho de cada momento, do primeiro gesto à jogada que acerta o brinquedo (a última). */
const CAMINHO: Readonly<Record<string, readonly Patch[]>> = {
  '62-1': [
    { lado: 4 },
    { lado: 13 },
    { lado: 13, registro: [13] },
    { lado: 13, registro: [13], raiz: 'positiva' },
  ],
  '62-2': [{ lado: 5 }, { lado: 15 }, { lado: 15, registro: [15] }],
  '63-1': [{ tirou: true }, { tirou: true, registro: [29] }, { tirou: true, registro: [29, 16] }],
  '63-2': [{ tirou: true }, { tirou: true, registro: [19] }, { tirou: true, registro: [19, 12] }],
  '64-1': [
    { escolhas: [e(1, 1)] },
    { escolhas: [e(1, 1, 36)] },
    { escolhas: [e(1, 1, 36), e(2, 1)] },
    { escolhas: [e(1, 1, 36), e(2, 1, 54)] },
    { escolhas: [e(1, 1, 36), e(2, 1, 54), e(3, 2)] },
    { escolhas: [e(1, 1, 36), e(2, 1, 54), e(3, 2, 90)] },
  ],
  '64-2': [
    { escolhas: [e(1, 1)] },
    { escolhas: [e(1, 1, 32)] },
    { escolhas: [e(1, 1, 32), e(2, 1)] },
    { escolhas: [e(1, 1, 32), e(2, 1, 48)] },
  ],
  '65-1': [
    { registro: [6] },
    { registro: [6, 3] },
    { registro: [6, 3], t: 1 },
    { registro: [6, 3], t: 3 },
  ],
  '65-2': [{ registro: [2] }, { registro: [2], t: 1 }, { registro: [2], t: 2 }],
  '66-1': [
    { camadas: 1 },
    { camadas: 2 },
    { camadas: 2, registro: [144] },
    { camadas: 2, registro: [144], despejos: 3 },
    { camadas: 2, registro: [144, 48], despejos: 3 },
  ],
  '66-2': [
    { camadas: 1 },
    { camadas: 2 },
    { camadas: 2, despejos: 3 },
    { camadas: 2, despejos: 3, registro: [30] },
  ],
  '67-1': [
    { seps: [1, null] },
    { lista: LISTA_67.slice(0, 1) },
    { lista: LISTA_67.slice(0, 2) },
    { lista: LISTA_67 },
    { lista: LISTA_67, registro: [36] },
  ],
  '67-2': [
    { seps: [1, null] },
    { seps: [1, 3], montou: true },
    { seps: [1, 3], montou: true, registro: [45] },
  ],
  '68-1': [
    { lado: 4 },
    { lado: 14 },
    { lado: 13 },
    { lado: 13, registro: [12] },
    { lado: 13, registro: [12], intervalo: 'entre' },
  ],
  '68-2': [{ lado: 3 }, { lado: 9 }, { lado: 9, registro: [8] }],
}
const vence = (chave: string): Patch => CAMINHO[chave]?.at(-1) ?? {}

/** As falas exatas da mecânica no caminho (antes do acerto do brinquedo), uma por passo. */
const FALAS_DO_CAMINHO: Readonly<Record<string, readonly string[]>> = {
  '62-1': [
    'São 16; faltam 153.',
    'Pronto: 169 num quadrado. Quantos quadradinhos tem o lado? Conte e digite.',
    'Isso: 13 × 13 = 169. E −13 × −13 também dá 169. Qual é a raiz principal?',
  ],
  '62-2': ['25 quadradinhos. Ainda não é 225.', '225 num quadrado. Quanto mede o lado?'],
  '63-1': [
    'A parte igual saiu: sobrou 1 inteiro. Complete: 74 − 45 = ?',
    'Isso: o inteiro custa 29. Na 2ª: 29 + reduzido = 45. Reduzido = 45 − 29 = ?',
  ],
  '63-2': ['Sobrou 1 inteiro. Quanto custa o inteiro?', 'Isso: 19. E o reduzido? Olhe a 2ª barra.'],
  '64-1': [
    'Essa revela f(2). Some as saídas: quanto dá?',
    'f(2) = 36 entrou na tabela. Que escolha chega mais perto de f(5)?',
    'Essa revela f(3). Some as saídas: quanto dá?',
    'f(3) = 54 entrou na tabela. Que escolha chega mais perto de f(5)?',
    'Essa revela f(5). Some as saídas: quanto dá?',
  ],
  '64-2': [
    'Quanto vale f(2)?',
    'f(2) = 32 entrou na tabela. Que escolha chega mais perto de f(3)?',
    'Quanto vale f(3)?',
  ],
  '65-1': [
    '6t = 18. Quanto vale t?',
    't = 3. Confira no desenho: leve P até t = 3 com o +.',
    'x + y + z = 6: ainda falta para 18.',
  ],
  '65-2': [
    't = 2. Confira no desenho: leve P até t = 2 com o +.',
    'x + y + z = 6: ainda falta para 12.',
  ],
  '66-1': [
    'Monte o prisma de base 72 e altura 2, uma camada por vez.',
    'Duas camadas de 72. Complete o registro: 72 × 2 = ?',
    'Isso: 144 cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.',
    'Três pirâmides encheram o prisma! Complete: 144 ÷ 3 = ?',
  ],
  '66-2': [
    'Monte o prisma de base 45 e altura 2, uma camada por vez.',
    'Duas camadas de 45: o prisma está pronto. Agora o prisma é uma caixa vazia. Despeje a pirâmide cheia de areia.',
    'Três pirâmides encheram o prisma. Qual é o volume da pirâmide?',
  ],
  '67-1': [
    '7 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
    'Nova: 1, 2, 4. Cada fila é uma distribuição. Monte outra.',
    'Nova: 4, 0, 3. Cada fila é uma distribuição. Monte outra.',
    'Listar todas daria trabalho. Conte sem listar: 9 posições, escolha 2. 9 × 8 ÷ 2 = ?',
  ],
  '67-2': [
    'Agora 8 peças e 10 posições. Monte uma fila com os 2 separadores.',
    'Esta fila é a distribuição 1, 1, 6. Quantas filas diferentes existem?',
  ],
  '68-1': [
    'São 16; faltam 144 para 160.',
    'Passou: 196 é bem mais que 160. Tire uma borda.',
    '169 passou de 160. Sem a borda amarela sobra um quadrado de 144, que cabe. Qual é √144?',
    'Isso. Agora compare 160 com o quadrado que cabe e com o que passou: entre quais inteiros fica √160?',
  ],
  '68-2': [
    '9 quadradinhos. Ainda não passou de 70.',
    '81 passou de 70. √70 fica entre quais inteiros? Digite o menor.',
  ],
}

/** Erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '62-1': [
    [{ lado: 14 }, 'Passou: 196 é mais que 169. Tire uma borda.'],
    [
      { lado: 13, registro: [84] },
      '169 ÷ 2 = 84,5 é a metade, não o lado. Confira: lado × lado tem de dar 169.',
    ],
    [
      { lado: 13, registro: [85] },
      '169 ÷ 2 = 84,5 é a metade, não o lado. Confira: lado × lado tem de dar 169.',
    ],
    [
      { lado: 13, registro: [12] },
      'Com lado 12 seriam 12 × 12 = 144, não 169. Conte a fila de cima.',
    ],
    [{ lado: 13, registro: [40] }, 'O lado é quantos quadradinhos tem uma fila. Conte a de cima.'],
    [
      { lado: 13, registro: [13], raiz: 'negativa' },
      '−13 × −13 também dá 169, mas a raiz principal não é negativa. E um lado não mede −13.',
    ],
  ],
  '62-2': [
    [
      { lado: 15, registro: [25] },
      '225 termina em 25, mas 25 × 25 = 625. O lado é uma fila: conte a de cima.',
    ],
    [
      { lado: 15, registro: [45] },
      '225 ÷ 5 = 45: dividir não dá o lado. Confira: lado × lado tem de dar 225.',
    ],
    [
      { lado: 15, registro: [14] },
      'Com lado 14 seriam 14 × 14 = 196, não 225. Conte a fila de cima.',
    ],
    [{ lado: 15, registro: [50] }, 'O lado é quantos quadradinhos tem uma fila. Conte a de cima.'],
  ],
  '63-1': [
    [
      { tirou: true, registro: [24] },
      'Dividir 74 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [
      { tirou: true, registro: [37] },
      '74 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.',
    ],
    [{ tirou: true, registro: [45] }, '45 é a 2ª barra toda: inteiro mais reduzido.'],
    [{ tirou: true, registro: [74] }, '74 é a 1ª barra toda. Tire dela a 2ª.'],
    [{ tirou: true, registro: [30] }, 'Olhe o que sobrou na 1ª barra quando a 2ª saiu.'],
    [{ tirou: true, registro: [29, 74] }, 'Tire, não some: na 2ª barra, inteiro + reduzido = 45.'],
    [{ tirou: true, registro: [29, 29] }, '29 é o inteiro. O reduzido é o resto da 2ª barra.'],
    [{ tirou: true, registro: [29, 20] }, 'Na 2ª barra: inteiro + reduzido = 45. Tire o inteiro.'],
  ],
  '63-2': [
    [{ tirou: true, registro: [81] }, 'Tire, não some: a 1ª barra menos a 2ª.'],
    [
      { tirou: true, registro: [17] },
      'Dividir 50 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [
      { tirou: true, registro: [25] },
      '50 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.',
    ],
    [{ tirou: true, registro: [31] }, '31 é a 2ª barra toda: inteiro mais reduzido.'],
    [{ tirou: true, registro: [19, 50] }, 'Tire, não some: na 2ª barra, inteiro + reduzido = 31.'],
    [{ tirou: true, registro: [19, 19] }, '19 é o inteiro. O reduzido é o resto da 2ª barra.'],
    [{ tirou: true, registro: [19, 11] }, 'Na 2ª barra: inteiro + reduzido = 31. Tire o inteiro.'],
  ],
  '64-1': [
    [
      { escolhas: [e(1, 1, 20)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    ],
    [{ escolhas: [e(1, 1, 2)] }, '2 é a entrada x + y. O que se pede é a saída f(2).'],
    [{ escolhas: [e(1, 1, 35)] }, 'Confira a soma: 18 + 18.'],
    [
      { escolhas: [e(0, 1)] },
      'f(1) = f(0) + f(1), logo f(0) = 0. É verdade, mas não aproxima de f(5).',
    ],
  ],
  '64-2': [
    [
      { escolhas: [e(1, 1, 18)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    ],
    [{ escolhas: [e(1, 1, 30)] }, 'Some as saídas f(1) e f(1) da tabela.'],
    [{ escolhas: [e(1, 1, 32), e(2, 1, 35)] }, 'Some as saídas f(2) e f(1) da tabela.'],
  ],
  '65-1': [
    [{ registro: [3] }, 'Só 3t olha o z. Junte os três: t + 2t + 3t.'],
    [{ registro: [2] }, 'Só 2t olha o y. Junte os três: t + 2t + 3t.'],
    [{ registro: [5] }, 't + 2t + 3t: conte os t de novo, sem esquecer o primeiro.'],
    [{ registro: [4] }, 'Junte os termos: t, 2t e 3t são quantos t ao todo?'],
    [{ registro: [6, 18] }, '18 é o lado direito. A reta dá 6t = 18: t é bem menor.'],
    [{ registro: [6, 12] }, '18 − 6 tira. 6t quer dizer 6 vezes t.'],
    [
      { registro: [6, 6] },
      '6 é quantos t há na soma. Agora resolva 6t = 18: que número vezes 6 dá 18?',
    ],
    [{ registro: [6, 9] }, '2t = 18 olha só o y. A soma toda é 6t.'],
    [{ registro: [6, 4] }, 'Com t = 4: 4 + 8 + 12 = 24, não 18.'],
    [{ registro: [6, 3], t: 4 }, '24 passou de 18: P já atravessou o plano. Volte.'],
  ],
  '65-2': [
    [{ registro: [12] }, '12 é o lado direito. A reta dá t + 2t + 3t = 6t = 12: t é bem menor.'],
    [{ registro: [6] }, '6 sai de 12 − 6 ou de 2t = 12. A soma toda é 6t = 12: 6 vezes t.'],
    [{ registro: [4] }, '3t = 12 olha só o z. A soma toda é t + 2t + 3t.'],
    [{ registro: [3] }, 'Com t = 3: 3 + 6 + 9 = 18, não 12.'],
  ],
  '66-1': [
    [
      { camadas: 2, registro: [74] },
      '72 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 72.',
    ],
    [{ camadas: 2, registro: [72] }, '72 é uma camada só. O prisma tem 2 camadas.'],
    [{ camadas: 2, registro: [100] }, 'Conte: são 2 camadas iguais à base.'],
    [
      { camadas: 2, registro: [144, 72], despejos: 3 },
      '72 é a área da base, e também a metade do prisma. A pirâmide enche menos que a metade.',
    ],
    [
      { camadas: 2, registro: [144, 24], despejos: 3 },
      '24 é um terço da base: a altura ficou de fora.',
    ],
    [
      { camadas: 2, registro: [144, 96], despejos: 3 },
      '96 são duas pirâmides. Uma pirâmide enche uma parte só.',
    ],
    [
      { camadas: 2, registro: [144, 50], despejos: 3 },
      'Três pirâmides encheram o prisma: reparta o prisma em 3 partes iguais.',
    ],
  ],
  '66-2': [
    [
      { camadas: 2, despejos: 3, registro: [90] },
      '90 é o prisma inteiro. A pirâmide enche só uma parte dele.',
    ],
    [{ camadas: 2, despejos: 3, registro: [45] }, '45 é a área da base, uma camada só.'],
    [{ camadas: 2, despejos: 3, registro: [15] }, '15 é um terço da base: a altura ficou de fora.'],
    [{ camadas: 2, despejos: 3, registro: [60] }, '60 são duas pirâmides: dois terços do prisma.'],
    [
      { camadas: 2, despejos: 3, registro: [33] },
      'O prisma tem 2 camadas iguais à base. A pirâmide enche um terço dele.',
    ],
  ],
  '67-1': [
    [
      { lista: LISTA_67, registro: [72] },
      '9 × 8 = 72 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    ],
    [
      { lista: LISTA_67, registro: [15] },
      '15 seria sem caixa vazia. Aqui vale: a fila 7, 0, 0 também conta.',
    ],
    [
      { lista: LISTA_67, registro: [81] },
      '9 × 9 deixa os 2 separadores na mesma posição. Não pode.',
    ],
    [
      { lista: LISTA_67, registro: [28] },
      '28 = 8 × 7 ÷ 2 esquece uma posição: com 7 peças e 2 separadores, a fila tem 9.',
    ],
    [
      { lista: LISTA_67, registro: [21] },
      '21 = 7 × 6 ÷ 2 escolhe entre as 7 peças. Os separadores também ocupam lugar: a fila tem 9 posições.',
    ],
    [
      { lista: LISTA_67, registro: [20] },
      'Cada fila é uma escolha de 2 posições entre 9. Confira a conta da tela.',
    ],
  ],
  '67-2': [
    [
      { seps: [1, 3], montou: true, registro: [90] },
      '10 × 9 = 90 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [21] },
      'Caixa vazia vale: a fila 8, 0, 0 também conta. 21 é sem caixa vazia.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [36] },
      '36 era com 7 peças, em 9 posições. Agora são 10 posições.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [28] },
      '28 = 8 × 7 ÷ 2 escolhe entre as 8 peças. Os separadores também ocupam lugar: são 10 posições.',
    ],
    [
      { seps: [1, 3], montou: true, registro: [44] },
      'São 10 posições. Escolha 2 para os separadores e não conte a mesma fila duas vezes.',
    ],
  ],
  '68-1': [
    [
      { lado: 13, registro: [13] },
      '13 × 13 = 169 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
    ],
    [{ lado: 13, registro: [72] }, '144 ÷ 2 = 72 é a metade, não a raiz. 72 × 72 = 5.184.'],
    [{ lado: 13, registro: [80] }, '80 é a metade de 160, não a raiz. 80 × 80 = 6.400.'],
    [
      { lado: 13, registro: [11] },
      'Com lado 11 seriam 11 × 11 = 121, não 144. Conte a fila de cima.',
    ],
    [
      { lado: 13, registro: [40] },
      'A raiz do quadrado que cabe é o lado dele. Conte a fila de cima.',
    ],
    [
      { lado: 13, registro: [12], intervalo: 'abaixo' },
      'Compare: 160 já passa do quadrado que cabe. A raiz pode ficar antes do lado dele?',
    ],
    [
      { lado: 13, registro: [12], intervalo: 'acima' },
      'Compare: o quadrado amarelo já passa de 160. A raiz pode chegar ao lado dele?',
    ],
  ],
  '68-2': [
    [
      { lado: 9, registro: [9] },
      '9 × 9 = 81 já passa de 70. O menor inteiro é o lado de um quadrado que ainda cabe.',
    ],
    [{ lado: 9, registro: [35] }, '35 é a metade de 70, não a raiz. 35 × 35 = 1.225.'],
    [
      { lado: 9, registro: [64] },
      '64 é a área do quadrado que cabe, não o lado. Conte a fila de cima sem a borda.',
    ],
    [{ lado: 9, registro: [70] }, '70 é a quantidade de quadradinhos. A raiz é um lado.'],
    [
      { lado: 9, registro: [5] },
      '5 × 5 = 25 cabe em 70, mas um quadrado maior ainda cabe. Há um inteiro maior.',
    ],
    [
      { lado: 9, registro: [12] },
      '12 × 12 = 144 passa bem de 70. Olhe o quadrado que passou primeiro.',
    ],
    [{ lado: 9, registro: [0] }, 'Sem a borda amarela o quadrado cabe em 70. Conte o lado dele.'],
  ],
}

/** As respostas de cada momento (as lacunas e o resultado), dados do problema fora. */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '62-1': [13],
  '62-2': [15],
  '63-1': [29, 16],
  '63-2': [19, 12],
  '64-1': [36, 54, 72, 90],
  '64-2': [32, 48],
  '65-1': [6, 3],
  '65-2': [2],
  '66-1': [144, 48],
  '66-2': [30],
  '67-1': [36],
  '67-2': [45],
  '68-1': [12],
  '68-2': [8],
}

/**
 * Os números de um texto (inteiros e decimais com vírgula; o ponto do milhar junta). O número colado
 * numa letra é notação (o 3 de “3t”), não um valor dito.
 */
const numerosDe = (texto: string) =>
  new Set(
    [...texto.replaceAll(/(\d)\.(\d{3})/g, '$1$2').matchAll(/\d+(?:,\d+)?(?![a-z\d])/g)].map(
      (m) => m[0],
    ),
  )
const semResposta = (texto: string, proibidas: readonly number[], onde: string) => {
  const ditos = numerosDe(texto)
  for (const n of proibidas)
    expect(`${onde}: ${ditos.has(String(n)) ? `diz ${n}` : 'ok'}`).toBe(`${onde}: ok`)
}
/** As respostas das lacunas `desde` em diante (as de antes já estão na tela). */
const respostas = (chave: string, desde = 0) => (RESPOSTAS[chave] ?? []).slice(desde)
/** Os números que a jogada já digitou (no registro ou nas escolhas da tabela). */
const digitados = (passo: Patch) => {
  const registro = (passo.registro as readonly (number | null)[] | undefined) ?? []
  const escolhas =
    (passo.escolhas as readonly { valor: number | null }[] | undefined)?.map((x) => x.valor) ?? []
  return new Set([...registro, ...escolhas].filter((v): v is number => v !== null))
}

/** O caso: a config sem o que é só da faixa (como o `registros/repetidos.ts`). */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'situacao',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
  'semAntecipar',
  'filaLonga',
])
const caso = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(item.config).filter(([k]) => !SO_DA_FAIXA.has(k))),
  )

describe('Realizador, módulo 11 (aulas 62 a 68): o caso próprio', () => {
  test('as sete aulas estão no catálogo do Realizador, com a mecânica e o caso do rv11-casos', () => {
    expect(Object.keys(CASOS_RV11).map(Number)).toEqual([...AULAS])
    for (const { aula, m, item } of todos()) {
      const meu = CASOS_RV11[aula]?.[m - 1]
      if (!meu) throw new Error(`Sem caso: ${aula}-${m}`)
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(item.prompt).toBe(meu.prompt as string)
      if (meu.hints) expect(item.hints).toEqual(meu.hints)
      // O Realizador não tem o porquê, a revisão nem a fronteira: tem a situação nova.
      expect(cfg(item).revisao).toBeUndefined()
      expect(cfg(item).porque).toBeUndefined()
      expect(cfg(item).fronteira).toBeUndefined()
      expect(cfg(item).tema).toBe(aula <= 64 ? '#7a4b14' : '#455066')
    }
    expect(cfg(momento(68, 1)).semAntecipar).toBe(true)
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
        'falasMetodos',
        'erros',
        'certo',
        'certa',
        'outro',
        'filas',
        'menor',
        'lado',
        'faixas',
        'abaixo',
        'acima',
        'realce',
        'tabela',
        'ladoErrado',
        'negativa',
      ])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).situacao.contexto)
    }
  })

  test('a previsão e a situação nova têm a forma certa; a fala da razão certa é a festa', () => {
    for (const { aula, m, chave, item } of todos()) {
      const meu = CASOS_RV11[aula]?.[m - 1]
      if (!meu?.prever || !meu.situacao) throw new Error(`Sem passo do Realizador: ${chave}`)
      const c = cfg(item)
      const s = sol(item)
      expect(c.previsao).toEqual({ pergunta: meu.prever.pergunta, opcoes: meu.prever.opcoes })
      expect(s.previsao).toBe(meu.prever.certo)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.situacao.contexto).toBe(meu.situacao.contexto)
      expect(c.situacao.metodos).toHaveLength(3)
      expect(c.situacao.razoes).toHaveLength(3)
      expect(s.situacao.metodo).toBe(meu.situacao.metodoCerto)
      expect(s.situacao.certa).toBe(meu.situacao.certa)
      expect(s.situacao.falasMetodos[s.situacao.metodo]).toContain('mesma matemática da aula')
      for (const [i, fala] of s.situacao.falasMetodos.entries())
        if (i !== s.situacao.metodo) expect(fala).not.toContain('mesma matemática da aula')
      expect(s.situacao.falas[s.situacao.certa]).toBe(s.explanation)
      for (const [i, fala] of s.situacao.falas.entries())
        if (i !== s.situacao.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
    }
  })

  test('o caminho certo dá as falas da mecânica; a previsão, o caminho e a razão certa passam com a festa', () => {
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
        expect(`${chave} ${i}: ${check(item, { ...passo, previsao: s.previsao }).feedback}`).toBe(
          `${chave} ${i}: ${falas[i]}`,
        )
      const jogada = vence(chave)
      // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
      expect(check(item, jogada).marks).toEqual(['previsao'])
      const pronto = { ...jogada, previsao: s.previsao }
      expect(check(item, pronto)).toEqual({
        result: 'not_yet',
        feedback: cfg(item).situacao.pedido ?? K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = s.previsao === 0 ? 1 : 0
      expect(check(item, { ...jogada, previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
      // Os caminhos que não usam a mesma matemática: a fala de cada um; o caminho decide na hora.
      for (const i of [0, 1, 2].filter((k) => k !== s.situacao.metodo)) {
        expect(decides(item, pronto, { ...pronto, situacaoMetodo: i })).toBe(true)
        expect(check(item, { ...pronto, situacaoMetodo: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.situacao.falasMetodos[i],
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...pronto, situacaoMetodo: s.situacao.metodo }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: s.situacao.falasMetodos[s.situacao.metodo],
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.situacao.certa))
        expect(check(item, { ...achou, situacaoRazao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.situacao.falas[i],
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
      const certa = { ...achou, situacaoRazao: s.situacao.certa }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // Antes do brinquedo certo, tocar na situação não adianta.
      expect(check(item, { previsao: s.previsao, situacaoMetodo: s.situacao.metodo }).result).toBe(
        'not_yet',
      )
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a situação nova', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: sol(item).previsao })
        expect(`${chave}: ${result.result} ${result.feedback}`).toBe(`${chave}: not_yet ${fala}`)
        expect(result.marks ?? []).not.toContain('situacao')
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
      for (const [i, lacuna] of (s.registro ?? []).entries()) {
        const proibidas = respostas(chave, i)
        for (const erro of lacuna.erros ?? [])
          semResposta(erro.fala, proibidas, `${chave} lacuna ${i} erro ${erro.valor}`)
        if (lacuna.outro) semResposta(lacuna.outro, proibidas, `${chave} lacuna ${i} outro`)
      }
      for (const f of s.faixas ?? []) semResposta(f.fala, todas, `${chave} faixa`)
      if (s.ladoErrado) semResposta(s.ladoErrado, todas, `${chave} lado errado`)
      // Os cartões do intervalo não dizem os dois inteiros.
      for (const fala of [s.abaixo, s.acima].filter((f): f is string => Boolean(f)))
        semResposta(fala, [12, 13], `${chave} cartão`)
      // O caminho certo, passo a passo: a fala da mecânica não adianta o que ainda não foi digitado.
      for (const passo of (CAMINHO[chave] ?? []).slice(0, -1)) {
        const avaliado = check(item, { ...passo, previsao: s.previsao })
        const ja = digitados(passo)
        semResposta(
          avaliado.feedback,
          todas.filter((n) => !ja.has(n)),
          `${chave} passo`,
        )
      }
    }
    // Na 68, a fala que pede o intervalo não diz os dois inteiros do cartão certo.
    const cabe = check(momento(68, 1), { lado: 13, registro: [12], previsao: 1 })
    semResposta(cabe.feedback, [12, 13], '68-1 intervalo')
  })

  test.skipIf(!REVER_DO_REALIZADOR[62])(
    'o "No vídeo:" é o da fonte dos vídeos, sem algarismo nem resposta (depois do rever_no_core.py)',
    () => {
      for (const { aula, m, item, chave } of todos()) {
        expect(item.rever).toBe(REVER_DO_REALIZADOR[aula]?.[m - 1] as string)
        expect(item.rever.startsWith('No vídeo: ')).toBe(true)
        expect(`${chave}: ${/\d/.test(item.rever)}`).toBe(`${chave}: false`)
      }
    },
  )

  test('o caso é diferente do de todos os momentos das outras faixas, dos protótipos e das outras aulas do Realizador', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR as never,
        construtor: AULAS_CONSTRUTOR as never,
        inventor: AULAS_INVENTOR as never,
        arquiteto: AULAS_ARQUITETO as never,
        'arquiteto-prototipo': AULAS_ARQUITETO_BASE as never,
        visionario: AULAS_VISIONARIO as never,
        'visionario-prototipo': AULAS_VISIONARIO_BASE as never,
        realizador: AULAS_REALIZADOR as never,
        'realizador-prototipo': AULAS_REALIZADOR_BASE as never,
      }
    for (const { chave, item } of todos()) {
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(outras))
        for (const [aula, par] of Object.entries(catalogo))
          for (const [i, outro] of par.entries())
            if (
              !(faixa === 'realizador' && `${aula}-${i + 1}` === chave) &&
              outro.config.mechanic === item.config.mechanic &&
              caso(outro) === caso(item)
            )
              iguais.push(`${faixa}/${aula}/${i + 1}`)
      expect(`${chave}: ${iguais}`).toBe(`${chave}: `)
    }
    for (const { aula, m, item } of todos()) {
      const base = AULAS_REALIZADOR_BASE[aula]?.[m - 1]
      if (!base) throw new Error(`Sem protótipo: ${aula}-${m}`)
      expect(sol(item).explanation).not.toBe(sol(base).explanation)
      expect(cfg(item).situacao.contexto).not.toBe(cfg(base).situacao.contexto)
      expect(cfg(item).previsao.pergunta).not.toBe(cfg(base).previsao.pergunta)
    }
  })

  test('a fila longa (`filaLonga`): 7 e 8 peças só com o campo; sem ele, até 6 como antes', () => {
    const item = momento(67, 1)
    const { filaLonga: _f, ...semCampo } = item.config as unknown as Record<string, unknown>
    expect(FaiscaGameConfigSchema.safeParse(semCampo).success).toBe(false)
    expect(FaiscaGameConfigSchema.safeParse({ ...item.config, pecas: 9 }).success).toBe(false)
    expect(FaiscaGameConfigSchema.safeParse({ ...item.config, filaLonga: false }).success).toBe(
      false,
    )
    expect(FaiscaGameConfigSchema.safeParse({ ...semCampo, pecas: 6 }).success).toBe(true)
    // O Visionário e o protótipo continuam com a fila de até 8 posições.
    const vis = AULAS_VISIONARIO[33]?.[0]
    if (!vis) throw new Error('Sem o Visionário 33')
    expect(FaiscaGameConfigSchema.safeParse(vis.config).success).toBe(true)
    expect(FaiscaGameConfigSchema.safeParse({ ...vis.config, pecas: 7 }).success).toBe(false)
    expect(
      FaiscaGameConfigSchema.safeParse({ ...vis.config, pecas: 7, filaLonga: true }).success,
    ).toBe(true)
    // A fala da conta segue a fila: 9 e 10 posições.
    expect(visSepFala.contar({ momento: 1, pecas: 7 })).toBe(
      'Listar todas daria trabalho. Conte sem listar: 9 posições, escolha 2. 9 × 8 ÷ 2 = ?',
    )
    // A posição 10 (índice 9) é da fila longa; a de 8 peças vai até ela.
    const m2 = momento(67, 2)
    expect(check(m2, { seps: [0, 9], montou: true, previsao: 1 }).feedback).toBe(
      'Esta fila é a distribuição 0, 8, 0. Quantas filas diferentes existem?',
    )
  })

  test('o `semAntecipar` da raiz: com o campo, a fala do intervalo aponta o que comparar; sem ele, como antes', () => {
    const item = momento(68, 1)
    const lido = { lado: 13, registro: [12], previsao: 1 }
    expect(check(item, lido).feedback).toBe(
      'Isso. Agora compare 160 com o quadrado que cabe e com o que passou: entre quais inteiros fica √160?',
    )
    const { semAntecipar: _s, ...semCampo } = item.config as unknown as Record<string, unknown>
    const antigo = { ...item, config: semCampo as unknown as AulaFaiscaMomento['config'] }
    expect(check(antigo, lido).feedback).toBe(
      'Isso: 12 × 12 = 144 cabe e 13 × 13 = 169 passa. Entre quais inteiros fica √160?',
    )
    expect(visEntreFala.cabe({ momento: 1, numero: 37 })).toBe(
      'Isso: 6 × 6 = 36 cabe e 7 × 7 = 49 passa. Entre quais inteiros fica √37?',
    )
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    for (const aula of AULAS) {
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR4_AULAS[aula] as never)
      expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    }
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(62, 1)).toMatchObject({ area: 144 })
    expect(base(62, 2)).toMatchObject({ area: 196 })
    expect(base(63, 1)).toMatchObject({ inteiro: 11, reduzido: 6 })
    expect(base(63, 2)).toMatchObject({ inteiro: 13, reduzido: 8 })
    expect(base(64, 1)).toMatchObject({ f1: 6, alvo: 5 })
    expect(base(64, 2)).toMatchObject({ f1: 7, alvo: 4 })
    expect(base(65, 1)).toMatchObject({ total: 36 })
    expect(base(65, 2)).toMatchObject({ total: 24 })
    expect(base(66, 1)).toMatchObject({ largura: 10, profundidade: 9, altura: 2 })
    expect(base(66, 2)).toMatchObject({ largura: 8, profundidade: 6, altura: 2 })
    expect(base(67, 1)).toMatchObject({ pecas: 6, listar: 3 })
    expect(base(67, 2)).toMatchObject({ pecas: 5 })
    expect(base(68, 1)).toMatchObject({ numero: 37 })
    expect(base(68, 2)).toMatchObject({ numero: 90 })
    for (const aula of AULAS)
      for (const m of [1, 2] as const) {
        expect(base(aula, m).semAntecipar).toBeUndefined()
        expect(base(aula, m).filaLonga).toBeUndefined()
      }
  })
})
