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
import { aulaConPistasPorque } from '../src/activity-games/explorador/k3'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { arqPitagorasFala } from '../src/activity-games/explorador/q1'
import {
  arqComReserva,
  arqFilas,
  arqListar,
  arqSeparadoresFala,
  arqTotalDeObjetos,
} from '../src/activity-games/explorador/q2'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import { RR3_AULAS } from '../src/activity-games/explorador/rr3-aulas'
import { CASOS_RV7 } from '../src/activity-games/explorador/rv7-casos'
import {
  visInducaoFala,
  visPolinomioFala,
  visRecorrenciaFala,
} from '../src/activity-games/explorador/w1'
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
 * O módulo 7 do Realizador (aulas 37 a 42) com o caso próprio (`explorador/rv7-casos.ts`, revisão
 * de 22/12/2026), conferido no catálogo que o curso usa (`AULAS_REALIZADOR`): cada momento é
 * válido; sem a previsão não começa; o brinquedo certo abre a situação nova, o caminho certo pede a
 * razão e a razão certa passa com a festa; os erros típicos dão a fala exata; nada da solução vai
 * para a tela; nenhuma dica, retorno, fala fixa ou previsão diz uma resposta ainda não dada; o caso
 * não repete o de outra faixa, de um protótipo nem de outra aula do Realizador; a mecânica dos
 * separadores cresceu só por acréscimo (`listar` e `reserva`); e os protótipos não mudam.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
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
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const raw = (x: unknown) => x as Record<string, unknown>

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

const AULAS = [37, 38, 39, 40, 41, 42] as const
const MECANICA: Readonly<Record<number, string>> = {
  37: 'aula_arq_pitagoras',
  38: 'aula_arq_separadores',
  39: 'aula_con_pistas',
  40: 'aula_vis_polinomio',
  41: 'aula_vis_recorrencia',
  42: 'aula_vis_inducao',
}
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ aula, m, chave: `${aula}-${m}`, item: momento(aula, m) })),
  )

const cartao = (forma: string, pintura: string) => ({ forma, pintura })
// Aula 42, momento 1: os cartões [7, 3, 9, 1, 5] postos na ordem 1, 3, 5, 7, 9.
const CAMADAS = [3, 1, 4, 0, 2]
const MAQUINA = [
  [1, 0],
  [2, 1],
  [3, 2],
]
const LISTA4 = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 6],
]
/** As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação). */
const VENCE: Readonly<Record<string, Patch>> = {
  '37-1': { hipotenusa: true, registro: [3136, 56] },
  '37-2': { hipotenusa: true, registro: [80] },
  '38-1': { lista: LISTA4, registro: [21] },
  '38-2': { seps: [0, 3], montou: true, registro: [28] },
  '39-1': { leu: true, olhou: true, conclusao: 'listrado', desenho: 'listrado' },
  '39-2': {
    cartoes: [
      cartao('circulo', 'liso'),
      cartao('circulo', 'listrado'),
      cartao('triangulo', 'liso'),
    ],
  },
  '40-1': { testados: [4], registro: [8, 12, 27] },
  '40-2': { testados: [4], registro: [21] },
  '41-1': { maquina: MAQUINA, registro: [11, 18, 29] },
  '41-2': { registro: [13, 20, 33] },
  '42-1': { camadas: CAMADAS, registro: [25] },
  '42-2': { camada: true, fechou: true, registro: [36] },
}

/** O passo do Realizador: a opção que acontece, o caminho certo, a razão certa e a festa. */
const PASSO: Readonly<
  Record<string, Readonly<{ previsao: number; metodo: number; certa: number; festa: string }>>
> = {
  '37-1': {
    previsao: 0,
    metodo: 1,
    certa: 0,
    festa: 'Isso! O outro lado é 56: 56 × 56 = 3136 = 4225 − 1089.',
  },
  '37-2': {
    previsao: 0,
    metodo: 2,
    certa: 1,
    festa: 'O outro lado é 80: 7921 − 1521 = 6400 = 80 × 80.',
  },
  '38-1': {
    previsao: 0,
    metodo: 1,
    certa: 0,
    festa:
      'Isso! Separadores iguais: 7 × 6 conta cada fila 2 vezes, então são 7 × 6 ÷ 2 = 21 filas.',
  },
  '38-2': {
    previsao: 1,
    metodo: 0,
    certa: 2,
    festa: 'Isso! Com 1 reservado em cada caixa, sobram 6 para a fila: 8 × 7 ÷ 2 = 28 jeitos.',
  },
  '39-1': {
    previsao: 0,
    metodo: 0,
    certa: 1,
    festa: 'Isso! A regra vale para todo quadrado: esse cartão é listrado.',
  },
  '39-2': {
    previsao: 1,
    metodo: 1,
    certa: 0,
    festa: 'Não precisa! Um liso pode ser de outra forma e respeitar a regra.',
  },
  '40-1': { previsao: 1, metodo: 0, certa: 2, festa: 'Isso! O resto é P(2) = 8 + 12 + 7 = 27.' },
  '40-2': {
    previsao: 1,
    metodo: 1,
    certa: 2,
    festa: 'O resto é P(2) = 8 + 10 + 3 = 21, sem fazer a divisão.',
  },
  '41-1': { previsao: 1, metodo: 1, certa: 0, festa: 'Isso! a₃ = 11, a₄ = 18 e a₅ = 29.' },
  '41-2': { previsao: 1, metodo: 0, certa: 1, festa: 'a₅ = 33: a sequência é 6, 7, 13, 20, 33.' },
  '42-1': { previsao: 0, metodo: 0, certa: 2, festa: 'Isso! 1 + 3 + 5 + 7 + 9 = 25 = 5².' },
  '42-2': {
    previsao: 1,
    metodo: 1,
    certa: 2,
    festa: 'k² + 2k + 1 = (k + 1)². Com k = 5: 25 + 11 = 36 = 6².',
  },
}

