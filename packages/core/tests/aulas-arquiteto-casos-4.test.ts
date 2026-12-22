import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { invFracaoIgual } from '../src/activity-games/explorador/n2'
import { Q2_AULAS } from '../src/activity-games/explorador/q2-aulas'
import { CASOS_QA4 } from '../src/activity-games/explorador/qa4-casos'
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
 * O módulo 4 da Matemática do Arquiteto (aulas 17 a 22), como o curso usa (`AULAS_ARQUITETO`,
 * revisão de 22/12/2026): o caso próprio de cada momento (`qa4-casos.ts`), com a resposta
 * recalculada pela mecânica, os retornos que apontam o que conferir sem dar a resposta, a
 * previsão e a revisão da solução do colega. O protótipo (`AULAS_ARQUITETO_BASE`), de onde o
 * Visionário e o Realizador partem, continua o mesmo.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
    falas: readonly string[]
  }>
}>
type Lacuna = Readonly<{
  certo: number | readonly number[]
  erros?: readonly Readonly<{ fala: string }>[]
  outro?: string
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const raw = (v: unknown) => v as Record<string, unknown>

const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

const AULAS = [17, 18, 19, 20, 21, 22] as const
const MECANICA: Readonly<Record<number, string>> = {
  17: 'aula_con_diagonais',
  18: 'aula_inv_piramide',
  19: 'aula_arq_separadores',
  20: 'aula_inv_urna',
  21: 'aula_con_pistas',
  22: 'aula_inv_invariante',
}
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_ARQUITETO[aula]?.[m - 1]
  if (!item) throw new Error(`Sem momento: ${aula}-${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ chave: `${aula}-${m}`, aula, m, item: momento(aula, m) })),
  )

/** O caso de cada momento: os campos da config que mudaram e as respostas. */
const CASO: Readonly<Record<string, Readonly<{ config: Patch; respostas: readonly unknown[] }>>> = {
  '17-1': {
    config: {
      lados: 10,
      lacunas: [
        { caixas: 1, max: 2 },
        { caixas: 4, max: 4 },
      ],
    },
    respostas: [8, 1440],
  },
  '17-2': { config: { lados: 11, lacunas: [{ caixas: 4, max: 4 }] }, respostas: [1620] },
  '18-1': { config: { largura: 7, profundidade: 6, altura: 2 }, respostas: [84, 28] },
  '18-2': {
    config: { largura: 9, profundidade: 9, altura: 2, lacunas: [{ caixas: 2, max: 3 }] },
    respostas: [54],
  },
  '19-1': { config: { objetos: 2 }, respostas: [6] },
  '19-2': { config: { objetos: 4 }, respostas: [15] },
  '20-1': {
    config: { urna: 'BABBABA', primeiraPronta: false },
    respostas: [
      [3, 7],
      [2, 6],
      [6, 42],
    ],
  },
  '20-2': {
    config: { urna: 'ABBABAABBA', primeiraPronta: true },
    respostas: [
      [5, 10],
      [4, 9],
      [20, 90],
    ],
  },
  '21-1': {
    config: { regra: { forma: 'circulo', pintura: 'liso' }, cartao: 'circulo' },
    respostas: ['liso'],
  },
  '21-2': {
    config: { regra: { forma: 'quadrado', pintura: 'listrado' }, respostaPorRazao: true },
    respostas: ['nao'],
  },
  '22-1': { config: { montes: [11], alvo: [6], jogadas: 4 }, respostas: [1, 1] },
  '22-2': { config: { montes: [4, 11], alvo: [6, 10], jogadas: 3 }, respostas: [15, 16] },
}

const cartao = (forma: string, pintura: string) => ({ forma, pintura })
/** A jogada que chega ao fim do brinquedo. */
const VENCE: Readonly<Record<string, Patch>> = {
  '17-1': { diagonais: [2, 3, 4, 5, 6, 7, 8], registro: [8, 1440] },
  '17-2': { diagonais: [2, 3, 4, 5, 6, 7, 8, 9], registro: [1620] },
  '18-1': { camadas: 2, despejos: 3, registro: [84, 28] },
  '18-2': { camadas: 2, despejos: 3, registro: [54] },
  '19-1': {
    lista: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ],
    registro: [6],
  },
  '19-2': { seps: [1, 4], montou: true, registro: [15] },
  '20-1': {
    tirada: 1,
    fracoes: [
      [3, 7],
      [2, 6],
      [6, 42],
    ],
  },
  '20-2': {
    tirada: 0,
    fracoes: [
      [null, null],
      [4, 9],
      [20, 90],
    ],
  },
  '21-1': { leu: true, olhou: true, conclusao: 'liso', desenho: 'liso' },
  '21-2': {
    cartoes: [
      cartao('quadrado', 'liso'),
      cartao('quadrado', 'listrado'),
      cartao('triangulo', 'listrado'),
    ],
  },
  '22-1': { jogadas: [-1, -1, 1, -1], registro: [1, 1] },
  '22-2': { jogadas: [1, 1, 1], registro: [15, 16] },
}

/** Os erros típicos do brinquedo: a jogada e a fala exata. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '17-1': [
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8], registro: [10] },
      '10 são os lados. Conte os triângulos pintados.',
    ],
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8], registro: [8, 1800] },
      '10 × 180 conta um triângulo por lado. Use os triângulos que você contou.',
    ],
  ],
  '17-2': [
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8, 9], registro: [1980] },
      '11 × 180 conta um por lado. Conte os triângulos pintados.',
    ],
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8, 9], registro: [1440] },
      '1440 é a soma do decágono, ou 8 diagonais × 180. Conte os triângulos pintados.',
    ],
  ],
  '18-1': [
    [
      { camadas: 2, registro: [44] },
      '42 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 42.',
    ],
    [
      { camadas: 2, despejos: 3, registro: [84, 14] },
      '14 é um terço da base: a altura ficou de fora.',
    ],
    [
      { camadas: 2, despejos: 3, registro: [84, 40] },
      'Três pirâmides iguais encheram o prisma. Que parte do prisma é uma delas?',
    ],
  ],
  '18-2': [
    [
      { camadas: 2, despejos: 3, registro: [162] },
      '162 é o prisma inteiro. A pirâmide enche só uma parte dele.',
    ],
    [{ camadas: 2, despejos: 3, registro: [27] }, '27 é um terço da base: a altura ficou de fora.'],
  ],
  '19-1': [
    [
      { ...VENCE['19-1'], registro: [12] },
      '12 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.',
    ],
    [
      { ...VENCE['19-1'], registro: [5] },
      'Cada fila da lista é uma escolha de 2 posições, entre as 4, para os separadores. Confira a conta com a lista.',
    ],
  ],
  '19-2': [
    [
      { seps: [1, 4], montou: true, registro: [20] },
      'Cada fila é uma escolha de 2 posições, entre as 6, para os separadores. Trocar os dois não faz fila nova.',
    ],
    [
      { seps: [1, 4], montou: true, registro: [30] },
      '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
  ],
  '20-1': [
    [
      {
        fracoes: [
          [3, 4],
          [null, null],
          [null, null],
        ],
      },
      'O total são todas as peças, A e B juntas.',
    ],
    [
      {
        fracoes: [
          [2, 4],
          [null, null],
          [null, null],
        ],
      },
      'A e B não têm a mesma chance: conte quantas há de cada.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [3, 7],
          [3, 7],
          [null, null],
        ],
      },
      'A A que saiu não voltou: conte de novo as peças da urna.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [3, 7],
          [2, 6],
          [9, 49],
        ],
      },
      'A 2ª chance não é a mesma da 1ª: a urna mudou.',
    ],
  ],
  '20-2': [
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [5, 10],
          [null, null],
        ],
      },
      'A A que saiu não voltou: não é mais metade.',
    ],
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [4, 9],
          [1, 4],
        ],
      },
      'Na 2ª retirada não é mais metade: a urna mudou.',
    ],
  ],
  '21-1': [
    [
      { leu: true, olhou: true, conclusao: 'listrado' },
      'Listrado não pode: a regra vale para todo círculo.',
    ],
    [
      { leu: true, olhou: true, conclusao: 'nao' },
      'Dá para saber, sim: a regra não deixa nenhum círculo de fora, nem o virado.',
    ],
    [
      { leu: true, olhou: true, conclusao: 'liso', desenho: 'listrado' },
      'Listrado não pode: o cartão é círculo, e a regra vale para todo círculo.',
    ],
  ],
  '21-2': [
    [{ cartoes: [cartao('quadrado', 'liso')] }, 'Quebra a regra: todo quadrado é listrado.'],
  ],
  '22-1': [
    [
      { jogadas: [-1, -1, 1, -1], registro: [5, null] },
      '5 são os pares. A sobra é a peça sem par.',
    ],
    [
      { jogadas: [-1, -1, 1, -1], registro: [0, null] },
      'Olhe o desenho: conte as peças que ficaram sem par.',
    ],
    [
      { jogadas: [-1, -1, 1, -1], registro: [1, 0] },
      '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
    ],
  ],
  '22-2': [
    [{ jogadas: [1, 1, 1], registro: [44, null] }, 'Aqui é somar, não multiplicar: 4 mais 11.'],
    [
      { jogadas: [1, 1, 1], registro: [15, 15] },
      '15 é a soma do começo. Agora some o alvo: 6 mais 10.',
    ],
  ],
}

/** A previsão (pergunta e a opção que acontece), a linha errada e a correção certa. */
const PASSO: Readonly<
  Record<string, Readonly<{ prever: string; previsao: number; errada: number; certo: number }>>
> = {
  '17-1': {
    prever: 'Quantos triângulos saem de um canto do decágono?',
    previsao: 1,
    errada: 1,
    certo: 2,
  },
  '17-2': {
    prever: 'Um lado a mais (11 lados). A soma cresce quanto?',
    previsao: 0,
    errada: 2,
    certo: 0,
  },
  '18-1': {
    prever: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    previsao: 1,
    errada: 1,
    certo: 0,
  },
  '18-2': {
    prever:
      'A base ganhou 39 cubinhos por camada (de 42 para 81). O volume da pirâmide ganha 39 também?',
    previsao: 1,
    errada: 2,
    certo: 2,
  },
  '19-1': {
    prever: '2 objetos iguais em 3 caixas. Quantas distribuições?',
    previsao: 0,
    errada: 1,
    certo: 2,
  },
  '19-2': {
    prever: 'De 2 para 4 objetos. As distribuições...',
    previsao: 1,
    errada: 2,
    certo: 0,
  },
  '20-1': {
    prever:
      'Sem devolver a peça, duas A seguidas ficam mais ou menos prováveis do que com a peça devolvida?',
    previsao: 2,
    errada: 2,
    certo: 1,
  },
  '20-2': {
    prever: '5 A e 5 B, metade de cada. A chance de duas A é 1/4?',
    previsao: 1,
    errada: 1,
    certo: 0,
  },
  '21-1': {
    prever: 'A regra fala de todo círculo. Ela diz algo dos triângulos?',
    previsao: 1,
    errada: 2,
    certo: 1,
  },
  '21-2': { prever: 'Um cartão listrado precisa ser quadrado?', previsao: 1, errada: 1, certo: 2 },
  '22-1': {
    prever: 'Começando em 11, com +2 e −2, dá para chegar a 6?',
    previsao: 1,
    errada: 2,
    certo: 0,
  },
  '22-2': {
    prever: 'De (4, 11), passando 1 de cada vez, dá para chegar a (6, 10)?',
    previsao: 1,
    errada: 1,
    certo: 1,
  },
}

/**
 * O "No vídeo:" que os vídeos do módulo 4 dão a cada momento (fonte:
 * `arquiteto_video/m4.py`, copiado para o core pelo `rever_no_core.py` do coordenador).
 */
const REVER: Readonly<Record<number, readonly [string, string]>> = {
  17: [
    'No vídeo: de um canto só, as diagonais vão para todos os cantos, menos ele mesmo e os dois vizinhos.',
    'No vídeo: um lado a mais é um triângulo a mais.',
  ],
  18: [
    'No vídeo: o prisma é a base repetida em camadas: a área da base vezes a altura.',
    'No vídeo: a pirâmide é sempre a mesma fração da caixa de mesma base e mesma altura.',
  ],
  19: [
    'No vídeo: cada fila de objetos e separadores é uma distribuição, e cada distribuição vira uma fila só.',
    'No vídeo: trocar os dois separadores de lugar dá a mesma fila, então a conta divide por dois.',
  ],
  20: [
    'No vídeo: a chance é casos favoráveis sobre casos possíveis, quando cada peça tem a mesma chance.',
    'No vídeo: depois da primeira retirada, conte de novo a urna que sobrou.',
  ],
  21: [
    'No vídeo: a palavra todo não deixa exceção: quem está no grupo da regra tem o que ela garante.',
    'No vídeo: a regra não vira ao contrário. Um caso que respeita a regra e quebra a volta basta.',
  ],
  22: [
    'No vídeo: pôr ou tirar dois mexe só em pares: a sobra nunca muda.',
    'No vídeo: o que entra em a é o que sai de b, então a soma não muda.',
  ],
}

/** O número `n` aparece no texto por inteiro (não como pedaço de outro número ou de uma fração). */
const dizNumero = (texto: string, n: number) =>
  new RegExp(`(?<![\\d/,])${n}(?![\\d/,])`).test(texto)
/** Alguma fração (a/b ou “a em b”) do texto é igual a esta. */
const dizFracao = (texto: string, f: readonly number[]) =>
  [...texto.matchAll(/(\d+)\s*(?:\/|(?:A )?em)\s*(\d+)/g)].some(([, a, b]) =>
    invFracaoIgual([Number(a), Number(b)], f),
  )
const diz = (texto: string, resposta: unknown) =>
  Array.isArray(resposta) ? dizFracao(texto, resposta) : dizNumero(texto, resposta as number)

/** As lacunas da solução (registro ou frações), na ordem em que a tela as abre. */
const lacunasDe = (item: AulaFaiscaMomento): readonly Lacuna[] => {
  const s = raw(item.solution)
  return ((s.registro ?? s.fracoes ?? []) as Lacuna[]).slice()
}

const MECANICAS_DE_FORA = {
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  visionario: AULAS_VISIONARIO,
  realizador: AULAS_REALIZADOR,
}
/** A config sem o que não é o caso: o passo da faixa, o tema e o plano. */
const casoDe = (config: unknown) => {
  const {
    tema: _t,
    plano: _p,
    previsao: _pv,
    revisao: _r,
    porque: _q,
    momento: _m,
    fronteira: _f,
    situacao: _s,
    ...resto
  } = raw(config)
  return estavel(resto)
}
/** JSON com as chaves em ordem, em todos os níveis. */
const estavel = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(estavel).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${estavel((v as Record<string, unknown>)[k])}`)
          .join(',')}}`
      : JSON.stringify(v)

describe('Matemática do Arquiteto, módulo 4 (aulas 17 a 22): o caso próprio', () => {
  test('as seis aulas têm caso em qa4-casos, com a mecânica de cada uma', () => {
    expect(Object.keys(CASOS_QA4).map(Number)).toEqual([...AULAS])
    for (const { chave, aula, item } of todos()) {
      expect(item.config.mechanic, chave).toBe(MECANICA[aula] as never)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
      expect(item.config).toMatchObject(CASO[chave]?.config ?? {})
    }
  })

  test('o protótipo (AULAS_ARQUITETO_BASE) continua o mesmo', () => {
    for (const aula of AULAS) {
      const base = AULAS_ARQUITETO_BASE[aula]
      expect(base).toBe((aula === 19 ? Q2_AULAS[aula] : QR2_AULAS[aula]) as never)
    }
    const b = (aula: number, m: number) => raw(AULAS_ARQUITETO_BASE[aula]?.[m]?.config)
    expect(b(17, 0).lados).toBe(5)
    expect(b(17, 1).lados).toBe(6)
    expect(b(18, 0).largura).toBe(6)
    expect(b(18, 1).largura).toBe(8)
    expect(b(20, 0).urna).toBe('BABBBAB')
    expect(b(21, 1).regra).toEqual({ forma: 'triangulo', pintura: 'listrado' })
    expect(b(22, 0).montes).toEqual([5])
    expect(AULAS_ARQUITETO_BASE[19]?.[0]?.solution).not.toBe(momento(19, 1).solution)
    expect(raw(AULAS_ARQUITETO_BASE[19]?.[0]?.solution).registro).toEqual(
      raw(Q2_AULAS[19]?.[0]?.solution).registro,
    )
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.safeParse(item.config)
      expect(config.error?.issues, chave).toBeUndefined()
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      if (!config.success) continue
      expect(faiscaGameSolutionIssue(config.data, solution), chave).toBeNull()
      const start = createFaiscaGameState(config.data)
      expect(parseFaiscaGameState(config.data, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config.data, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config.data)).toBe(false)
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
      expect(learner).not.toContain('falasLinhas')
      expect(learner).not.toContain('explanation')
      expect(learner).not.toContain('"registro"')
      expect(learner).not.toContain('"fracoes"')
      expect(learner).toContain(cfg(item).revisao.titulo)
      expect(learner).toContain(cfg(item).previsao.pergunta)
    }
  })

  test('as respostas são as da mecânica: a jogada certa passa pela previsão e pela revisão', () => {
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave] ?? {}
      const passo = PASSO[chave]
      if (!passo) throw new Error(`Sem passo: ${chave}`)
      // A resposta da solução é a do caso.
      const lacunas = lacunasDe(item)
      if (lacunas.length)
        expect(lacunas.map((l) => l.certo)).toEqual(CASO[chave]?.respostas as never)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, vence)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const jogada = { ...vence, previsao: passo.previsao }
      expect(check(item, jogada)).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-certa'],
      })
      const { revisao } = sol(item)
      for (const [linha, fala] of revisao.falasLinhas.entries()) {
        if (linha === revisao.errada) continue
        expect(check(item, { ...jogada, revisaoLinha: linha }).feedback).toBe(fala)
        expect(decides(item, jogada, { ...jogada, revisaoLinha: linha })).toBe(true)
      }
      const corrigir = { ...jogada, revisaoLinha: revisao.errada }
      expect(check(item, corrigir).feedback).toBe(cfg(item).revisao.pergunta)
      for (const i of [0, 1, 2]) {
        if (i === revisao.certo) continue
        expect(check(item, { ...corrigir, revisaoCorrecao: i })).toMatchObject({
          result: 'not_yet',
          feedback: revisao.falas[i] as never,
        })
      }
      expect(check(item, { ...corrigir, revisaoCorrecao: revisao.certo })).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
    }
  })

  test('a previsão e a revisão têm a forma certa', () => {
    for (const { chave, item } of todos()) {
      const passo = PASSO[chave]
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao.pergunta, chave).toBe(passo?.prever as never)
      expect(solution.previsao).toBe(passo?.previsao as never)
      expect(solution.previsao).toBeLessThan(config.previsao.opcoes.length)
      expect(solution.revisao.errada).toBe(passo?.errada as never)
      expect(solution.revisao.certo).toBe(passo?.certo as never)
      expect(config.revisao.itens).toHaveLength(3)
      expect(solution.revisao.falasLinhas).toHaveLength(config.revisao.linhas.length)
      expect(solution.revisao.falasLinhas[solution.revisao.errada]).toBe('')
      expect(
        solution.revisao.falasLinhas.filter((f, i) => i !== solution.revisao.errada && !f),
      ).toEqual([])
      // A fala do cartão certo é a da festa.
      expect(solution.revisao.falas[solution.revisao.certo]).toBe(solution.explanation)
      expect(new Set(solution.revisao.falas).size).toBe(3)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado, chave).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks ?? []).not.toContain('revisao')
      }
    }
  })

  test('nenhuma dica, retorno ou previsão diz uma resposta ainda não preenchida', () => {
    for (const { chave, item } of todos()) {
      const respostas = CASO[chave]?.respostas ?? []
      const antes = [...item.hints, cfg(item).previsao.pergunta]
      if (item.config.mechanic === 'aula_con_pistas') {
        const s = raw(item.solution)
        const retornos = [
          ...((s.conclusao as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
          ...((s.desenho as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
        ].map((e) => e.fala)
        const falas = (s.falas as string[]).slice(2)
        const dica = typeof s.dica === 'string' ? [s.dica] : []
        for (const texto of [...antes, ...retornos, ...falas, ...dica]) {
          expect(texto, chave).not.toMatch(/\bliso\b/)
          expect(texto, chave).not.toMatch(/não precisa/i)
        }
        continue
      }
      for (const texto of antes)
        for (const r of respostas) expect(diz(texto, r), `${chave}: ${texto}`).toBe(false)
      const primeiraPronta = raw(item.config).primeiraPronta === true
      for (const [i, lacuna] of lacunasDe(item).entries()) {
        const retornos = [
          ...(lacuna.erros ?? []).map((e) => e.fala),
          ...(lacuna.outro ? [lacuna.outro] : []),
        ]
        // A lacuna i ainda vazia: nenhum retorno dela diz a resposta dela nem a das seguintes.
        const futuras = respostas.slice(primeiraPronta ? Math.max(i, 1) : i)
        for (const texto of retornos)
          for (const r of futuras) expect(diz(texto, r), `${chave}: ${texto}`).toBe(false)
      }
    }
  })

  test('o caso não repete o de nenhum momento de outra faixa com a mesma mecânica', () => {
    for (const { chave, aula, item } of todos()) {
      const meu = casoDe(item.config)
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(MECANICAS_DE_FORA))
        for (const [a, par] of Object.entries(catalogo))
          (par as readonly AulaFaiscaMomento[]).forEach((outro, i) => {
            if (outro.config.mechanic === item.config.mechanic && casoDe(outro.config) === meu)
              iguais.push(`${faixa}/${a}/${i + 1}`)
          })
      if (aula === 19) {
        // A aula 19 é do Arquiteto: o Realizador 38 parte do protótipo dela (o Visionário 11 também
        // partia, e ganhou caso próprio na revisão dele, `wv3-casos.ts`).
        expect(iguais, chave).toEqual([`realizador/38/${chave.at(-1)}`])
        expect(casoDe(AULAS_ARQUITETO_BASE[19]?.[Number(chave.at(-1)) - 1]?.config)).toBe(meu)
      } else expect(iguais, chave).toEqual([])
    }
    // Os dois momentos de cada aula são casos diferentes.
    for (const aula of AULAS)
      expect(casoDe(momento(aula, 1).config)).not.toBe(casoDe(momento(aula, 2).config))
  })

  test('o "No vídeo:" é o dos vídeos do módulo, sem resposta (depois do rever_no_core.py)', () => {
    for (const aula of AULAS) {
      const [r1, r2] = REVER[aula] ?? ['', '']
      expect(r1).not.toBe(r2)
      for (const [m, rever] of [r1, r2].entries()) {
        expect(rever.startsWith('No vídeo: ')).toBe(true)
        expect(rever).not.toMatch(/\d/)
        for (const r of CASO[`${aula}-${m + 1}`]?.respostas ?? [])
          if (typeof r !== 'string') expect(diz(rever, r)).toBe(false)
      }
      // Enquanto o coordenador não copia a fonte para o core, o momento fica com o do protótipo.
      const noCore = REVER_DO_ARQUITETO[aula]
      if (noCore) {
        expect(noCore).toEqual([r1, r2])
        expect(momento(aula, 1).rever).toBe(r1)
        expect(momento(aula, 2).rever).toBe(r2)
      }
    }
  })
})
