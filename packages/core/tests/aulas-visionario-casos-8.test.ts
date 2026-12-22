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
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import type { CasoDoVisionario } from '../src/activity-games/explorador/visionario-casos'
import { WR4_AULAS } from '../src/activity-games/explorador/wr4-aulas'
import { CASOS_WV8 } from '../src/activity-games/explorador/wv8-casos'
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
 * O caso próprio do Visionário nas aulas 36 a 42 (módulo 8, revisão de 22/12/2026): cada momento
 * com números que nenhuma outra faixa nem outra aula do Visionário usa na mesma mecânica, a resposta
 * recalculada pela mecânica, a previsão e a fronteira recalculadas, e nenhuma dica, previsão,
 * retorno ou "No vídeo:" que diga a resposta de uma lacuna ainda vazia.
 */

const AULAS = [36, 37, 38, 39, 40, 41, 42] as const
const MECANICA: Readonly<Record<number, string>> = {
  36: 'aula_con_unidade',
  37: 'aula_con_tempo',
  38: 'aula_con_retangulos',
  39: 'aula_con_trocas',
  40: 'aula_con_produtos',
  41: 'aula_con_divisao',
  42: 'aula_inv_magico',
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
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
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
    const par = AULAS_VISIONARIO[aula]
    if (!par) throw new Error(`Aula ausente: ${aula}`)
    return par.map((item, i) => {
      const caso = CASOS_WV8[aula]?.[i]
      if (!caso) throw new Error(`Caso ausente: ${aula}-${i + 1}`)
      return { aula, m: (i + 1) as 1 | 2, chave: `${aula}-${i + 1}`, item, caso }
    })
  })
}
const prever = (caso: CasoDoVisionario) => {
  if (!caso.prever) throw new Error('Sem previsão no caso.')
  return caso.prever
}
const fronteira = (caso: CasoDoVisionario) => {
  if (!caso.fronteira) throw new Error('Sem fronteira no caso.')
  return caso.fronteira
}

