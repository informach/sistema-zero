import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR, AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { invMalhaQuadErro } from '../src/activity-games/explorador/n2'
import {
  ARQ_SEMELHANCA_PEDIDO_CURTO,
  arqCandidatosFala,
  arqPitagorasFala,
  arqRegrasFala,
  arqSemelhancaFala,
} from '../src/activity-games/explorador/q1'
import { Q1_AULAS } from '../src/activity-games/explorador/q1-aulas'
import { CASOS_QA3 } from '../src/activity-games/explorador/qa3-casos'
import { QR1_AULAS } from '../src/activity-games/explorador/qr1-aulas'
import { QR2_AULAS } from '../src/activity-games/explorador/qr2-aulas'
import { REVER_DO_ARQUITETO } from '../src/activity-games/explorador/rever-do-arquiteto'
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
 * O caso próprio do Arquiteto nas aulas 10 a 16 (módulo 3 da revisão de 22/12/2026,
 * `explorador/qa3-casos.ts`), conferido no catálogo que o curso usa (`AULAS_ARQUITETO`).
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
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
  registro: readonly Lacuna[]
  falas?: readonly string[]
  medida?: Lacuna
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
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

const AULAS = [10, 11, 12, 13, 14, 15, 16] as const
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_ARQUITETO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ aula, m, chave: `${aula}-${m}`, item: momento(aula, m) })),
  )

// As jogadas que chegam ao fim do brinquedo, com os números do caso próprio.
const tudoCoberto = [true, true, true, true]
const nadaCoberto = [false, false, false, false]
const porcento1 = { novas: 3, nova: true, tirado: 2 }
const porcento2 = { novas: 3, nova: true, tirado: 0 }
const escala1 = { regua: true, medida: 3, tocados: [1, 0, 2] }
const escala2 = { regua: true, medida: 2, tocados: [0, 1] }
const emB = 'xxxxyyy'
const VENCE: Readonly<Record<string, Patch>> = {
  '10-1': { testados: [0, 3], registro: [8, 6, 14] },
  '10-2': { testados: [1, 2], registro: [5] },
  '11-1': { ...porcento1, registro: [120, 520, 130, 390] },
  '11-2': { ...porcento2, registro: [195] },
  '12-1': { ...escala1, registro: [7500, 75] },
  '12-2': { ...escala2, registro: [70] },
  '13-1': { x: 4, empate: true, registro: [7, 4] },
  '13-2': { x: 7, empate: true, registro: [6] },
  '14-1': { caminho: emB, registro: [625, 25] },
  '14-2': { caminho: emB, registro: [75] },
  '15-1': { pares: [0, 1, 2], cobertos: tudoCoberto, registro: [4, 24] },
  '15-2': { pares: [0, 1, 2], cobertos: nadaCoberto, registro: [48] },
  '16-1': { hipotenusa: true, registro: [225, 15] },
  '16-2': { hipotenusa: true, registro: [21] },
}

