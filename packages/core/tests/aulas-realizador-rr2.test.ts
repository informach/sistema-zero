import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { comoAntesDoInventor } from '../src/activity-games/explorador/antes-do-inventor'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import {
  areaBorda,
  areaContorno,
  areaFalaAntes,
  areaFalaTirou,
} from '../src/activity-games/explorador/k2'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_ANTES_DO_INVENTOR_FLAT2D } from '../src/activity-games/explorador/rever-antes-do-inventor'
import { temaRealizador } from '../src/activity-games/explorador/rr-comum'
import { RR2_AULAS } from '../src/activity-games/explorador/rr2-aulas'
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

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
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
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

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

/** Cada aula do grupo: o catálogo e a aula de onde vem o brinquedo, e a mecânica. */
const AULAS: Readonly<
  Record<
    number,
    Readonly<{
      catalogo: Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>
      base: number
      mecanica: string
    }>
  >
> = {
  11: { catalogo: AULAS_INVENTOR_BASE, base: 12, mecanica: 'aula_con_area' },
  17: { catalogo: AULAS_INVENTOR_BASE, base: 12, mecanica: 'aula_con_area' },
  20: { catalogo: AULAS_ARQUITETO_BASE, base: 11, mecanica: 'aula_con_porcento' },
  22: { catalogo: AULAS_ARQUITETO_BASE, base: 7, mecanica: 'aula_inv_restos' },
  23: { catalogo: AULAS_ARQUITETO_BASE, base: 8, mecanica: 'aula_inv_paridade' },
  25: { catalogo: AULAS_ARQUITETO_BASE, base: 9, mecanica: 'aula_inv_barras' },
  27: { catalogo: AULAS_ARQUITETO_BASE, base: 14, mecanica: 'aula_inv_malha' },
  28: { catalogo: AULAS_VISIONARIO_BASE, base: 14, mecanica: 'aula_con_diagonais' },
  29: { catalogo: AULAS_VISIONARIO_BASE, base: 18, mecanica: 'aula_inv_piramide' },
  31: { catalogo: AULAS_ARQUITETO_BASE, base: 20, mecanica: 'aula_inv_urna' },
  32: { catalogo: AULAS_VISIONARIO_BASE, base: 22, mecanica: 'aula_inv_invariante' },
  33: { catalogo: AULAS_VISIONARIO_BASE, base: 6, mecanica: 'aula_arq_candidatos' },
  34: { catalogo: AULAS_ARQUITETO_BASE, base: 11, mecanica: 'aula_con_porcento' },
  35: { catalogo: AULAS_VISIONARIO_BASE, base: 7, mecanica: 'aula_arq_regras' },
}
/** O tema de cada aula, como no protótipo (`tema(n)`: um por módulo de 4 aulas). */
const TEMA: Readonly<Record<number, string>> = {
  11: '#0b7a3e',
  17: '#b5470a',
  20: '#b5470a',
  22: '#0b6e8a',
  23: '#0b6e8a',
  25: '#a51957',
  27: '#a51957',
  28: '#a51957',
  29: '#8a5a00',
  31: '#8a5a00',
  32: '#8a5a00',
  33: '#3f3fb5',
  34: '#3f3fb5',
  35: '#3f3fb5',
}
/**
 * O que o protótipo do Realizador mudou na base (`muda`), por momento: as chaves da config e da
 * solução trocadas, e se o prompt, a dica, o "No vídeo:" e a festa mudaram. O resto é da base.
 */
const MUDOU: Readonly<
  Record<
    string,
    Readonly<{ config?: readonly string[]; solution?: readonly string[]; textos?: true }>
  >
> = {
  '17-1': {
    config: ['colunas', 'linhas', 'pedaco', 'mede', 'plano'],
    solution: ['lacunas', 'proximos', 'diminui'],
    textos: true,
  },
  '25-2': { textos: true },
  '27-1': { config: ['unidade'], solution: ['registro', 'realce'], textos: true },
  '27-2': { textos: true },
  '34-1': { config: ['base'], solution: ['registro', 'falas'], textos: true },
}

// As jogadas do brinquedo que chegam ao fim (as da base; R17 M1, R27 M1 e R34 M1 com os números novos).
const sobra = { grupos: 5, viuSobra: true }
const trio = { trio: 1, grupos: [[0], [1], [2]], paridade: ['impar', 'impar'] }
const tres = [
  { r: 0, c: 0, d: 'h' },
  { r: 0, c: 2, d: 'v' },
  { r: 2, c: 0, d: 'h' },
]
const porcento1 = { novas: 2, nova: true, tirado: 2 }
const porcento2 = { novas: 2, nova: true, tirado: 0 }

const VENCE: Readonly<Record<string, Patch>> = {
  '11-1': { tirou: true, registro: [35, 29] },
  '11-2': { tirou: true, registro: [36] },
  '17-1': { tirou: true, registro: [20, 20] },
  '17-2': { tirou: true, registro: [36] },
  '20-1': { ...porcento1, registro: [40, 240, 60, 180] },
  '20-2': { ...porcento2, registro: [360] },
  '22-1': { ...sobra, registro: [5, 1] },
  '22-2': { testes: [0, 1], registro: [2, 2, 2] },
  '23-1': { ...trio, registro: [15] },
  '23-2': { dominos: tres, contou: true, registro: [1] },
  '25-1': { pedaco: 'volta', registro: [4, 2, 5] },
  '25-2': { pedaco: 'fora', registro: [4] },
  '27-1': { caminho: 'xxxyyyy', registro: [900, 30] },
  '27-2': { caminho: 'xxxyyyy', registro: [40] },
  '28-1': { diagonais: [2, 3], registro: [3, 540] },
  '28-2': { diagonais: [4, 2, 3], registro: [720] },
  '29-1': { camadas: 2, despejos: 3, registro: [60, 20] },
  '29-2': { camadas: 2, despejos: 3, registro: [32] },
  '31-1': {
    tirada: 1,
    fracoes: [
      [2, 7],
      [1, 6],
      [2, 42],
    ],
  },
  '31-2': {
    tirada: 0,
    fracoes: [
      [null, null],
      [3, 7],
      [12, 56],
    ],
  },
  '32-1': { jogadas: [1, 1, -1, 1], registro: [1, 1] },
  '32-2': { jogadas: [1, 1, 1], registro: [12, 13] },
  '33-1': { testados: [0, 2, 1], registro: [7, 3, 10] },
  '33-2': { testados: [1, 4, 0], registro: [4] },
  '34-1': { ...porcento1, registro: [60, 360, 90, 270] },
  '34-2': { ...porcento2, registro: [360] },
  '35-1': { x: 6, empate: true, registro: [7, 5] },
  '35-2': { x: 4, empate: true, registro: [4] },
}