const T1 = aulaDivisaoEtapas(6053, 9)
const T2 = aulaDivisaoEtapas(2026, 7)
const PESOS_1 = [250, 250, 250, 5, 5, 5]
const PESOS_2 = [200, 200, 200, 200, 40]
// As jogadas que chegam ao fim do brinquedo, com os números do caso próprio.
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '36-1': { registro: [4000, 765], pesos: PESOS_1 },
  '36-2': { registro: [2000, 840], pesos: PESOS_2 },
  '37-1': { andou: 12, registro: [12, 132] },
  '37-2': { andou: 11, registro: [180] },
  '38-1': { lista: [[3, 3]], registro: [12], escolha: 1 },
  '38-2': {
    lista: [
      [1, 22],
      [2, 11],
    ],
    registro: [46, 26],
    escolha: 1,
  },
  '39-1': { trocas: [1, 1, 1, 0], registro: [4, 6, 6, 4, 7050] },
  '39-2': { trocas: [1, 1, 1, 0], registro: [2455, 5103] },
  '40-1': { corteLargura: 0, corteAltura: 2, registro: [null, 140, 120, null, 1081] },
  '40-2': { corteLargura: 2, corteAltura: 0, registro: [600, 180, 240, 72, 1092] },
  '41-1': { tiradas: T1, registro: [672, 5] },
  '41-2': { tiradas: T2, registro: [3] },
  '42-1': { casas: [null, 0, 4, 2, null, null, 3, null, 1], registro: [135, 45] },
  '42-2': { casas: [1, null, 2, 3, null, null, null, 0, 4], registro: [90] },
}
/** As respostas certas de cada lacuna, conferidas contra a conta (não contra a própria solução). */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '36-1': [4 * 1000, 4 * 1000 - 3235],
  '36-2': [2 * 1000, 2 * 1000 - 1160],
  '37-1': [21 * 60 - (20 * 60 + 48), 20 * 60 + 48 + 144 - 21 * 60],
  '37-2': [17 * 60 + 42 + 198 - 18 * 60],
  '38-1': [2 * (3 + 3)],
  '38-2': [2 * (1 + 22), 2 * (2 + 11)],
  '39-1': [4, 6, 6, 4, 7050],
  '39-2': [5103 - 2648, 5103],
  '40-1': [40 * 20, 7 * 20, 40 * 3, 7 * 3, 47 * 23],
  '40-2': [30 * 20, 9 * 20, 30 * 8, 9 * 8, 39 * 28],
  '41-1': [Math.floor(6053 / 9), 6053 % 9],
  '41-2': [2026 % 7],
  '42-1': [11 + 12 + 13 + 14 + 15 + 16 + 17 + 18 + 19, (9 * 11 + 36) / 3],
  '42-2': [(9 * 26 + 36) / 3],
}
// Os erros típicos do brinquedo e a fala exata (depois da previsão).
const ERRO: Readonly<Record<string, readonly (readonly [Record<string, unknown>, string])[]>> = {
  '36-1': [
    [{ registro: [400] }, '1 kg são 1000 g. 400 g não chega nem a 1 kg.'],
    [{ registro: [4000, 3231], pesos: PESOS_1 }, '4 está em quilos e 3235 em gramas.'],
    [{ registro: [4000, 735], pesos: PESOS_1 }, 'Confira somando: 3235 + 735 não chega a 4000.'],
  ],
  '36-2': [
    [{ registro: [2] }, '2 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.'],
    [{ registro: [2000, 940], pesos: PESOS_2 }, 'Confira somando: 1160 + 940 passa de 2000.'],
  ],
  '37-1': [
    [{ andou: 1, registro: [48] }, '48 é o minuto do começo. Conte de 20h48 até 21h.'],
    [
      { andou: 12, registro: [12, 96] },
      'Esse tirou 48, o minuto do relógio. Tire só o pedaço antes das 21h.',
    ],
  ],
  '37-2': [
    [{ andou: 11, registro: [18] }, 'Esses 18 minutos ficam antes das 18h.'],
    [
      { andou: 11, registro: [156] },
      'Esse tirou 42, o minuto do relógio. Tire só o pedaço antes das 18h.',
    ],
  ],
  '38-1': [
    [
      { lista: [[3, 3]], registro: [9] },
      '9 são os quadradinhos de dentro. Some os 4 lados: 3 + 3 + 3 + 3.',
    ],
    [{ lista: [[3, 3]], registro: [6] }, 'Isso é só a metade. Some os 4 lados: 3 + 3 + 3 + 3.'],
  ],
  '38-2': [
    [
      {
        lista: [
          [1, 22],
          [2, 11],
        ],
        registro: [23],
      },
      'Isso é só a metade. Some os 4 lados: 1 + 22 + 1 + 22.',
    ],
    [
      {
        lista: [
          [1, 22],
          [2, 11],
        ],
        registro: [46, 13],
      },
      'Isso é só a metade. Some os 4 lados: 2 + 11 + 2 + 11.',
    ],
  ],
  '39-1': [
    [
      { trocas: [1, 1, 1, 0], registro: [4, 6, 6, 4, 2278] },
      'Para conferir, some: 4664 mais 2386.',
    ],
  ],
  '39-2': [
    [{ registro: [3545] }, 'Em cada ordem você tirou o menor do maior. Quando falta, troque.'],
    [{ registro: [2465] }, 'Depois de trocar, a ordem de cima fica com uma a menos.'],
    [
      { registro: [2455, 4093] },
      'Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.',
    ],
  ],
  '40-1': [
    [
      { corteLargura: 0, corteAltura: 2, registro: [null, 140, 120, null, 821] },
      'Faltaram dois retângulos.',
    ],
  ],
  '40-2': [
    [
      { corteLargura: 2, corteAltura: 0, registro: [600, 180, 240, 72, 672] },
      'Faltaram dois retângulos: 9 × 20 e 30 × 8.',
    ],
  ],
  '41-1': [
    [
      { tiradas: T1, registro: [15] },
      'Cada toque vale 100, 10 ou 1 grupo, pelo tamanho. Confira as tiradas de cada tamanho.',
    ],
    [
      { tiradas: T1, registro: [672, 14] },
      '14 é a soma dos algarismos de 6053. O resto tem de ser menor que 9.',
    ],
  ],
  '41-2': [
    [
      { tiradas: T2, registro: [10] },
      '10 é a soma dos algarismos: essa conta serve para o 9, não para o 7.',
    ],
    [{ tiradas: T2, registro: [289] }, '289 são os grupos. A pergunta é o resto.'],
  ],
  '42-1': [
    [{ registro: [116] }, 'Faltou o 19.'],
    [{ registro: [135, 15] }, '15 é o número do centro. A linha soma três números.'],
  ],
  '42-2': [[{ registro: [60] }, 'Cada linha tem 3 números, e cada um deles cresceu 15.']],
}
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}

/** Os números escritos num texto (20h48 dá 20 e 48; 3,2 fica de fora). */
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

