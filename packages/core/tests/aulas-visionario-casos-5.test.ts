import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR, AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import { visTabelaDaSoma } from '../src/activity-games/explorador/w4'
import { W4_AULAS } from '../src/activity-games/explorador/w4-aulas'
import { WR2_AULAS } from '../src/activity-games/explorador/wr2-aulas'
import { CASOS_WV5 } from '../src/activity-games/explorador/wv5-casos'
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
 * O módulo 5 da Matemática do Visionário (aulas 20 a 23), como o curso usa (`AULAS_VISIONARIO`,
 * revisão de 22/12/2026): o caso próprio de cada momento (`wv5-casos.ts`), com a resposta
 * recalculada pela mecânica, os retornos que apontam o que conferir sem dar a resposta, a
 * previsão e a fronteira. O protótipo (`AULAS_VISIONARIO_BASE`), de onde o Realizador parte,
 * continua o mesmo. As aulas 22 e 23 ligam o `semAntecipar` da mecânica do invariante (`n3.ts`):
 * as falas fixas de um monte deixam de dizer a sobra ainda vazia; sem o campo, como antes.
 */

type Patch = Record<string, unknown>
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
type Sol = Readonly<{
  explanation: string
  previsao: number
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const raw = (v: unknown) => v as Record<string, unknown>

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

const AULAS = [20, 21, 22, 23] as const
const MECANICA: Readonly<Record<number, string>> = {
  20: 'aula_vis_tabela_casos',
  21: 'aula_con_pistas',
  22: 'aula_inv_invariante',
  23: 'aula_inv_invariante',
}
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
  if (!item) throw new Error(`Sem momento: ${aula}-${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ chave: `${aula}-${m}`, aula, m, item: momento(aula, m) })),
  )

/** O caso de cada momento: os campos da config que mudaram e as respostas. */
const CASO: Readonly<Record<string, Readonly<{ config: Patch; respostas: readonly unknown[] }>>> = {
  '20-1': { config: { objeto: 'moedas' }, respostas: [4, 3] },
  '20-2': {
    config: { objeto: 'dados', soma: 10, plano: ['Todos os pares', 'Marcar soma 10', 'A chance'] },
    respostas: [12],
  },
  '21-1': {
    config: { regra: { forma: 'triangulo', pintura: 'liso' }, cartao: 'triangulo' },
    respostas: ['liso'],
  },
  '21-2': {
    config: { regra: { forma: 'quadrado', pintura: 'liso' }, respostaPorRazao: true },
    respostas: ['nao'],
  },
  '22-1': {
    config: { montes: [10], alvo: [13], jogadas: 4, lacunas: [1, 1], semAntecipar: true },
    respostas: [0, 0],
  },
  '22-2': { config: { montes: [6, 15], alvo: [8, 12], jogadas: 3 }, respostas: [21, 20] },
  '23-1': { config: { montes: [7, 12], alvo: [10, 10], jogadas: 4 }, respostas: [19, 20] },
  '23-2': {
    config: { montes: [9], alvo: [16], jogadas: 4, lacunas: [1], sobraNoDesenho: true },
    respostas: [1],
  },
}

const TODAS = Array.from({ length: 36 }, (_, i) => i)
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
/** A jogada que chega ao fim do brinquedo. */
const VENCE: Readonly<Record<string, Patch>> = {
  '20-1': { casas: [0, 1, 3, 2], registro: [4, 3] },
  '20-2': { casas: TODAS, marcadas: [23, 28, 33], registro: [12] },
  '21-1': { leu: true, olhou: true, conclusao: 'liso', desenho: 'liso' },
  '21-2': {
    cartoes: [
      cartao('quadrado', 'listrado'),
      cartao('quadrado', 'liso'),
      cartao('triangulo', 'liso'),
    ],
  },
  '22-1': { jogadas: [1, -1, 1, 1], registro: [0, 0] },
  '22-2': { jogadas: [1, 1, 1], registro: [21, 20] },
  '23-1': { jogadas: [1, 1, 1, 1], registro: [19, 20] },
  '23-2': { jogadas: [1, 1, -1, 1], registro: [1] },
}
const MOEDAS = { casas: [0, 1, 3, 2] }
const DADOS = { casas: TODAS, marcadas: [23, 28, 33] }

/** Os erros típicos do brinquedo: a jogada e a fala exata. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '20-1': [
    [
      { ...MOEDAS, registro: [3] },
      'Esse total conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
    ],
    [
      { ...MOEDAS, registro: [2] },
      '2 são as moedas. Conte as casas da tabela: uma para cada par de faces.',
    ],
    [{ ...MOEDAS, registro: [5] }, 'Conte as casas da tabela: cada linha é uma face da 1ª moeda.'],
    [
      { ...MOEDAS, registro: [4, 4] },
      '4 conta também coroa-coroa, que não tem cara. Tire esse caso.',
    ],
    [{ ...MOEDAS, registro: [4, 0] }, 'Conte as casas que têm pelo menos uma cara.'],
  ],
  '20-2': [
    [
      { ...DADOS, registro: [18] },
      '18 seria com 2 casas, como se 4 + 6 e 6 + 4 fossem uma só. Conte as casas marcadas.',
    ],
    [
      { ...DADOS, registro: [36] },
      '36 são todos os pares. A chance compara as casas marcadas com as 36.',
    ],
    [
      { ...DADOS, registro: [10] },
      '10 é a soma pedida. A chance vem das casas marcadas, entre as 36.',
    ],
    [
      { ...DADOS, registro: [11] },
      'Há 11 somas possíveis, mas não valem igual: cada soma ocupa um número diferente de casas.',
    ],
    [
      { ...DADOS, registro: [3] },
      '3 são as casas marcadas. A pergunta é outra: 3 em 36 é 1 em quantas?',
    ],
    [{ ...DADOS, registro: [24] }, 'Confira: 3 casas em 36. Quantas vezes o 3 cabe no 36?'],
  ],
  '21-1': [
    [
      { leu: true, olhou: true, conclusao: 'listrado' },
      'Listrado contradiz a regra: ela vale para todo triângulo, sem exceção.',
    ],
    [
      { leu: true, olhou: true, conclusao: 'nao' },
      'Dá para saber, sim: o cartão é triângulo, e a regra não deixa nenhum triângulo de fora.',
    ],
    [
      { leu: true, olhou: true, conclusao: 'liso', desenho: 'listrado' },
      'Listrado contradiz a regra: o cartão é triângulo, e ela vale para todo triângulo.',
    ],
  ],
  '21-2': [
    [{ cartoes: [cartao('quadrado', 'listrado')] }, 'Quebra a regra: todo quadrado é liso.'],
    [
      {
        cartoes: [
          cartao('quadrado', 'listrado'),
          cartao('quadrado', 'liso'),
          cartao('circulo', 'listrado'),
        ],
      },
      'Respeita a regra: ela só fala de quadrados. Teste outras formas lisas.',
    ],
  ],
  '22-1': [
    [
      { jogadas: [1, -1, 1, 1], registro: [5, null] },
      '5 são os pares. A sobra é o que fica sem par.',
    ],
    [
      { jogadas: [1, -1, 1, 1], registro: [1, null] },
      'Olhe o desenho: conte as peças que ficaram sem par.',
    ],
    [
      { jogadas: [1, -1, 1, 1], registro: [0, 1] },
      '+2 ou −2 põe ou tira um par inteiro: não cria peça sem par.',
    ],
    [
      { jogadas: [1, -1, 1, 1], registro: [0, 2] },
      'Os 2 que entram formam um par novo: a sobra não muda.',
    ],
    [
      { jogadas: [1, -1, 1, 1], registro: [0, 3] },
      'A jogada mexe só em pares: a sobra continua a de antes.',
    ],
  ],
  '22-2': [
    [{ jogadas: [1, 1, 1], registro: [90, null] }, 'Aqui é somar, não multiplicar.'],
    [{ jogadas: [1, 1, 1], registro: [9, null] }, 'Aqui é somar, não subtrair.'],
    [
      { jogadas: [1, 1, 1], registro: [21, 21] },
      '21 é a soma do começo. Agora some as duas quantidades do alvo.',
    ],
    [{ jogadas: [1, 1, 1], registro: [21, 96] }, 'Aqui é somar, não multiplicar.'],
    [{ jogadas: [1, 1, 1], registro: [21, 4] }, 'Aqui é somar, não subtrair.'],
    [{ jogadas: [1, 1, 1], registro: [21, 30] }, 'Confira: some as duas quantidades do alvo.'],
  ],
  '23-1': [
    [{ jogadas: [1, 1, 1, 1], registro: [84, null] }, 'Aqui é somar, não multiplicar.'],
    [{ jogadas: [1, 1, 1, 1], registro: [5, null] }, 'Aqui é somar, não subtrair.'],
    [
      { jogadas: [1, 1, 1, 1], registro: [33, null] },
      'Some as duas quantidades da 1ª dupla do histórico.',
    ],
    [
      { jogadas: [1, 1, 1, 1], registro: [19, 19] },
      '19 é a soma do começo. Agora some as duas quantidades do alvo.',
    ],
    [{ jogadas: [1, 1, 1, 1], registro: [19, 0] }, 'Aqui é somar, não subtrair.'],
  ],
  '23-2': [
    [
      { jogadas: [1, 1, -1, 1], registro: [0] },
      '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [3] },
      'Os 2 que entram formam um par novo: a sobra não muda.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [5] },
      'A jogada mexe só em pares: a sobra continua a de antes.',
    ],
  ],
}

/** A previsão (pergunta e a opção que acontece), o caso que testa e a condição certa. */
const PASSO: Readonly<
  Record<string, Readonly<{ prever: string; previsao: number; caso: number; certa: number }>>
> = {
  '20-1': {
    prever:
      'Lançando duas moedas justas de forma independente, a chance de sair pelo menos uma cara passa de 1/2?',
    previsao: 0,
    caso: 1,
    certa: 2,
  },
  '20-2': {
    prever: 'Agora 2 dados. A soma 10 e a soma 11 têm a mesma chance?',
    previsao: 1,
    caso: 2,
    certa: 0,
  },
  '21-1': {
    prever:
      'Uma regra descreve a textura de todos os triângulos. Ela determina a textura dos quadrados?',
    previsao: 1,
    caso: 2,
    certa: 0,
  },
  '21-2': {
    prever: 'A única regra é que todo quadrado é liso. Um cartão liso precisa ser quadrado?',
    previsao: 1,
    caso: 0,
    certa: 2,
  },
  '22-1': {
    prever: 'Começando em 10, com +2 e −2, dá para chegar a 13?',
    previsao: 1,
    caso: 1,
    certa: 0,
  },
  '22-2': {
    prever: 'De (6, 15), passando 1 de cada vez, dá para chegar a (8, 12)?',
    previsao: 1,
    caso: 2,
    certa: 1,
  },
  '23-1': {
    prever: 'De (7, 12), passando 1 de cada vez, dá para chegar a (10, 10)?',
    previsao: 1,
    caso: 2,
    certa: 0,
  },
  '23-2': {
    prever: 'Agora um monte de 9 e jogadas de +2 ou −2. Dá para chegar a 16?',
    previsao: 1,
    caso: 1,
    certa: 2,
  },
}

/**
 * As falas fixas da mecânica antes de cada lacuna (com a previsão feita): a jogada e a fala. Nenhuma
 * diz a resposta da lacuna ainda vazia.
 */
const FIXAS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '20-1': [
    [{ ...MOEDAS }, 'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?'],
    [
      { ...MOEDAS, registro: [4] },
      'Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem cara.',
    ],
  ],
  '20-2': [
    [{ casas: TODAS }, 'Tabela pronta. Agora toque nas casas com soma 10.'],
    [{ ...DADOS }, '3 casas com soma 10, entre 36. A chance é 1 em quantas?'],
  ],
  '22-1': [
    [
      { jogadas: [1, -1, 1, 1] },
      'Olhe o histórico: o que todos os números têm em comum? Registro: 10 em pares, sobra quanto?',
    ],
    [
      { jogadas: [1, -1, 1, 1], registro: [0, null] },
      'Isso. Agora a jogada: quando põe ou tira 2, que sobra fica?',
    ],
  ],
  '22-2': [
    [
      { jogadas: [1, 1, 1] },
      'O a passou por 8, mas o b estava em 13, não em 12. Some a 1ª dupla: 6 + 15.',
    ],
    [
      { jogadas: [1, 1, 1], registro: [21, null] },
      'Isso: 21. Veja o histórico: toda dupla soma 21. E o alvo, 8 + 12?',
    ],
  ],
  '23-1': [
    [
      { jogadas: [1, 1, 1, 1] },
      'O a passou por 10, mas o b estava em 9, não em 10. Some a 1ª dupla: 7 + 12.',
    ],
    [
      { jogadas: [1, 1, 1, 1], registro: [19, null] },
      'Isso: 19. Veja o histórico: toda dupla soma 19. E o alvo, 10 + 10?',
    ],
  ],
  '23-2': [
    [
      { jogadas: [1, 1, -1, 1] },
      'Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?',
    ],
  ],
}

/**
 * O "No vídeo:" que os vídeos do módulo 5 dão a cada momento (fonte:
 * `visionario_video/m5.py`, copiado para o core pelo `rever_no_core.py` do coordenador).
 */
const REVER: Readonly<Record<number, readonly [string, string]>> = {
  20: [
    'No vídeo: os casos com pelo menos um acerto e os casos sem nenhum acerto dividem a tabela inteira.',
    'No vídeo: a tabela de pares só vale quando cada casa tem a mesma chance.',
  ],
  21: [
    'No vídeo: para todo x do grupo, a propriedade vale. Não sobra nenhum de fora.',
    'No vídeo: se p então q não diz se q então p. Um caso com q e sem p derruba a volta.',
  ],
  22: [
    'No vídeo: a jogada mexe só em pares, então o resto da divisão por dois nunca muda.',
    'No vídeo: o que sai de um lado entra no outro, então o total não muda.',
  ],
  23: [
    'No vídeo: escreva o que não muda e prove para uma jogada qualquer, com letras.',
    'No vídeo: tentar e não chegar não prova nada. Quem prova é o que não muda.',
  ],
}

/** O número `n` aparece no texto por inteiro (não como pedaço de outro número ou de uma fração). */
const dizNumero = (texto: string, n: number) =>
  new RegExp(`(?<![\\d/,])${n}(?![\\d/,])`).test(texto)

/** As lacunas da solução, na ordem em que a tela as abre. */
const lacunasDe = (item: AulaFaiscaMomento): readonly Lacuna[] =>
  ((raw(item.solution).registro ?? []) as Lacuna[]).slice()

const OUTRAS_FAIXAS = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  realizador: AULAS_REALIZADOR,
}
/** A config sem o que não é o caso: o passo da faixa, o tema, o plano e as falas sem antecipar. */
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
    semAntecipar: _a,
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

describe('Matemática do Visionário, módulo 5 (aulas 20 a 23): o caso próprio', () => {
  test('as quatro aulas têm caso em wv5-casos, com a mecânica de cada uma', () => {
    expect(Object.keys(CASOS_WV5).map(Number)).toEqual([...AULAS])
    for (const { chave, aula, item } of todos()) {
      expect(item.config.mechanic, chave).toBe(MECANICA[aula] as never)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
      expect(item.config).toMatchObject(CASO[chave]?.config ?? {})
    }
  })

  test('o protótipo (AULAS_VISIONARIO_BASE) continua o mesmo', () => {
    expect(AULAS_VISIONARIO_BASE[20]).toBe(W4_AULAS[20] as never)
    for (const aula of [21, 22, 23])
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR2_AULAS[aula] as never)
    const b = (aula: number, m: number) => raw(AULAS_VISIONARIO_BASE[aula]?.[m]?.config)
    expect(b(20, 1).soma).toBe(7)
    expect(b(21, 0).regra).toEqual({ forma: 'triangulo', pintura: 'listrado' })
    expect(b(21, 1).regra).toEqual({ forma: 'triangulo', pintura: 'listrado' })
    expect(b(22, 0).montes).toEqual([5])
    expect(b(22, 1).montes).toEqual([3, 9])
    expect(b(23, 0).montes).toEqual([3, 9])
    expect(b(23, 1).montes).toEqual([5])
    for (const aula of [22, 23])
      for (const m of [0, 1]) expect(b(aula, m)).not.toHaveProperty('semAntecipar')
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
      expect(start.play).toMatchObject({
        previsao: null,
        fronteiraCaso: null,
        fronteiraCondicao: null,
      })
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
      expect(learner).not.toContain('falasCasos')
      expect(learner).not.toContain('explanation')
      expect(learner).not.toContain('"registro":[{')
      const emJson = (texto: string) => JSON.stringify(texto).slice(1, -1)
      expect(learner).toContain(emJson(cfg(item).fronteira.afirmacao))
      expect(learner).toContain(emJson(cfg(item).previsao.pergunta))
    }
  })

  test('as respostas são as da mecânica; a jogada certa passa pela previsão e pela fronteira', () => {
    // Os dados: as casas da soma 10 são 4 + 6, 5 + 5 e 6 + 4.
    expect(visTabelaDaSoma({ objeto: 'dados', soma: 10 })).toEqual([23, 28, 33])
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave] ?? {}
      const passo = PASSO[chave]
      if (!passo) throw new Error(`Sem passo: ${chave}`)
      const lacunas = lacunasDe(item)
      if (lacunas.length)
        expect(
          lacunas.map((l) => l.certo),
          chave,
        ).toEqual(CASO[chave]?.respostas as never)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, vence)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const jogada = { ...vence, previsao: passo.previsao }
      expect(check(item, jogada), chave).toMatchObject({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        marks: ['fronteira', 'previsao-certa'],
      })
      const outra = passo.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra })).toMatchObject({
        marks: ['fronteira', 'previsao-diferente'],
      })
      const { fronteira } = sol(item)
      for (const [caso, fala] of fronteira.falasCasos.entries()) {
        if (caso === fronteira.caso) continue
        expect(check(item, { ...jogada, fronteiraCaso: caso }), chave).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['fronteira', `fronteira-caso-${caso}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, { ...jogada, fronteiraCaso: caso })).toBe(true)
      }
      const achou = { ...jogada, fronteiraCaso: fronteira.caso }
      expect(check(item, achou), chave).toMatchObject({
        result: 'not_yet',
        feedback: fronteira.falasCasos[fronteira.caso] as never,
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2]) {
        if (i === fronteira.certa) continue
        expect(check(item, { ...achou, fronteiraCondicao: i }), chave).toMatchObject({
          result: 'not_yet',
          feedback: fronteira.falas[i] as never,
          marks: ['fronteira', 'fronteira-condicao', `fronteira-condicao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, { ...achou, fronteiraCondicao: i })).toBe(true)
      }
      expect(check(item, { ...achou, fronteiraCondicao: fronteira.certa }), chave).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      // A condição certa sem o brinquedo pronto não passa.
      expect(
        check(item, {
          previsao: passo.previsao,
          fronteiraCaso: fronteira.caso,
          fronteiraCondicao: fronteira.certa,
        }).result,
      ).toBe('not_yet')
    }
  })

  test('a previsão e a fronteira têm a forma certa', () => {
    for (const { chave, item } of todos()) {
      const passo = PASSO[chave]
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao.pergunta, chave).toBe(passo?.prever as never)
      expect(solution.previsao).toBe(passo?.previsao as never)
      expect(solution.previsao).toBeLessThan(config.previsao.opcoes.length)
      expect(solution.fronteira.caso, chave).toBe(passo?.caso as never)
      expect(solution.fronteira.certa, chave).toBe(passo?.certa as never)
      expect(config.fronteira.casos).toHaveLength(3)
      expect(config.fronteira.condicoes).toHaveLength(3)
      expect(solution.fronteira.falasCasos).toHaveLength(3)
      expect(solution.fronteira.falasCasos[solution.fronteira.caso]).toContain('A afirmação cai!')
      for (const [i, fala] of solution.fronteira.falasCasos.entries())
        if (i !== solution.fronteira.caso) expect(fala, chave).not.toContain('A afirmação cai!')
      // A fala da condição certa é a da festa; as três são diferentes.
      expect(solution.fronteira.falas[solution.fronteira.certa]).toBe(solution.explanation)
      expect(new Set(solution.fronteira.falas).size).toBe(3)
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
        expect(avaliado.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('nenhuma dica, retorno, previsão ou fala fixa diz uma resposta ainda não preenchida', () => {
    for (const { chave, item } of todos()) {
      const respostas = CASO[chave]?.respostas ?? []
      const antes = [item.prompt, ...item.hints, cfg(item).previsao.pergunta]
      if (item.config.mechanic === 'aula_con_pistas') {
        const s = raw(item.solution)
        const retornos = [
          ...((s.conclusao as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
          ...((s.desenho as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
        ].map((e) => e.fala)
        // A 1ª e a 2ª fala só leem a placa (pública); daí em diante, nada da resposta.
        const falas = (s.falas as string[]).slice(item.config.momento === 1 ? 2 : 0)
        const dica = typeof s.dica === 'string' ? [s.dica] : []
        for (const texto of [...antes.slice(1), ...retornos, ...falas, ...dica]) {
          if (item.config.momento === 1) expect(texto, chave).not.toMatch(/\bliso\b/)
          expect(texto, chave).not.toMatch(/não precisa/i)
        }
        continue
      }
      for (const texto of antes)
        for (const r of respostas)
          expect(dizNumero(texto, r as number), `${chave}: ${texto}`).toBe(false)
      for (const [i, lacuna] of lacunasDe(item).entries()) {
        const retornos = [
          ...(lacuna.erros ?? []).map((e) => e.fala),
          ...(lacuna.outro ? [lacuna.outro] : []),
        ]
        // A lacuna i ainda vazia: nenhum retorno dela diz a resposta dela nem a das seguintes.
        for (const texto of retornos)
          for (const r of respostas.slice(i))
            expect(dizNumero(texto, r as number), `${chave}: ${texto}`).toBe(false)
      }
      // As falas fixas antes de cada lacuna: a fala exata, sem a resposta dela nem a das seguintes.
      for (const [i, [jogada, fala]] of (FIXAS[chave] ?? []).entries()) {
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado, chave).toMatchObject({ result: 'not_yet', feedback: fala })
        // Nos dados, as duas falas vêm antes da única lacuna.
        const vazias = chave === '20-2' ? 0 : i
        for (const r of respostas.slice(vazias))
          expect(dizNumero(fala, r as number), `${chave}: ${fala}`).toBe(false)
        expect(fala).not.toMatch(/(pares|ímpares)!/)
      }
    }
  })

  test('semAntecipar: com o campo, as falas novas; sem ele, as de antes (as outras faixas)', () => {
    const sem = (item: AulaFaiscaMomento): AulaFaiscaMomento => {
      const { semAntecipar: _a, ...config } = raw(item.config)
      return { ...item, config: config as never }
    }
    const v22 = momento(22, 1)
    const v23 = momento(23, 2)
    const jogou22 = { jogadas: [1, -1, 1, 1], previsao: 0 }
    const jogou23 = { jogadas: [1, 1, -1, 1], previsao: 0 }
    expect(check(sem(v22), jogou22).feedback).toBe(
      'Olhe o histórico: todos são pares! E 13 é ímpar. Registro: 10 em pares, sobra quanto?',
    )
    expect(check(sem(v22), { ...jogou22, registro: [0, null] }).feedback).toBe(
      'Isso: sobra 0. E quando a jogada põe ou tira 2, essa sobra muda?',
    )
    expect(check(sem(v23), jogou23).feedback).toBe(
      'Todos ímpares, e 16 é par! Com +2 ou −2, que sobra fica no monte?',
    )
    expect(check(v23, jogou23).feedback).toBe(
      'Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?',
    )
    // As outras faixas não ligam o campo: a base do Inventor 18 (o curso liga na revisão do Faça
    // você de 22/12/2026) e o Arquiteto 22 continuam como antes.
    const inv = AULAS_INVENTOR_BASE[18]?.[0]
    const arq = AULAS_ARQUITETO[22]?.[0]
    if (!inv || !arq) throw new Error('Sem o Inventor 18 ou o Arquiteto 22')
    expect(inv.config).not.toHaveProperty('semAntecipar')
    expect(arq.config).not.toHaveProperty('semAntecipar')
    expect(check(inv, { jogadas: [1, 1, -1, 1], previsao: 0 }).feedback).toBe(
      'Olhe o histórico: todos são ímpares! E 12 é par. Registro: 5 em pares, sobra quanto?',
    )
    expect(check(arq, { jogadas: [-1, -1, 1, -1], previsao: 0 }).feedback).toBe(
      'Olhe o histórico: todos são ímpares! E 6 é par. Registro: 11 em pares, sobra quanto?',
    )
    // Os dois montes não mudam com o campo.
    const doisMontes = { ...raw(momento(22, 2).config), semAntecipar: true }
    expect(FaiscaGameConfigSchema.safeParse(doisMontes).success).toBe(true)
  })

  test('o caso não repete o de nenhuma outra faixa nem o de outra aula do Visionário', () => {
    for (const { chave, aula, m, item } of todos()) {
      const meu = casoDe(item.config)
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(OUTRAS_FAIXAS))
        for (const [a, par] of Object.entries(catalogo))
          (par as readonly AulaFaiscaMomento[]).forEach((outro, i) => {
            if (outro.config.mechanic === item.config.mechanic && casoDe(outro.config) === meu)
              iguais.push(`${faixa}/${a}/${i + 1}`)
          })
      for (const [a, par] of Object.entries(AULAS_VISIONARIO))
        if (Number(a) !== aula)
          par.forEach((outro, i) => {
            if (outro.config.mechanic === item.config.mechanic && casoDe(outro.config) === meu)
              iguais.push(`visionario/${a}/${i + 1}`)
          })
      if (chave === '20-1') {
        // As duas moedas não têm número para trocar: a mecânica é do Visionário. O Realizador 45
        // partia do protótipo dela e, desde a revisão dele (22/12/2026), tem caso próprio (os
        // `eventos` do dia a dia no lugar das moedas).
        expect(iguais, chave).toEqual([])
        expect(casoDe(AULAS_VISIONARIO_BASE[20]?.[m - 1]?.config)).toBe(meu)
      } else expect(iguais, chave).toEqual([])
    }
    // Os dois momentos de cada aula são casos diferentes; e os quatro do invariante, entre si.
    for (const aula of AULAS)
      expect(casoDe(momento(aula, 1).config)).not.toBe(casoDe(momento(aula, 2).config))
    const invariante = [22, 23].flatMap((aula) =>
      [1, 2].map((m) => casoDe(momento(aula, m as 1 | 2).config)),
    )
    expect(new Set(invariante).size).toBe(4)
  })

  test('o "No vídeo:" é o dos vídeos do módulo, sem resposta (depois do rever_no_core.py)', () => {
    for (const aula of AULAS) {
      const [r1, r2] = REVER[aula] ?? ['', '']
      expect(r1).not.toBe(r2)
      for (const [m, rever] of [r1, r2].entries()) {
        expect(rever.startsWith('No vídeo: ')).toBe(true)
        expect(rever).not.toMatch(/\d/)
        expect(rever).not.toMatch(/\b(liso|não precisa)\b/i)
        for (const r of CASO[`${aula}-${m + 1}`]?.respostas ?? [])
          if (typeof r === 'number') expect(dizNumero(rever, r)).toBe(false)
      }
      // Enquanto o coordenador não copia a fonte para o core, o momento fica com o do protótipo.
      const noCore = REVER_DO_VISIONARIO[aula]
      if (noCore) {
        expect(noCore).toEqual([r1, r2])
        expect(momento(aula, 1).rever).toBe(r1)
        expect(momento(aula, 2).rever).toBe(r2)
      }
    }
  })
})