const hip = { hipotenusa: true }
const fila82 = { seps: [0, 3], montou: true }
const x2 = { testados: [4] }
const a4 = { maquina: MAQUINA.slice(0, 2) }
const fechou = { camada: true, fechou: true }
const pistas1 = { leu: true, olhou: true }
/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '37-1': [
    [
      {},
      'Um retângulo tem lado 33 e diagonal 65. Qual é o outro lado? Toque primeiro na hipotenusa.',
    ],
    [
      hip,
      'A diagonal é a hipotenusa. Os quadrados: 4225 e 1089. Quanto sobra para o quadrado do outro lado?',
    ],
    [{ ...hip, registro: [32] }, 'Isso tira os lados. Aqui são os quadrados, não os lados.'],
    [
      { ...hip, registro: [5314] },
      'Você somou. A diagonal tem o quadrado maior: tire dela o quadrado do lado.',
    ],
    [
      { ...hip, registro: [3000] },
      'Confira a subtração: o quadrado da diagonal menos o quadrado do lado.',
    ],
    [
      { ...hip, registro: [3136] },
      'O quadrado do outro lado tem área 3136. Que número vezes ele mesmo dá 3136?',
    ],
    [{ ...hip, registro: [3136, 32] }, '32 = 65 − 33 tira os lados. 32 × 32 = 1024, não 3136.'],
    [{ ...hip, registro: [3136, 50] }, '50 × 50 = 2500: falta para 3136.'],
    [{ ...hip, registro: [3136, 60] }, '60 × 60 = 3600: passou de 3136.'],
    [{ ...hip, registro: [3136, 70] }, 'Um cateto é menor que a hipotenusa 65.'],
  ],
  '37-2': [
    [hip, 'A diagonal 89 é a hipotenusa. Quanto mede o outro lado?'],
    [
      { ...hip, registro: [50] },
      '89 − 39 = 50 tira os lados. 50 × 50 = 2500, e o quadrado do outro lado é 7921 − 1521.',
    ],
    [{ ...hip, registro: [39] }, '39 é o lado que já está no retângulo. Falta o outro lado.'],
    [{ ...hip, registro: [70] }, '70 × 70 = 4900, mas o quadrado do outro lado é 7921 − 1521.'],
    [{ ...hip, registro: [95] }, 'Um cateto é menor que a hipotenusa 89.'],
  ],
  '38-1': [
    [
      {},
      'Ponha os 2 separadores na fila e monte 4 filas diferentes: toque num separador e depois numa posição.',
    ],
    [{ lista: LISTA4.slice(0, 1) }, 'Nova: 0, 0, 5. Monte outra fila.'],
    [{ lista: LISTA4.slice(0, 3) }, 'Nova: 1, 1, 3. Monte outra fila.'],
    [
      { lista: LISTA4 },
      'Já são 4 filas diferentes, e há muitas mais. Agora conte sem listar: 7 posições, escolha 2. 7 × 6 ÷ 2 = ?',
    ],
    [
      { lista: LISTA4, registro: [42] },
      '7 × 6 = 42 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    ],
    [{ lista: LISTA4, registro: [49] }, '7 × 7 deixa os 2 separadores na mesma posição. Não pode.'],
    [
      { lista: LISTA4, registro: [4] },
      '4 são as filas da sua lista. A conta é de todas as filas possíveis.',
    ],
    [
      { lista: LISTA4, registro: [15] },
      '15 seria com 6 posições. Conte as posições da fila: objetos e separadores.',
    ],
    [
      { lista: LISTA4, registro: [10] },
      '10 seria com 5 posições, só os objetos. Os separadores também ocupam posição.',
    ],
    [
      { lista: LISTA4, registro: [20] },
      'Cada fila é uma escolha de 2 posições para os separadores. Trocar os dois não faz fila nova.',
    ],
  ],
  '38-2': [
    [
      {},
      'Agora 9 objetos e pelo menos 1 em cada caixa: sobram 6 para 8 posições. Monte uma fila com os 2 separadores.',
    ],
    [fila82, 'Esta fila é a distribuição 1, 3, 5. Quantas filas diferentes existem?'],
    [
      { ...fila82, registro: [56] },
      '8 × 7 = 56 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { ...fila82, registro: [55] },
      '55 põe os 9 na fila, com caixa vazia. Aqui 3 já estão reservados.',
    ],
    [{ ...fila82, registro: [64] }, '8 × 8 deixa os 2 separadores na mesma posição. Não pode.'],
    [
      { ...fila82, registro: [21] },
      '21 seria com 7 posições. Sobram 6 objetos, e a fila tem 8 posições.',
    ],
    [{ ...fila82, registro: [36] }, '36 seria com 9 posições. Os reservados não entram na fila.'],
    [
      { ...fila82, registro: [30] },
      'Conte as posições da fila e escolha 2 para os separadores. Trocar os dois não faz fila nova.',
    ],
  ],
  '39-1': [
    [{}, 'Comece pelo plano: toque na placa e leia a regra.'],
    [{ leu: true }, 'A regra: todo quadrado é listrado. Agora toque no cartão.'],
    [pistas1, 'O cartão é um quadrado. Como ele é por dentro?'],
    [
      { ...pistas1, conclusao: 'liso' },
      'Liso iria contra a regra: ela fala de todos os quadrados.',
    ],
    [
      { ...pistas1, conclusao: 'nao' },
      'Dá para saber: a regra cobre todo quadrado, e o cartão é um quadrado.',
    ],
    [
      { ...pistas1, conclusao: 'listrado' },
      'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
    ],
    [
      { ...pistas1, conclusao: 'listrado', desenho: 'liso' },
      'O registro repete a conclusão: pela regra, um quadrado não pode ser liso.',
    ],
  ],
  '39-2': [
    [{}, 'Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra.'],
    [{ cartoes: [cartao('circulo', 'listrado')] }, 'Quebra a regra: todo círculo é liso.'],
    [{ cartoes: [cartao('circulo', 'liso')] }, 'Respeita a regra: é círculo e liso.'],
    [
      {
        cartoes: [
          cartao('circulo', 'liso'),
          cartao('circulo', 'listrado'),
          cartao('quadrado', 'listrado'),
        ],
      },
      'Respeita a regra: ela só fala de círculos. Teste outras formas lisas.',
    ],
  ],
  '40-1': [
    [{ testados: [0] }, visPolinomioFala.x(0)],
    [{ testados: [0, 3] }, visPolinomioFala.x(3)],
    [x2, 'Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?'],
    [{ ...x2, registro: [6] }, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
    [{ ...x2, registro: [5] }, '2³ não é 2 + 3: são três fatores 2 multiplicados.'],
    [{ ...x2, registro: [9] }, 'A potência 2³ multiplica o 2 por ele mesmo, três vezes.'],
    [{ ...x2, registro: [8] }, 'Isso: 2³ = 8. E a parcela 6x, com x = 2?'],
    [{ ...x2, registro: [8, 62] }, '6x é 6 vezes x, não o número 62.'],
    [{ ...x2, registro: [8, 8] }, '6x é uma multiplicação: 6 vezes x, não 6 mais x.'],
    [{ ...x2, registro: [8, 36] }, '6x não é 6 elevado a x: é 6 vezes x.'],
    [{ ...x2, registro: [8, 10] }, 'Na parcela 6x, multiplique o coeficiente 6 pelo valor de x.'],
    [{ ...x2, registro: [8, 12] }, 'Isso. Agora some as três parcelas.'],
    [{ ...x2, registro: [8, 12, 19] }, 'Faltou a parcela 2³: são três parcelas.'],
    [{ ...x2, registro: [8, 12, 20] }, 'Faltou o 7: o termo constante também entra.'],
    [{ ...x2, registro: [8, 12, 15] }, 'Faltou a parcela 6 · 2: são três parcelas.'],
    [{ ...x2, registro: [8, 12, 28] }, 'Some as três parcelas do registro, com o 7 do fim.'],
  ],
  '40-2': [
    [{ testados: [5] }, visPolinomioFala.x(5)],
    [x2, 'Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.'],
    [{ ...x2, registro: [9] }, '9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.'],
    [{ ...x2, registro: [27] }, '27 era o resto de x³ + 6x + 7. Aqui as parcelas mudaram.'],
    [{ ...x2, registro: [19] }, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
    [{ ...x2, registro: [63] }, '5x é 5 vezes x, não o número 52.'],
    [{ ...x2, registro: [11] }, 'Confira as três parcelas em x = 2: x³, 5x e o 3 do fim.'],
    [{ ...x2, registro: [18] }, 'Faltou o 3: o termo constante também entra.'],
    [{ ...x2, registro: [24] }, 'Troque x por 2 em cada parcela de x³ + 5x + 3 e some.'],
  ],
  '41-1': [
    [
      { maquina: [[1, null]] },
      'a₁ = 4 e a₂ = 7. Leve à máquina os dois termos que geram o próximo.',
    ],
    [{ maquina: [[1, 0]] }, visRecorrenciaFala.cheia(2)],
    [{ maquina: [[1, 0]], registro: [3] }, 'A máquina soma, não subtrai.'],
    [{ maquina: [[1, 0]], registro: [47] }, '47 junta os algarismos. A máquina soma os dois.'],
    [{ maquina: [[1, 0]], registro: [74] }, '74 junta os algarismos. A máquina soma os dois.'],
    [
      { maquina: [[1, 0]], registro: [14] },
      '14 = 7 + 7: somou o a₂ com ele mesmo. São dois termos.',
    ],
    [
      { maquina: [[1, 0]], registro: [12] },
      'Some as duas entradas da máquina e confira o resultado.',
    ],
    [
      { maquina: [[1, 0]], registro: [11] },
      'Isso: a₃ = 11. Agora o a₄: quais dois termos vão para a máquina?',
    ],
    [{ ...a4, registro: [11] }, visRecorrenciaFala.cheia(3)],
    [{ ...a4, registro: [11, 4] }, 'A máquina soma, não subtrai.'],
    [{ ...a4, registro: [11, 22] }, '22 = 11 + 11: somou o a₃ com ele mesmo. São dois termos.'],
    [
      { ...a4, registro: [11, 15] },
      '15 = 11 + 4: pulou o a₂. A regra usa os dois vizinhos de trás.',
    ],
    [
      { ...a4, registro: [11, 18] },
      'Isso: a₄ = 18. Agora o a₅: quais dois termos vão para a máquina?',
    ],
    [{ maquina: MAQUINA, registro: [11, 18, 7] }, 'A máquina soma, não subtrai.'],
    [
      { maquina: MAQUINA, registro: [11, 18, 36] },
      '36 = 18 + 18: somou o a₄ com ele mesmo. São dois termos.',
    ],
    [
      { maquina: MAQUINA, registro: [11, 18, 25] },
      '25 = 18 + 7: pulou o a₃. A regra usa os dois vizinhos de trás.',
    ],
    [
      { maquina: MAQUINA, registro: [11, 18, 30] },
      'Some as duas entradas da máquina e confira o resultado.',
    ],
  ],
  '41-2': [
    [
      { registro: [14] },
      '14 = 7 + 7: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [1] }, '1 = 7 − 6: a regra soma, não subtrai.'],
    [{ registro: [12] }, 'Some os dois termos logo antes do a₃.'],
    [{ registro: [13] }, 'Isso: a₃ = 13. E o a₄?'],
    [
      { registro: [13, 26] },
      '26 = 13 + 13: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [13, 19] }, '19 = 13 + 6: pulou o a₂. Use os dois termos logo antes do a₄.'],
    [{ registro: [13, 6] }, '6 = 13 − 7: a regra soma, não subtrai.'],
    [{ registro: [13, 21] }, 'Some os dois termos logo antes do a₄.'],
    [{ registro: [13, 20] }, 'Isso: a₄ = 20. E o a₅?'],
    [
      { registro: [13, 20, 40] },
      '40 = 20 + 20: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [13, 20, 27] }, '27 = 20 + 7: pulou o a₃. Use os dois termos logo antes do a₅.'],
    [{ registro: [13, 20, 7] }, '7 = 20 − 13: a regra soma, não subtrai.'],
    [{ registro: [13, 20, 34] }, 'Some os dois termos logo antes do a₅.'],
  ],
  '42-1': [
    [{ camadas: [3] }, visInducaoFala.cabe(1)],
    [{ camadas: [3, 1] }, visInducaoFala.cabe(2)],
    [{ camadas: CAMADAS }, 'Lado 5! Quantos quadradinhos somam as 5 camadas? Use o teclado.'],
    [
      { camadas: CAMADAS, registro: [10] },
      '10 = 5 + 5 só conta dois lados. Conte todos os quadradinhos.',
    ],
    [
      { camadas: CAMADAS, registro: [9] },
      '9 é só a última camada. Some todas, ou conte o quadrado.',
    ],
    [{ camadas: CAMADAS, registro: [16] }, '16 é o quadrado 4 × 4: falta a camada 9.'],
    [{ camadas: CAMADAS, registro: [30] }, '30 = 5 × 6: confira quantas colunas o quadrado tem.'],
    [
      { camadas: CAMADAS, registro: [24] },
      'Conte os quadradinhos do quadrado pronto, linha por linha.',
    ],
  ],
  '42-2': [
    [{}, 'O quadrado antigo tem lado k = 5. Qual camada leva ao lado k + 1?'],
    [{ camada: true }, visInducaoFala.camadaCerta],
    [fechou, 'k² + 2k + 1 = (k + 1)². Confira com k = 5: quanto dá 25 + 11?'],
    [{ ...fechou, registro: [35] }, '25 + 10 esquece o canto: a camada tem 11.'],
    [{ ...fechou, registro: [26] }, '26 = 25 + 1: a camada nova tem 11 quadradinhos, não 1.'],
    [
      { ...fechou, registro: [30] },
      '30 = 25 + 5 cobre um braço só: a camada tem dois braços e o canto.',
    ],
    [{ ...fechou, registro: [11] }, '11 é só a camada nova. Some a parte antiga também.'],
    [{ ...fechou, registro: [37] }, 'Some a parte antiga com a camada nova.'],
  ],
}

/**
 * As respostas de cada momento: os números certos das lacunas, o resultado e os dados que a tela
 * já mostra antes (a fala do começo e o que está à vista).
 */
const RESPOSTAS: Readonly<
  Record<string, Readonly<{ lacunas: readonly number[]; fim: number; dados: readonly number[] }>>
> = {
  '37-1': { lacunas: [3136, 56], fim: 56, dados: [33, 65, 4225, 1089] },
  '37-2': { lacunas: [80], fim: 80, dados: [39, 89, 7921, 1521] },
  '38-1': { lacunas: [21], fim: 21, dados: [2, 4, 7, 6] },
  '38-2': { lacunas: [28], fim: 28, dados: [9, 1, 6, 8, 2, 3] },
  '40-1': { lacunas: [8, 12, 27], fim: 27, dados: [6, 7, 2, 3] },
  '40-2': { lacunas: [21], fim: 21, dados: [5, 3, 2, 6, 7] },
  '41-1': { lacunas: [11, 18, 29], fim: 29, dados: [4, 7] },
  '41-2': { lacunas: [13, 20, 33], fim: 33, dados: [6, 7, 4] },
  '42-1': { lacunas: [25], fim: 25, dados: [1, 3, 5, 7, 9] },
  '42-2': { lacunas: [36], fim: 36, dados: [5, 1, 2, 6, 25, 11, 10, 26] },
}
const diz = (texto: string, n: number) =>
  new RegExp(`(?<![\\d.,])${n}(?![\\d]|[.,]\\d)`).test(texto)
/** As respostas que este texto não pode dizer, sabendo quantas lacunas já foram preenchidas. */
function proibidas(chave: string, preenchidas: number) {
  const r = RESPOSTAS[chave]
  if (!r) throw new Error(`Sem respostas: ${chave}`)
  const ditas = new Set([...r.dados, ...r.lacunas.slice(0, preenchidas)])
  return [...new Set([...r.lacunas.slice(preenchidas), r.fim])].filter((n) => !ditas.has(n))
}
function semResposta(chave: string, preenchidas: number, textos: readonly string[], onde: string) {
  for (const texto of textos)
    for (const n of proibidas(chave, preenchidas))
      expect({ onde, texto, diz: diz(texto, n) }).toEqual({ onde, texto, diz: false })
}
/** As falas fixas das mecânicas no caminho certo, com quantas lacunas já estão preenchidas. */
const CAMINHO: Readonly<Record<string, readonly (readonly [Patch, number])[]>> = {
  '37-1': [
    [{}, 0],
    [hip, 0],
    [{ ...hip, registro: [3136] }, 1],
  ],
  '37-2': [
    [{}, 0],
    [hip, 0],
  ],
  '38-1': [
    [{}, 0],
    ...[1, 2, 3].map((k) => [{ lista: LISTA4.slice(0, k) }, 0] as const),
    [{ lista: LISTA4 }, 0],
  ],
  '38-2': [
    [{}, 0],
    [fila82, 0],
  ],
  '40-1': [
    [{}, 0],
    ...[0, 1, 2, 3, 5].map((i) => [{ testados: [i] }, 0] as const),
    [x2, 0],
    [{ ...x2, registro: [8] }, 1],
    [{ ...x2, registro: [8, 12] }, 2],
  ],
  '40-2': [
    [{}, 0],
    [{ testados: [3] }, 0],
    [x2, 0],
  ],
  '41-1': [
    [{}, 0],
    [{ maquina: [[1, 0]] }, 0],
    [{ maquina: [[1, 0]], registro: [11] }, 1],
    [{ ...a4, registro: [11] }, 1],
    [{ ...a4, registro: [11, 18] }, 2],
    [{ maquina: MAQUINA, registro: [11, 18] }, 2],
  ],
  '41-2': [
    [{}, 0],
    [{ registro: [13] }, 1],
    [{ registro: [13, 20] }, 2],
  ],
  '42-1': [[{}, 0], ...CAMADAS.map((_, k) => [{ camadas: CAMADAS.slice(0, k + 1) }, 0] as const)],
  '42-2': [
    [{}, 0],
    [{ camada: true }, 0],
    [fechou, 0],
  ],
}

/** Os campos que formam o caso (a config sem o que é só da faixa ou da tela). */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'situacao',
  'porque',
  'momento',
  'semAntecipar',
])
const casoDe = (item: AulaFaiscaMomento) => {
  const c = raw(item.config)
  // No quadrado por camadas, o caso é o lado: os mesmos ímpares em outra ordem são o mesmo caso.
  const valor = (k: string) =>
    k === 'cartoes' && Array.isArray(c[k]) ? (c[k] as unknown[]).length : c[k]
  return JSON.stringify(
    Object.keys(c)
      .filter((k) => !SO_DA_FAIXA.has(k))
      .sort()
      .map((k) => [k, valor(k)]),
  )
}
const OUTRAS: Readonly<Record<string, Readonly<Record<number, readonly unknown[]>>>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  'arquiteto (protótipo)': AULAS_ARQUITETO_BASE,
  visionario: AULAS_VISIONARIO,
  'visionario (protótipo)': AULAS_VISIONARIO_BASE,
  'realizador (protótipo)': AULAS_REALIZADOR_BASE,
}
const iguais = (aula: number, item: AulaFaiscaMomento) => [
  ...Object.entries(OUTRAS).flatMap(([faixa, aulas]) =>
    Object.entries(aulas).flatMap(([a, momentos]) =>
      (momentos as AulaFaiscaMomento[])
        .map((m, i) => (casoDe(m) === casoDe(item) ? `${faixa}/${a}/${i + 1}` : null))
        .filter((x): x is string => x !== null),
    ),
  ),
  // As outras aulas do Realizador.
  ...Object.entries(AULAS_REALIZADOR).flatMap(([a, momentos]) =>
    Number(a) === aula
      ? []
      : momentos
          .map((m, i) => (casoDe(m) === casoDe(item) ? `realizador/${a}/${i + 1}` : null))
          .filter((x): x is string => x !== null),
  ),
]

describe('Realizador, módulo 7 (aulas 37 a 42): o caso próprio de cada momento', () => {
  test('as seis aulas têm caso nos dois momentos, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_RV7).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) {
      const casos = CASOS_RV7[aula] ?? []
      expect(casos).toHaveLength(2)
      for (const caso of casos) expect(caso).not.toBeNull()
    }
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const caso = CASOS_RV7[aula]?.[m - 1]
      if (caso?.prompt) expect(item.prompt).toBe(caso.prompt)
      expect(item.hints).toEqual(caso?.hints as readonly string[])
    }
  })

  test('cada momento é válido, com a fala do começo da mecânica e a solução fora da tela', () => {
    for (const { chave, item } of todos()) {
      const c = FaiscaGameConfigSchema.parse(item.config)
      const s = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(c, s)).toBeNull()
      expect(faiscaGameHasCheckButton(c)).toBe(false)
      for (const chaveDoPasso of ['porque', 'revisao', 'fronteira'])
        expect(raw(item.config)[chaveDoPasso]).toBeUndefined()
      // O prompt é a primeira fala do brinquedo, depois da previsão.
      const comeco = check(item, { previsao: PASSO[chave]?.previsao })
      expect(comeco.feedback).toBe(item.prompt)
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
        'registro',
        'outroLado',
        'filas',
        'resto',
        'termos',
        'total',
        'conclusao',
        'desenho',
      ])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of sol(item).situacao.falasMetodos) expect(learner).not.toContain(fala)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).situacao.contexto)
    }
  })

  test('a previsão e a situação nova têm a forma certa; a fala da razão certa é a festa', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const passo = PASSO[chave]
      const caso = CASOS_RV7[aula]?.[m - 1]
      if (!passo || !caso?.prever || !caso.situacao) throw new Error(`Sem passo: ${chave}`)
      expect(s.explanation).toBe(passo.festa)
      expect(s.previsao).toBe(passo.previsao)
      expect(s.previsao).toBe(caso.prever.certo)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.previsao).toEqual({ pergunta: caso.prever.pergunta, opcoes: caso.prever.opcoes })
      expect(c.situacao).toEqual({
        contexto: caso.situacao.contexto,
        metodos: caso.situacao.metodos.map((x) => x.t),
        pergunta: caso.situacao.pergunta,
        razoes: caso.situacao.razoes.map((x) => x.t),
      })
      expect(s.situacao.metodo).toBe(passo.metodo)
      expect(s.situacao.certa).toBe(passo.certa)
      expect(s.situacao.falasMetodos).toEqual(caso.situacao.metodos.map((x) => x.fala))
      // O caminho certo usa a mesma matemática (ou ideia) da aula; um dos outros é o da vida.
      expect(s.situacao.falasMetodos[s.situacao.metodo]).toMatch(
        /^É a mesma (matemática|ideia) da aula/,
      )
      expect(s.situacao.falasMetodos.some((f) => /^Faz sentido /.test(f))).toBe(true)
      // A fala da razão certa é a festa; as outras dizem o porquê, e as três são diferentes.
      expect(s.situacao.falas[s.situacao.certa]).toBe(s.explanation)
      expect(caso.situacao.razoes[s.situacao.certa]?.porque).toBe('')
      for (const [i, razao] of caso.situacao.razoes.entries())
        if (i !== s.situacao.certa) expect(s.situacao.falas[i]).toBe(razao.porque)
      expect(new Set(s.situacao.falas).size).toBe(3)
      expect(c.plano.length).toBeGreaterThanOrEqual(2)
    }
    // O caminho certo e a razão certa mudam de lugar entre os momentos.
    expect(new Set(todos().map(({ item }) => sol(item).situacao.metodo)).size).toBe(3)
    expect(new Set(todos().map(({ item }) => sol(item).situacao.certa)).size).toBe(3)
    // O plano acompanha o caso.
    expect(cfg(momento(38, 1)).plano).toEqual([
      'Pôr os separadores',
      'Listar 4 filas',
      'Contar sem listar',
    ])
    expect(cfg(momento(42, 1)).plano).toEqual(['Camada nova em L', 'Até o lado 5', 'Somar tudo'])
    expect(cfg(momento(42, 2)).plano).toEqual([
      'Camada nova',
      'Fechar o quadrado',
      'Conferir com k = 5',
    ])
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caminho', () => {
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave]
      const passo = PASSO[chave]
      if (!vence || !passo) throw new Error(`Sem jogada: ${chave}`)
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
        marks: ['previsao'],
      })
      expect(check(item, vence)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, { ...vence, previsao: passo.previsao })).toEqual({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = passo.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
    }
  })

  test('o caminho errado devolve a fala dele; o certo pede a razão; a errada, o porquê; a certa passa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item).situacao
      const passo = PASSO[chave]
      if (!passo) throw new Error(chave)
      const jogada = { ...VENCE[chave], previsao: passo.previsao }
      for (const i of [0, 1, 2].filter((k) => k !== s.metodo)) {
        const metodo = { ...jogada, situacaoMetodo: i }
        expect(check(item, metodo)).toEqual({
          result: 'not_yet',
          feedback: s.falasMetodos[i]!,
          summary: expect.any(String),
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, metodo)).toBe(true)
      }
      const achou = { ...jogada, situacaoMetodo: s.metodo }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: s.falasMetodos[s.metodo]!,
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.certa)) {
        const razao = { ...achou, situacaoRazao: i }
        expect(check(item, razao)).toEqual({
          result: 'not_yet',
          feedback: s.falas[i]!,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, razao)).toBe(true)
      }
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: passo.festa })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a situação', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const resultado = check(item, { ...patch, previsao: sol(item).previsao })
        expect({ chave, patch, feedback: resultado.feedback }).toEqual({
          chave,
          patch,
          feedback: fala,
        })
        expect(resultado.result).toBe('not_yet')
        expect(resultado.marks ?? []).not.toContain('situacao')
      }
    }
    // O porquê de cada linha da fábrica (39, momento 2) é o da mecânica.
    expect(
      aulaConPistasPorque(
        { forma: 'circulo', pintura: 'liso' },
        cartao('triangulo', 'liso') as never,
      ),
    ).toBe('Respeita a regra, é liso e não é círculo.')
  })

  test('nenhuma dica, retorno, fala fixa ou previsão diz uma resposta ainda não dada', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      if (aula === 39) {
        // As pistas: no momento 1 a 1ª e a 2ª fala só leem a placa (pública); daí em diante, nada
        // diz a pintura do cartão. No momento 2, nada diz “não precisa”.
        const s = raw(item.solution)
        const retornos = [
          ...((s.conclusao as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
          ...((s.desenho as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
        ].map((e) => e.fala)
        const falas = (s.falas as string[]).slice(m === 1 ? 2 : 0)
        const dica = typeof s.dica === 'string' ? [s.dica] : []
        for (const texto of [...item.hints, c.previsao.pergunta, ...retornos, ...falas, ...dica]) {
          if (m === 1) expect(texto, chave).not.toMatch(/\blistrado\b/)
          expect(texto, chave).not.toMatch(/não precisa/i)
        }
        continue
      }
      const s = sol(item)
      semResposta(chave, 0, item.hints, `${chave} dica`)
      semResposta(chave, 0, [c.previsao.pergunta, ...c.previsao.opcoes], `${chave} previsão`)
      semResposta(chave, 0, [item.prompt], `${chave} começo`)
      for (const [k, lacuna] of (s.registro ?? []).entries())
        semResposta(
          chave,
          k,
          [
            ...(lacuna.erros ?? []).map((erro) => erro.fala),
            ...(lacuna.outro ? [lacuna.outro] : []),
          ],
          `${chave} lacuna ${k + 1}`,
        )
      for (const [patch, preenchidas] of CAMINHO[chave] ?? []) {
        const fala = check(item, { ...patch, previsao: s.previsao }).feedback
        semResposta(chave, preenchidas, [fala], `${chave} fala fixa ${JSON.stringify(patch)}`)
      }
    }
    // O momento 1 não diz a resposta do momento 2 da mesma aula.
    for (const [aula, resposta] of [
      [37, 80],
      [38, 28],
      [40, 21],
      [41, 33],
      [42, 36],
    ] as const) {
      const m1 = momento(aula, 1)
      const textos = [
        ...m1.hints,
        cfg(m1).previsao.pergunta,
        ...(sol(m1).registro ?? []).flatMap((l) => [
          ...(l.erros ?? []).map((e) => e.fala),
          l.outro ?? '',
        ]),
      ]
      for (const texto of textos)
        expect({ aula, texto, diz: diz(texto, resposta) }).toEqual({ aula, texto, diz: false })
    }
  })

  test('o "No vídeo:" é o do Realizador quando o coordenador já o copiou para o core', () => {
    for (const { aula, m, item } of todos()) {
      if (!REVER_DO_REALIZADOR[aula]) continue
      expect(item.rever).toBe(REVER_DO_REALIZADOR[aula]?.[m - 1] as string)
      expect(item.rever).not.toMatch(/\d/)
    }
  })

  test('o caso não repete o de outra faixa, de um protótipo nem de outra aula do Realizador', () => {
    for (const { aula, chave, item } of todos())
      expect({ chave, iguais: iguais(aula, item) }).toEqual({ chave, iguais: [] })
    for (const aula of AULAS) expect(casoDe(momento(aula, 1))).not.toBe(casoDe(momento(aula, 2)))
  })

  test('`semAntecipar` só no Pitágoras (aula 37); os protótipos seguem sem ele', () => {
    for (const m of [1, 2] as const) expect(raw(momento(37, m).config).semAntecipar).toBe(true)
    for (const aula of [38, 39, 40, 41, 42])
      for (const m of [1, 2] as const)
        expect(raw(momento(aula, m).config)).not.toHaveProperty('semAntecipar')
    for (const aula of AULAS)
      for (const item of AULAS_REALIZADOR_BASE[aula] ?? [])
        expect(raw(item.config)).not.toHaveProperty('semAntecipar')
    expect(arqPitagorasFala.comeco({ momento: 1, lado: 33, diagonal: 65 })).toBe(
      momento(37, 1).prompt,
    )
  })

  test('separadores: `listar` e `reserva` são acréscimos; sem eles, tudo como antes', () => {
    const r1 = raw(momento(38, 1).config)
    const r2 = raw(momento(38, 2).config)
    expect(arqListar({ objetos: 5, listar: 4 })).toBe(4)
    expect(arqListar({ objetos: 2 })).toBe(6)
    expect(arqFilas({ objetos: 5 })).toBe(21)
    expect(arqFilas({ objetos: 6 })).toBe(28)
    expect(arqTotalDeObjetos({ objetos: 6, reserva: 1 })).toBe(9)
    expect(arqTotalDeObjetos({ objetos: 4 })).toBe(4)
    expect(arqComReserva({ reserva: 1 }, [0, 2, 4])).toEqual([1, 3, 5])
    expect(arqComReserva({}, [0, 2, 4])).toEqual([0, 2, 4])
    // Sem os campos novos, as falas de sempre (o Arquiteto 19 e o Visionário 11 não mudam).
    const arq1 = AULAS_ARQUITETO[19]?.[0]
    const arq2 = AULAS_ARQUITETO[19]?.[1]
    if (!arq1 || !arq2) throw new Error('Sem o Arquiteto 19')
    for (const item of [arq1, arq2]) {
      expect(raw(item.config)).not.toHaveProperty('listar')
      expect(raw(item.config)).not.toHaveProperty('reserva')
    }
    expect(arqSeparadoresFala.comeco(arq1.config as never)).toBe(
      'Ponha os 2 separadores na fila: toque num separador e depois numa posição.',
    )
    expect(arqSeparadoresFala.todas(arq1.config as never)).toBe(
      'Todas na lista! Agora conte sem listar: 4 posições, escolha 2. 4 × 3 ÷ 2 = ?',
    )
    expect(arqSeparadoresFala.comeco(arq2.config as never)).toBe(
      'Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores.',
    )
    // O que a config recusa: mais de 4 objetos sem os campos, cada campo fora do seu momento,
    // listar todas, e a lista do momento 1 com mais de 6 filas.
    const recusa = (patch: Patch, base: Patch) =>
      expect(FaiscaGameConfigSchema.safeParse({ ...base, ...patch }).success).toBe(false)
    recusa({ listar: undefined }, r1)
    recusa({ reserva: undefined }, r2)
    recusa({ listar: 4 }, r2)
    recusa({ reserva: 1 }, r1)
    recusa({ objetos: 2, listar: 6 }, r1)
    recusa({ objetos: 4, listar: undefined }, r1)
    recusa({ objetos: 7 }, r2)
    expect(FaiscaGameConfigSchema.safeParse(r1).success).toBe(true)
    expect(FaiscaGameConfigSchema.safeParse(r2).success).toBe(true)
    // A lista de 4 decide; a 3ª ainda não.
    const m1 = momento(38, 1)
    expect(decides(m1, { lista: LISTA4.slice(0, 2) }, { lista: LISTA4.slice(0, 3) })).toBe(false)
    expect(decides(m1, { lista: LISTA4.slice(0, 3) }, { lista: LISTA4 })).toBe(true)
    // Mais filas que o `listar` ou o registro antes da lista não entram.
    expect(() =>
      parseFaiscaGameState(m1.config, stateOf(m1, { lista: [...LISTA4, [3, 4]] })),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(m1.config, stateOf(m1, { lista: LISTA4.slice(0, 3), registro: [21] })),
    ).toThrow()
    // A fila do momento 2 vai até a 8ª posição.
    const m2 = momento(38, 2)
    expect(() =>
      parseFaiscaGameState(m2.config, stateOf(m2, { seps: [6, 7], montou: true })),
    ).not.toThrow()
    expect(() =>
      parseFaiscaGameState(m2.config, stateOf(m2, { seps: [6, 8], montou: true })),
    ).toThrow()
    expect(raw(m2.solution).realce).toEqual([])
  })

  test('os protótipos (AULAS_REALIZADOR_BASE) continuam os mesmos', () => {
    for (const aula of [37, 38, 40, 41, 42])
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR3_AULAS[aula] as never)
    expect(AULAS_REALIZADOR_BASE[39]).toBe(RR1_AULAS[39] as never)
    for (const aula of AULAS) expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    const base = (aula: number, m: number) => raw(AULAS_REALIZADOR_BASE[aula]?.[m]?.config)
    expect(base(37, 0)).toMatchObject({ lado: 10, diagonal: 26 })
    expect(base(37, 1)).toMatchObject({ lado: 20, diagonal: 52 })
    expect(base(38, 0)).toMatchObject({ objetos: 2 })
    expect(base(38, 1)).toMatchObject({ objetos: 4 })
    expect(base(39, 0)).toMatchObject({ regra: { forma: 'triangulo', pintura: 'listrado' } })
    expect(base(39, 1)).toMatchObject({ regra: { forma: 'triangulo', pintura: 'listrado' } })
    expect(base(40, 0)).toMatchObject({ linear: 2, constante: 5 })
    expect(base(40, 1)).toMatchObject({ linear: 4, constante: 4 })
    expect(base(41, 0)).toMatchObject({ a1: 1, a2: 3 })
    expect(base(41, 1)).toMatchObject({ a1: 1, a2: 4 })
    expect(base(42, 0)).toMatchObject({ cartoes: [5, 1, 11, 3, 13, 7, 9] })
    expect(base(42, 1)).toMatchObject({ k: 4 })
  })
})