/** Os retornos do brinquedo (depois da previsão): a jogada e a fala exata. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '10-1': [
    [{ testados: [1] }, '5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 6.'],
    [{ testados: [3] }, 'O ponto cai na linha. Volte ao enunciado: 7 + 1 = ?'],
    [{ testados: [3], registro: [6] }, '6 é a diferença. Aqui é a soma: o maior mais o menor.'],
    [{ testados: [3], registro: [8] }, 'Somam 8: confere. Agora a outra condição: 7 − 1 = ?'],
    [{ testados: [3], registro: [8, 8] }, '8 é a soma. A diferença é o maior menos o menor.'],
    [
      { testados: [3], registro: [8, 6, 2] },
      '8 − 6 tira a diferença: dá menor + menor. Aqui é maior + maior.',
    ],
    [{ testados: [3], registro: [8, 6, 7] }, 'Esse é um maior só. Aqui são dois: maior + maior.'],
    [
      { testados: [3], registro: [8, 6, 8] },
      '8 é só a soma. Junte também a outra condição, a diferença.',
    ],
    [{ testados: [3], registro: [8, 6, 48] }, 'Junte as condições somando, não multiplicando.'],
  ],
  '10-2': [
    [{ testados: [1] }, '4 + 2 = 6, mas 4 − 2 = 2: diferença 2, não 4.'],
    [{ testados: [2] }, 'Achou o par que cumpre as duas condições. Leia o maior dele.'],
    [{ testados: [2], registro: [6] }, '6 é a soma dos dois. O maior é um número só.'],
    [{ testados: [2], registro: [4] }, '4 é a diferença. O maior é um dos números do par.'],
    [{ testados: [2], registro: [1] }, 'Esse é o menor do par. A pergunta pede o maior.'],
  ],
  '11-1': [
    [
      { novas: 3, registro: [40, null, null, null] },
      '40 é 10%, uma coluna só. 30% são três colunas.',
    ],
    [
      { novas: 3, registro: [30, null, null, null] },
      '30 é a taxa, não o valor. Quanto valem três colunas de 10%?',
    ],
    [
      { novas: 3, registro: [120, null, null, null] },
      'Isso: 30% de 400 é 120. Com o aumento, quanto ficou?',
    ],
    [
      { ...porcento1, registro: [120, 520, 100, null] },
      'Os 25% são do novo valor, 520, não de 400.',
    ],
  ],
  '11-2': [
    [
      { ...porcento2, registro: [210] },
      'Os 25% são do novo valor, não de 200. E as taxas não se juntam.',
    ],
    [{ ...porcento2, registro: [200] }, 'Aumentar 30% e tirar 25% não se anulam.'],
    [{ ...porcento2, registro: [260] }, 'Esse é depois do aumento. Falta tirar 25%.'],
    [{ ...porcento2, registro: [150] }, 'Faltou o aumento: os 25% saem do valor depois dos 30%.'],
    [{ ...porcento2, registro: [65] }, 'Esse é o quarto que sai. O resultado é o que fica.'],
  ],
  '12-1': [
    [{ regua: true, medida: 2 }, 'O segmento passa do 2. Olhe na régua onde ele termina.'],
    [{ regua: true, medida: 4 }, 'O segmento termina antes do 4. Olhe na régua.'],
    [{ ...escala1, registro: [7500, 750] }, '1 m tem 100 cm, não 10.'],
    [{ ...escala1, registro: [7500, 7500] }, 'Isso está em centímetros. A pergunta pede metros.'],
  ],
  '12-2': [
    [{ regua: true, medida: 1 }, 'O segmento passa do 1. Olhe na régua onde ele termina.'],
    [{ regua: true, medida: 3 }, 'O segmento termina antes do 3. Olhe na régua.'],
    [{ ...escala2, registro: [105] }, 'Esse segmento tem 3 cm? Confira a medida na régua.'],
    [{ ...escala2, registro: [7000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala2, registro: [7] }, '1 m tem 100 cm, não 1000.'],
  ],
  '13-1': [
    [{ x: 2 }, 'x = 2: f dá 7 e g dá 9. A distância é 2.'],
    [{ x: 4 }, 'x = 4: f dá 11 e g dá 11. Compare as duas saídas.'],
    [
      { x: 4, empate: true },
      'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.',
    ],
    [
      { x: 4, empate: true, registro: [11] },
      '11 é a saída. Aqui é o lado direito depois de tirar x dos dois lados.',
    ],
    [{ x: 4, empate: true, registro: [14] }, 'Tire x dos dois lados, não some.'],
    [{ x: 4, empate: true, registro: [7] }, 'x + 3 = 7. Agora tire 3 dos dois lados: x = ?'],
    [{ x: 4, empate: true, registro: [7, 11] }, '11 é a saída. A pergunta pede a entrada x.'],
    [{ x: 4, empate: true, registro: [7, 10] }, 'Tire 3 dos dois lados; não some.'],
  ],
  '13-2': [
    [{ x: 6 }, 'x = 6: f dá 14 e g dá 14. Compare as duas saídas.'],
    [
      { x: 7, empate: true },
      'As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.',
    ],
    [
      { x: 7, empate: true, registro: [14] },
      '14 é a saída das duas regras. A pergunta pede a entrada x.',
    ],
    [
      { x: 7, empate: true, registro: [8] },
      '8 é a saída de g em x = 0. Leia o x da coluna do empate.',
    ],
    [
      { x: 7, empate: true, registro: [2] },
      '2 é a saída de f em x = 0. Leia o x da coluna do empate.',
    ],
  ],
  '14-1': [
    [{ caminho: 'xxxyyyy' }, 'O par é (x, y): primeiro 20 para a direita, depois 15 para cima.'],
    [{ caminho: emB }, 'Chegou em B! Os lados medem 20 e 15. Some os quadrados: 400 + 225.'],
    [{ caminho: emB, registro: [35] }, '20 + 15 soma os lados. Aqui some os quadrados dos lados.'],
    [{ caminho: emB, registro: [400] }, 'Esse é um quadrado só. Some os dois.'],
    [{ caminho: emB, registro: [625, 35] }, 'Pela malha são 35. AB é a reta, mais curta.'],
    [{ caminho: emB, registro: [625, 625] }, '625 é AB vezes AB.'],
  ],
  '14-2': [
    [{ caminho: emB, registro: [105] }, 'Pela malha são 105. AB é a reta.'],
    [{ caminho: emB, registro: [5625] }, '5625 é AB vezes AB.'],
    [
      { caminho: emB, registro: [225] },
      '225 = 9 × 25 usa o fator da área. AB é um comprimento, como os lados.',
    ],
    [{ caminho: emB, registro: [25] }, '25 é a AB de antes. Os lados agora são maiores.'],
    [{ caminho: emB, registro: [50] }, invMalhaQuadErro(50, 5625)],
  ],
  '15-1': [
    [
      { pares: [0, 1, 2], cobertos: tudoCoberto, registro: [8] },
      'Conte só as cópias dentro do maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: tudoCoberto, registro: [4, 12] },
      '12 = 6 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: tudoCoberto, registro: [4, 10] },
      '6 + 4 soma. Cada cópia tem a área inteira do menor.',
    ],
    [
      { pares: [0, 1, 2], cobertos: tudoCoberto, registro: [4, 36] },
      '36 = 6 × 6 multiplica a área por ela mesma. Use o número de cópias.',
    ],
  ],
  '15-2': [
    [
      { pares: [0, 1, 2], cobertos: nadaCoberto, registro: [24] },
      '24 = 12 × 2 usa o fator do lado. Veja quantas cópias cabem no maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: nadaCoberto, registro: [36] },
      '36 = 12 × 3: três cópias ainda não cobrem o maior.',
    ],
  ],
  '16-1': [
    [
      { hipotenusa: true },
      'A diagonal é a hipotenusa. Os quadrados: 289 e 64. Quanto sobra para o quadrado do outro lado?',
    ],
    [
      { hipotenusa: true, registro: [9] },
      'Isso tira os lados. Aqui são os quadrados, não os lados.',
    ],
    [
      { hipotenusa: true, registro: [353] },
      'Você somou. A hipotenusa tem o quadrado maior: tire o quadrado do lado.',
    ],
    [{ hipotenusa: true, registro: [225, 9] }, '9 = 17 − 8 tira os lados. 9 × 9 = 81, não 225.'],
    [{ hipotenusa: true, registro: [225, 14] }, '14 × 14 = 196: falta para 225.'],
    [{ hipotenusa: true, registro: [225, 18] }, 'Um cateto é menor que a hipotenusa 17.'],
  ],
  '16-2': [
    [{ hipotenusa: true }, 'A diagonal 29 é a hipotenusa. Quanto mede o outro lado?'],
    [
      { hipotenusa: true, registro: [9] },
      '29 − 20 = 9 tira os lados. 9 × 9 = 81, e o quadrado do outro lado é 841 − 400.',
    ],
    [
      { hipotenusa: true, registro: [49] },
      '29 + 20 soma os lados. Um cateto é menor que a hipotenusa 29.',
    ],
    [
      { hipotenusa: true, registro: [35] },
      '35 × 35 = 1225, perto de 841 + 400. A diagonal é a hipotenusa: tire, não some.',
    ],
    [
      { hipotenusa: true, registro: [20] },
      '20 × 20 = 400. Compare com a diferença entre os quadrados da diagonal e do lado.',
    ],
    [{ hipotenusa: true, registro: [30] }, 'Um cateto é menor que a hipotenusa 29.'],
  ],
}

/**
 * As respostas de cada momento (as lacunas do registro, na ordem, e o resultado) e os dados que a
 * tela mostra antes delas (a fala do começo, o que o código da mecânica diz ao tocar o material,
 * as medidas da figura): uma dica, um retorno, a previsão ou o "No vídeo:" não podem dizer uma
 * resposta que ainda não está na tela.
 */