describe('aulas 36 a 42 do Visionário com caso próprio (módulo 8)', () => {
  test('o protótipo continua o mesmo; o caso entra só no catálogo do curso', () => {
    expect(Object.keys(CASOS_WV8).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) {
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR4_AULAS[aula] as never)
      expect(CASOS_WV8[aula]?.every((c) => c !== null)).toBe(true)
      for (const [i, caso] of (CASOS_WV8[aula] ?? []).entries())
        expect(AULAS_VISIONARIO[aula]?.[i]?.prompt).toBe(caso?.prompt as never)
    }
    expect(WR4_AULAS[36]?.[0].prompt).toBe(
      'A caixa aguenta 6 kg e já tem 5650 g. Primeiro, tudo em gramas: 6 kg são quantos gramas?',
    )
    expect((WR4_AULAS[41]?.[1].config as unknown as { dividendo: number }).dividendo).toBe(950)
    expect((WR4_AULAS[42]?.[0].config as unknown as { primeiro: number }).primeiro).toBe(1)
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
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
        fronteiraCaso: null,
        fronteiraCondicao: null,
      })
      for (const chave of ['porque', 'revisao']) {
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
      for (const segredo of ['"solution"', '"falas"', '"falasCasos"', '"certa"', '"certo"'])
        expect(learner).not.toContain(segredo)
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).fronteira.afirmacao)
    }
  })

  test('as respostas da solução são as da conta, e a festa diz a resposta final', () => {
    for (const { chave, item } of todos()) {
      const certos = sol(item).registro.map((l) => l.certo)
      expect([chave, certos]).toEqual([chave, RESPOSTAS[chave] as never])
      const final = certos.at(-1) as number
      expect(numeros(sol(item).explanation).has(String(final))).toBe(true)
    }
    // O quadrado da solução do 42: todas as linhas, colunas e diagonais com a soma certa.
    for (const [m, soma] of [
      [0, 45],
      [1, 90],
    ] as const) {
      const g = (AULAS_VISIONARIO[42]?.[m]?.solution as unknown as { grade: number[] }).grade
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
      // O centro é a média dos nove (a ideia do vídeo).
      expect(g[4]).toBe(soma / 3)
    }
  })

  test('a previsão e a fronteira têm a forma certa, com a fala da condição certa igual à festa', () => {
    for (const { chave, item, caso } of todos()) {
      const p = prever(caso)
      const f = fronteira(caso)
      expect(cfg(item).previsao).toEqual({ pergunta: p.pergunta, opcoes: p.opcoes })
      expect(sol(item).previsao).toBe(p.certo)
      expect(p.certo).toBeLessThan(p.opcoes.length)
      expect(cfg(item).fronteira).toEqual({
        afirmacao: f.afirmacao,
        casos: f.casos.map((c) => c.t),
        pergunta: f.pergunta,
        condicoes: f.condicoes.map((c) => c.t),
      })
      const s = sol(item).fronteira
      expect(s.caso).toBe(f.casoCerto)
      expect(s.certa).toBe(f.certa)
      expect(s.falasCasos).toEqual(f.casos.map((c) => c.fala))
      // O caso que testa de verdade derruba; os outros só confirmam ou nem testam.
      for (const [i, c] of f.casos.entries())
        expect([chave, i, c.fala.includes('A afirmação cai!')]).toEqual([
          chave,
          i,
          i === f.casoCerto,
        ])
      expect(f.casos.filter((c) => /nem testa/i.test(c.fala))).toHaveLength(1)
      expect(f.casos.filter((c) => /confirma/.test(c.fala))).toHaveLength(1)
      expect(s.falas[f.certa]).toBe(sol(item).explanation)
      expect(f.condicoes[f.certa]?.porque).toBe('')
      for (const [i, c] of f.condicoes.entries())
        if (i !== f.certa) {
          expect(s.falas[i]).toBe(c.porque)
          expect(c.porque.length).toBeGreaterThan(0)
        }
    }
    // O caso que testa e a condição certa mudam de lugar entre os momentos.
    expect(new Set(todos().map(({ caso }) => fronteira(caso).casoCerto)).size).toBe(3)
    expect(new Set(todos().map(({ caso }) => fronteira(caso).certa)).size).toBe(3)
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caso', () => {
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
      expect([chave, check(item, { ...jogada, previsao: p.certo })]).toMatchObject([
        chave,
        { result: 'not_yet', feedback: K_FRONTEIRA_PEDIDO, marks: ['fronteira', 'previsao-certa'] },
      ])
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        marks: ['fronteira', 'previsao-diferente'],
      })
    }
  })

  test('caso que não testa devolve a fala dele; o certo pede a condição; a errada, o porquê', () => {
    for (const { chave, item, caso } of todos()) {
      const f = fronteira(caso)
      const jogada = { ...vence(chave), previsao: prever(caso).certo }
      for (const [i, c] of f.casos.entries()) {
        if (i === f.casoCerto) continue
        const tocou = { ...jogada, fronteiraCaso: i }
        expect(check(item, tocou)).toEqual({
          result: 'not_yet',
          feedback: c.fala,
          summary: expect.any(String),
          marks: ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, tocou)).toBe(true)
      }
      const achou = { ...jogada, fronteiraCaso: f.casoCerto }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: f.casos[f.casoCerto]!.fala,
        summary: expect.any(String),
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      for (const [i, c] of f.condicoes.entries()) {
        if (i === f.certa) continue
        const condicao = { ...achou, fronteiraCondicao: i }
        expect(check(item, condicao)).toEqual({
          result: 'not_yet',
          feedback: c.porque,
          summary: expect.any(String),
          marks: ['fronteira', 'fronteira-condicao', `fronteira-condicao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, condicao)).toBe(true)
      }
      const certa = { ...achou, fronteiraCondicao: f.certa }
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
        expect(avaliado.marks).not.toContain('fronteira')
        // Com o brinquedo errado, tocar na fronteira não adianta.
        expect(
          check(item, { ...jogada, previsao: 0, fronteiraCaso: fronteira(caso).casoCerto })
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
      // O "No vídeo:" do Visionário vem da fonte dos vídeos (o coordenador copia); antes da cópia,
      // o do protótipo continua.
      const rever = REVER_DO_VISIONARIO[aula]?.[m - 1]
      if (rever) {
        expect(item.rever).toBe(rever)
        expect(rever).not.toMatch(/\d/)
      } else expect(item.rever).toBe(AULAS_VISIONARIO_BASE[aula]?.[m - 1]?.rever as never)
    }
  })

  test('`semAntecipar`: ligado nas trocas, nos produtos e na divisão; sem ele, a fala é a de antes', () => {
    const base = (aula: number, m: 1 | 2) => {
      const item = AULAS_VISIONARIO_BASE[aula]?.[m - 1]
      if (!item) throw new Error(`Base ausente: ${aula}-${m}`)
      return item
    }
    const meu = (aula: number, m: 1 | 2) => {
      const item = AULAS_VISIONARIO[aula]?.[m - 1]
      if (!item) throw new Error(`Momento ausente: ${aula}-${m}`)
      return item
    }
    const fala = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
      check(item, { ...patch, previsao: 0 }).feedback
    for (const aula of [39, 40, 41])
      for (const m of [1, 2] as const) {
        expect((meu(aula, m).config as { semAntecipar?: true }).semAntecipar).toBe(true)
        expect('semAntecipar' in base(aula, m).config).toBe(false)
      }
    for (const aula of [36, 37, 38, 42])
      for (const m of [1, 2] as const) expect('semAntecipar' in meu(aula, m).config).toBe(false)

    // 39, momento 1: os retornos de coluna (antes, com as fichas da coluna).
    expect(fala(meu(39, 1), { trocas: [1, 1, 1, 0], registro: [4, 7] })).toBe(
      'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.',
    )
    expect(fala(meu(39, 1), { trocas: [1, 1, 1, 0], registro: [4, 5] })).toBe(
      'Confira no quadro quantas fichas há nas dezenas agora e tire as da conta de baixo.',
    )
    expect(fala(base(39, 1), { trocas: [1, 1, 0, 0], registro: [0, 5, 3] })).toBe(
      'Depois de trocar, a ordem fica com uma a menos: são 9.',
    )
    expect(fala(base(39, 1), { trocas: [1, 1, 0, 0], registro: [0, 6] })).toBe(
      'Confira no quadro: são 10 dezenas; tire 5.',
    )
    // 40, momento 1: o corte errado (antes, com o corte certo).
    expect(fala(meu(40, 1), { corteLargura: 1 })).toBe(
      'Corte em dezenas e unidades: quantas dezenas inteiras cabem no 47?',
    )
    expect(fala(base(40, 1), { corteLargura: 0 })).toBe('Corte em dezenas e unidades: 20 e 6.')
    // 41, momento 1: a fala do registro (antes, com o que sobrou).
    expect(fala(meu(41, 1), { tiradas: T1 })).toBe(
      'Não cabe mais nenhum grupo de 9. Agora o registro: some os grupos de cada etapa.',
    )
    expect(fala(base(41, 1), { tiradas: aulaDivisaoEtapas(1125, 7) })).toBe(
      'Sobram 5. Agora o registro: quantos grupos de 7 ao todo?',
    )
  })

  test('o caso é diferente do de todas as outras faixas e das outras aulas do Visionário', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        realizador: AULAS_REALIZADOR,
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
      for (const [outra, par] of Object.entries(AULAS_VISIONARIO))
        for (const [i, x] of par.entries()) {
          if (x.config.mechanic !== mecanica || (Number(outra) === aula && x === item)) continue
          expect([chave, `visionario/${outra}/${i + 1}`, casoDaConfig(x.config)]).not.toEqual([
            chave,
            `visionario/${outra}/${i + 1}`,
            meu,
          ])
        }
    }
  })
})
