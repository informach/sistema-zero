import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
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
import { arqCandidatosFala, arqRegrasFala } from '../src/activity-games/explorador/q1'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import {
  visInducaoFala,
  visPolinomioFala,
  visRecorrenciaFala,
} from '../src/activity-games/explorador/w1'
import { W1_AULAS } from '../src/activity-games/explorador/w1-aulas'
import { WR1_AULAS } from '../src/activity-games/explorador/wr1-aulas'
import { CASOS_WV2 } from '../src/activity-games/explorador/wv2-casos'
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
 * O módulo 2 do Visionário (aulas 6 a 10) com o caso próprio (`explorador/wv2-casos.ts`, revisão
 * de 22/12/2026), conferido no catálogo que o curso usa (`AULAS_VISIONARIO`): cada momento é
 * válido, a jogada certa pede a fronteira e passa com a festa, os erros típicos dão a fala exata,
 * a previsão e a fronteira têm a forma certa, nada da solução vai para a tela, nenhuma dica,
 * retorno, fala fixa ou previsão diz uma resposta ainda não dada, nenhum caso repete o de outra
 * faixa ou de outra aula do Visionário, e os protótipos (`AULAS_VISIONARIO_BASE`) não mudam.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
  porque?: unknown
  revisao?: unknown
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro: readonly Lacuna[]
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const config = (item: AulaFaiscaMomento) => item.config as never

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

const AULAS = [6, 7, 8, 9, 10] as const
const MECANICA: Readonly<Record<number, string>> = {
  6: 'aula_arq_candidatos',
  7: 'aula_arq_regras',
  8: 'aula_vis_polinomio',
  9: 'aula_vis_recorrencia',
  10: 'aula_vis_inducao',
}
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ aula, m, chave: `${aula}-${m}`, item: momento(aula, m) })),
  )

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da fronteira).
// Aula 10, momento 1: os cartões [9, 3, 11, 1, 7, 5] postos na ordem 1, 3, 5, 7, 9, 11.
const CAMADAS = [3, 1, 5, 4, 0, 2]
const MAQUINA = [
  [1, 0],
  [2, 1],
  [3, 2],
]
const VENCE: Readonly<Record<string, Patch>> = {
  '6-1': { testados: [0, 2], registro: [7, 5, 12] },
  '6-2': { testados: [0, 1], registro: [4] },
  '7-1': { x: 6, empate: true, registro: [7, 6] },
  '7-2': { x: 5, empate: true, registro: [5] },
  '8-1': { testados: [0, 4], registro: [8, 6, 23] },
  '8-2': { testados: [4], registro: [24] },
  '9-1': { maquina: MAQUINA, registro: [7, 12, 19] },
  '9-2': { registro: [8, 13, 21] },
  '10-1': { camadas: CAMADAS, registro: [36] },
  '10-2': { camada: true, fechou: true, registro: [49] },
}

/** O passo do Visionário de cada momento: a opção que acontece, o caso que testa e a festa. */
const PASSO: Readonly<
  Record<string, Readonly<{ previsao: number; caso: number; certa: number; festa: string }>>