const RESPOSTAS: Readonly<
  Record<string, Readonly<{ lacunas: readonly number[]; fim: number; dados: readonly number[] }>>
> = {
  '10-1': { lacunas: [8, 6, 14], fim: 7, dados: [8, 6] },
  '10-2': { lacunas: [5], fim: 5, dados: [6, 4] },
  '11-1': { lacunas: [120, 520, 130, 390], fim: 390, dados: [100, 400, 30, 25, 10] },
  '11-2': { lacunas: [195], fim: 195, dados: [200, 30, 25] },
  '12-1': { lacunas: [7500, 75], fim: 75, dados: [1, 2500, 3, 100] },
  '12-2': { lacunas: [70], fim: 70, dados: [1, 3500, 2, 100] },
  // O código da mecânica (`arqRegrasFala.achou`) diz a saída do empate ao tocar a coluna.
  '13-1': { lacunas: [7, 4], fim: 4, dados: [0, 3, 7, 11] },
  '13-2': { lacunas: [6], fim: 6, dados: [0, 2, 8, 14] },
  // O código da mecânica diz os quadrados dos lados ao chegar em B.
  '14-1': { lacunas: [625, 25], fim: 25, dados: [0, 20, 15, 5, 400, 225] },
  '14-2': { lacunas: [75], fim: 75, dados: [0, 15, 60, 45] },
  // Os lados das figuras estão na tela (3-4-5 e 6-8-10; 6-5-5 e 12-10-10).
  '15-1': { lacunas: [4, 24], fim: 24, dados: [3, 4, 5, 6, 8, 10] },
  '15-2': { lacunas: [48], fim: 48, dados: [12, 5, 6, 10] },
  // O código da mecânica diz os quadrados da diagonal e do lado ao tocar a hipotenusa.
  '16-1': { lacunas: [225, 15], fim: 15, dados: [8, 17, 289, 64] },
  '16-2': { lacunas: [21], fim: 21, dados: [20, 29, 841, 400] },
}
/** Quantas lacunas já estão preenchidas quando a fala fixa `i` da solução aparece. */
const FALAS_DEPOIS_DE: Readonly<Record<string, readonly number[]>> = {
  '11-1': [0, 0, 1, 2, 2, 2, 3],
  '11-2': [0, 0, 0, 0],
  '12-1': [0, 0, 0, 0, 1],
  '12-2': [0, 0, 0, 0],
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

/** Os campos que formam o caso de cada mecânica (o resto da config é só da faixa ou da tela). */
const CASO: Readonly<Record<string, readonly string[]>> = {
  aula_arq_candidatos: ['soma', 'diferenca'],
  aula_con_porcento: ['base', 'aumento', 'desconto'],
  aula_con_escala: ['escala', 'cm'],
  aula_arq_regras: ['fMais', 'gMais'],
  aula_inv_malha: ['unidade', 'alvo'],
  aula_arq_semelhanca: ['figura'],
  aula_arq_pitagoras: ['lado', 'diagonal'],
}
const casoDe = (item: AulaFaiscaMomento) => {
  const c = item.config as unknown as Record<string, unknown>
  const campos = CASO[String(c.mechanic)] ?? []
  return JSON.stringify([c.mechanic, ...campos.map((k) => c[k])])
}
const OUTRAS: Readonly<Record<string, Readonly<Record<number, readonly unknown[]>>>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  visionario: AULAS_VISIONARIO,
  realizador: AULAS_REALIZADOR,
}
const iguaisEmOutraFaixa = (item: AulaFaiscaMomento) =>
  Object.entries(OUTRAS).flatMap(([faixa, aulas]) =>
    Object.entries(aulas).flatMap(([aula, momentos]) =>
      (momentos as AulaFaiscaMomento[])
        .map((m, i) => (casoDe(m) === casoDe(item) ? `${faixa}/${aula}/${i + 1}` : null))
        .filter((x): x is string => x !== null),
    ),
  )

