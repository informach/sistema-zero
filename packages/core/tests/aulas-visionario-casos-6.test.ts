import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import { visFuncionalTabela } from '../src/activity-games/explorador/w2'
import { W2_AULAS } from '../src/activity-games/explorador/w2-aulas'
import { WR3_AULAS } from '../src/activity-games/explorador/wr3-aulas'
import { CASOS_WV6 } from '../src/activity-games/explorador/wv6-casos'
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
 * O módulo 6 da Matemática do Visionário (aulas 24 a 29, revisão de 22/12/2026): o caso próprio de
 * cada momento (`wv6-casos.ts`) como o curso usa (`AULAS_VISIONARIO`). Cada momento é válido, a
 * jogada certa passa pela previsão e pela fronteira, os erros típicos dão a fala exata, nenhuma
 * dica, previsão, retorno ou fala fixa diz uma resposta que ainda falta, o caso não repete o de
 * nenhuma outra faixa nem o de outra aula do Visionário, e os protótipos (`AULAS_VISIONARIO_BASE`,
 * de onde o Realizador parte) ficam como estavam.
 */

type Patch = Record<string, unknown>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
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
}>
type Sol = Readonly<{
  registro?: readonly Lacuna[]
  tabela?: readonly Lacuna[]
  explanation: string
  previsao: number
  falas?: readonly string[]
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const AULAS = [24, 25, 26, 27, 28, 29] as const
const MECANICA: Readonly<Record<number, string>> = {
  24: 'aula_vis_funcional',
  25: 'aula_vis_reta3d',
  26: 'aula_inv_piramide',
  27: 'aula_con_codigo',
  28: 'aula_con_mediana',
  29: 'aula_inv_barras',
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
/** Confere a jogada (válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

const e = (x: number, y: number, valor: number | null) => ({ x, y, valor })

/** O caminho de cada momento, do primeiro gesto à jogada que acerta o brinquedo (a última). */
const CAMINHO: Readonly<Record<string, readonly Patch[]>> = {
  // f(1) = 13: 1 + 1 revela f(2) = 26; 2 + 1, f(3) = 39; 3 + 2, f(5) = 65.
  '24-1': [
    { escolhas: [e(1, 1, null)] },
    { escolhas: [e(1, 1, 26)] },
    { escolhas: [e(1, 1, 26), e(2, 1, null)] },
    { escolhas: [e(1, 1, 26), e(2, 1, 39)] },
    { escolhas: [e(1, 1, 26), e(2, 1, 39), e(3, 2, null)] },
    { escolhas: [e(1, 1, 26), e(2, 1, 39), e(3, 2, 65)] },
  ],
  // f(1) = 17: 1 + 1 revela f(2) = 34; 2 + 2, f(4) = 68.
  '24-2': [
    { escolhas: [e(1, 1, null)] },
    { escolhas: [e(1, 1, 34)] },
    { escolhas: [e(1, 1, 34), e(2, 2, null)] },
    { escolhas: [e(1, 1, 34), e(2, 2, 68)] },
  ],
  // Plano 42: 6t = 42, t = 7; P até t = 7.
  '25-1': [
    { registro: [6] },
    { registro: [6, 7] },
    { registro: [6, 7], t: 4 },
    { registro: [6, 7], t: 7 },
  ],
  // Plano 30: t = 5.
  '25-2': [{ registro: [5] }, { registro: [5], t: 5 }],
  // Base 9 × 6 = 54, altura 2: prisma 108, três despejos, pirâmide 36.
  '26-1': [
    { camadas: 1 },
    { camadas: 2 },
    { camadas: 2, registro: [108] },
    { camadas: 2, registro: [108], despejos: 3 },
    { camadas: 2, registro: [108, 36], despejos: 3 },
  ],
  // Base 4 × 9 = 36, altura 2: pirâmide 24.
  '26-2': [
    { camadas: 2 },
    { camadas: 2, despejos: 3 },
    { camadas: 2, despejos: 3, registro: [24] },
  ],
  // Duas peças e 8 equilibram 14: tira 8 de cada lado; 6, 3 e 14.
  '27-1': [
    { tirados: [1, 0] },
    { tirados: [8, 8] },
    { tirados: [8, 8], registro: [6] },
    { tirados: [8, 8], registro: [6, 3] },
    { tirados: [8, 8], registro: [6, 3, 14] },
  ],
  // Estrela + estrela = 34, estrela + lua = 26: 17, 9 e a pista 3, 35.
  '27-2': [{ registro: [17] }, { registro: [17, 9] }, { registro: [17, 9, 35] }],
  // 15, 4 e 11 (barras 0, 1, 2): em ordem, lugar [1, 2, 0]; 11 e 11.
  '28-1': [
    { lugar: [1, 2, 0] },
    { lugar: [1, 2, 0], registro: [11, null] },
    { lugar: [1, 2, 0], registro: [11, 11] },
  ],
  // 2, 12, 13 com o 13 virando 34: mediana 12, média 16.
  '28-2': [
    { mudou: true },
    { mudou: true, registro: [12, null] },
    { mudou: true, registro: [12, 16] },
  ],
  // Soma 33, diferença 15: 18, 9, devolve o pedaço, 24.
  '29-1': [
    { pedaco: 'fora' },
    { pedaco: 'fora', registro: [18] },
    { pedaco: 'fora', registro: [18, 9] },
    { pedaco: 'volta', registro: [18, 9] },
    { pedaco: 'volta', registro: [18, 9, 24] },
  ],
  // Soma 40, diferença 18: o maior 29.
  '29-2': [{ pedaco: 'fora' }, { pedaco: 'fora', registro: [29] }],
}
const vence = (chave: string): Patch => CAMINHO[chave]?.at(-1) ?? {}

/** Erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '24-1': [
    [
      { escolhas: [e(1, 1, 15)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    ],
    [{ escolhas: [e(1, 1, 2)] }, '2 é a entrada x + y. O que se pede é a saída f(2).'],
    [{ escolhas: [e(1, 1, 25)] }, 'Confira a soma: 13 + 13.'],
    [
      { escolhas: [e(0, 0, null)] },
      'x = y = 0: f(0) = f(0) + f(0), logo f(0) = 0. É verdade, mas não aproxima de f(5).',
    ],
  ],
  '24-2': [
    [
      { escolhas: [e(1, 1, 19)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    ],
    [{ escolhas: [e(1, 1, 33)] }, 'Some as saídas f(1) e f(1) da tabela.'],
  ],
  '25-1': [
    [{ registro: [3] }, 'Só 3t olha o z. Junte os três: t + 2t + 3t.'],
    [{ registro: [5] }, 'Junte os termos: t, 2t e 3t são quantos t ao todo?'],
    [{ registro: [6, 42] }, '42 é o lado direito. A reta dá 6t = 42: t é bem menor.'],
    [{ registro: [6, 8] }, 'Com t = 8: 8 + 16 + 24 = 48, não 42.'],
    [{ registro: [6, 7], t: 9 }, '54 passou de 42: P já atravessou o plano. Volte.'],
    [{ registro: [6, 7], t: 4 }, 'x + y + z = 24: ainda falta para 42.'],
  ],
  '25-2': [
    [{ registro: [10] }, '3t = 30 olha só o z. A soma toda é t + 2t + 3t.'],
    [{ registro: [6] }, 'Com t = 6: 6 + 12 + 18 = 36, não 30.'],
  ],
  '26-1': [
    [
      { camadas: 2, registro: [56] },
      '54 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 54.',
    ],
    [
      { camadas: 2, registro: [108, 18], despejos: 3 },
      '18 é um terço da base: a altura ficou de fora.',
    ],
    [
      { camadas: 2, registro: [108, 54], despejos: 3 },
      '54 é a área da base, e também a metade do prisma. A pirâmide enche menos que a metade.',
    ],
  ],
  '26-2': [
    [
      { camadas: 2, despejos: 3, registro: [72] },
      '72 é o prisma inteiro. A pirâmide enche só uma parte dele.',
    ],
    [{ camadas: 2, despejos: 3, registro: [12] }, '12 é um terço da base: a altura ficou de fora.'],
  ],
  '27-1': [
    [{ tirados: [2, 1] }, 'A balança inclinou. Tire o mesmo do outro lado.'],
    [
      { tirados: [8, 8], registro: [22] },
      '22 é 14 mais 8. Tirar é menos: conte o que ficou do lado do 14.',
    ],
    [
      { tirados: [8, 8], registro: [6, 7] },
      '14 ÷ 2 reparte também os 8 cubinhos soltos. Reparta só o que ficou com as peças.',
    ],
    [{ tirados: [8, 8], registro: [6, 3, 11] }, 'São duas peças iguais, e mais 8.'],
  ],
  '27-2': [
    [{ registro: [16] }, '16 mais 16 dá 32, não 34.'],
    [{ registro: [17, 8] }, '17 mais 8 dá 25, não 26.'],
    [{ registro: [17, 9, 43] }, 'A pista 3 tem duas luas e uma estrela, não duas estrelas.'],
  ],
  '28-1': [
    [
      { lugar: [0, 1, 2], recusada: { barra: 0, lugar: 1 } },
      'Essa é maior que a do lado. Ela vai mais para a direita.',
    ],
    [
      { lugar: [1, 2, 0], registro: [11, 10] },
      '10 é a média, a conta dividida. A mediana é a do meio, em ordem.',
    ],
  ],
  '28-2': [
    [
      { mudou: true, registro: [16, null] },
      'A mediana não é uma conta: é a barra do meio, com a fila em ordem.',
    ],
    [{ mudou: true, registro: [12, 9] }, '9 era a média de antes. Agora a ponta é 34, não 13.'],
  ],
  '29-1': [
    [{ pedaco: 'fora', registro: [48] }, 'Tire o pedaço: 33 menos 15, não mais.'],
    [{ pedaco: 'volta', registro: [18, 9, 6] }, 'O pedaço volta para o maior: some, não tire.'],
  ],
  '29-2': [
    [
      { pedaco: 'fora', registro: [20] },
      'Metade da soma não confere a diferença: o maior tem 18 a mais que o menor.',
    ],
    [
      { pedaco: 'fora', registro: [38] },
      'Metade da soma mais o pedaço inteiro passa da conta: o pedaço também foi repartido.',
    ],
  ],
}

/** As respostas de cada momento (os números certos e o resultado), para conferir as falas. */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '24-1': [26, 39, 52, 65],
  '24-2': [34, 51, 68],
  '25-1': [6, 7],
  '25-2': [5],
  '26-1': [108, 36],
  '26-2': [24],
  '27-1': [6, 3, 14],
  '27-2': [17, 9, 35],
  '28-1': [11, 11],
  '28-2': [12, 16],
  '29-1': [18, 9, 24],
  '29-2': [29],
}

/** Os números de um texto (inteiros e decimais com vírgula). */
const numerosDe = (texto: string) => new Set([...texto.matchAll(/\d+(?:,\d+)?/g)].map((m) => m[0]))
/** Os números que o aluno já tem: os da fala do começo e os da config pública (sem o passo do Visionário). */
function dados(item: AulaFaiscaMomento): Set<string> {
  const { previsao: _p, fronteira: _f, ...publica } = item.config as Record<string, unknown>
  return new Set([...numerosDe(item.prompt), ...numerosDe(JSON.stringify(publica))])
}
/** As lacunas da solução: o registro (ou a tabela da equação funcional). */
const lacunas = (item: AulaFaiscaMomento) => sol(item).registro ?? []
/** As respostas das lacunas `desde` em diante que não são dados do problema. */
function respostas(item: AulaFaiscaMomento, desde = 0): string[] {
  const conhecidos = dados(item)
  if (item.config.mechanic === 'aula_vis_funcional') {
    const tabela = sol(item).tabela ?? []
    return tabela
      .slice(2)
      .map((l) => String(l.certo))
      .filter((n) => !conhecidos.has(n))
  }
  return lacunas(item)
    .slice(desde)
    .map((lacuna) => String(lacuna.certo))
    .filter((n) => !conhecidos.has(n))
}
/** Na equação funcional, as saídas que a jogada ainda não revelou. */
function aindaOcultas(item: AulaFaiscaMomento, patch: Patch): string[] {
  const escolhas = (patch.escolhas ?? []) as readonly {
    x: number
    y: number
    valor: number | null
  }[]
  const tabela = visFuncionalTabela(item.config as unknown as { f1: number }, escolhas)
  const conhecidos = dados(item)
  return (sol(item).tabela ?? [])
    .map((l, n) => (tabela[n] == null ? String(l.certo) : null))
    .filter((n): n is string => n !== null && !conhecidos.has(n))
}
const semResposta = (texto: string, proibidas: readonly string[], onde: string) => {
  const ditos = numerosDe(texto)
  for (const n of proibidas)
    expect(`${onde}: ${ditos.has(n) ? `diz ${n}` : 'ok'}`).toBe(`${onde}: ok`)
}

const OUTRAS: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> = {
  faisca: AULAS_FAISCA as never,
  explorador: AULAS_EXPLORADOR as never,
  construtor: AULAS_CONSTRUTOR as never,
  inventor: AULAS_INVENTOR as never,
  arquiteto: AULAS_ARQUITETO as never,
  realizador: AULAS_REALIZADOR as never,
}
/** O caso de um momento: a config sem o que é só da faixa (como o `registros/repetidos.ts`). */
const caso = (config: unknown) => {
  const {
    tema: _t,
    plano: _p,
    previsao: _v,
    revisao: _r,
    fronteira: _f,
    porque: _q,
    momento: _m,
    semAntecipar: _s,
    ...resto
  } = config as Record<string, unknown>
  return JSON.stringify(resto, Object.keys(resto).sort())
}

describe('Visionário, módulo 6 (aulas 24 a 29): o caso próprio de cada momento', () => {
  test('as seis aulas, com os dois momentos, a mecânica e o caso do wv6-casos', () => {
    expect(Object.keys(CASOS_WV6).map(Number)).toEqual([...AULAS])
    for (const { aula, m, item } of todos()) {
      const meu = CASOS_WV6[aula]?.[m - 1]
      expect(meu).toBeTruthy()
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as never)
      expect(cfg(item).momento).toBe(m)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
      if (meu?.hints) expect(item.hints).toEqual(meu.hints)
      if (meu?.prompt) expect(item.prompt).toBe(meu.prompt)
      expect(cfg(item).plano.length).toBeGreaterThanOrEqual(2)
    }
  })

  test('o protótipo continua o mesmo (o Realizador parte dele)', () => {
    const base = (aula: number, m: 1 | 2) => AULAS_VISIONARIO_BASE[aula]?.[m - 1]?.config as never
    expect(base(24, 1)).toMatchObject({ f1: 6, alvo: 5 })
    expect(base(24, 2)).toMatchObject({ f1: 7, alvo: 4 })
    expect(base(25, 1)).toMatchObject({ total: 36 })
    expect(base(25, 2)).toMatchObject({ total: 24 })
    expect(momento(25, 1).config).toMatchObject({ total: 42 })
    expect(momento(25, 2).config).toMatchObject({ total: 30 })
    expect(base(26, 1)).toMatchObject({ largura: 10, profundidade: 9, altura: 2 })
    expect(base(26, 2)).toMatchObject({ largura: 8, profundidade: 6, altura: 2 })
    expect(base(27, 1)).toMatchObject({ soltas: 6, total: 16 })
    expect(base(27, 2)).toMatchObject({ pistas: [16, 13] })
    expect(base(28, 1)).toMatchObject({ medidas: [13, 6, 8] })
    expect(base(28, 2)).toMatchObject({ medidas: [6, 8, 13], muda: { barra: 2, para: 31 } })
    expect(base(29, 1)).toMatchObject({ soma: 11, diferenca: 1 })
    expect(base(29, 2)).toMatchObject({ soma: 14, diferenca: 4 })
    for (const aula of [24, 25]) expect(AULAS_VISIONARIO_BASE[aula]).toBe(W2_AULAS[aula] as never)
    for (const aula of [26, 27, 28, 29])
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR3_AULAS[aula] as never)
    for (const aula of AULAS) expect(AULAS_VISIONARIO[aula]).not.toBe(AULAS_VISIONARIO_BASE[aula])
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { item, chave } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(`${chave}: ${faiscaGameSolutionIssue(config, solution)}`).toBe(`${chave}: null`)
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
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
      for (const privado of [
        '"solution"',
        '"falas"',
        '"falasCasos"',
        '"certa"',
        '"certo"',
        '"erros"',
        '"outro"',
        '"tabela"',
      ])
        expect(`${chave}: ${learner.includes(privado)}`).toBe(`${chave}: false`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of sol(item).fronteira.falasCasos) expect(learner).not.toContain(fala)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).fronteira.afirmacao)
    }
  })

  test('a previsão e a fronteira têm a forma certa; a fala da condição certa é a festa', () => {
    for (const { item, chave } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(c.previsao.opcoes.length).toBeGreaterThanOrEqual(2)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.fronteira.casos).toHaveLength(3)
      expect(c.fronteira.condicoes).toHaveLength(3)
      expect(s.fronteira.falasCasos).toHaveLength(3)
      expect(s.fronteira.falas).toHaveLength(3)
      expect(s.fronteira.caso).toBeLessThan(3)
      expect(s.fronteira.certa).toBeLessThan(3)
      expect(s.fronteira.falasCasos[s.fronteira.caso]).toContain('A afirmação cai!')
      // Dos outros dois casos, um só confirma e um nem testa.
      const outros = s.fronteira.falasCasos.filter((_, i) => i !== s.fronteira.caso)
      expect(`${chave}: ${outros.filter((f) => /confirma/.test(f)).length}`).toBe(`${chave}: 1`)
      expect(`${chave}: ${outros.filter((f) => /nem testa/i.test(f)).length}`).toBe(`${chave}: 1`)
      expect(s.fronteira.falas[s.fronteira.certa]).toBe(s.explanation)
      for (const [i, fala] of s.fronteira.falas.entries())
        if (i !== s.fronteira.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      // Nem o protótipo nem o Realizador: a fronteira é própria.
      const base = AULAS_VISIONARIO_BASE[Number(chave.split('-')[0])]?.[Number(chave[3]) - 1]
      expect((base?.config as unknown as Cfg).fronteira.afirmacao).not.toBe(c.fronteira.afirmacao)
    }
  })

  test('sem a previsão não começa; o brinquedo certo abre a fronteira; caso e condição até a festa', () => {
    for (const { item, chave } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const jogada = vence(chave)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: c.previsao.pergunta,
        marks: ['previsao'],
      })
      expect(check(item, jogada).marks).toEqual(['previsao'])
      const previu = { ...jogada, previsao: s.previsao }
      const aberta = check(item, previu)
      expect(aberta).toMatchObject({ result: 'not_yet', feedback: K_FRONTEIRA_PEDIDO })
      expect(aberta.marks).toEqual(['fronteira', 'previsao-certa'])
      const outra = s.previsao === 0 ? 1 : 0
      expect(check(item, { ...jogada, previsao: outra }).marks).toEqual([
        'fronteira',
        'previsao-diferente',
      ])
      for (const i of [0, 1, 2]) {
        expect(decides(item, previu, { ...previu, fronteiraCaso: i })).toBe(true)
        const tocou = check(item, { ...previu, fronteiraCaso: i })
        expect(tocou).toMatchObject({ result: 'not_yet', feedback: s.fronteira.falasCasos[i] })
        if (i !== s.fronteira.caso)
          expect(tocou.marks).toEqual(['fronteira', `fronteira-caso-${i}`, 'previsao-certa'])
        else expect(tocou.marks).toEqual(['fronteira', 'fronteira-condicao', 'previsao-certa'])
      }
      const achou = { ...previu, fronteiraCaso: s.fronteira.caso }
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.certa)) {
        expect(decides(item, achou, { ...achou, fronteiraCondicao: i })).toBe(true)
        expect(check(item, { ...achou, fronteiraCondicao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.fronteira.falas[i],
        })
      }
      const certa = { ...achou, fronteiraCondicao: s.fronteira.certa }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // Antes do brinquedo certo, tocar na fronteira não adianta.
      expect(
        check(item, {
          previsao: s.previsao,
          fronteiraCaso: s.fronteira.caso,
          fronteiraCondicao: s.fronteira.certa,
        }).result,
      ).toBe('not_yet')
    }
  })

  test('o prompt é a primeira fala do brinquedo (onde a mecânica diz a fala do começo)', () => {
    for (const chave of [
      '24-1',
      '24-2',
      '25-1',
      '25-2',
      '26-1',
      '27-2',
      '28-1',
      '28-2',
      '29-1',
      '29-2',
    ]) {
      const [aula, m] = chave.split('-').map(Number) as [number, 1 | 2]
      const item = momento(aula, m)
      expect(check(item, { previsao: sol(item).previsao }).feedback).toBe(item.prompt)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata', () => {
    for (const { item, chave } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThanOrEqual(1)
      for (const [jogada, fala] of erros) {
        const avaliado = check(item, { ...jogada, previsao: sol(item).previsao })
        expect(`${chave}: ${avaliado.result}`).toBe(`${chave}: not_yet`)
        expect(avaliado.feedback).toBe(fala)
        expect(avaliado.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('as respostas recalculadas são as da mecânica', () => {
    for (const { item, chave } of todos()) {
      const s = sol(item)
      const certos = s.tabela
        ? s.tabela.slice(2).map((l) => l.certo)
        : (s.registro ?? []).map((l) => l.certo)
      if (item.config.mechanic === 'aula_vis_funcional') {
        const { f1 } = item.config as unknown as { f1: number }
        expect(s.tabela?.map((l) => l.certo)).toEqual([0, 1, 2, 3, 4, 5].map((n) => n * f1))
      } else expect(certos).toEqual([...(RESPOSTAS[chave] ?? [])])
    }
  })

  test('nenhuma dica, previsão, retorno ou fala fixa diz uma resposta que ainda falta', () => {
    for (const { item, chave } of todos()) {
      const todas = respostas(item)
      expect(todas.length).toBeGreaterThanOrEqual(chave === '28-1' ? 0 : 1)
      for (const dica of item.hints) semResposta(dica, todas, `${chave} dica`)
      const { pergunta, opcoes } = cfg(item).previsao
      semResposta([pergunta, ...opcoes].join(' | '), todas, `${chave} previsão`)
      // Cada lacuna: o porquê de um número errado e o `outro` não dizem a resposta dela nem das seguintes.
      for (const [i, lacuna] of lacunas(item).entries()) {
        const proibidas = respostas(item, i)
        for (const erro of lacuna.erros ?? [])
          semResposta(erro.fala, proibidas, `${chave} lacuna ${i} erro ${erro.valor}`)
        if (lacuna.outro) semResposta(lacuna.outro, proibidas, `${chave} lacuna ${i} outro`)
      }
      // O caminho certo, passo a passo: a fala da mecânica não adianta a lacuna que falta.
      for (const passo of CAMINHO[chave] ?? []) {
        const avaliado = check(item, { ...passo, previsao: sol(item).previsao })
        if (avaliado.feedback === K_FRONTEIRA_PEDIDO) continue
        expect(`${chave}: ${avaliado.result}`).toBe(`${chave}: not_yet`)
        const proibidas =
          item.config.mechanic === 'aula_vis_funcional'
            ? aindaOcultas(item, passo)
            : respostas(
                item,
                ((passo.registro as readonly (number | null)[]) ?? []).filter((v) => v !== null)
                  .length,
              )
        semResposta(avaliado.feedback, proibidas, `${chave} passo ${JSON.stringify(passo)}`)
      }
      // Os retornos de um número errado na equação funcional (calculados pela mecânica).
      for (const [, fala] of ERROS[chave] ?? [])
        if (item.config.mechanic === 'aula_vis_funcional')
          semResposta(fala, aindaOcultas(item, { escolhas: [] }), `${chave} erro`)
      // As falas fixas dos passos (a mediana) também.
      for (const [k, fala] of (sol(item).falas ?? []).entries())
        semResposta(fala, respostas(item, Math.max(0, k - 1)), `${chave} fala ${k}`)
    }
  })

  test.skipIf(!REVER_DO_VISIONARIO[24])(
    'o "No vídeo:" é o da fonte dos vídeos, sem algarismo nem resposta (depois do rever_no_core.py)',
    () => {
      for (const { aula, m, item, chave } of todos()) {
        expect(item.rever).toBe(REVER_DO_VISIONARIO[aula]?.[m - 1] as string)
        expect(item.rever.startsWith('No vídeo: ')).toBe(true)
        expect(`${chave}: ${/\d/.test(item.rever)}`).toBe(`${chave}: false`)
      }
      for (const aula of AULAS)
        expect(REVER_DO_VISIONARIO[aula]?.[0]).not.toBe(REVER_DO_VISIONARIO[aula]?.[1] as string)
    },
  )

  test('o caso não repete o de nenhuma outra faixa nem o de outra aula do Visionário', () => {
    for (const { aula, item, chave } of todos()) {
      const meu = caso(item.config)
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(OUTRAS))
        for (const [outra, par] of Object.entries(catalogo))
          for (const [i, outro] of par.entries())
            if (outro.config.mechanic === item.config.mechanic && caso(outro.config) === meu)
              iguais.push(`${faixa}/${outra}/${i + 1}`)
      for (const [outra, par] of Object.entries(AULAS_VISIONARIO))
        for (const [i, outro] of par.entries())
          if (
            `${outra}-${i + 1}` !== chave &&
            outro.config.mechanic === item.config.mechanic &&
            caso(outro.config) === meu
          )
            iguais.push(`visionario/${outra}/${i + 1}`)
      expect(`${chave}: ${iguais}`).toBe(`${chave}: `)
      const base = AULAS_VISIONARIO_BASE[aula]?.[Number(chave[3]) - 1]
      expect(meu).not.toBe(caso(base?.config))
    }
  })

  test('a pirâmide da aula 26 tem base de área par até 60 (a aula 18 fica com as outras)', () => {
    for (const m of [1, 2] as const) {
      const { largura, profundidade } = momento(26, m).config as unknown as {
        largura: number
        profundidade: number
      }
      const area = largura * profundidade
      expect(area % 2).toBe(0)
      expect(area).toBeLessThanOrEqual(60)
    }
  })
})