> = {
  '6-1': {
    previsao: 1,
    caso: 1,
    certa: 0,
    festa: 'Isso! Maior + maior = 12, então o maior é 6. Só o par 6 e 1 serve.',
  },
  '6-2': {
    previsao: 0,
    caso: 1,
    certa: 0,
    festa: 'O maior é 4: só 4 e 1 somam 5 com diferença 3.',
  },
  '7-1': {
    previsao: 0,
    caso: 1,
    certa: 0,
    festa: 'Isso! x = 6: as duas regras dão 13. A resposta é a entrada.',
  },
  '7-2': {
    previsao: 0,
    caso: 1,
    certa: 0,
    festa: 'x = 5: as duas regras dão 14. O 14 é a saída; a resposta é a entrada.',
  },
  '8-1': { previsao: 0, caso: 1, certa: 0, festa: 'Isso! O resto é P(2) = 8 + 6 + 9 = 23.' },
  '8-2': {
    previsao: 0,
    caso: 1,
    certa: 0,
    festa: 'O resto é P(2) = 8 + 14 + 2 = 24, sem fazer a divisão.',
  },
  '9-1': { previsao: 1, caso: 1, certa: 0, festa: 'Isso! a₃ = 7, a₄ = 12 e a₅ = 19.' },
  '9-2': { previsao: 1, caso: 1, certa: 0, festa: 'a₅ = 21: a sequência é 3, 5, 8, 13, 21.' },
  '10-1': { previsao: 1, caso: 1, certa: 0, festa: 'Isso! 1 + 3 + 5 + 7 + 9 + 11 = 36 = 6².' },
  '10-2': {
    previsao: 0,
    caso: 1,
    certa: 0,
    festa: 'k² + 2k + 1 = (k + 1)². Com k = 6: 36 + 13 = 49 = 7².',
  },
}

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const par61 = { testados: [0, 2] }
const regras71 = { x: 6, empate: true }
const x2 = { testados: [4] }
const a4 = { maquina: MAQUINA.slice(0, 2) }
const fechou = { camada: true, fechou: true }
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '6-1': [
    [{ testados: [0] }, '4 + 3 = 7, mas 4 − 3 = 1: diferença 1, não 5.'],
    [{ testados: [0, 3] }, '7 + 0 = 7, mas 7 − 0 = 7: diferença 7, não 5.'],
    [par61, 'O ponto cai na linha. Volte ao enunciado: 6 + 1 = ?'],
    [{ ...par61, registro: [5] }, '5 é a diferença. Aqui é a soma: o maior mais o menor.'],
    [{ ...par61, registro: [8] }, 'Some os dois números da linha marcada.'],
    [{ ...par61, registro: [7] }, 'Somam 7: confere. Agora a outra condição: 6 − 1 = ?'],
    [{ ...par61, registro: [7, 7] }, '7 é a soma. A diferença é o maior menos o menor.'],
    [
      { ...par61, registro: [7, 5] },
      'As duas batem. Só esse par serve? Some as duas condições: o menor se cancela.',
    ],
    [
      { ...par61, registro: [7, 5, 2] },
      '7 − 5 tira a diferença: dá menor + menor. Aqui é maior + maior.',
    ],
    [{ ...par61, registro: [7, 5, 6] }, 'Esse é um maior só. Aqui são dois: maior + maior.'],
    [{ ...par61, registro: [7, 5, 35] }, 'Junte as condições somando, não multiplicando.'],
    [{ ...par61, registro: [7, 5, 11] }, 'Some as duas condições: a soma e a diferença.'],
  ],
  '6-2': [
    [{ testados: [0] }, '3 + 2 = 5, mas 3 − 2 = 1: diferença 1, não 3.'],
    [{ testados: [0, 1] }, 'Achou o par que cumpre as duas condições. Leia o maior dele.'],
    [{ testados: [0, 1], registro: [1] }, 'Esse é o menor do par. A pergunta pede o maior.'],
    [{ testados: [0, 1], registro: [5] }, '5 é a soma dos dois. O maior é um número só.'],
    [{ testados: [0, 1], registro: [3] }, '3 é a diferença. O maior é um dos números do par.'],
    [{ testados: [0, 1], registro: [2] }, 'Leia o maior na linha em que as duas condições batem.'],
  ],
  '7-1': [
    [{ x: 3 }, 'x = 3: f dá 7 e g dá 10. A distância é 3.'],
    [{ x: 6 }, 'x = 6: f dá 13 e g dá 13. Compare as duas saídas.'],
    [{ x: 7 }, 'x = 7: f dá 15 e g dá 14. Agora f passou de g.'],
    [regras71, 'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.'],
    [
      { ...regras71, registro: [13] },
      '13 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.',
    ],
    [{ ...regras71, registro: [14] }, 'Tire x dos dois lados, não some.'],
    [{ ...regras71, registro: [8] }, 'Do lado direito, x + 7 menos x: o que sobra?'],
    [{ ...regras71, registro: [7] }, 'x + 1 = 7. Agora tire 1 dos dois lados: x = ?'],
    [{ ...regras71, registro: [7, 8] }, 'Tire 1 dos dois lados; não some.'],
    [{ ...regras71, registro: [7, 13] }, '13 é a saída. A pergunta pede a entrada x.'],
    [{ ...regras71, registro: [7, 7] }, '7 é o lado direito. Agora tire 1 dos dois lados.'],
    [{ ...regras71, registro: [7, 5] }, 'Tire 1 dos dois lados da igualdade e leia o x.'],
  ],
  '7-2': [
    [{ x: 2 }, 'x = 2: f dá 8 e g dá 11. A distância é 3.'],
    [{ x: 5 }, 'x = 5: f dá 14 e g dá 14. Compare as duas saídas.'],
    [
      { x: 5, empate: true },
      'As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.',
    ],
    [
      { x: 5, empate: true, registro: [14] },
      '14 é a saída das duas regras. A pergunta pede a entrada x.',
    ],
    [
      { x: 5, empate: true, registro: [9] },
      '9 é a saída de g em x = 0. Leia o x da coluna do empate.',
    ],
    [
      { x: 5, empate: true, registro: [4] },
      '4 é a saída de f em x = 0. Leia o x da coluna do empate.',
    ],
    [{ x: 5, empate: true, registro: [6] }, 'Leia o x da coluna onde f e g dão o mesmo.'],
  ],
  '8-1': [
    [{ testados: [0] }, visPolinomioFala.x(0)],
    [{ testados: [0, 3] }, visPolinomioFala.x(3)],
    [{ testados: [0, 4] }, 'Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?'],
    [{ ...x2, registro: [6] }, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
    [{ ...x2, registro: [5] }, '2³ não é 2 + 3: são três fatores 2 multiplicados.'],
    [{ ...x2, registro: [9] }, '2³ são três fatores iguais a 2, multiplicados.'],
    [{ ...x2, registro: [8] }, 'Isso: 2³ = 8. E a parcela 3x, com x = 2?'],
    [{ ...x2, registro: [8, 32] }, '3x é 3 vezes x, não o número 32.'],
    [{ ...x2, registro: [8, 5] }, '3x é uma multiplicação: 3 vezes x, não 3 mais x.'],
    [{ ...x2, registro: [8, 9] }, '3x não é 3 elevado a x: é 3 vezes x.'],
    [{ ...x2, registro: [8, 7] }, 'Na parcela 3x, multiplique o coeficiente pelo valor de x.'],
    [{ ...x2, registro: [8, 6] }, 'Isso. Agora some as três parcelas.'],
    [{ ...x2, registro: [8, 6, 17] }, 'Faltou a parcela 3 · 2: são três parcelas.'],
    [{ ...x2, registro: [8, 6, 14] }, 'Faltou o 9: o termo constante também entra.'],
    [{ ...x2, registro: [8, 6, 15] }, 'Faltou a parcela 2³: são três parcelas.'],
    [{ ...x2, registro: [8, 6, 20] }, 'Some as três parcelas do registro, com o 9 do fim.'],
  ],
  '8-2': [
    [{ testados: [5] }, visPolinomioFala.x(5)],
    [x2, 'Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.'],
    [{ ...x2, registro: [10] }, '10 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.'],
    [{ ...x2, registro: [23] }, '23 era o resto de x³ + 3x + 9. Aqui as parcelas mudaram.'],
    [{ ...x2, registro: [22] }, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
    [{ ...x2, registro: [16] }, 'Confira as três parcelas em x = 2: x³, 7x e o 2 do fim.'],
    [{ ...x2, registro: [82] }, '7x é 7 vezes x, não o número 72.'],
    [{ ...x2, registro: [30] }, 'Troque x por 2 em cada parcela de x³ + 7x + 2 e some.'],
  ],
  '9-1': [
    [
      { maquina: [[1, null]] },
      'a₁ = 2 e a₂ = 5. Leve à máquina os dois termos que geram o próximo.',
    ],
    [{ maquina: [[1, 0]] }, 'A máquina tem os dois. Quanto dá o a₃? Use o teclado.'],
    [{ maquina: [[1, 0]], registro: [3] }, 'A máquina soma, não subtrai.'],
    [{ maquina: [[1, 0]], registro: [25] }, '25 junta os algarismos. A máquina soma os dois.'],
    [{ maquina: [[1, 0]], registro: [52] }, '52 junta os algarismos. A máquina soma os dois.'],
    [
      { maquina: [[1, 0]], registro: [10] },
      '10 = 5 + 5: somou o a₂ com ele mesmo. São dois termos.',
    ],
    [
      { maquina: [[1, 0]], registro: [8] },
      'Confira a conta da máquina: ela soma as duas entradas.',
    ],
    [
      { maquina: [[1, 0]], registro: [7] },
      'Isso: a₃ = 7. Agora o a₄: quais dois termos vão para a máquina?',
    ],
    [{ ...a4, registro: [7] }, 'A máquina tem os dois. Quanto dá o a₄? Use o teclado.'],
    [{ ...a4, registro: [7, 2] }, 'A máquina soma, não subtrai.'],
    [{ ...a4, registro: [7, 57] }, '57 junta os algarismos. A máquina soma os dois.'],
    [{ ...a4, registro: [7, 14] }, '14 = 7 + 7: somou o a₃ com ele mesmo. São dois termos.'],
    [{ ...a4, registro: [7, 9] }, '9 = 7 + 2: pulou o a₂. A regra usa os dois vizinhos de trás.'],
    [{ ...a4, registro: [7, 11] }, 'Confira a conta da máquina: ela soma as duas entradas.'],
    [
      { ...a4, registro: [7, 12] },
      'Isso: a₄ = 12. Agora o a₅: quais dois termos vão para a máquina?',
    ],
    [{ maquina: MAQUINA, registro: [7, 12, 5] }, 'A máquina soma, não subtrai.'],
    [
      { maquina: MAQUINA, registro: [7, 12, 24] },
      '24 = 12 + 12: somou o a₄ com ele mesmo. São dois termos.',
    ],
    [
      { maquina: MAQUINA, registro: [7, 12, 17] },
      '17 = 12 + 5: pulou o a₃. A regra usa os dois vizinhos de trás.',
    ],
    [
      { maquina: MAQUINA, registro: [7, 12, 20] },
      'Confira a conta da máquina: ela soma as duas entradas.',
    ],
  ],
  '9-2': [
    [
      { registro: [10] },
      '10 = 5 + 5: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [2] }, '2 = 5 − 3: a regra soma, não subtrai.'],
    [{ registro: [9] }, 'Some os dois termos logo antes do a₃.'],
    [{ registro: [8] }, 'Isso: a₃ = 8. E o a₄?'],
    [
      { registro: [8, 16] },
      '16 = 8 + 8: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [8, 11] }, '11 = 8 + 3: pulou o a₂. Use os dois termos logo antes do a₄.'],
    [{ registro: [8, 3] }, '3 = 8 − 5: a regra soma, não subtrai.'],
    [{ registro: [8, 12] }, 'Some os dois termos logo antes do a₄.'],
    [{ registro: [8, 13] }, 'Isso: a₄ = 13. E o a₅?'],
    [
      { registro: [8, 13, 26] },
      '26 = 13 + 13: somou o último com ele mesmo. A regra soma os dois anteriores.',
    ],
    [{ registro: [8, 13, 18] }, '18 = 13 + 5: pulou o a₃. Use os dois termos logo antes do a₅.'],
    [{ registro: [8, 13, 5] }, '5 = 13 − 8: a regra soma, não subtrai.'],
    [{ registro: [8, 13, 20] }, 'Some os dois termos logo antes do a₅.'],
  ],
  '10-1': [
    [{ camadas: [3] }, visInducaoFala.cabe(1)],
    [{ camadas: [3, 1] }, visInducaoFala.cabe(2)],
    [{ camadas: CAMADAS }, 'Lado 6! Quantos quadradinhos somam as 6 camadas? Use o teclado.'],
    [
      { camadas: CAMADAS, registro: [12] },
      '12 = 6 + 6 só conta dois lados. Conte todos os quadradinhos.',
    ],
    [
      { camadas: CAMADAS, registro: [11] },
      '11 é só a última camada. Some todas, ou conte o quadrado.',
    ],
    [{ camadas: CAMADAS, registro: [25] }, '25 é o quadrado 5 × 5: falta a camada 11.'],
    [{ camadas: CAMADAS, registro: [42] }, '42 = 6 × 7: confira quantas colunas o quadrado tem.'],
    [
      { camadas: CAMADAS, registro: [35] },
      'Conte os quadradinhos do quadrado pronto, linha por linha.',
    ],
  ],
  '10-2': [
    [{}, 'O quadrado antigo tem lado k = 6. Qual camada leva ao lado k + 1?'],
    [{ camada: true }, visInducaoFala.camadaCerta],
    [fechou, 'k² + 2k + 1 = (k + 1)². Confira com k = 6: quanto dá 36 + 13?'],
    [{ ...fechou, registro: [48] }, '36 + 12 esquece o canto: a camada tem 13.'],
    [{ ...fechou, registro: [37] }, '37 = 36 + 1: a camada nova tem 13 quadradinhos, não 1.'],
    [
      { ...fechou, registro: [42] },
      '42 = 36 + 6 cobre um braço só: a camada tem dois braços e o canto.',
    ],
    [{ ...fechou, registro: [13] }, '13 é só a camada nova. Some a parte antiga também.'],
    [{ ...fechou, registro: [50] }, 'Some a parte antiga com a camada nova.'],
  ],
}

/**
 * As respostas de cada momento: os números certos das lacunas, o resultado e os dados que a tela
 * já mostra antes (a fala do começo e o que está à vista: a tabela dos pares, as parcelas dadas).
 */
const RESPOSTAS: Readonly<
  Record<string, Readonly<{ lacunas: readonly number[]; fim: number; dados: readonly number[] }>>
> = {
  '6-1': { lacunas: [7, 5, 12], fim: 6, dados: [7, 5] },
  '6-2': { lacunas: [4], fim: 4, dados: [5, 3] },
  '7-1': { lacunas: [7, 6], fim: 6, dados: [0, 1, 7] },
  '7-2': { lacunas: [5], fim: 5, dados: [0, 4, 9] },
  '8-1': { lacunas: [8, 6, 23], fim: 23, dados: [3, 9, 2] },
  '8-2': { lacunas: [24], fim: 24, dados: [7, 2] },
  '9-1': { lacunas: [7, 12, 19], fim: 19, dados: [2, 5] },
  '9-2': { lacunas: [8, 13, 21], fim: 21, dados: [3, 5] },
  '10-1': { lacunas: [36], fim: 36, dados: [1, 3, 5, 7, 9, 11, 6] },
  '10-2': { lacunas: [49], fim: 49, dados: [6, 1, 2, 7, 13, 36, 12] },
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
/**
 * As falas fixas das mecânicas só do Visionário no caminho certo (o que a tela e o servidor dizem
 * antes de cada lacuna), com quantas lacunas já estão preenchidas.
 */
const CAMINHO: Readonly<Record<string, readonly (readonly [Patch, number])[]>> = {
  '8-1': [
    [{}, 0],
    ...[0, 1, 2, 3, 5].map((i) => [{ testados: [i] }, 0] as const),
    [x2, 0],
    [{ ...x2, registro: [8] }, 1],
    [{ ...x2, registro: [8, 6] }, 2],
  ],
  '8-2': [
    [{}, 0],
    [{ testados: [3] }, 0],
    [x2, 0],
  ],
  '9-1': [
    [{}, 0],
    [{ maquina: [[1, 0]] }, 0],
    [{ maquina: [[1, 0]], registro: [7] }, 1],
    [{ ...a4, registro: [7] }, 1],
    [{ ...a4, registro: [7, 12] }, 2],
    [{ maquina: MAQUINA, registro: [7, 12] }, 2],
  ],
  '9-2': [
    [{}, 0],
    [{ registro: [8] }, 1],
    [{ registro: [8, 13] }, 2],
  ],
  '10-1': [[{}, 0], ...CAMADAS.map((_, k) => [{ camadas: CAMADAS.slice(0, k + 1) }, 0] as const)],
  '10-2': [
    [{}, 0],
    [{ camada: true }, 0],
    [fechou, 0],
  ],
}

/** Os campos que formam o caso de cada mecânica (o resto da config é só da faixa ou da tela). */
const CASO: Readonly<Record<string, readonly string[]>> = {
  aula_arq_candidatos: ['soma', 'diferenca'],
  aula_arq_regras: ['fMais', 'gMais'],
  aula_vis_polinomio: ['linear', 'constante'],
  aula_vis_recorrencia: ['a1', 'a2'],
  aula_vis_inducao: ['cartoes', 'k'],
}
const casoDe = (item: AulaFaiscaMomento) => {
  const c = item.config as unknown as Record<string, unknown>
  const campos = CASO[String(c.mechanic)] ?? []
  // No quadrado por camadas, o caso é o lado: os mesmos ímpares em outra ordem são o mesmo caso.
  const valor = (k: string) =>
    k === 'cartoes' && Array.isArray(c[k]) ? (c[k] as unknown[]).length : (c[k] ?? null)
  return JSON.stringify([c.mechanic, ...campos.map(valor)])
}
const OUTRAS: Readonly<Record<string, Readonly<Record<number, readonly unknown[]>>>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  'arquiteto (protótipo)': AULAS_ARQUITETO_BASE,
  realizador: AULAS_REALIZADOR,
}
const iguais = (aula: number, item: AulaFaiscaMomento) => [
  ...Object.entries(OUTRAS).flatMap(([faixa, aulas]) =>
    Object.entries(aulas).flatMap(([a, momentos]) =>
      (momentos as AulaFaiscaMomento[])
        .map((m, i) => (casoDe(m) === casoDe(item) ? `${faixa}/${a}/${i + 1}` : null))
        .filter((x): x is string => x !== null),
    ),
  ),
  // As outras aulas do Visionário e o protótipo desta aula.
  ...Object.entries(AULAS_VISIONARIO).flatMap(([a, momentos]) =>
    Number(a) === aula
      ? []
      : momentos
          .map((m, i) => (casoDe(m) === casoDe(item) ? `visionario/${a}/${i + 1}` : null))
          .filter((x): x is string => x !== null),
  ),
  ...(AULAS_VISIONARIO_BASE[aula] ?? [])
    .map((m, i) => (casoDe(m) === casoDe(item) ? `visionario (protótipo)/${aula}/${i + 1}` : null))
    .filter((x): x is string => x !== null),
]

describe('Visionário, módulo 2 (aulas 6 a 10): o caso próprio de cada momento', () => {
  test('as cinco aulas têm caso nos dois momentos, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_WV2).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) {
      const casos = CASOS_WV2[aula] ?? []
      expect(casos).toHaveLength(2)
      for (const caso of casos) expect(caso).not.toBeNull()
    }
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(item.prompt).toBe(CASOS_WV2[aula]?.[m - 1]?.prompt as string)
      expect(item.hints).toEqual(CASOS_WV2[aula]?.[m - 1]?.hints as readonly string[])
      expect(item.hints).toHaveLength(1)
    }
  })

  test('cada momento é válido, com a fala do começo da mecânica e a solução fora da tela', () => {
    for (const { item } of todos()) {
      const c = FaiscaGameConfigSchema.parse(item.config)
      const s = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(c, s)).toBeNull()
      expect(faiscaGameHasCheckButton(c)).toBe(false)
      // Nem o “Por quê?” do Inventor nem a revisão do Arquiteto: o Visionário testa a fronteira.
      expect(cfg(item).porque).toBeUndefined()
      expect(cfg(item).revisao).toBeUndefined()
      const fala = (() => {
        switch (cfg(item).mechanic) {
          case 'aula_arq_candidatos':
            return arqCandidatosFala.comeco(config(item))
          case 'aula_arq_regras':
            return arqRegrasFala.comeco(config(item))
          case 'aula_vis_polinomio':
            return visPolinomioFala.comeco(config(item))
          case 'aula_vis_recorrencia':
            return visRecorrenciaFala.comeco(config(item))
          default:
            return visInducaoFala.comeco(config(item))
        }
      })()
      expect(item.prompt).toBe(fala)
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
      for (const privado of [
        'explanation',
        'falas',
        'falasCasos',
        'erros',
        'certo',
        'certa',
        'outro',
        'registro',
        'maior',
        'entrada',
        'saida',
        'resto',
        'termos',
        'total',
      ])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of sol(item).fronteira.falasCasos) expect(learner).not.toContain(fala)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).fronteira.afirmacao)
    }
  })

  test('a previsão e a fronteira têm a forma certa; a fala da condição certa é a festa', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const passo = PASSO[chave]
      const caso = CASOS_WV2[aula]?.[m - 1]
      if (!passo || !caso?.prever || !caso.fronteira) throw new Error(`Sem passo: ${chave}`)
      expect(s.explanation).toBe(passo.festa)
      expect(s.previsao).toBe(passo.previsao)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.previsao).toEqual({ pergunta: caso.prever.pergunta, opcoes: caso.prever.opcoes })
      expect(c.fronteira.afirmacao).toBe(caso.fronteira.afirmacao)
      expect(c.fronteira.casos).toEqual(caso.fronteira.casos.map((x) => x.t))
      expect(c.fronteira.condicoes).toEqual(caso.fronteira.condicoes.map((x) => x.t))
      expect(c.fronteira.pergunta).toBe(caso.fronteira.pergunta)
      expect(s.fronteira.caso).toBe(passo.caso)
      expect(s.fronteira.certa).toBe(passo.certa)
      expect(s.fronteira.falasCasos).toEqual(caso.fronteira.casos.map((x) => x.fala))
      // O caso que testa diz que a afirmação cai; os outros só confirmam ou nem testam.
      for (const [i, fala] of s.fronteira.falasCasos.entries())
        expect(fala.endsWith('A afirmação cai!')).toBe(i === s.fronteira.caso)
      expect(s.fronteira.falas[s.fronteira.certa]).toBe(s.explanation)
      for (const [i, fala] of s.fronteira.falas.entries())
        if (i !== s.fronteira.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      expect(c.plano.length).toBeGreaterThanOrEqual(2)
    }
    // O plano da aula 10 acompanha o caso: lado 6 e k = 6.
    expect(cfg(momento(10, 1)).plano).toEqual(['Camada nova em L', 'Até o lado 6', 'Somar tudo'])
    expect(cfg(momento(10, 2)).plano).toEqual([
      'Camada nova',
      'Fechar o quadrado',
      'Conferir com k = 6',
    ])
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caso da fronteira', () => {
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave]
      const passo = PASSO[chave]
      if (!vence || !passo) throw new Error(`Sem jogada: ${chave}`)
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
      })
      expect(check(item, vence).marks).toEqual(['previsao'])
      // O prompt é a primeira fala do brinquedo, depois da previsão.
      const comeco = check(item, { previsao: passo.previsao })
      expect(comeco.feedback).toBe(item.prompt)
      expect(comeco.marks).toContain('etapa-1')
      const pronto = { ...vence, previsao: passo.previsao }
      expect(check(item, pronto)).toEqual({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        summary: expect.any(String),
        marks: ['fronteira', 'previsao-certa'],
      })
      const outra = passo.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'fronteira',
        'previsao-diferente',
      ])
      // Antes do brinquedo certo, tocar na fronteira não adianta.
      expect(check(item, { previsao: passo.previsao, fronteiraCaso: passo.caso }).result).toBe(
        'not_yet',
      )
    }
  })

  test('a fronteira: cada caso dá a sua fala, o certo pede a condição, a condição certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item)
      const passo = PASSO[chave]
      if (!passo) throw new Error(chave)
      const pronto = { ...VENCE[chave], previsao: passo.previsao }
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.caso)) {
        expect(decides(item, pronto, { ...pronto, fronteiraCaso: i })).toBe(true)
        const caso = check(item, { ...pronto, fronteiraCaso: i })
        expect(caso).toMatchObject({ result: 'not_yet', feedback: s.fronteira.falasCasos[i] })
        expect(caso.marks).toEqual(['fronteira', `fronteira-caso-${i}`, 'previsao-certa'])
      }
      const achou = { ...pronto, fronteiraCaso: s.fronteira.caso }
      const condicao = check(item, achou)
      expect(condicao).toMatchObject({
        result: 'not_yet',
        feedback: s.fronteira.falasCasos[s.fronteira.caso],
      })
      expect(condicao.marks).toEqual(['fronteira', 'fronteira-condicao', 'previsao-certa'])
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.certa)) {
        expect(decides(item, achou, { ...achou, fronteiraCondicao: i })).toBe(true)
        const errada = check(item, { ...achou, fronteiraCondicao: i })
        expect(errada).toMatchObject({ result: 'not_yet', feedback: s.fronteira.falas[i] })
        expect(errada.marks).toEqual([
          'fronteira',
          'fronteira-condicao',
          `fronteira-condicao-${i}`,
          'previsao-certa',
        ])
      }
      const vence = { ...achou, fronteiraCondicao: s.fronteira.certa }
      expect(check(item, vence)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, vence))).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a fronteira', () => {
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
        expect(resultado.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz uma resposta ainda não dada', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      semResposta(chave, 0, item.hints, `${chave} dica`)
      semResposta(chave, 0, [c.previsao.pergunta, ...c.previsao.opcoes], `${chave} previsão`)
      semResposta(chave, 0, [item.prompt], `${chave} começo`)
      for (const [k, lacuna] of s.registro.entries())
        semResposta(
          chave,
          k,
          [
            ...(lacuna.erros ?? []).map((erro) => erro.fala),
            ...(lacuna.outro ? [lacuna.outro] : []),
          ],
          `${chave} lacuna ${k + 1}`,
        )
      // As falas fixas das mecânicas do Visionário, no caminho certo.
      for (const [patch, preenchidas] of CAMINHO[chave] ?? []) {
        const fala = check(item, { ...patch, previsao: s.previsao }).feedback
        semResposta(chave, preenchidas, [fala], `${chave} fala fixa ${JSON.stringify(patch)}`)
      }
      // Na tabela dos pares, a dica e os retornos não apontam o par que responde.
      if (aula === 6) {
        const par = m === 1 ? '6 e 1' : '4 e 1'
        const textos = [
          ...item.hints,
          c.previsao.pergunta,
          ...s.registro.flatMap((l) => [...(l.erros ?? []).map((e) => e.fala), l.outro ?? '']),
        ]
        for (const texto of textos) expect(texto).not.toContain(par)
      }
      // O "No vídeo:" vem dos vídeos do Visionário quando o coordenador o copia para o core
      // (`rever_no_core.py`); o `checar.py` confere a fonte. Antes disso, o protótipo fica.
      if (REVER_DO_VISIONARIO[aula]) {
        expect(item.rever).toBe(REVER_DO_VISIONARIO[aula]?.[m - 1] as string)
        expect(item.rever).not.toMatch(/\d/)
      }
    }
    // A outra lacuna e o momento seguinte também não vazam: o momento 1 da aula 10 não diz o 49.
    for (const fala of [
      ...sol(momento(10, 1)).registro.flatMap((l) => (l.erros ?? []).map((e) => e.fala)),
      ...sol(momento(10, 1)).fronteira.falasCasos,
      ...cfg(momento(10, 1)).fronteira.casos,
    ])
      expect(diz(fala, 49)).toBe(false)
  })

  test('o caso não repete o de outra faixa, de outra aula do Visionário nem o do protótipo', () => {
    for (const { aula, chave, item } of todos())
      expect({ chave, iguais: iguais(aula, item) }).toEqual({ chave, iguais: [] })
    for (const aula of AULAS) expect(casoDe(momento(aula, 1))).not.toBe(casoDe(momento(aula, 2)))
  })

  test('`semAntecipar` nas mecânicas do Arquiteto (aulas 6 e 7); o protótipo segue sem ele', () => {
    for (const aula of [6, 7])
      for (const m of [1, 2] as const)
        expect((momento(aula, m).config as unknown as Patch).semAntecipar).toBe(true)
    for (const aula of [8, 9, 10])
      for (const m of [1, 2] as const)
        expect(momento(aula, m).config as unknown as Patch).not.toHaveProperty('semAntecipar')
    for (const aula of AULAS)
      for (const item of AULAS_VISIONARIO_BASE[aula] ?? [])
        expect(item.config as unknown as Patch).not.toHaveProperty('semAntecipar')
  })

  test('o protótipo (AULAS_VISIONARIO_BASE) continua o mesmo', () => {
    expect(AULAS_VISIONARIO_BASE[6]).toBe(WR1_AULAS[6] as never)
    expect(AULAS_VISIONARIO_BASE[7]).toBe(WR1_AULAS[7] as never)
    for (const aula of [8, 9, 10]) expect(AULAS_VISIONARIO_BASE[aula]).toBe(W1_AULAS[aula] as never)
    for (const aula of AULAS) expect(AULAS_VISIONARIO[aula]).not.toBe(AULAS_VISIONARIO_BASE[aula])
    const base = (aula: number, m: number) =>
      AULAS_VISIONARIO_BASE[aula]?.[m]?.config as unknown as Record<string, unknown>
    expect(base(6, 0)).toMatchObject({ soma: 7, diferenca: 3 })
    expect(base(6, 1)).toMatchObject({ soma: 8, diferenca: 0 })
    expect(base(7, 0)).toMatchObject({ fMais: 2, gMais: 7 })
    expect(base(7, 1)).toMatchObject({ fMais: 4, gMais: 8 })
    expect(base(8, 0)).toMatchObject({ linear: 2, constante: 5 })
    expect(base(8, 1)).toMatchObject({ linear: 4, constante: 4 })
    expect(base(9, 0)).toMatchObject({ a1: 1, a2: 3 })
    expect(base(9, 1)).toMatchObject({ a1: 1, a2: 4 })
    expect(base(10, 0)).toMatchObject({ cartoes: [5, 1, 11, 3, 13, 7, 9] })
    expect(base(10, 1)).toMatchObject({ k: 4 })
    expect(AULAS_VISIONARIO_BASE[10]?.[0]?.prompt).toBe(
      'Monte o quadrado por camadas. Cada camada é um ímpar: toque nela e no quadrado.',
    )
  })
})