describe('Arquiteto, módulo 3 (aulas 10 a 16): o caso próprio de cada momento', () => {
  test('as sete aulas têm caso nos dois momentos, e o protótipo continua o mesmo', () => {
    expect(Object.keys(CASOS_QA3).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) for (const caso of CASOS_QA3[aula] ?? []) expect(caso).not.toBeNull()
    // O protótipo, de onde o Visionário e o Realizador partem, não muda.
    expect(AULAS_ARQUITETO_BASE[10]).toBe(Q1_AULAS[10] as never)
    expect(AULAS_ARQUITETO_BASE[11]).toBe(QR1_AULAS[11] as never)
    expect(AULAS_ARQUITETO_BASE[12]).toBe(QR1_AULAS[12] as never)
    expect(AULAS_ARQUITETO_BASE[13]).toBe(Q1_AULAS[13] as never)
    expect(AULAS_ARQUITETO_BASE[14]).toBe(QR2_AULAS[14] as never)
    expect(AULAS_ARQUITETO_BASE[15]).toBe(Q1_AULAS[15] as never)
    expect(AULAS_ARQUITETO_BASE[16]).toBe(Q1_AULAS[16] as never)
    const base = (aula: number, m: number) =>
      AULAS_ARQUITETO_BASE[aula]?.[m]?.config as unknown as Record<string, unknown>
    expect(base(10, 0)).toMatchObject({ soma: 7, diferenca: 3 })
    expect(base(10, 1)).toMatchObject({ soma: 8, diferenca: 0 })
    expect(base(11, 0)).toMatchObject({ base: 200, aumento: 20 })
    expect(base(11, 1)).toMatchObject({ base: 400, aumento: 20 })
    expect(base(12, 0)).toMatchObject({ escala: 2000, cm: 3 })
    expect(base(12, 1)).toMatchObject({ escala: 4000, cm: 3 })
    expect(base(13, 0)).toMatchObject({ fMais: 2, gMais: 7 })
    expect(base(13, 1)).toMatchObject({ fMais: 4, gMais: 8 })
    expect(base(14, 0)).toMatchObject({ unidade: 4, alvo: [3, 4] })
    expect(base(14, 1)).toMatchObject({ unidade: 8, alvo: [3, 4] })
    expect(base(16, 0)).toMatchObject({ lado: 10, diagonal: 26 })
    expect(base(16, 1)).toMatchObject({ lado: 20, diagonal: 52 })
    expect(AULAS_ARQUITETO_BASE[15]?.[0]?.solution).not.toBe(momento(15, 1).solution)
  })

  test('cada momento é válido, com a fala do começo da mecânica e a solução fora da tela do aluno', () => {
    for (const { item, m } of todos()) {
      const c = FaiscaGameConfigSchema.parse(item.config)
      const s = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(c, s)).toBeNull()
      expect(cfg(item).momento).toBe(m)
      const fala = (() => {
        switch (cfg(item).mechanic) {
          case 'aula_arq_candidatos':
            return arqCandidatosFala.comeco(config(item))
          case 'aula_arq_regras':
            return arqRegrasFala.comeco(config(item))
          case 'aula_arq_semelhanca':
            return arqSemelhancaFala.comeco(config(item))
          case 'aula_arq_pitagoras':
            return arqPitagorasFala.comeco(config(item))
          case 'aula_con_porcento':
          case 'aula_con_escala':
            return sol(item).falas?.[0]
          default:
            return item.prompt
        }
      })()
      expect(item.prompt).toBe(fala as string)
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
      for (const privado of ['explanation', 'falas', 'falasLinhas', 'errada', 'registro'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      expect(learner).toContain(cfg(item).revisao.titulo)
    }
  })

  test('a previsão e a revisão têm a forma do passo do Arquiteto', () => {
    for (const { item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(c.previsao.opcoes.length).toBeGreaterThanOrEqual(2)
      expect(s.previsao).toBeGreaterThanOrEqual(0)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.revisao.itens).toHaveLength(3)
      expect(s.revisao.falas).toHaveLength(3)
      expect(s.revisao.falasLinhas).toHaveLength(c.revisao.linhas.length)
      for (const [i, fala] of s.revisao.falasLinhas.entries())
        expect(fala.length > 0).toBe(i !== s.revisao.errada)
      expect(s.revisao.falas[s.revisao.certo]).toBe(s.explanation)
      for (const [i, fala] of s.revisao.falas.entries())
        if (i !== s.revisao.certo) expect(fala.length).toBeGreaterThan(0)
      expect(c.plano.length).toBeGreaterThanOrEqual(2)
    }
  })

  test('a jogada certa, com a previsão que acontece, pede a revisão; a revisão passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave]
      if (!vence) throw new Error(`Sem jogada: ${chave}`)
      const s = sol(item)
      // Sem a previsão, não passa.
      expect(check(item, {}).marks).toEqual(['previsao'])
      expect(check(item, vence).marks).toEqual(['previsao'])
      const jogada = { ...vence, previsao: s.previsao }
      expect(check(item, jogada)).toEqual({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        summary: expect.any(String),
        marks: ['revisao', 'previsao-certa'],
      })
      const outra = s.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'revisao',
        'previsao-diferente',
      ])
      for (const [i, fala] of s.revisao.falasLinhas.entries()) {
        if (i === s.revisao.errada) continue
        expect(check(item, { ...jogada, revisaoLinha: i })).toMatchObject({
          result: 'not_yet',
          feedback: fala,
        })
      }
      const errada = { ...jogada, revisaoLinha: s.revisao.errada }
      expect(decides(item, jogada, errada)).toBe(true)
      expect(check(item, errada)).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).revisao.pergunta,
        marks: ['revisao', 'revisao-corrigir', 'previsao-certa'],
      })
      for (const i of [0, 1, 2]) {
        const resultado = check(item, { ...errada, revisaoCorrecao: i })
        if (i === s.revisao.certo)
          expect(resultado).toMatchObject({ result: 'passed', feedback: s.explanation })
        else expect(resultado).toMatchObject({ result: 'not_yet', feedback: s.revisao.falas[i] })
      }
      expect(
        isFaiscaGameAnswered(
          item.config,
          stateOf(item, { ...errada, revisaoCorrecao: s.revisao.certo }),
        ),
      ).toBe(true)
    }
  })

  test('os erros típicos devolvem a fala exata, sem abrir a revisão', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const resultado = check(item, { ...patch, previsao: sol(item).previsao })
        expect({ patch, feedback: resultado.feedback }).toEqual({ patch, feedback: fala })
        expect(resultado.result).toBe('not_yet')
        expect(resultado.marks ?? []).not.toContain('revisao')
      }
    }
  })

  test('nenhuma dica, retorno, previsão ou "No vídeo:" diz uma resposta ainda não preenchida', () => {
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
      if (s.medida)
        semResposta(
          chave,
          0,
          (s.medida.erros ?? []).map((erro) => erro.fala),
          `${chave} medida`,
        )
      const depois = FALAS_DEPOIS_DE[chave]
      for (const [i, fala] of (s.falas ?? []).entries())
        semResposta(chave, depois?.[i] ?? 0, [fala], `${chave} fala ${i + 1}`)
      // O "No vídeo:" vem dos vídeos do Arquiteto quando o coordenador o copia para o core.
      if (REVER_DO_ARQUITETO[aula]) {
        expect(item.rever).toBe(REVER_DO_ARQUITETO[aula]?.[m - 1] as string)
        expect(item.rever).not.toMatch(/\d/)
      }
    }
  })

  test('o caso é diferente do de qualquer outra faixa com a mesma mecânica', () => {
    for (const { aula, item } of todos()) {
      const iguais = iguaisEmOutraFaixa(item)
      if (aula === 15)
        // A mecânica da aula 15 só tem as duas figuras fixas do código (o retângulo 3-4-5 e o
        // isósceles 5-5-6): o Visionário 15 e o Realizador 36, que partem do protótipo, usam as
        // mesmas. Trocar a figura pede mudar a mecânica compartilhada.
        expect(iguais.every((x) => /^(visionario\/15|realizador\/36)\//.test(x))).toBe(true)
      else expect({ aula, iguais }).toEqual({ aula, iguais: [] })
    }
    // Os dois momentos de cada aula são casos diferentes, e diferentes do protótipo.
    for (const aula of AULAS) {
      expect(casoDe(momento(aula, 1))).not.toBe(casoDe(momento(aula, 2)))
      if (aula !== 15)
        for (const m of [1, 2] as const)
          expect(casoDe(momento(aula, m))).not.toBe(
            casoDe(AULAS_ARQUITETO_BASE[aula]?.[m - 1] as AulaFaiscaMomento),
          )
    }
  })

  test('`semAntecipar` só no Arquiteto: sem o campo, as falas são as de antes', () => {
    // Ligado nos momentos do Arquiteto das três mecânicas que antecipavam um número.
    for (const aula of [10, 13, 16])
      for (const m of [1, 2] as const)
        expect((momento(aula, m).config as unknown as Patch).semAntecipar).toBe(true)
    // O protótipo, de onde o Visionário e o Realizador partem, segue sem o campo.
    const proto = (aula: number, m: number) =>
      AULAS_ARQUITETO_BASE[aula]?.[m]?.config as unknown as Record<string, unknown>
    for (const aula of [10, 13, 15, 16])
      for (const m of [0, 1]) expect(proto(aula, m)).not.toHaveProperty('semAntecipar')
    for (const catalogo of [AULAS_VISIONARIO_BASE, AULAS_REALIZADOR_BASE])
      for (const momentos of Object.values(catalogo))
        for (const item of momentos) expect(item.config).not.toHaveProperty('semAntecipar')
    // Sem o campo, as falas do protótipo (os mesmos números, as falas de antes).
    const base = (aula: number, m: number) => proto(aula, m) as never
    expect(arqCandidatosFala.achou(base(10, 0))).toBe(
      '5 − 2 = 3: o ponto cai na linha. Volte ao enunciado: 5 + 2 = ?',
    )
    expect(arqCandidatosFala.achou(base(10, 1))).toBe(
      '4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?',
    )
    expect(arqRegrasFala.mais(base(13, 0), 5)).toBe(
      'x = 5: f dá 12 e g dá 12. Achou? Toque na coluna.',
    )
    expect(arqRegrasFala.achou(base(13, 0))).toBe(
      'Empate em x = 5: as duas dão 12. Confira pela regra: tire x dos dois lados.',
    )
    expect(arqRegrasFala.achou(base(13, 1))).toBe(
      'As duas dão 12 nessa coluna. Para qual x? Responda com a entrada.',
    )
    // E o servidor devolve a fala de antes no momento do protótipo.
    const prototipo = AULAS_ARQUITETO_BASE[10]?.[1] as AulaFaiscaMomento
    const previsao = (prototipo.solution as unknown as Sol).previsao
    expect(check(prototipo, { testados: [0], previsao }).feedback).toBe(
      '4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?',
    )
    // Com o campo, a mesma config ganha as falas sem o número.
    expect(arqCandidatosFala.achou({ ...proto(10, 1), semAntecipar: true } as never)).toBe(
      'Achou o par que cumpre as duas condições. Leia o maior dele.',
    )
    expect(arqRegrasFala.mais({ ...proto(13, 0), semAntecipar: true } as never, 5)).toBe(
      'x = 5: f dá 12 e g dá 12. Compare as duas saídas.',
    )
  })

  test('`pedidoCurto` (só o momento 1 da semelhança): a fala do começo em duas linhas; sem ele, a de antes', () => {
    const curto = momento(15, 1)
    expect((curto.config as unknown as Patch).pedidoCurto).toBe(true)
    expect(curto.prompt).toBe(ARQ_SEMELHANCA_PEDIDO_CURTO)
    expect(curto.prompt.length).toBeLessThanOrEqual(90)
    // O servidor devolve a mesma fala curta enquanto os lados não estão ligados.
    const previsao = (curto.solution as unknown as Sol).previsao
    expect(check(curto, { pares: [0, null, null], previsao }).feedback).toBe(
      ARQ_SEMELHANCA_PEDIDO_CURTO,
    )
    // Sem o campo (os protótipos), a fala de antes. No curso, só o momento 1 da semelhança liga
    // (Arquiteto 15, Visionário 15 e Realizador 36, revisão do Faça você), sempre com o pedido curto.
    const prototipo = AULAS_ARQUITETO_BASE[15]?.[0] as AulaFaiscaMomento
    expect(prototipo.config).not.toHaveProperty('pedidoCurto')
    expect(arqSemelhancaFala.comeco(prototipo.config as never)).toBe(
      'O maior é o menor ampliado e girado. Toque num lado do menor e no lado que corresponde a ele no maior.',
    )
    for (const catalogo of [AULAS_VISIONARIO_BASE, AULAS_REALIZADOR_BASE])
      for (const momentos of Object.values(catalogo))
        for (const item of momentos) expect(item.config).not.toHaveProperty('pedidoCurto')
    for (const catalogo of [AULAS_VISIONARIO, AULAS_REALIZADOR])
      for (const momentos of Object.values(catalogo))
        for (const item of momentos)
          if (item.config.mechanic === 'aula_arq_semelhanca' && 'pedidoCurto' in item.config)
            expect(item.prompt).toBe(ARQ_SEMELHANCA_PEDIDO_CURTO)
    // No momento 2 o campo é recusado.
    const m2 = momento(15, 2)
    expect(FaiscaGameConfigSchema.safeParse({ ...m2.config, pedidoCurto: true }).success).toBe(
      false,
    )
  })
})
