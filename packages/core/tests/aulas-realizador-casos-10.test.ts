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
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import type { CasoDoRealizador } from '../src/activity-games/explorador/realizador-casos'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR4_AULAS } from '../src/activity-games/explorador/rr4-aulas'
import { CASOS_RV10 } from '../src/activity-games/explorador/rv10-casos'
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
 * O caso próprio do Realizador nas aulas 55 a 61 (módulo 10, revisão de 22/12/2026): cada momento
 * com números que nenhuma outra faixa, nenhum protótipo e nenhuma outra aula do Realizador usa na
 * mesma mecânica, a resposta recalculada pela mecânica, a previsão e a situação nova reescritas, e
 * nenhuma dica, previsão, retorno ou "No vídeo:" que diga a resposta de uma lacuna ainda vazia.
 */

const AULAS = [55, 56, 57, 58, 59, 60, 61] as const
const MECANICA: Readonly<Record<number, string>> = {
  55: 'aula_con_produtos',
  56: 'aula_con_divisao',
  57: 'aula_con_diagonais',
  58: 'aula_con_mediana',
  59: 'aula_inv_barras',
  60: 'aula_inv_magico',
  61: 'aula_inv_maquina',
}

type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Sol = Readonly<{
  registro: readonly Lacuna[]
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    pedido?: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

function todos() {
  return AULAS.flatMap((aula) => {
    const par = AULAS_REALIZADOR[aula]
    if (!par) throw new Error(`Aula ausente: ${aula}`)
    return par.map((item, i) => {
      const caso = CASOS_RV10[aula]?.[i]
      if (!caso) throw new Error(`Caso ausente: ${aula}-${i + 1}`)
      return { aula, m: (i + 1) as 1 | 2, chave: `${aula}-${i + 1}`, item, caso }
    })
  })
}
const prever = (caso: CasoDoRealizador) => {
  if (!caso.prever) throw new Error('Sem previsão no caso.')
  return caso.prever
}
const situacao = (caso: CasoDoRealizador) => {
  if (!caso.situacao) throw new Error('Sem situação no caso.')
  return caso.situacao
}

const T1 = aulaDivisaoEtapas(1390, 8)
const T2 = aulaDivisaoEtapas(2475, 6)
const cantos = (n: number) => Array.from({ length: n - 3 }, (_, k) => k + 2)
// As jogadas que chegam ao fim do brinquedo, com os números do caso próprio.
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '55-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 320, null, 828] },
  '55-2': { corteLargura: 2, corteAltura: 0, registro: [500, 70, 300, 42, 912] },
  '56-1': { tiradas: T1, registro: [173, 6] },
  '56-2': { tiradas: T2, registro: [3] },
  '57-1': { diagonais: cantos(11), registro: [9, 1620] },
  '57-2': { diagonais: cantos(14), registro: [2160] },
  '58-1': { lugar: [1, 2, 0], registro: [7, 7] },
  '58-2': { mudou: true, registro: [9, 18] },
  '59-1': { pedaco: 'volta', registro: [16, 8, 27] },
  '59-2': { pedaco: 'fora', registro: [26] },
  '60-1': { casas: [1, null, 4, null, null, 0, 3, 2, null], registro: [225, 75] },
  '60-2': { casas: [null, 4, 0, 1, null, 2, 3, null, null], registro: [114] },
  '61-1': { desfeitos: [1, 0], registro: [68, 17, 81] },
  '61-2': { desfeitos: [1, 0], registro: [28] },
}
/** As respostas certas de cada lacuna, conferidas contra a conta (não contra a própria solução). */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '55-1': [40 * 10, 6 * 10, 40 * 8, 6 * 8, 46 * 18],
  '55-2': [50 * 10, 7 * 10, 50 * 6, 7 * 6, 57 * 16],
  '56-1': [Math.floor(1390 / 8), 1390 % 8],
  '56-2': [2475 % 6],
  '57-1': [11 - 2, (11 - 2) * 180],
  '57-2': [(14 - 2) * 180],
  '58-1': [7, 7],
  '58-2': [9, (5 + 9 + 40) / 3],
  '59-1': [35 - 19, (35 - 19) / 2, (35 + 19) / 2],
  '59-2': [(38 + 14) / 2],
  '60-1': [21 + 22 + 23 + 24 + 25 + 26 + 27 + 28 + 29, (9 * 21 + 36) / 3],
  '60-2': [(9 * 34 + 36) / 3],
  '61-1': [81 - 13, (81 - 13) / 4, ((81 - 13) / 4) * 4 + 13],
  '61-2': [95 / 5 + 9],
}
// Os erros típicos do brinquedo e a fala exata (depois da previsão).
const ERRO: Readonly<Record<string, readonly (readonly [Record<string, unknown>, string])[]>> = {
  '55-1': [
    [
      { corteLargura: 1, corteAltura: 2, registro: [null, 60, 320, null, 448] },
      'Faltaram dois retângulos.',
    ],
    [
      { corteLargura: 1, corteAltura: 2, registro: [null, 60, 320, null, 768] },
      'Faltou um retângulo. Some as quatro áreas.',
    ],
  ],
  '55-2': [
    [
      { corteLargura: 2, corteAltura: 0, registro: [500, 70, 300, 42, 542] },
      'Faltaram dois retângulos: 7 × 10 e 50 × 6.',
    ],
  ],
  '56-1': [
    [
      { tiradas: T1, registro: [11] },
      'Cada toque vale 100, 10 ou 1 grupo, pelo tamanho. Confira as tiradas de cada tamanho.',
    ],
    [
      { tiradas: T1, registro: [173, 0] },
      '0 é o último algarismo de 1390, não o que sobra. Olhe o estoque no fim.',
    ],
  ],
  '56-2': [
    [{ tiradas: T2, registro: [412] }, '412 são os grupos. A pergunta é o resto.'],
    [
      { tiradas: T2, registro: [5] },
      '5 é o último algarismo de 2475, não o que sobra. Tire os grupos.',
    ],
  ],
  '57-1': [
    [{ diagonais: cantos(11), registro: [8] }, '8 são as diagonais. Conte os triângulos pintados.'],
    [
      { diagonais: cantos(11), registro: [9, 1980] },
      '1980 usa os 11 lados. São os triângulos que valem 180° cada.',
    ],
  ],
  '57-2': [
    [
      { diagonais: cantos(14), registro: [2520] },
      '2520 usa os 14 lados. São os triângulos que valem 180° cada.',
    ],
  ],
  '58-1': [
    [
      { lugar: [1, 2, 0], registro: [7, 22] },
      '22 é a soma das três. A mediana não é conta: é a do meio, em ordem.',
    ],
    [
      { lugar: [1, 2, 0], registro: [7, 3] },
      'Essa é uma ponta. A mediana fica no meio, com a fila em ordem.',
    ],
  ],
  '58-2': [
    [
      { mudou: true, registro: [18] },
      'A mediana não é uma conta: é a barra do meio, com a fila em ordem.',
    ],
    [{ mudou: true, registro: [9, 54] }, '54 é a soma das três. A média é a parte de cada uma.'],
  ],
  '59-1': [
    [{ pedaco: 'fora', registro: [54] }, 'Tire o pedaço: é menos, não mais.'],
    [{ pedaco: 'volta', registro: [16, 8, 11] }, 'O pedaço volta para o maior: some, não tire.'],
  ],
  '59-2': [
    [
      { pedaco: 'fora', registro: [33] },
      'Metade da soma mais o pedaço inteiro passa da conta: o pedaço também foi repartido.',
    ],
  ],
  '60-1': [
    [{ registro: [196] }, 'Faltou o 29.'],
    [{ registro: [225, 25] }, '25 é o número do centro. A linha soma três números.'],
  ],
  '60-2': [[{ registro: [88] }, 'Cada linha tem 3 números, e cada um deles cresceu 13.']],
  '61-1': [
    [{ desfeitos: [1], registro: [94] }, 'Desfazer o + 13 é tirar 13, não somar.'],
    [{ desfeitos: [1, 0], registro: [68, 64] }, 'Desfazer o × 4 é dividir por 4, não tirar 4.'],
  ],
  '61-2': [
    [{ desfeitos: [1, 0], registro: [19] }, '19 é o meio do caminho: falta desfazer o − 9.'],
    [{ desfeitos: [1, 0], registro: [10] }, 'Desfazer o − 9 é somar 9, não tirar.'],
  ],
}
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}