/** Erros do brinquedo (os da base; os do R17 M1, R27 M1 e R34 M1 do protótipo): a jogada e o porquê. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '11-1': [
    [{ registro: [12] }, '5 mais 7 não conta os quadradinhos. São 5 linhas de 7.'],
    [{ tirou: true, registro: [35, 24] }, '24 é o contorno. A área conta os quadradinhos.'],
    [{ tirou: true, registro: [35, 35] }, '35 era antes de tirar.'],
    [{ tirou: true, registro: [35, 41] }, 'Tirar diminui. O pedaço saiu do retângulo.'],
  ],
  '11-2': [
    [{ tirou: true, registro: [42] }, '42 era antes de tirar.'],
    [{ tirou: true, registro: [26] }, '26 é o contorno. A área conta os quadradinhos.'],
  ],
  '17-1': [
    [{ registro: [24] }, '24 conta os quadradinhos de dentro: é a área. O contorno mede a borda.'],
    [{ registro: [10] }, '6 + 4 é só meia volta. A borda tem 4 lados: some os 4.'],
    [{ registro: [22] }, 'Siga a borda vermelha: um lado de 6, um de 4, outro de 6 e outro de 4.'],
    [
      { tirou: true, registro: [20, 14] },
      '20 − 6 tira quadradinhos, que são área. Siga a borda nova, lado a lado.',
    ],
    [
      { tirou: true, registro: [20, 18] },
      '18 é a área que sobra: 24 − 6 quadradinhos. A pergunta é a borda.',
    ],
    [
      { tirou: true, registro: [20, 15] },
      'Saíram 3 + 2 de borda, mas o recorte criou 3 + 2 novos. Siga a borda nova.',
    ],
    [
      { tirou: true, registro: [20, 10] },
      'Saíram 3 + 2 de borda, mas o recorte criou 3 + 2 novos. Siga a borda nova.',
    ],
    [{ tirou: true, registro: [20, 26] }, 'Siga a borda nova com o dedo e some cada trecho.'],
  ],
  '17-2': [
    [{ tirou: true, registro: [42] }, '42 era antes de tirar.'],
    [{ tirou: true, registro: [26] }, '26 é o contorno. A área conta os quadradinhos.'],
  ],
  '20-1': [
    [
      { novas: 2, registro: [20, null, null, null] },
      '20 é 10%, uma coluna só. 20% são duas colunas.',
    ],
    [{ ...porcento1, registro: [40, 240, 50, null] }, 'Os 25% são do novo valor, 240.'],
  ],
  '20-2': [
    [{ ...porcento2, registro: [380] }, 'Os 25% são do novo valor, 480, não de 400.'],
    [{ ...porcento2, registro: [400] }, 'Aumentar 20% e tirar 25% não se anulam.'],
  ],
  '22-1': [
    [{ ...sobra, registro: [4] }, 'Com 4 sobrando, ainda cabe um grupo de 3.'],
    [{ ...sobra, registro: [5, 2] }, 'Conte as peças que ficaram fora das bandejas.'],
  ],
  '22-2': [[{ testes: [0, 1], registro: [2, 2, 5] }, 'O resto por 5 vai de 0 a 4.']],
  '23-1': [
    [{ grupos: [[0, 1, 2]], registro: [8] }, '8 é a soma de só dois cartões. Falta o terceiro.'],
    [{ grupos: [[0, 1, 2]], registro: [14] }, 'Conte de novo: 3 + 5 dá 8, mais 7.'],
  ],
  '23-2': [
    [{ dominos: tres, contou: true, registro: [2] }, 'Se sobram 2, ainda cabe mais um dominó.'],
  ],
  '25-1': [
    [{ pedaco: 'fora', registro: [10] }, 'Tire o pedaço: 7 menos 3, não mais.'],
    [{ pedaco: 'fora', registro: [4, 4] }, '4 são as duas barras iguais juntas.'],
  ],
  '25-2': [
    [{ pedaco: 'fora', registro: [8] }, '8 é a soma dos dois.'],
    [{ pedaco: 'fora', registro: [0] }, '0 é a diferença.'],
  ],
  '27-1': [
    [
      { caminho: 'xxxyyyy', registro: [42] },
      '18 + 24 soma os lados. Aqui some os quadrados: 324 + 576.',
    ],
    [{ caminho: 'xxxyyyy', registro: [324] }, 'Esse é um quadrado só. Some os dois.'],
    [{ caminho: 'xxxyyyy', registro: [500] }, 'Some os números dos dois quadrados: 324 e 576.'],
    [{ caminho: 'xxxyyyy', registro: [900, 42] }, 'Pela malha são 42. AB é a reta, mais curta.'],
    [{ caminho: 'xxxyyyy', registro: [900, 900] }, '900 é AB vezes AB.'],
    [{ caminho: 'xxxyyyy', registro: [900, 20] }, '20 × 20 = 400. Ainda falta para 900.'],
    [{ caminho: 'xxxxyyy' }, 'O par é (x, y): primeiro 18 para a direita, depois 24 para cima.'],
  ],
  '27-2': [
    [{ caminho: 'xxxyyyy', registro: [56] }, 'Pela malha são 56. AB é a reta.'],
    [{ caminho: 'xxxyyyy', registro: [1600] }, '1600 é AB vezes AB.'],
  ],
  '28-1': [
    [
      { diagonais: [2, 3], registro: [3, 900] },
      '5 × 180 conta um triângulo por lado; de um canto saem 3.',
    ],
  ],
  '28-2': [
    [
      { diagonais: [4, 2, 3], registro: [1080] },
      '6 × 180 conta um por lado. De um canto saem 4 triângulos.',
    ],
  ],
  '29-1': [
    [{ camadas: 2, registro: [32] }, '30 + 2 soma. São 2 camadas de 30: 30 × 2.'],
    [{ camadas: 2, despejos: 3, registro: [60, 30] }, '30 é a área da base.'],
  ],
  '29-2': [
    [{ camadas: 2, despejos: 3, registro: [96] }, '96 é o prisma inteiro.'],
    [{ camadas: 2, despejos: 3, registro: [16] }, 'Um terço de 96, e não de 48.'],
  ],
  '31-1': [
    [
      {
        fracoes: [
          [2, 5],
          [null, null],
          [null, null],
        ],
      },
      'O total são 7 peças, A e B juntas.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [2, 7],
          [2, 7],
          [null, null],
        ],
      },
      'A A que saiu não voltou: sobram 6 peças.',
    ],
  ],
  '31-2': [
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [3, 7],
          [1, 4],
        ],
      },
      'Na 2ª retirada não é mais metade: são 3 A em 7.',
    ],
  ],
  '32-1': [
    [{ jogadas: [1, 1, -1, 1], registro: [2, null] }, '2 são os pares. A sobra é a peça sem par.'],
  ],
  '32-2': [
    [{ jogadas: [1, 1, 1], registro: [27, null] }, 'Aqui é somar, não multiplicar: 3 mais 9.'],
  ],
  '33-1': [
    [{ testados: [1], registro: [3] }, '3 é a diferença. Aqui é a soma: o maior mais o menor.'],
    [
      { testados: [1], registro: [7, 3, 4] },
      '7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.',
    ],
    [{ testados: [1], registro: [7, 3, 21] }, 'Junte as condições somando, não multiplicando.'],
  ],
  '33-2': [
    [{ testados: [0], registro: [8] }, '8 é a soma dos dois. O maior é um número só.'],
    [{ testados: [0], registro: [0] }, '0 é a diferença. O maior é um dos números do par.'],
  ],
  '34-1': [
    [
      { novas: 2, registro: [30, null, null, null] },
      '30 é 10%, uma coluna só. 20% são duas colunas.',
    ],
    [
      { novas: 2, registro: [20, null, null, null] },
      '20 é a taxa, não o valor. Cada coluna vale 10% de 300.',
    ],
    [{ novas: 2, registro: [60, 340, null, null] }, 'Confira: 300 mais os 60 do aumento.'],
    [
      { ...porcento1, registro: [60, 360, 75, null] },
      '75 é 25% de 300. Os 25% são do novo valor, 360.',
    ],
    [
      { ...porcento1, registro: [60, 360, 90, 285] },
      '285 tira 25% de 300. A base agora é 360: tire os 90.',
    ],
  ],
  '34-2': [
    [{ ...porcento2, registro: [380] }, 'Os 25% são do novo valor, 480, não de 400.'],
    [{ ...porcento2, registro: [400] }, 'Aumentar 20% e tirar 25% não se anulam.'],
  ],
  '35-1': [
    [
      { x: 5, empate: true, registro: [12] },
      '12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.',
    ],
    [{ x: 5, empate: true, registro: [7, 12] }, '12 é a saída. A pergunta pede a entrada x.'],
  ],
  '35-2': [
    [
      { x: 4, empate: true, registro: [12] },
      '12 é a saída das duas regras. A pergunta pede a entrada x.',
    ],
    [
      { x: 4, empate: true, registro: [8] },
      '8 é a saída de g em x = 0. Leia o x da coluna do empate.',
    ],
  ],
}

/**
 * Cada momento como no protótipo (`gen-aulas-rea/rNN.py`): a 1ª fala (`rodada`), a dica, o "No
 * vídeo:", o plano e a festa (`MSG`, `PLANO`, ou a fala da festa do brinquedo); a previsão
 * (`PREVER`) e a situação nova (`SITUACAO`): o contexto, os caminhos e a fala de cada um, o caminho
 * certo, a pergunta, as razões, a certa e o porquê de cada errada.
 */