/** Os números escritos num texto (3,2 fica de fora). */
const numeros = (texto: string) =>
  new Set([...texto.matchAll(/\d+(?:,\d+)?/g)].map((m) => m[0]).filter((n) => !n.includes(',')))
/** As respostas de 10 para cima que o texto diz, fora os números dados na fala do começo. */
function dizResposta(texto: string, respostas: readonly number[], prompt: string): number[] {
  const ditos = numeros(texto)
  const dados = numeros(prompt)
  return respostas.filter((r) => r >= 10 && !dados.has(String(r)) && ditos.has(String(r)))
}
/** A config sem o que não é o caso (o passo de cada faixa, o tema, o plano e o momento). */
function casoDaConfig(config: unknown) {
  const {
    tema: _t,
    plano: _p,
    previsao: _pr,
    revisao: _r,
    porque: _q,
    momento: _m,
    fronteira: _f,
    situacao: _s,
    semAntecipar: _a,
    ...resto
  } = config as Record<string, unknown>
  return resto
}

describe('aulas 55 a 61 do Realizador com caso próprio (módulo 10)', () => {
  test('o protótipo continua o mesmo; o caso entra só no catálogo do curso', () => {
    expect(Object.keys(CASOS_RV10).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) {
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR4_AULAS[aula] as never)
      expect(CASOS_RV10[aula]?.every((c) => c !== null)).toBe(true)
      for (const [i, caso] of (CASOS_RV10[aula] ?? []).entries())
        expect(AULAS_REALIZADOR[aula]?.[i]?.prompt).toBe(caso?.prompt as never)
    }
    expect(RR4_AULAS[55]?.[0].prompt).toBe(
      'O retângulo mede 26 por 15. Corte cada lado em dezenas e unidades.',
    )
    expect((RR4_AULAS[56]?.[1].config as unknown as { dividendo: number }).dividendo).toBe(950)
    expect((RR4_AULAS[60]?.[0].config as unknown as { primeiro: number }).primeiro).toBe(1)
    expect((RR4_AULAS[61]?.[0].config as unknown as { saida: number }).saida).toBe(17)
  })

  test('cada momento é válido, e a solução não vai para a tela', () => {
    for (const { aula, m, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as never)
      expect(cfg(item).momento).toBe(m)
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const chave of ['porque', 'revisao', 'fronteira']) {
        expect(chave in item.config).toBe(false)
        expect(chave in item.solution).toBe(false)
      }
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
      for (const segredo of ['"solution"', '"falas"', '"falasMetodos"', '"certa"', '"certo"'])
        expect(learner).not.toContain(segredo)
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).situacao.contexto)
    }
  })

  test('as respostas da solução são as da conta, e a festa diz a resposta final', () => {
    for (const { chave, item } of todos()) {
      const certos = sol(item).registro.map((l) => l.certo)
      expect([chave, certos]).toEqual([chave, RESPOSTAS[chave] as never])
      const final = certos.at(-1) as number
      expect(numeros(sol(item).explanation).has(String(final))).toBe(true)
    }
    // O quadrado da solução do 60: todas as linhas, colunas e diagonais com a soma certa.
    for (const [m, soma] of [
      [0, 75],
      [1, 114],
    ] as const) {
      const g = (AULAS_REALIZADOR[60]?.[m]?.solution as unknown as { grade: number[] }).grade
      for (const linha of [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
      ])
        expect(linha.reduce((t, k) => t + (g[k] ?? Number.NaN), 0)).toBe(soma)
      expect(g[4]).toBe(soma / 3)
    }
    // O maior das barras (59) e a média com a medida que mudou (58).
    expect((AULAS_REALIZADOR[59]?.[0]?.solution as unknown as { maior: number }).maior).toBe(27)
    expect((AULAS_REALIZADOR[59]?.[1]?.solution as unknown as { maior: number }).maior).toBe(26)
  })

  test('a previsão e a situação têm a forma certa, com a fala da razão certa igual à festa', () => {
    for (const { chave, item, caso } of todos()) {
      const p = prever(caso)
      const s = situacao(caso)
      expect(cfg(item).previsao).toEqual({ pergunta: p.pergunta, opcoes: p.opcoes })
      expect(sol(item).previsao).toBe(p.certo)
      expect(p.certo).toBeLessThan(p.opcoes.length)
      expect(cfg(item).situacao).toEqual({
        contexto: s.contexto,
        metodos: s.metodos.map((x) => x.t),
        pergunta: s.pergunta,
        razoes: s.razoes.map((x) => x.t),
      })
      const r = sol(item).situacao
      expect(r.metodo).toBe(s.metodoCerto)
      expect(r.certa).toBe(s.certa)
      expect(r.falasMetodos).toEqual(s.metodos.map((x) => x.fala))
      // O caminho certo usa a mesma matemática; os outros dizem o que falta ou que não respondem.
      for (const [i, x] of s.metodos.entries())
        expect([chave, i, /mesma (matemática|ideia) da aula/.test(x.fala)]).toEqual([
          chave,
          i,
          i === s.metodoCerto,
        ])
      expect(s.metodos.filter((x) => /não responde/.test(x.fala))).toHaveLength(1)
      expect(r.falas[s.certa]).toBe(sol(item).explanation)
      expect(s.razoes[s.certa]?.porque).toBe('')
      for (const [i, x] of s.razoes.entries())
        if (i !== s.certa) {
          expect(r.falas[i]).toBe(x.porque)
          expect(x.porque.length).toBeGreaterThan(0)
        }
    }
    // O caminho certo e a razão certa mudam de lugar entre os momentos.
    expect(new Set(todos().map(({ caso }) => situacao(caso).metodoCerto)).size).toBe(3)
    expect(new Set(todos().map(({ caso }) => situacao(caso).certa)).size).toBe(3)
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caminho', () => {
    for (const { chave, item, caso } of todos()) {
      const p = prever(caso)
      const jogada = vence(chave)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: p.pergunta,
        marks: ['previsao'],
      })
      expect(check(item, jogada)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const outra = p.opcoes.findIndex((_, i) => i !== p.certo)
      expect([chave, check(item, { ...jogada, previsao: p.certo })]).toEqual([
        chave,
        {
          result: 'not_yet',
          feedback: K_SITUACAO_PEDIDO,
          summary: expect.any(String),
          marks: ['situacao', 'previsao-certa'],
        },
      ])
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        marks: ['situacao', 'previsao-diferente'],
      })
    }
  })

  test('o caminho errado devolve a fala dele; o certo pede a razão; a errada, o porquê', () => {
    for (const { chave, item, caso } of todos()) {
      const s = situacao(caso)
      const jogada = { ...vence(chave), previsao: prever(caso).certo }
      for (const [i, x] of s.metodos.entries()) {
        if (i === s.metodoCerto) continue
        const metodo = { ...jogada, situacaoMetodo: i }
        expect(check(item, metodo)).toEqual({
          result: 'not_yet',
          feedback: x.fala,
          summary: expect.any(String),
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, metodo)).toBe(true)
      }
      const achou = { ...jogada, situacaoMetodo: s.metodoCerto }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: s.metodos[s.metodoCerto]!.fala,
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      expect(decides(item, jogada, achou)).toBe(true)
      for (const [i, x] of s.razoes.entries()) {
        if (i === s.certa) continue
        const razao = { ...achou, situacaoRazao: i }
        expect(check(item, razao)).toEqual({
          result: 'not_yet',
          feedback: x.porque,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, razao)).toBe(true)
      }
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(decides(item, achou, certa)).toBe(true)
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata', () => {
    for (const { chave, item, caso } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect([chave, avaliado]).toMatchObject([chave, { result: 'not_yet', feedback: fala }])
        expect(avaliado.marks).toContain('lacuna')
        expect(avaliado.marks).not.toContain('situacao')
        // Com o brinquedo errado, tocar num caminho da situação não adianta.
        expect(
          check(item, { ...jogada, previsao: 0, situacaoMetodo: situacao(caso).metodoCerto })
            .feedback,
        ).toBe(fala)
      }
    }
  })

  test('nenhuma dica, previsão, retorno ou "No vídeo:" diz uma resposta ainda não preenchida', () => {
    for (const { aula, m, chave, item } of todos()) {
      const registro = sol(item).registro
      const respostas = registro.map((l) => l.certo)
      const p = cfg(item).previsao
      for (const texto of [...item.hints, p.pergunta, ...p.opcoes])
        expect([chave, texto, dizResposta(texto, respostas, item.prompt)]).toEqual([
          chave,
          texto,
          [],
        ])
      // O retorno de uma lacuna pode citar as de antes (já preenchidas), nunca a dela nem as de depois.
      for (const [i, lacuna] of registro.entries()) {
        const adiante = respostas.slice(i)
        for (const texto of [...(lacuna.erros ?? []).map((e) => e.fala), lacuna.outro ?? ''])
          expect([chave, texto, dizResposta(texto, adiante, item.prompt)]).toEqual([
            chave,
            texto,
            [],
          ])
      }
      // As falas fixas da mediana (as que abrem cada lacuna) não dizem a resposta dela.
      const falas = (item.solution as unknown as { falas?: readonly string[] }).falas
      if (falas)
        for (const [i, fala] of falas.entries())
          expect([chave, fala, dizResposta(fala, respostas.slice(i), item.prompt)]).toEqual([
            chave,
            fala,
            [],
          ])
      // O "No vídeo:" do Realizador vem da fonte dos vídeos (o coordenador copia); antes da cópia,
      // o do protótipo continua.
      const rever = REVER_DO_REALIZADOR[aula]?.[m - 1]
      if (rever) {
        expect(item.rever).toBe(rever)
        expect(rever).not.toMatch(/\d/)
      } else expect(item.rever).toBe(AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.rever as never)
    }
  })

  test('`semAntecipar`: ligado nos produtos e na divisão; sem ele, a fala é a de antes', () => {
    const base = (aula: number, m: 1 | 2) => {
      const item = AULAS_REALIZADOR_BASE[aula]?.[m - 1]
      if (!item) throw new Error(`Base ausente: ${aula}-${m}`)
      return item
    }
    const meu = (aula: number, m: 1 | 2) => {
      const item = AULAS_REALIZADOR[aula]?.[m - 1]
      if (!item) throw new Error(`Momento ausente: ${aula}-${m}`)
      return item
    }
    const fala = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
      check(item, { ...patch, previsao: 0 }).feedback
    for (const aula of [55, 56])
      for (const m of [1, 2] as const) {
        expect((meu(aula, m).config as { semAntecipar?: true }).semAntecipar).toBe(true)
        expect('semAntecipar' in base(aula, m).config).toBe(false)
      }
    for (const aula of [57, 58, 59, 60, 61])
      for (const m of [1, 2] as const) expect('semAntecipar' in meu(aula, m).config).toBe(false)
    // 55, momento 1: o corte errado (antes, com o corte certo).
    expect(fala(meu(55, 1), { corteLargura: 0 })).toBe(
      'Corte em dezenas e unidades: quantas dezenas inteiras cabem no 46?',
    )
    expect(fala(base(55, 1), { corteLargura: 0 })).toBe('Corte em dezenas e unidades: 20 e 6.')
    // 56, momento 1: a fala do registro (antes, com o que sobrou).
    expect(fala(meu(56, 1), { tiradas: T1 })).toBe(
      'Não cabe mais nenhum grupo de 8. Agora o registro: some os grupos de cada etapa.',
    )
    expect(fala(base(56, 1), { tiradas: aulaDivisaoEtapas(1125, 7) })).toBe(
      'Sobram 5. Agora o registro: quantos grupos de 7 ao todo?',
    )
  })

  test('o caso é diferente do de todas as outras faixas, dos protótipos e das outras aulas do Realizador', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
        visionario: AULAS_VISIONARIO,
        'visionario-prototipo': AULAS_VISIONARIO_BASE,
        'realizador-prototipo': AULAS_REALIZADOR_BASE,
      }
    for (const { aula, chave, item } of todos()) {
      const meu = casoDaConfig(item.config)
      const mecanica = cfg(item).mechanic
      let comparados = 0
      for (const [faixa, catalogo] of Object.entries(outras))
        for (const [outra, momentos] of Object.entries(catalogo))
          for (const [i, x] of momentos.entries()) {
            if (x.config.mechanic !== mecanica) continue
            comparados++
            expect([chave, `${faixa}/${outra}/${i + 1}`, casoDaConfig(x.config)]).not.toEqual([
              chave,
              `${faixa}/${outra}/${i + 1}`,
              meu,
            ])
            expect([chave, x.prompt]).not.toEqual([chave, item.prompt])
          }
      expect(comparados).toBeGreaterThanOrEqual(6)
      for (const [outra, par] of Object.entries(AULAS_REALIZADOR))
        for (const [i, x] of par.entries()) {
          if (x.config.mechanic !== mecanica || (Number(outra) === aula && x === item)) continue
          expect([chave, `realizador/${outra}/${i + 1}`, casoDaConfig(x.config)]).not.toEqual([
            chave,
            `realizador/${outra}/${i + 1}`,
            meu,
          ])
        }
    }
  })
})