type Proto = Readonly<{
  prompt: string
  dica: string
  rever: string
  plano: readonly string[]
  festa: string
  prever: string
  opcoes: readonly string[]
  previsao: number
  contexto: string
  metodos: readonly string[]
  falasMetodos: readonly string[]
  metodo: number
  pergunta: string
  razoes: readonly string[]
  certa: number
  porques: Readonly<Record<number, string>>
}>
const PROTO: Readonly<Record<string, Proto>> = {
  '11-1': {
    prompt: 'Quantos quadradinhos tem o retângulo todo, de 5 por 7? Complete o registro.',
    dica: 'Conte uma linha: 7. Quantas linhas de 7 há?',
    rever: 'No vídeo: de um retângulo 5 por 7, tira-se um 3 por 2. Área total, menos o pedaço.',
    plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
    festa: 'Isso! A área toda é 35. Tirando 6, sobram 29 quadradinhos.',
    prever: 'O pedaço de 3 por 2 cobre quantos quadradinhos?',
    opcoes: ['5', '6', '9'],
    previsao: 1,
    contexto:
      'Uma sala de 5 m por 7 m vai receber piso, menos um canto de 3 m por 2 m onde fica um armário fixo. Quantos m² de piso?',
    metodos: [
      'Área toda menos a área do canto',
      'Tirar 3 + 2 = 5 da área toda',
      'Comprar umas caixas a mais e ver no que dá',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 5 × 7 = 35 m², menos 3 × 2 = 6 m². São 29 m² de piso.',
      '3 + 2 = 5 soma lados, não superfície: o canto cobre 3 × 2 = 6 quadrados de 1 m².',
      'Faz sentido na vida, mas não responde: a pergunta é quantos m² o piso precisa cobrir.',
    ],
    metodo: 0,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Porque piso sempre se compra com 10% de sobra.',
      'Porque o armário fica num canto.',
      'Recortar uma parte não muda a área dela: o todo é a soma das partes.',
    ],
    certa: 2,
    porques: {
      '0': 'A sobra é decisão de compra, depois da conta: a área a cobrir continua 29 m².',
      '1': 'O lugar não muda a conta: no meio da sala, o armário tiraria os mesmos 6 m².',
    },
  },
  '11-2': {
    prompt: 'Agora 7 por 6, tirando um pedaço de 3 por 2. Tire o pedaço e diga quanto sobra.',
    dica: 'Primeiro a área toda, depois tire o pedaço.',
    rever: 'No vídeo: área total, menos a área do pedaço que saiu.',
    plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
    festa: 'Isso! 42 menos 6: sobram 36 quadradinhos.',
    prever: 'Com uma linha de 7 a mais, o que sobra aumenta quanto?',
    opcoes: ['7', '6', '1'],
    previsao: 0,
    contexto:
      'Um banner junta 2 lonas lado a lado, sem sobrepor: uma de 4 m por 3 m e outra de 2 m por 3 m. Quantos m² de lona há?',
    metodos: [
      'Pedir à gráfica que meça',
      'Somar as áreas das duas lonas',
      'Somar os lados: 4 + 3 + 2 + 3',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a área sai das medidas que você já tem.',
      'É a mesma matemática da aula: 4 × 3 = 12 e 2 × 3 = 6. Juntas, 18 m².',
      '4 + 3 + 2 + 3 = 12 soma medidas de lado. Só a lona grande já cobre 12 m².',
    ],
    metodo: 1,
    pergunta: 'O que garante que são 18 m²?',
    razoes: [
      'As lonas não se sobrepõem: a área do todo é a soma das áreas das partes.',
      'Porque juntar duas peças sempre dobra a área.',
      'Porque o contorno do banner também dá 18.',
    ],
    certa: 0,
    porques: {
      '1': 'Não dobra: as lonas têm 12 e 6 m². O total é 12 + 6 = 18, não 24.',
      '2': 'É coincidência: 6 + 3 + 6 + 3 = 18 mede a borda. Com lonas de 4 por 4 e 2 por 4, não bate.',
    },
  },
  '17-1': {
    prompt: 'Um retângulo de 6 cm por 4 cm. Quanto mede o contorno? Complete o registro.',
    dica: 'Siga a borda com o dedo e some cada lado, em cm.',
    rever: 'No vídeo: 6 mais 4 mais 6 mais 4 é igual a 20 cm. Acompanhe só o contorno externo.',
    plano: ['Medir a borda', 'Tirar o canto', 'Medir de novo'],
    festa: 'Isso! Sem o canto, o contorno continua 20 cm: a borda só dobrou para dentro.',
    prever: 'Tirar um canto de 3 por 2 diminui a área. E o contorno?',
    opcoes: ['Diminui também', 'Pode ficar igual'],
    previsao: 1,
    contexto:
      'Uma sala retangular de 5 m por 3 m vai ganhar rodapé em toda a volta. Quantos metros de rodapé são precisos?',
    metodos: [
      'Multiplicar 5 × 3 = 15',
      'Somar os 4 lados: 5 + 3 + 5 + 3',
      'Levar o rodapé e cortar na hora',
    ],
    falasMetodos: [
      '5 × 3 = 15 é a área do piso, em m². O rodapé corre pela borda, em metros.',
      'É a mesma matemática da aula: o rodapé segue o contorno. 5 + 3 + 5 + 3 = 16 m.',
      'Faz sentido na vida, mas não responde: antes de comprar, é preciso saber quantos metros.',
    ],
    metodo: 1,
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'O rodapé cobre só a borda: é um comprimento, não a superfície do piso.',
      'Porque a sala é pequena.',
      'Porque somar e multiplicar dão quase o mesmo.',
    ],
    certa: 0,
    porques: {
      '1': 'O tamanho não muda a pergunta: numa sala de 10 m por 6 m, o rodapé também soma os lados.',
      '2': 'Aqui deu 16 e 15 por acaso. Numa sala de 10 m por 6 m: 32 m de rodapé e 60 m² de piso.',
    },
  },
  '17-2': {
    prompt: 'Agora 7 por 6, tirando um pedaço de 3 por 2. Tire o pedaço e diga quanto sobra.',
    dica: 'Primeiro a área toda, depois tire o pedaço.',
    rever: 'No vídeo: área total, menos a área do pedaço que saiu.',
    plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
    festa: 'Isso! 42 menos 6: sobram 36 quadradinhos.',
    prever: 'Na malha de 7 por 6, o contorno é 26. A área que sobra é 26?',
    opcoes: ['É 26', 'É outro número'],
    previsao: 1,
    contexto:
      'Uma parede de 4 m por 3 m tem uma janela de 2 m por 1 m. Uma lata de tinta cobre 10 m². Quantos m² serão pintados?',
    metodos: [
      'Comprar a lata maior para garantir',
      'Somar o contorno: 4 + 3 + 4 + 3',
      'Área da parede menos a da janela',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é quantos m² serão pintados.',
      '14 m é o contorno da parede. A tinta cobre a superfície: a pergunta é a área.',
      'É a mesma matemática da aula: 4 × 3 = 12 m², menos 2 × 1 = 2 m². São 10 m².',
    ],
    metodo: 2,
    pergunta: 'O que garante os 10 m²?',
    razoes: [
      'Porque uma lata cobre 10 m².',
      'A tinta cobre a superfície: área da parede menos a área da janela.',
      'Porque o contorno da janela é 6 m.',
    ],
    certa: 1,
    porques: {
      '0': 'É coincidência: com uma janela de 2 m por 2 m, seriam 8 m², e a lata seria a mesma.',
      '2': 'O contorno mede a borda da janela. O que sai da pintura é a área dela: 2 × 1 = 2 m².',
    },
  },
  '20-1': {
    prompt: 'A barra toda é 100% = 200. Aumente 20%: toque nas colunas novas.',
    dica: 'Cada coluna da barra é 10% de 200.',
    rever: 'No vídeo: 200 vezes 1,2 vezes 0,75 é igual a 180.',
    plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
    festa: 'Isso! 200 virou 240, e 25% de 240 é 60: sobram 180.',
    prever: 'Aumenta 20% e depois diminui 25%. Volta a 200?',
    opcoes: ['Volta a 200', 'Fica acima', 'Fica abaixo'],
    previsao: 2,
    contexto:
      'A passagem de ônibus subiu de R$ 5,00 para R$ 6,00. De quantos por cento foi o aumento?',
    metodos: [
      'Dividir R$ 1 pelo preço novo, R$ 6',
      'Comparar R$ 1 com o preço antigo, R$ 5',
      'Ver quanto pesa no fim do mês',
    ],
    falasMetodos: [
      '1 ÷ 6 dá uns 17%, mas o aumento se mede sobre o preço de antes, a base.',
      'É a mesma matemática da aula: R$ 1 de R$ 5 é um quinto, 20%. A base é o valor de antes.',
      'Faz sentido na vida, mas não responde: a pergunta é a porcentagem do aumento.',
    ],
    metodo: 1,
    pergunta: 'Por que a base é R$ 5?',
    razoes: [
      'O aumento é comparado ao preço de antes: ele é o 100% da conta.',
      'Porque 5 é o número menor.',
      'Porque porcentagem é sempre sobre R$ 100.',
    ],
    certa: 0,
    porques: {
      '1': 'Não é pelo tamanho: numa queda de R$ 6 para R$ 5, a base seria R$ 6, o maior.',
      '2': 'Por cento é a cada 100 partes da base: aqui os 100% são os R$ 5 de antes.',
    },
  },
  '20-2': {
    prompt: 'Agora 400 aumenta 20% e depois perde 25% do novo valor. Use a barra.',
    dica: 'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
    rever: 'No vídeo: em mudanças sucessivas, a segunda taxa usa o novo valor.',
    plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
    festa: 'Isso! 400 virou 480, e um quarto de 480 é 120: dá 360.',
    prever: 'Com 400, o dobro de 200, o resultado é o dobro de 180?',
    opcoes: ['Sim', 'Não'],
    previsao: 0,
    contexto:
      'Um aluguel de R$ 1.000 sobe 10% num ano e mais 10% no ano seguinte, sobre o valor novo. Quanto fica o aluguel?',
    metodos: [
      '10% de 1.000, depois 10% de 1.100',
      'Somar as taxas: 1.000 + 20%',
      'Pagar o que o dono do imóvel pedir',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 1.000 vira 1.100, e 10% de 1.100 é 110. Fica R$ 1.210.',
      'Dá 1.200, mas o 2º aumento é sobre 1.100, não sobre 1.000. Faltam R$ 10.',
      'Faz sentido na vida, mas não responde: a pergunta é quanto o aluguel deve ficar.',
    ],
    metodo: 0,
    pergunta: 'O que garante os R$ 1.210?',
    razoes: [
      'Dois aumentos de 10% são sempre um de 20%.',
      'Aluguel sempre sobe mais que o combinado.',
      'O 2º aumento usa o valor novo como 100%: 1.000 × 1,1 × 1,1 = 1.210.',
    ],
    certa: 2,
    porques: {
      '0': '1.000 com 20% dá 1.200; com 10% e 10% dá 1.210: o 2º aumento usa a base nova.',
      '1': 'Isso é opinião sobre aluguel: a conta depende só das taxas e de qual é a base.',
    },
  },
  '22-1': {
    prompt: '16 peças. Faça grupos de 3: toque em "+1 grupo de 3".',
    dica: 'Faça grupos de 3 até não caber mais nenhum. O que fica solto é o resto.',
    rever: 'No vídeo: 16 = 3 × 5 + 1; 1 é menor que 3.',
    plano: ['Grupos de 3', 'Ver a sobra', 'Registrar'],
    festa: 'Isso! 16 = 3 × 5 + 1. O resto, 1, é menor que 3.',
    prever: '16 em grupos de 3: vai sobrar alguma peça?',
    opcoes: ['Sobra', 'Não sobra'],
    previsao: 0,
    contexto:
      'Uma van leva 8 passageiros. 30 pessoas vão a um evento. Enchendo o máximo de vans, quantas pessoas sobram para a última?',
    metodos: [
      'Escrever 30 = 8 × 2 + 14: sobram 14',
      'Escrever 30 = 8 × 3 + 6',
      'Chamar mais uma van e pronto',
    ],
    falasMetodos: [
      '14 é maior que 8: ainda cabe uma van cheia. O resto precisa ser menor que 8.',
      'É a mesma matemática da aula: 3 vans cheias e sobram 6. O resto, 6, é menor que 8.',
      'Faz sentido na vida, mas não responde: a pergunta é quantas pessoas sobram.',
    ],
    metodo: 1,
    pergunta: 'O que garante que sobram 6?',
    razoes: [
      '8 × 3 + 6 = 30, e 6 é menor que 8: não cabe outra van cheia.',
      'Porque o resto é sempre perto da metade do divisor.',
      'Porque 30 é par.',
    ],
    certa: 0,
    porques: {
      '1': 'Não há essa regra: com 33 pessoas, 33 = 8 × 4 + 1, sobra só 1.',
      '2': 'Ser par não decide: 32 também é par, e 32 = 8 × 4 não deixa ninguém de fora.',
    },
  },
  '22-2': {
    prompt: 'Os cartões deixam resto 2 por 5. Toque num deles e veja a máquina.',
    dica: 'Toque num cartão e veja onde o ponteiro para. Depois teste outro.',
    rever: 'No vídeo: 3 × 2 + 1 = 7, cujo resto por 5 é 2.',
    plano: ['Testar um número', 'Testar outro', 'Concluir'],
    festa: 'O resto é sempre 2: só o resto do número importa.',
    prever: 'Um número deixa resto 2 por 5. O triplo mais 1 deixa que resto?',
    opcoes: ['Sempre o mesmo', 'Depende do número'],
    previsao: 0,
    contexto:
      'Uma caixa tem 22 latas. Com 3 caixas e mais 1 lata, você monta fardos de 5 latas. Quantas latas ficam fora dos fardos?',
    metodos: [
      'Deixar as soltas para o próximo pedido',
      'Usar o resto 2 e dizer que sobram 7',
      'Trocar 22 pelo resto 2: 3 × 2 + 1, e reduzir',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é quantas latas ficam fora.',
      '3 × 2 + 1 = 7, mas 7 ainda forma 1 fardo de 5. O resto por 5 é 2.',
      'É a mesma matemática da aula: 3 × 2 + 1 = 7, e 7 deixa 2 por 5. Sobram 2 latas.',
    ],
    metodo: 2,
    pergunta: 'Por que dá para usar só o resto?',
    razoes: [
      'Porque 22 e 2 terminam no mesmo algarismo.',
      'Os 20 de cada caixa formam fardos inteiros; só os restos decidem a sobra.',
      'Porque o resto nunca muda numa conta.',
    ],
    certa: 1,
    porques: {
      '0': 'Terminar igual não basta: por 3, 22 deixa 1 e 2 deixa 2. Vale porque 20 é múltiplo de 5.',
      '2': 'Muda, sim: o resto 2 virou 7 na conta e só voltou a 2 ao reduzir por 5.',
    },
  },
  '23-1': {
    prompt: 'Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro.',
    dica: 'Junte dois cartões e veja as bolinhas sozinhas: elas formam um par?',
    rever: 'No vídeo: dois ímpares somam um par; somar outro ímpar produz ímpar.',
    plano: ['Juntar dois', 'Juntar o terceiro', 'Concluir'],
    festa: 'Isso! 3 + 5 + 7 = 15, ímpar. E 1 + 9 + 11 = 21, ímpar também.',
    prever: 'Três ímpares podem somar um número par?',
    opcoes: ['Pode', 'Não pode'],
    previsao: 1,
    contexto:
      'Três entregas custaram R$ 13, R$ 17 e R$ 21. Dá para dividir o total entre 2 pessoas, em partes iguais e sem centavos?',
    metodos: [
      'Dois ímpares dão par, então o total é par',
      'Ver a paridade: somar três valores ímpares',
      'Um paga R$ 1 a mais e pronto',
    ],
    falasMetodos: [
      'Dois ímpares dão par, mas o terceiro ímpar deixa 1 sem par: 13 + 17 + 21 = 51, ímpar.',
      'É a mesma matemática da aula: ímpar + ímpar + ímpar dá ímpar. 51 não divide em 2 iguais.',
      'Faz sentido na vida, mas não responde: a pergunta é se dá para dividir igual.',
    ],
    metodo: 1,
    pergunta: 'O que garante que não dá para dividir igual?',
    razoes: [
      'Ímpar + ímpar é par; par + ímpar é ímpar. O total, 51, é ímpar.',
      'Tentei dividir de dois jeitos e não deu.',
      'Porque o maior valor, 21, é ímpar.',
    ],
    certa: 0,
    porques: {
      '1': 'Tentativas que falham não provam. Quem decide é a paridade do total: 51 é ímpar.',
      '2': 'O maior não decide sozinho: 13 + 18 + 21 = 52, que divide em 26 e 26.',
    },
  },
  '23-2': {
    prompt: 'Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé.',
    dica: 'Ponha dominós. Depois conte as casas: 25, de 2 em 2.',
    rever: 'No vídeo: há 25 casas, número ímpar, e cada dominó cobre duas.',
    plano: ['Pôr dominós', 'Contar as casas'],
    festa: 'Não dá: 25 casas, de 2 em 2, sempre sobra 1.',
    prever: 'Dá para cobrir o tabuleiro 5×5 com dominós?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    contexto:
      'Uma escala de plantão pede duplas fixas. A equipe tem 15 pessoas e ninguém pode ficar sem dupla. Dá para montar?',
    metodos: [
      'Deixar quem sobrar de folga',
      'Montar duplas até não conseguir mais',
      'Ver se 15 se divide em grupos de 2 sem sobra',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é se todos ficam em duplas.',
      'Tentar ajuda a ver, mas uma tentativa não prova que nenhum arranjo dá.',
      'É a mesma matemática da aula: 15 = 7 duplas e 1 pessoa. Ímpar: sempre sobra uma.',
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar na resposta?',
    razoes: [
      'Porque 15 é um número grande.',
      'Cada dupla usa 2 pessoas: duplas somam sempre um número par, e 15 é ímpar.',
      'Porque toda equipe tem alguém sobrando.',
    ],
    certa: 1,
    porques: {
      '0': 'O tamanho não decide: com 16 pessoas saem 8 duplas, sem sobra.',
      '2': 'Não é regra: com 14 pessoas saem 7 duplas e ninguém sobra.',
    },
  },
  '25-1': {
    prompt:
      'Juntos são 7; o maior tem o pedaço 3 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
    dica: 'Tire o pedaço da diferença. As duas barras que sobram são iguais.',
    rever: 'No vídeo: dois números somam 7; a diferença é 3. O maior é 5.',
    plano: ['Tirar a diferença', 'Repartir', 'Achar o maior'],
    festa: 'Isso! O maior é 5: 5 + 2 = 7 e 5 − 2 = 3.',
    prever: 'Soma 7, diferença 3. O maior passa da metade de 7?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto:
      'Num turno de 10 horas, você ficou 2 horas a mais no caixa do que no estoque. Quantas horas ficou no caixa?',
    metodos: [
      'Dividir o turno ao meio: 10 ÷ 2 = 5',
      'Tirar as 2 h a mais e repartir o resto',
      'Estimar pelo cansaço do dia',
    ],
    falasMetodos: [
      '5 e 5 dá diferença 0, não 2. O caixa tem as 2 horas a mais.',
      'É a mesma matemática da aula: 10 − 2 = 8; 8 ÷ 2 = 4 no estoque; 4 + 2 = 6 h no caixa.',
      'Faz sentido na vida, mas não responde: cansaço não mede horas. A conta usa 10 e 2.',
    ],
    metodo: 1,
    pergunta: 'O que garante que são 6 horas no caixa?',
    razoes: [
      '6 é mais que a metade de 10.',
      'Porque o caixa sempre toma mais tempo.',
      '6 + 4 = 10 e 6 − 4 = 2: as duas condições batem.',
    ],
    certa: 2,
    porques: {
      '0': '7 também passa da metade, mas 7 e 3 têm diferença 4, não 2.',
      '1': 'Isso não vem dos dados. Quem decide são as condições: soma 10 e diferença 2.',
    },
  },
  '25-2': {
    prompt:
      'Agora somam 8 e a diferença é 0. Toque em “Comparar barras” e descubra quanto vale cada uma.',
    dica: 'Sem diferença, as duas barras são iguais: reparta a soma.',
    rever: 'No vídeo: confira as duas condições, a soma e a diferença.',
    plano: ['Comparar barras', 'Repartir a soma'],
    festa: 'Cada barra vale 4. Juntas somam 8 e a diferença é 0.',
    prever: 'Diferença 0: os dois números são iguais?',
    opcoes: ['Iguais', 'Diferentes'],
    previsao: 0,
    contexto:
      'Duas pessoas dividem um aluguel de R$ 1.600 e vão pagar valores com diferença 0. Quanto paga cada uma?',
    metodos: [
      'Diferença 0: partes iguais, 1.600 ÷ 2',
      'Uma paga R$ 1.600 e a outra R$ 0',
      'Quem ganha mais paga mais',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: sem diferença, as partes são iguais. R$ 800 cada.',
      '1.600 + 0 dá a soma, mas a diferença seria 1.600, não 0.',
      'Faz sentido na vida, mas não responde: o combinado aqui é diferença 0.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar em R$ 800?',
    razoes: [
      'Porque a metade é sempre a resposta.',
      '800 + 800 = 1.600 e 800 − 800 = 0: as duas condições valem.',
      'Porque 800 é um número redondo.',
    ],
    certa: 1,
    porques: {
      '0': 'Só quando a diferença é 0. Com soma 10 e diferença 2, as partes são 6 e 4.',
      '2': 'Ser redondo não prova: 1.000 e 600 também somam 1.600, mas diferem 400.',
    },
  },
  '27-1': {
    prompt: 'A está em (0, 0). Leve o ponto até B = (18, 24). Cada quadrado vale 6.',
    dica: 'Primeiro x: para a direita até 18. Depois y: para cima até 24.',
    rever: 'No vídeo: A = (0, 0) e B = (18, 24). 324 + 576 = 900, e 30 × 30 = 900: AB = 30.',
    plano: ['Andar até B', 'Os dois lados', 'A reta AB'],
    festa: 'Isso! AB = 30. A reta é mais curta que os 42 pela malha.',
    prever: 'A reta AB é menor que 18 + 24?',
    opcoes: ['Menor', 'Igual', 'Maior'],
    previsao: 0,
    contexto:
      'Na obra, uma escada vai do chão, a 1,8 m do muro, até o alto do muro, a 2,4 m. Qual é o comprimento da escada?',
    metodos: [
      'Somar: 1,8 + 2,4 = 4,2 m',
      'Triângulo retângulo: somar os quadrados',
      'Pegar a escada que já está na obra',
    ],
    falasMetodos: [
      '4,2 m é o caminho pelo chão e pelo muro. A escada vai em linha reta: é mais curta.',
      'É a mesma matemática da aula: 1,8 × 1,8 + 2,4 × 2,4 = 9 = 3 × 3. Escada de 3 m.',
      'Faz sentido na vida, mas não responde: a pergunta é o comprimento que alcança o alto.',
    ],
    metodo: 1,
    pergunta: 'O que garante que 3 m alcançam o alto do muro?',
    razoes: [
      'Chão e muro fazem ângulo reto: 3,24 + 5,76 = 9 = 3 × 3.',
      'Porque 3 m fica entre 1,8 e 4,2.',
      'Medi o desenho da planta com a régua.',
    ],
    certa: 0,
    porques: {
      '1': 'Ficar entre não basta: 3,5 m também fica, e 3,5 × 3,5 = 12,25, não 9.',
      '2': 'A planta pode ter escalas diferentes nos eixos. A conta dos quadrados garante.',
    },
  },
  '27-2': {
    prompt: 'Agora cada quadrado vale 8. Leve o ponto até B = (24, 32) e ache AB.',
    dica: 'Cada quadrado vale 8. Chegue a B; depois, que número vezes ele mesmo dá 1600?',
    rever:
      'No vídeo: Pitágoras. Some os quadrados dos lados e ache o número que, vezes ele mesmo, dá a soma.',
    plano: ['Andar até B', 'A reta AB'],
    festa: 'AB = 40: 24 × 24 + 32 × 32 = 1600 = 40 × 40.',
    prever: 'Agora B = (24, 32). A distância AB vai ser…',
    opcoes: ['Maior que 30', 'Igual a 30', 'Menor que 30'],
    previsao: 0,
    contexto:
      'Um drone de entregas sai do depósito e voa em linha reta até um ponto 600 m a leste e 800 m ao norte. Quantos metros voa?',
    metodos: [
      'Ver no aplicativo de mapa do celular',
      'Somar: 600 + 800 = 1.400 m',
      'Somar os quadrados e achar a raiz',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: o mapa mede ruas, e a pergunta é a linha reta.',
      '1.400 m é o caminho em L, pelas ruas. Em linha reta o drone voa menos.',
      'É a mesma matemática da aula: 600 × 600 + 800 × 800 = 1.000 × 1.000. Voa 1.000 m.',
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar em 1.000 m?',
    razoes: [
      'Porque 1.000 é um número redondo.',
      'Leste e norte fazem ângulo reto: 360.000 + 640.000 = 1.000 × 1.000.',
      'Porque a reta é sempre a metade do caminho.',
    ],
    certa: 1,
    porques: {
      '0': 'Redondo não prova: 1.200 também é, e 1.200 × 1.200 = 1.440.000, não 1.000.000.',
      '2': 'A metade de 1.400 é 700, e 700 × 700 = 490.000, não 1.000.000.',
    },
  },
  '28-1': {
    prompt: 'Quanto somam os ângulos do pentágono? Do canto amarelo, trace as diagonais.',
    dica: 'Do canto amarelo, toque nos cantos que não são vizinhos.',
    rever: 'No vídeo: de um vértice, dividimos o pentágono em 3 triângulos: 540°.',
    plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
    festa: 'Isso! 3 triângulos de 180°: 3 × 180 = 540°.',
    prever: 'Quantos triângulos saem de um canto do pentágono?',
    opcoes: ['5, um por lado', 'Menos de 5'],
    previsao: 1,
    contexto:
      'Na planta, um terreno de 4 lados tem cantos de 90°, 90° e 110°. Quanto deve medir o quarto canto?',
    metodos: [
      'Contar um triângulo por lado: 4 × 180°',
      'Supor que o canto é reto, como os outros',
      'Uma diagonal: 2 triângulos, 360° − 290°',
    ],
    falasMetodos: [
      '4 × 180 = 720 conta um triângulo por lado. De um canto, o terreno vira só 2 triângulos.',
      'Faz sentido na vida, mas não responde: 90 + 90 + 110 + 90 = 380, passa de 360°.',
      'É a mesma matemática da aula: 2 triângulos dão 360°, e 360 − 290 = 70°.',
    ],
    metodo: 2,
    pergunta: 'O que garante que os 4 cantos somam 360°?',
    razoes: [
      'Uma diagonal corta o terreno em 2 triângulos, e cada um soma 180°.',
      'Todo canto de terreno mede 90°.',
      'O tamanho do terreno decide a soma dos cantos.',
    ],
    certa: 0,
    porques: {
      '1': 'O canto de 110° já mostra que não: só no retângulo os 4 cantos são retos.',
      '2': 'Ampliar a planta não muda os ângulos: a soma depende só do número de lados.',
    },
  },
  '28-2': {
    prompt: 'Agora o hexágono, 6 lados. Trace as diagonais do canto amarelo e ache a soma.',
    dica: 'Trace todas as diagonais do canto amarelo. Cada triângulo tem 180°.',
    rever: 'No vídeo: de um canto, o polígono vira triângulos de 180° cada.',
    plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
    festa: 'Isso! 4 triângulos de 180°: 720°.',
    prever: 'Um lado a mais (6 lados). A soma cresce quanto?',
    opcoes: ['Mais 180°', 'Mais 360°', 'Não muda'],
    previsao: 0,
    contexto:
      'Uma calçada usa piso de 6 lados com todos os cantos iguais. Quanto mede cada canto, para ajustar o corte?',
    metodos: [
      '4 triângulos: 720°, dividido pelos 6 cantos',
      'Copiar o ângulo de um piso já assentado',
      'Um triângulo por lado: 6 × 180 ÷ 6',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 4 × 180 = 720, e 720 ÷ 6 = 120° em cada canto.',
      'Faz sentido na obra, mas não responde: para cortar o primeiro piso, é preciso saber a medida.',
      '6 × 180 ÷ 6 = 180° seria uma linha reta. De um canto saem 4 triângulos, não 6.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar nos 120°?',
    razoes: [
      'Todo hexágono tem cantos de 120°.',
      'A soma é 4 × 180 = 720°, e os 6 cantos iguais repartem: 120° cada.',
      'Porque 6 × 20 = 120.',
    ],
    certa: 1,
    porques: {
      '0': 'Um hexágono em L soma 720° e tem cantos de 90° e de 270°. Só com cantos iguais dá 120°.',
      '2': 'Bate por acaso: com 8 lados, 8 × 20 = 160, mas cada canto mede 1080 ÷ 8 = 135°.',
    },
  },
  '29-1': {
    prompt: 'Monte o prisma de base 30 e altura 2, uma camada por vez.',
    dica: 'Monte o prisma camada por camada. Depois despeje a pirâmide até encher.',
    rever: 'No vídeo: a pirâmide tem base 30 e altura 2. V = 30 × 2 ÷ 3 = 20.',
    plano: ['O prisma', 'Encher com a pirâmide', 'O volume'],
    festa: 'Isso! O prisma tem 60, e a pirâmide enche um terço: 20.',
    prever: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    opcoes: ['2 vezes', '3 vezes', '4 vezes'],
    previsao: 1,
    contexto:
      'Na obra, um monte de areia tem forma de pirâmide, com base de 9 m² e altura 2 m. Quantos m³ de areia há no monte?',
    metodos: [
      'Base vezes altura: 9 × 2',
      'Base × altura ÷ 3: 9 × 2 ÷ 3',
      'Pedir um caminhão cheio, por garantia',
    ],
    falasMetodos: [
      '9 × 2 = 18 m³ seria uma caixa de mesma base e altura. O monte, em pirâmide, ocupa menos.',
      'É a mesma matemática da aula: a pirâmide é um terço da caixa. 9 × 2 ÷ 3 = 6 m³.',
      'Faz sentido na obra, mas não responde: a pergunta é quanto de areia há no monte.',
    ],
    metodo: 1,
    pergunta: 'O que garante a divisão por 3?',
    razoes: [
      'O monte tem 3 dimensões.',
      'A altura de 2 m é pequena.',
      'Três pirâmides de mesma base e altura enchem a caixa: cada uma é um terço.',
    ],
    certa: 2,
    porques: {
      '0': 'Uma caixa também tem 3 dimensões, e o volume dela é 9 × 2, sem dividir por 3.',
      '1': 'A altura não decide: com 6 m, a pirâmide ainda é um terço da caixa, 9 × 6 ÷ 3 = 18.',
    },
  },
  '29-2': {
    prompt: 'Agora a base é 8 × 6 = 48, e a altura é 2. Monte o prisma.',
    dica: 'Primeiro o prisma inteiro. A pirâmide enche que parte dele?',
    rever: 'No vídeo: o volume da pirâmide é a base vezes a altura, dividido por 3.',
    plano: ['O prisma', 'Encher', 'O volume'],
    festa: 'A pirâmide tem 32: um terço do prisma de 96.',
    prever: 'Base maior (48), mesma altura. O volume passa de 20?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto:
      'Uma vela artesanal tem forma de pirâmide, com base de 36 cm² e altura 10 cm. Quantos cm³ de parafina gasta cada vela?',
    metodos: [
      'Base × altura ÷ 3: 36 × 10 ÷ 3',
      'Base ÷ 3, sem a altura: 36 ÷ 3',
      'Comprar pelo que costuma sobrar',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: um terço da caixa de mesma base e altura. 120 cm³ por vela.',
      '36 ÷ 3 = 12 esquece a altura: o volume pede base vezes altura, e só então ÷ 3.',
      'Faz sentido na vida, mas não responde: a sobra muda; a conta diz quanto cada vela gasta.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar nos 120 cm³?',
    razoes: [
      'A caixa de mesma base e altura tem 360 cm³; a pirâmide é um terço: 120.',
      'Toda pirâmide de base 36 tem 120 cm³.',
      'A base da vela é quadrada.',
    ],
    certa: 0,
    porques: {
      '1': 'Depende da altura: base 36 e altura 5 dá 36 × 5 ÷ 3 = 60 cm³.',
      '2': 'O formato da base não muda a regra: base retangular de 36 cm², mesma altura, também dá 120.',
    },
  },
  '31-1': {
    prompt: 'Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração.',
    dica: 'Em cima, quantas A; embaixo, quantas peças ao todo.',
    rever:
      'No vídeo: 2 A e 5 B, sem reposição. Primeira A: 2/7. Segunda A, após A: 1/6. Multiplique.',
    plano: ['A 1ª retirada', 'A 2ª retirada', 'As duas'],
    festa: 'Isso! 2/7 × 1/6 = 2/42, ou 1/21. Duas A seguidas é bem raro.',
    prever: 'Tirar duas A seguidas é mais ou menos provável que tirar uma A?',
    opcoes: ['Mais', 'Menos'],
    previsao: 1,
    contexto:
      'Num lote de 10 peças, 3 têm defeito. O inspetor testa 2, uma depois da outra, sem devolver. Qual a chance de as 2 terem defeito?',
    metodos: [
      'Atualizar o lote: 3/10 × 2/9',
      'Usar 3/10 nas duas: 3/10 × 3/10',
      'Confiar no fornecedor de sempre',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: a 1ª saiu e não volta. 3/10 × 2/9 = 6/90 = 1/15.',
      '3/10 × 3/10 = 9/100 devolve a peça ao lote. A testada não volta: a 2ª é outra conta.',
      'Faz sentido no trabalho, mas não responde: a pergunta é a chance com estes números.',
    ],
    metodo: 0,
    pergunta: 'O que garante a conta 3/10 × 2/9?',
    razoes: [
      'Duas peças, dois casos: com ou sem defeito, metade de chance cada.',
      'A 1ª peça com defeito saiu e não volta: na 2ª, sobram 2 com defeito em 9.',
      'Testei 2 lotes e deu certo assim.',
    ],
    certa: 1,
    porques: {
      '0': 'Os casos não têm a mesma chance: só 3 das 10 peças têm defeito.',
      '2': 'Poucos testes variam. A conta vem do lote: depois da 1ª, sobram 2 com defeito em 9.',
    },
  },
  '31-2': {
    prompt: 'Agora 4 A e 4 B. A 1ª ser A: 4/8. Tire uma A da urna.',
    dica: 'Tire uma A e conte de novo o que sobrou na urna.',
    rever: 'No vídeo: depois de cada retirada a urna muda. Não use a urna do começo.',
    plano: ['Tirar uma A', 'A 2ª retirada', 'As duas'],
    festa: '4/8 × 3/7 = 12/56, ou 3/14. Menos que 1/4!',
    prever: '4 A e 4 B, metade de cada. A chance de duas A é 1/4?',
    opcoes: ['É 1/4', 'Menos que 1/4'],
    previsao: 1,
    contexto:
      'Uma empresa sorteia 2 folgas extras entre 6 pessoas da manhã e 6 da noite. Qual a chance de as 2 folgas ficarem com a manhã?',
    metodos: [
      'Metade de cada: 1/2 × 1/2',
      'Ver quem ganhou no ano passado',
      'Sem reposição: 6/12 × 5/11',
    ],
    falasMetodos: [
      '1/2 × 1/2 = 1/4 supõe que o 2º sorteio ainda é metade. Quem saiu não volta.',
      'Faz sentido como lembrança, mas não responde: cada sorteio é novo, e a chance sai da conta.',
      'É a mesma matemática da aula: quem foi sorteado sai. 6/12 × 5/11 = 30/132 = 5/22.',
    ],
    metodo: 2,
    pergunta: 'Por que confiar em 5/22, e não em 1/4?',
    razoes: [
      'Depois do 1º sorteado, o grupo muda: 5 da manhã em 11, não metade.',
      'Com metade de cada, tanto faz a ordem do sorteio.',
      'A chance de duas coisas é a soma das duas chances.',
    ],
    certa: 0,
    porques: {
      '1': 'Só o 1º sorteio é metade: depois dele, ficam 5 da manhã e 6 da noite.',
      '2': '6/12 + 5/11 passa de 1, e nenhuma chance passa de 1. As duas juntas pedem ×.',
    },
  },
  '32-1': {
    prompt: 'Comece com 5 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 12.',
    dica: 'Jogue e olhe o histórico: o que todos os números têm em comum?',
    rever: 'No vídeo: começa com 5 e cada jogada põe ou tira 2. Todos ficam ímpares; 12 é par.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
    festa: 'Isso! A sobra é sempre 1: todo número do jogo é ímpar. 12 é par: não dá.',
    prever: 'Começando em 5, com +2 e −2, dá para chegar a 12?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    contexto:
      'Sem troco no caixa, você só tem notas de R$ 2. A conta deu R$ 15. Dá para pagar o valor exato?',
    metodos: [
      'Testar 3 quantias e seguir o padrão',
      'Ver a paridade: notas de 2 só somam par',
      'Pagar R$ 16 e deixar o troco',
    ],
    falasMetodos: [
      'Testar 2, 4 e 6 sugere, mas não prova: é preciso ver que toda nota mantém o total par.',
      'É a mesma matemática da aula: cada nota de 2 mantém o total par. 15 é ímpar: não dá.',
      'Faz sentido no caixa, mas não responde: a pergunta é se dá para pagar o valor exato.',
    ],
    metodo: 1,
    pergunta: 'O que garante que não dá?',
    razoes: [
      'Testei até R$ 10 e nunca deu ímpar.',
      'R$ 15 é um valor grande demais.',
      'Cada nota de R$ 2 soma um par: o total começa em 0 e fica sempre par.',
    ],
    certa: 2,
    porques: {
      '0': 'Testar até 10 não cobre 12, 14, 16… A prova é: cada nota soma 2, e par + 2 é par.',
      '1': 'Não é o tamanho: R$ 16, maior que 15, sai com 8 notas. O que conta é ser par.',
    },
  },
  '32-2': {
    prompt: 'Agora dois montes: a = 3 e b = 9. Passe 1 de b para a, 3 vezes. Alvo: (5, 8).',
    dica: 'Some cada dupla do histórico. Essa soma muda quando você passa 1?',
    rever: 'No vídeo: de (3, 9), a + 1 e b − 1 conservam a soma 12; (5, 8) soma 13.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
    festa: 'Isso! A soma fica sempre 12, e (5, 8) soma 13. Não dá para chegar.',
    prever: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    contexto:
      'No app do banco, a poupança tem R$ 300 e a corrente R$ 900. Você só transfere entre as duas. Dá para ficar com R$ 500 e R$ 800?',
    metodos: [
      'Comparar os totais: 300 + 900 e 500 + 800',
      'Perguntar ao gerente do banco',
      'Olhar só a poupança: 300 vira 500',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: transferir não muda o total, 1200. O alvo soma 1300: não dá.',
      'Faz sentido na vida, mas não responde: a conta mostra se o alvo é possível.',
      '300 vira 500 com 200 da corrente, mas ela cai para 700, não 800. Olhe as duas juntas.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para ter certeza de que não dá?',
    razoes: [
      'A corrente nunca pode diminuir.',
      'Transferir tira de uma e põe na outra: o total fica 1200; o alvo soma 1300.',
      'Tentei 3 transferências e não deu.',
    ],
    certa: 1,
    porques: {
      '0': 'Pode: cada transferência para a poupança tira da corrente. O que não muda é o total.',
      '2': '3 tentativas não cobrem todas. A prova é o total: 1200 depois de qualquer transferência.',
    },
  },
  '33-1': {
    prompt: 'Estes pares somam 7. Toque num par para testar a diferença.',
    dica: 'Toque nos pares da tabela e olhe a diferença de cada um.',
    rever: 'No vídeo: somam 7, diferença 3. Somando, 2 × maior = 10: o maior é 5.',
    plano: ['Testar os pares', 'Voltar ao enunciado', 'Só um par?'],
    festa: 'Isso! Maior + maior = 10, então o maior é 5. Só o par 5 e 2 serve.',
    prever: 'Quantos pares somam 7 e têm diferença 3?',
    opcoes: ['Nenhum', 'Um só', 'Vários'],
    previsao: 1,
    contexto:
      'Duas parcelas de um empréstimo somam R$ 900, e a primeira é R$ 300 maior que a segunda. Qual é o valor da primeira?',
    metodos: [
      'Dividir 900 por 2: R$ 450',
      'Somar 900 + 300 e dividir por 2',
      'Pagar o que der em cada mês',
    ],
    falasMetodos: [
      '450 e 450 têm diferença 0, não 300. Falta usar a segunda condição.',
      'É a mesma matemática da aula: 900 + 300 = 1.200, e 1.200 ÷ 2 = 600. A primeira é R$ 600.',
      'Faz sentido na vida, mas não responde: a pergunta é o valor da primeira parcela.',
    ],
    metodo: 1,
    pergunta: 'O que garante que R$ 600 está certo?',
    razoes: [
      'Voltando ao início: 600 + 300 = 900 e 600 − 300 = 300. As duas condições batem.',
      'Porque 600 é mais que a metade de 900.',
      'Porque a primeira parcela é sempre a maior.',
    ],
    certa: 0,
    porques: {
      '1': 'R$ 500 também passa da metade, mas 500 e 400 têm diferença 100, não 300.',
      '2': 'Isso não dá o valor: 700 também seria a maior, e 700 + 200 = 900 tem diferença 500.',
    },
  },
  '33-2': {
    prompt: 'Agora os pares somam 8 e a diferença é 0. Teste os pares.',
    dica: 'Procure o par com diferença 0: o ponto cai no eixo.',
    rever: 'No vídeo: depois de achar, substitua a resposta nas duas condições.',
    plano: ['Testar os pares', 'O maior'],
    festa: 'O maior é 4: só 4 e 4 somam 8 com diferença 0.',
    prever: 'Somam 8 e a diferença é 0. O maior vai ser a metade de 8?',
    opcoes: ['Vai ser', 'Não vai ser'],
    previsao: 0,
    contexto:
      'O piso de uma cozinha quadrada tem 36 m² de área. Pela conta x² = 36, quanto mede o lado da cozinha?',
    metodos: [
      'Dividir 36 por 2: o lado mede 18 m',
      'Pedir a medida a quem instalou o piso',
      'Achar x = 6 ou x = −6 e ficar só com o 6',
    ],
    falasMetodos: [
      '18 × 18 = 324, não 36. Lado ao quadrado é lado vezes lado, não lado vezes 2.',
      'Faz sentido na vida, mas não responde: a conta x² = 36 já dá o lado.',
      'É a mesma matemática da aula: as duas resolvem x² = 36, mas um lado é positivo: 6 m.',
    ],
    metodo: 2,
    pergunta: 'Por que o −6 fica de fora?',
    razoes: [
      'Porque números negativos não resolvem equações.',
      'Porque o 6 apareceu primeiro na conta.',
      'Lado é medida, x > 0: só o 6 volta ao início e cumpre a condição.',
    ],
    certa: 2,
    porques: {
      '0': '(−6) × (−6) = 36: o −6 resolve x² = 36. Quem o tira é a condição do problema.',
      '1': 'A ordem não decide: as duas raízes valem na equação. Decide a condição de medida.',
    },
  },
  '34-1': {
    prompt: 'A barra toda é 100% = 300. Aumente 20%: toque nas colunas novas.',
    dica: 'Cada coluna da barra é 10% de 300.',
    rever: 'No vídeo: 300 vezes 1,2 vezes 0,75 é igual a 270.',
    plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
    festa: 'Isso! 300 virou 360, e 25% de 360 é 90: sobram 270.',
    prever: '300 sobe 20% e depois desce 25%. O final é quanto do início?',
    opcoes: ['90%', '95%', '100%'],
    previsao: 0,
    contexto:
      'Depois de um desconto de 25%, um tênis sai por R$ 180. Qual era o preço antes do desconto?',
    metodos: [
      'Somar 25% de 180: 180 + 45 = R$ 225',
      'Dividir 180 por 0,75',
      'Perguntar o preço antigo na loja',
    ],
    falasMetodos: [
      'Os 25% eram do preço antigo, não de 180. 225 com 25% de desconto dá 168,75.',
      'É a mesma matemática da aula: sobraram 75% do preço. 180 ÷ 0,75 = R$ 240.',
      'Faz sentido na vida, mas não responde: o desconto e o preço pago já dão o preço antigo.',
    ],
    metodo: 1,
    pergunta: 'O que garante que eram R$ 240?',
    razoes: [
      'Tirar 25% e pôr 25% de volta se anulam.',
      'Porque 240 é um número redondo.',
      'Conferindo: 25% de 240 é 60, e 240 − 60 = 180, o preço pago.',
    ],
    certa: 2,
    porques: {
      '0': 'Não se anulam: 180 + 25% dá 225, e 225 − 25% dá 168,75, não 180.',
      '1': 'Ser redondo não prova: 200 também é, e 200 com 25% de desconto dá 150.',
    },
  },
  '34-2': {
    prompt: 'Agora 400 aumenta 20% e depois perde 25% do novo valor. Use a barra.',
    dica: 'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
    rever: 'No vídeo: em mudanças sucessivas, a segunda taxa usa o novo valor.',
    plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
    festa: 'Isso! 400 virou 480, e um quarto de 480 é 120: dá 360.',
    prever: 'Com 400 no lugar de 300, o final ainda é 90% do início?',
    opcoes: ['Ainda é', 'Não é mais'],
    previsao: 0,
    contexto:
      'Um salário teve aumento de 10% e passou a ser R$ 2.200. Qual era o salário antes do aumento?',
    metodos: [
      'Dividir 2.200 por 1,1',
      'Tirar 10% de 2.200: 2.200 − 220',
      'Lembrar o valor do contracheque antigo',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: o novo é 110% do antigo. 2.200 ÷ 1,1 = R$ 2.000.',
      'Os 10% eram do salário antigo. 1.980 com 10% de aumento dá 2.178, não 2.200.',
      'Faz sentido na vida, mas não responde: o aumento e o salário novo já dão o antigo.',
    ],
    metodo: 0,
    pergunta: 'Por que dividir por 1,1 funciona?',
    razoes: [
      'Porque dividir sempre desfaz uma porcentagem.',
      'O aumento multiplicou por 1,1; dividir por 1,1 volta: 2.000 × 1,1 = 2.200.',
      'Porque 10% de 2.200 é 220.',
    ],
    certa: 1,
    porques: {
      '0': 'Só com o fator certo: 2.200 ÷ 0,9 dá 2.444, e isso não volta a 2.200.',
      '2': '220 é 10% do salário novo. O aumento foi 10% do antigo: 200.',
    },
  },
  '35-1': {
    prompt: 'Em x = 0, f dá 2 e g dá 7. Avance x, um passo por vez.',
    dica: 'Avance x e compare as duas saídas de cada coluna.',
    rever: 'No vídeo: 2x + 2 = x + 7 dá x = 5. As duas saídas valem 12.',
    plano: ['Avançar x', 'Achar o empate', 'Pela regra'],
    festa: 'Isso! x = 5: as duas regras dão 12. A resposta é a entrada.',
    prever: 'f começa em 2 e g em 7. A saída de f vai alcançar a de g?',
    opcoes: ['Vai alcançar', 'Nunca alcança'],
    previsao: 0,
    contexto:
      'Um plano de celular cobra R$ 30 mais R$ 5 por GB; outro, R$ 50 mais R$ 3 por GB. Com quantos GB os dois custam igual?',
    metodos: [
      'Igualar 30 + 5x = 50 + 3x',
      'Responder o preço do empate',
      'Ficar com o plano que um amigo usa',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 2x = 20, então x = 10 GB. Os dois custam R$ 80.',
      'O preço é a saída. A pergunta pede a entrada: quantos GB.',
      'Faz sentido na vida, mas não responde: a pergunta é em que consumo os preços empatam.',
    ],
    metodo: 0,
    pergunta: 'O que garante que 10 GB é o empate?',
    razoes: [
      'Porque 50 − 30 = 20 já é a resposta.',
      'Com x = 10: 30 + 50 = 80 e 50 + 30 = 80. As duas saídas batem.',
      'Porque o primeiro plano cobra mais por GB.',
    ],
    certa: 1,
    porques: {
      '0': '20 é a diferença dos fixos, em reais. Cada GB encurta essa distância em 2.',
      '2': 'Isso diz quem sobe mais rápido, não onde empatam: em 5 GB, um dá 55 e o outro 65.',
    },
  },
  '35-2': {
    prompt: 'Agora f(x) = 2x + 4 e g(x) = x + 8. Avance x e ache o empate.',
    dica: 'f sobe 2 por passo e g sobe 1: a distância cai 1 a cada passo.',
    rever: 'No vídeo: f(x) = 2x + 3 e g(x) = x + 9 empatam em x = 6.',
    plano: ['Avançar x', 'Achar o empate', 'Responder x'],
    festa: 'x = 4: as duas regras dão 12. O 12 é a saída; a resposta é a entrada.',
    prever: 'Agora 2x + 4 e x + 8. O empate vem antes de x = 5?',
    opcoes: ['Antes', 'Em x = 5', 'Depois'],
    previsao: 0,
    contexto:
      'Um eletricista cobra R$ 60 pela visita mais R$ 25 por hora; outro, R$ 100 mais R$ 15 por hora. Com quantas horas o preço é igual?',
    metodos: [
      'Escolher a visita mais barata',
      'Dividir a diferença das visitas por 15',
      'Igualar 60 + 25h = 100 + 15h',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é com quantas horas os preços empatam.',
      'Cada hora aproxima os preços pela diferença 25 − 15, não por 15.',
      'É a mesma matemática da aula: 10h = 40, então h = 4. Em 4 horas, os dois cobram R$ 160.',
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar nas 4 horas?',
    razoes: [
      'Com h = 4: 60 + 100 = 160 e 100 + 60 = 160. Os preços batem.',
      'Porque 4 horas é um serviço comum.',
      'Porque depois de 4 horas os preços seguem iguais.',
    ],
    certa: 0,
    porques: {
      '1': 'Ser comum não prova: em 3 horas, um cobra 135 e o outro 145.',
      '2': 'Não seguem: em 5 horas, um cobra 185 e o outro 175. Empatam só em 4.',
    },
  },
}

const todos = () =>
  Object.entries(RR2_AULAS).flatMap(([aula, par]) =>
    par.map((item, i) => {
      const chave = `${aula}-${i + 1}`
      const proto = PROTO[chave]
      const vence = VENCE[chave]
      if (!proto || !vence) throw new Error(`Sem dados: ${chave}`)
      return { aula: Number(aula), m: (i + 1) as 1 | 2, chave, item, proto, vence }
    }),
  )
/** O brinquedo certo, já com a previsão certa: a situação está aberta. */
const pronto = (vence: Patch, proto: Proto) => ({ ...vence, previsao: proto.previsao })
const sem = (obj: object, chaves: readonly string[]) =>
  Object.fromEntries(Object.entries(obj).filter(([chave]) => !chaves.includes(chave)))

describe('aulas do Realizador, grupo rr2 (as que reaproveitam brinquedos)', () => {
  test('as 14 aulas têm os dois momentos, no catálogo do Realizador', () => {
    expect(Object.keys(RR2_AULAS).map(Number)).toEqual([
      11, 17, 20, 22, 23, 25, 27, 28, 29, 31, 32, 33, 34, 35,
    ])
    for (const [aula, par] of Object.entries(RR2_AULAS)) {
      expect(par).toHaveLength(2)
      expect(AULAS_REALIZADOR_BASE[Number(aula)]).toBe(par)
    }
    expect(todos()).toHaveLength(28)
  })

  test('cada momento parte da base: o mesmo brinquedo; o tema do Realizador; sem porquê, revisão nem fronteira', () => {
    for (const { aula, m, chave, item } of todos()) {
      const dados = AULAS[aula]
      if (!dados) throw new Error(`Sem aula: ${aula}`)
      const daBase = dados.catalogo[dados.base]?.[m - 1]
      if (!daBase) throw new Error(`Sem base: ${chave}`)
      // Do Inventor, o momento como o Realizador o conhecia: o caso de antes do caso próprio do Inventor.
      const base =
        dados.catalogo === AULAS_INVENTOR_BASE
          ? comoAntesDoInventor(daBase, dados.base, m as 1 | 2)
          : daBase
      const mudou = MUDOU[chave] ?? {}
      if (!mudou.textos) {
        expect(item.prompt).toBe(base.prompt)
        expect(item.hints).toEqual(base.hints)
        // Da base do Inventor, o "No vídeo:" de antes da revisão flat 2D do Inventor (22/12/2026).
        expect(item.rever).toBe(
          dados.catalogo === AULAS_INVENTOR_BASE
            ? (REVER_ANTES_DO_INVENTOR_FLAT2D[dados.base]?.[m - 1] as never)
            : base.rever,
        )
        expect(sol(item).explanation).toBe(
          (base.solution as unknown as { explanation: string }).explanation,
        )
      }
      const passos = ['tema', 'previsao', 'porque', 'revisao', 'fronteira', 'situacao']
      expect(item.config).toMatchObject(sem(base.config, [...passos, ...(mudou.config ?? [])]))
      expect(item.solution).toMatchObject(
        sem(base.solution, [...passos, 'explanation', ...(mudou.solution ?? [])]),
      )
      expect(cfg(item).mechanic).toBe(dados.mecanica)
      expect(cfg(item).momento).toBe(m)
      expect(cfg(item).tema).toBe(TEMA[aula] ?? '')
      expect(cfg(item).tema).toBe(temaRealizador(aula))
      for (const chavePasso of ['porque', 'revisao', 'fronteira']) {
        expect(item.config).not.toHaveProperty(chavePasso)
        expect(item.solution).not.toHaveProperty(chavePasso)
      }
    }
  })

  test('o que o protótipo mudou: R17 M1 mede o contorno; R27 M1 vale 6; R34 M1 parte de 300', () => {
    const r17 = RR2_AULAS[17]?.[0]
    const r27 = RR2_AULAS[27]?.[0]
    const r34 = RR2_AULAS[34]?.[0]
    if (!r17 || !r27 || !r34) throw new Error('Sem momento')
    expect(r17.config).toMatchObject({
      colunas: 6,
      linhas: 4,
      pedaco: { x: 3, y: 0, w: 3, h: 2 },
      contas: ['total', 'sobra'],
      registro: [2, 2],
      contorno: true,
      mede: 'contorno',
    })
    expect(r17.solution).not.toHaveProperty('diminui', expect.anything())
    expect((r17.solution as unknown as { proximos: readonly string[] }).proximos).toEqual([
      'Isso, 20 cm de contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
    ])
    expect(r27.config).toMatchObject({ unidade: 6, alvo: [3, 4] })
    expect(r34.config).toMatchObject({ base: 300, aumento: 20, desconto: 25 })
    expect((r34.solution as unknown as { falas: readonly string[] }).falas).toEqual([
      'A barra toda é 100% = 300. Aumente 20%: toque nas colunas novas.',
      'Duas colunas novas: 20%. Quanto é 20% de 300? Use o teclado.',
      'Isso: 20% de 300 é 60. Agora 300 + 60.',
      '300 aumentou para 360. A base mudou: toque em Nova barra.',
      'Agora 100% são 360. Tire 25%, um quarto: toque num quarto da barra.',
      'Você tirou um quarto. Quanto é 25% de 360?',
      'Isso: um quarto de 360 é 90. Agora 360 − 90.',
    ])
    // Os outros momentos com a mesma base continuam os da base (a R11 e a R20 não mudam).
    expect(RR2_AULAS[11]?.[0]?.config).toMatchObject({ colunas: 7, linhas: 5 })
    expect(RR2_AULAS[11]?.[0]?.config).not.toHaveProperty('mede')
    expect(RR2_AULAS[20]?.[0]?.config).toMatchObject({ base: 200 })
  })

  test('as falas, o plano, a previsão e a situação são os do protótipo', () => {
    for (const { item, proto } of todos()) {
      expect(item.prompt).toBe(proto.prompt)
      expect(item.hints[0]).toBe(proto.dica)
      expect(item.rever).toBe(proto.rever)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      const c = cfg(item)
      const s = sol(item)
      expect(c.plano).toEqual(proto.plano)
      expect(c.previsao).toEqual({ pergunta: proto.prever, opcoes: proto.opcoes })
      expect(s.previsao).toBe(proto.previsao)
      // Sem `perg1` no protótipo: a situação abre com a fala padrão do kit.
      expect(c.situacao).toEqual({
        contexto: proto.contexto,
        metodos: proto.metodos,
        pergunta: proto.pergunta,
        razoes: proto.razoes,
      })
      expect(s.situacao.metodo).toBe(proto.metodo)
      expect(s.situacao.falasMetodos).toEqual(proto.falasMetodos)
      expect(s.situacao.certa).toBe(proto.certa)
      expect(s.explanation).toBe(proto.festa)
      // A fala da razão certa é a festa do momento.
      expect(s.situacao.falas).toEqual(
        [0, 1, 2].map((i) => (i === proto.certa ? proto.festa : (proto.porques[i] ?? ''))),
      )
    }
  })

  test('cada momento é válido e sem erro editorial; a solução da situação não chega ao aluno', () => {
    for (const { item, proto } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: item.prompt,
        hints: item.hints,
        config: item.config,
        solution: item.solution,
      })
      const learner = JSON.stringify(toLearnerActivityInteraction(definition))
      expect(learner).not.toContain('"solution"')
      for (const privado of ['explanation', 'falas', 'falasMetodos', 'certa'])
        expect(learner).not.toContain(`"${privado}"`)
      for (const fala of [...proto.falasMetodos, ...Object.values(proto.porques)])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(proto.contexto))
    }
  })

  test('a jogada inicial não passa: pede a previsão', () => {
    for (const { item, vence } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const chave of ['porque', 'revisaoLinha', 'revisaoCorrecao', 'fronteiraCaso'])
        expect(start.play).not.toHaveProperty(chave)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toEqual({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
        summary: expect.any(String),
        marks: ['previsao'],
      })
      // Mesmo com o brinquedo certo, sem a previsão não passa.
      expect(check(item, vence).marks).toEqual(['previsao'])
    }
  })

  test('com a previsão e o brinquedo certo, abre a situação (marca `situacao`), com a comparação', () => {
    for (const { item, proto, vence } of todos()) {
      expect(check(item, pronto(vence, proto))).toEqual({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = proto.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
    }
  })

  test('um caminho que não serve devolve a sua fala; o certo devolve a dele e pede a razão', () => {
    for (const { item, proto, vence } of todos()) {
      const jogada = pronto(vence, proto)
      for (const [i, fala] of proto.falasMetodos.entries()) {
        if (i === proto.metodo) continue
        const tocou = { ...jogada, situacaoMetodo: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, situacaoMetodo: proto.metodo }
      expect(decides(item, jogada, achou)).toBe(true)
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: proto.falasMetodos[proto.metodo] as string,
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      expect(proto.falasMetodos[proto.metodo]).toContain('mesma matemática')
      // Com a previsão diferente, a comparação muda e o resto não.
      const outra = proto.previsao === 0 ? 1 : 0
      expect(check(item, { ...achou, previsao: outra }).marks).toEqual([
        'situacao',
        'situacao-razao',
        'previsao-diferente',
      ])
    }
  })

  test('uma razão errada devolve o seu porquê; a certa passa com a festa', () => {
    for (const { item, proto, vence } of todos()) {
      const achou = { ...pronto(vence, proto), situacaoMetodo: proto.metodo }
      const erradas = [0, 1, 2].filter((i) => i !== proto.certa)
      expect(Object.keys(proto.porques).map(Number)).toEqual(erradas)
      for (const i of erradas) {
        const escolheu = { ...achou, situacaoRazao: i }
        expect(decides(item, achou, escolheu)).toBe(true)
        expect(check(item, escolheu)).toEqual({
          result: 'not_yet',
          feedback: proto.porques[i] as string,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...achou, situacaoRazao: proto.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: proto.festa })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A razão certa sem o caminho não passa: pede o caminho de novo.
      expect(check(item, { ...pronto(vence, proto), situacaoRazao: proto.certa }).result).toBe(
        'not_yet',
      )
    }
  })

  test('os erros do brinquedo devolvem os porquês (depois da previsão), sem situação', () => {
    for (const { chave, item, proto } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: proto.previsao })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('situacao')
      }
    }
  })

  test('o porquê, a revisão, a fronteira e a situação fora dos limites não entram na jogada', () => {
    for (const { item } of todos()) {
      for (const patch of [
        { porque: 0 },
        { revisaoLinha: 0 },
        { fronteiraCaso: 0 },
        { situacaoMetodo: 3 },
        { situacaoRazao: 3 },
        { previsao: cfg(item).previsao.opcoes.length },
      ])
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
    }
  })
})

describe('R17 · o contorno medido de aula_con_area (`mede: contorno`)', () => {
  const m1 = RR2_AULAS[17]?.[0]
  if (!m1) throw new Error('Sem R17')
  const c = m1.config as unknown as Parameters<typeof areaFalaTirou>[0]
  const previsao = 1

  test('as lacunas perguntam o contorno: 20 antes e 20 depois de tirar o canto', () => {
    expect(areaContorno(c, false)).toBe(20)
    expect(areaContorno(c, true)).toBe(20)
    expect(areaBorda(c, true)).toHaveLength(20)
    expect(areaFalaAntes(c)).toBe('Primeiro o contorno: complete 6 + 4 + 6 + 4 no registro.')
    expect(areaFalaTirou(c)).toBe(
      'O canto saiu: a área diminuiu. Siga a borda nova: quanto mede o contorno agora?',
    )
  })

  test('as falas que guiam: o contorno, tirar o canto, a borda nova', () => {
    expect(check(m1, { previsao }).feedback).toBe(
      'Quanto mede o contorno do retângulo de 6 por 4? Complete o registro.',
    )
    expect(check(m1, { previsao, registro: [20] })).toMatchObject({
      feedback:
        'Isso, 20 cm de contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { previsao, tirou: true, registro: [20] }).feedback).toBe(areaFalaTirou(c))
    // Sem o contorno de antes, não se tira o canto.
    expect(() =>
      parseFaiscaGameState(m1.config, stateOf(m1, { tirou: true, registro: [] })),
    ).toThrow()
  })

  test('o que acende: a borda (contorno e a área que sobra) ou a borda nova', () => {
    const marcas = (registro: readonly number[]) =>
      check(m1, { previsao, tirou: registro.length > 1, registro }).marks ?? []
    expect(marcas([24])).toContain('contorno')
    expect(marcas([10])).toContain('contorno')
    expect(marcas([20, 18])).toContain('contorno')
    expect(marcas([20, 14])).toContain('borda-nova')
    expect(marcas([20, 15])).toContain('borda-nova')
    // Tirar não diminui o contorno: um número maior que a área não ganha a fala da área.
    expect(check(m1, { previsao, tirou: true, registro: [20, 30] }).feedback).toBe(
      'Siga a borda nova com o dedo e some cada trecho.',
    )
  })

  test('a opção fica desligada nas outras aulas; com ela, o contorno e um canto são exigidos', () => {
    for (const curso of [AULAS_INVENTOR_BASE[12], RR2_AULAS[11]])
      for (const item of curso ?? []) expect(item.config).not.toHaveProperty('mede')
    const semContador = { ...m1.config, contorno: undefined }
    expect(FaiscaGameConfigSchema.safeParse(semContador).success).toBe(false)
    const noMeio = { ...m1.config, pedaco: { x: 1, y: 0, w: 3, h: 2 } }
    expect(FaiscaGameConfigSchema.safeParse(noMeio).success).toBe(false)
    const comDiminui = FaiscaGameSolutionSchema.parse({ ...m1.solution, diminui: 'Tirar diminui.' })
    expect(faiscaGameSolutionIssue(FaiscaGameConfigSchema.parse(m1.config), comDiminui)).toBe(
      'Medindo o contorno, tirar não diminui: sem a fala `diminui`.',
    )
  })
})
