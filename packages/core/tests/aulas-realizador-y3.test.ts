import { describe, expect, test } from 'bun:test'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaRealizador } from '../src/activity-games/explorador/rr-comum'
import {
  reaBalanca,
  reaBalancaFala,
  reaBalancaRecusa,
  reaGiros,
  reaGirosFala,
  reaMediana,
  reaMedianaFala,
  reaMedianaRecusa,
} from '../src/activity-games/explorador/y3'
import { Y3_AULAS } from '../src/activity-games/explorador/y3-aulas'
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

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = Y3_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) => {
  const state = stateOf(item, patch)
  // Toda jogada conferida é uma jogada possível.
  expect(() => parseFaiscaGameState(item.config, state)).not.toThrow()
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

type Cfg = Readonly<{
  momento: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque?: unknown
  revisao?: unknown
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
  porque?: unknown
  revisao?: unknown
  fronteira?: unknown
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

/** A jogada do brinquedo que chega ao fim (sem a previsão e a situação). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
  '8-1': { registro: [9, 4], ordem: [1, 2, 0] },
  '8-2': { ordem: [2, 0, 1], registro: [6] },
  // 2 caixas (0, 1), 2 pesos à esquerda (2, 3), 12 à direita (4…15)
  '9-1': { fora: [2, 4, 5, 3], registro: [10, 5] },
  // 2 caixas (0, 1), 4 pesos à esquerda (2…5), 12 à direita (6…17)
  '9-2': { fora: [6, 2, 3, 7, 8, 4, 5, 9], registro: [4] },
  '16-1': { passos: 12, registro: [3, 0], direcao: 0 },
  '16-2': { passos: 14, registro: [2] },
}

/**
 * O passo do Realizador de cada momento, como no protótipo (`PREVER` e `SITUACAO`): a pergunta e
 * a opção que acontece; o caso do dia a dia; os caminhos que não usam a mesma matemática, com a
 * fala exata; o caminho certo e a fala dele; a pergunta da razão; as razões erradas com o porquê
 * exato; a certa (a festa: `MSG.ok` no momento 1, `MSG.fim` no 2).
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      contexto: string
      caminhosErrados: Readonly<Record<number, string>>
      metodo: number
      falaMetodo: string
      pergunta: string
      errados: Readonly<Record<number, string>>
      certa: number
      festa: string
    }>
  >
> = {
  '8-1': {
    prever: 'Nas barras A, B e C, a mediana é a barra do meio, a B?',
    opcoes: ['É a B', 'Não é a B'],
    previsao: 1,
    contexto:
      'Três orçamentos para consertar o celular: R$ 180, R$ 90 e R$ 120. Qual é o orçamento mediano?',
    caminhosErrados: {
      0: 'R$ 90 está no meio da lista, mas a lista não está em ordem. Em ordem: 90, 120, 180.',
      2: 'Faz sentido na vida, mas não responde: a pergunta é o valor mediano.',
    },
    metodo: 1,
    falaMetodo: 'É a mesma matemática da aula: em ordem, 90, 120 e 180. A mediana é R$ 120.',
    pergunta: 'O que garante que R$ 120 é a mediana?',
    errados: {
      0: 'A média é 390 ÷ 3 = 130, não 120. A mediana é o valor do centro.',
      1: 'A posição na lista não decide: o centro só aparece depois de ordenar.',
    },
    certa: 2,
    festa: 'Isso! Em ordem, 2, 4 e 9: a mediana é 4, a medida do centro.',
  },
  '8-2': {
    prever: 'Agora cada medida tem 2 cm a mais. A mediana também aumenta 2?',
    opcoes: ['Aumenta 2', 'Não muda', 'Aumenta mais de 2'],
    previsao: 0,
    contexto:
      'O ônibus levou 30, 25 e 95 minutos em três dias; no de 95 houve um acidente. Qual é o tempo mediano?',
    caminhosErrados: {
      0: 'Faz sentido na vida, mas não responde: planejar folga é outra decisão. A pergunta é a mediana.',
      1: '50 é a média, puxada pelo dia de 95. A mediana é o valor do centro, em ordem.',
    },
    metodo: 2,
    falaMetodo:
      'É a mesma matemática da aula: em ordem, 25, 30 e 95. O tempo mediano é 30 minutos.',
    pergunta: 'Por que a mediana é 30, e não 50?',
    errados: {
      1: 'Nenhum tempo se repete aqui. O que mais se repete é a moda, não a mediana.',
      2: 'Nada é descartado: o 95 fica no fim da fila. A mediana é a do centro.',
    },
    certa: 0,
    festa: 'Isso! Em ordem, 4, 6 e 11: a mediana é 6.',
  },
  '9-1': {
    prever: 'Se você tirar 2 kg só do prato da esquerda, a balança continua igual?',
    opcoes: ['Continua igual', 'Inclina'],
    previsao: 1,
    contexto:
      'Duas diárias iguais de estacionamento mais R$ 6 de taxa deram R$ 30. Quanto custou cada diária?',
    caminhosErrados: {
      0: '30 ÷ 2 = 15 reparte a taxa junto. Primeiro tire os R$ 6 do total, depois reparta.',
      2: 'Faz sentido na vida, mas não responde: o preço muda, e a conta diz quanto foi desta vez.',
    },
    metodo: 1,
    falaMetodo: 'É a mesma matemática da aula: tirar 6 dos dois lados deixa 24; 24 ÷ 2 = R$ 12.',
    pergunta: 'Por que dá para confiar nos R$ 12?',
    errados: {
      0: 'Ser comum não prova nada: o que prova é recolocar o valor na conta da nota.',
      1: 'Muda: 2 diárias + 6 = 30; tirando 6 só de um lado, fica 2 diárias contra 30.',
    },
    certa: 2,
    festa: 'Isso! Tirando 2 kg dos dois lados, sobram 10. 10 ÷ 2 = 5: cada caixa pesa 5 kg.',
  },
  '9-2': {
    prever: 'Agora são 4 kg junto às caixas, e não 2. Cada caixa vai pesar…',
    opcoes: ['Mais que 5 kg', 'Menos que 5 kg', 'Os mesmos 5 kg'],
    previsao: 1,
    contexto:
      'Na feira, 3 sacos iguais de feijão e um peso de 2 kg equilibram 11 kg na balança. Quanto pesa cada saco?',
    caminhosErrados: {
      0: 'Faz sentido na feira, mas não responde: estimar na mão não dá o peso exato.',
      1: '11 ÷ 3 nem dá exato: o peso de 2 kg está junto. Tire os 2 kg dos dois lados primeiro.',
    },
    metodo: 2,
    falaMetodo: 'É a mesma matemática da aula: 11 − 2 = 9; 9 ÷ 3 = 3 kg cada saco.',
    pergunta: 'O que garante que cada saco pesa 3 kg?',
    errados: {
      1: 'Se cada saco tivesse 2 kg, 3 sacos + 2 kg dariam 8 kg, não 11. Os pesos são diferentes.',
      2: 'Mais volume não quer dizer mais massa: quem decide é a balança em equilíbrio e a conta.',
    },
    certa: 0,
    festa: 'Isso! Tirando 4 kg dos dois lados, 2 caixas pesam 8. Cada caixa pesa 4 kg.',
  },
  '16-1': {
    prever: '12 quartos de volta. A seta termina na posição do início?',
    opcoes: ['Na mesma posição', 'Em outra posição'],
    previsao: 0,
    contexto:
      'Uma escala de 4 dias se repete: manhã, tarde, noite, folga. Hoje é manhã. Daqui a 12 dias, qual será o turno?',
    caminhosErrados: {
      0: 'Faz sentido na vida, mas não responde: a escala que se repete já dá o turno pela conta.',
      2: '3 são as voltas inteiras da escala. Quem diz o turno é o que sobra delas.',
    },
    metodo: 1,
    falaMetodo: 'É a mesma matemática da aula: 12 = 3 × 4 + 0. Resto 0: volta ao início, manhã.',
    pergunta: 'Por que o resto decide o turno?',
    errados: {
      0: '14 também é par, e daqui a 14 dias é noite, não manhã: resto 2.',
      1: 'Começar de manhã é só o ponto de partida: daqui a 13 dias é tarde, não manhã.',
    },
    certa: 2,
    festa: 'Isso! 12 passos = 3 voltas + 0 quartos. A seta volta para cima.',
  },
  '16-2': {
    prever: 'Agora são 14 passos, 2 a mais. Para onde a seta vai apontar?',
    opcoes: ['Para cima', 'Para baixo', 'Para a direita'],
    previsao: 1,
    contexto:
      'Hoje é segunda-feira e uma parcela vence daqui a 30 dias. Em que dia da semana ela vence?',
    caminhosErrados: {
      0: '4 são as semanas inteiras. O dia da semana vem do que sobra delas.',
      1: 'Faz sentido na vida, mas não responde: a conta dos dias já dá o dia da semana.',
    },
    metodo: 2,
    falaMetodo: 'É a mesma matemática da aula: 30 = 4 × 7 + 2. Segunda mais 2 dias: quarta-feira.',
    pergunta: 'Por que tirar as semanas inteiras funciona?',
    errados: {
      0: 'Nem todo mês tem 30 dias, e a conta nem usa o mês: usa 30 dias a partir de hoje.',
      2: 'Ser par não decide: daqui a 28 dias, que é par, cai numa segunda, não numa quarta.',
    },
    certa: 1,
    festa: 'Isso! 14 passos = 3 voltas + 2 quartos. Sobram 2 quartos.',
  },
}

const AULAS: Readonly<Record<number, Readonly<{ mechanic: string; planos: readonly string[][] }>>> =
  {
    8: {
      mechanic: 'aula_rea_mediana',
      planos: [
        ['Ler a escala', 'Pôr em ordem', 'Achar o centro'],
        ['Pôr em ordem', 'Achar o centro'],
      ],
    },
    9: {
      mechanic: 'aula_rea_balanca',
      planos: [
        ['Tirar dos dois lados', 'Repartir', 'Conferir'],
        ['Tirar dos dois lados', 'Repartir', 'Conferir'],
      ],
    },
    16: {
      mechanic: 'aula_rea_giros',
      planos: [
        ['Uma volta tem 4', 'Tirar voltas', 'O que sobra'],
        ['Uma volta tem 4', 'Tirar voltas', 'O que sobra'],
      ],
    },
  }

/** Com a previsão feita: o brinquedo do momento. */
const comPrevisao = (aula: number, m: 1 | 2, patch: Record<string, unknown>) => ({
  previsao: PASSO[`${aula}-${m}`]?.previsao ?? 0,
  ...patch,
})
/** O passo do brinquedo devolve a sua fala, exata, e as marcas pedidas (entre outras). */
const erro = (
  aula: number,
  m: 1 | 2,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[] = [],
) => {
  const result = check(momento(aula, m), comPrevisao(aula, m, patch))
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  for (const mark of marks) expect(result.marks ?? []).toContain(mark)
}

describe('aulas do Realizador, grupo y3 (R08, R09, R16)', () => {
  test('as três aulas têm os dois momentos, com o plano, o tema e o passo do Realizador', () => {
    expect(
      Object.keys(Y3_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([8, 9, 16])
    for (const [aula, { mechanic, planos }] of Object.entries(AULAS)) {
      const pair = Y3_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_REALIZADOR_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        const passo = PASSO[`${aula}-${index + 1}`]
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(temaRealizador(Number(aula)))
        expect(config.plano).toEqual(planos[index] ?? [])
        // Nem o “Por quê?”, nem a revisão, nem a fronteira: o Realizador leva à situação nova.
        expect(config.porque).toBeUndefined()
        expect(config.revisao).toBeUndefined()
        expect(config.fronteira).toBeUndefined()
        expect(sol(item).porque).toBeUndefined()
        expect(sol(item).revisao).toBeUndefined()
        expect(sol(item).fronteira).toBeUndefined()
        expect(config.previsao.pergunta).toBe(passo?.prever ?? '')
        expect(config.previsao.opcoes).toEqual(passo?.opcoes ?? [])
        expect(config.situacao.contexto).toBe(passo?.contexto ?? '')
        expect(config.situacao.pedido).toBeUndefined()
        expect(config.situacao.pergunta).toBe(passo?.pergunta ?? '')
        expect(sol(item).previsao).toBe(passo?.previsao ?? -1)
        expect(sol(item).situacao.metodo).toBe(passo?.metodo ?? -1)
        expect(sol(item).situacao.certa).toBe(passo?.certa ?? -1)
        expect(sol(item).explanation).toBe(passo?.festa ?? '')
        expect(sol(item).situacao.falas[sol(item).situacao.certa]).toBe(passo?.festa ?? '')
        expect(item.hints).toHaveLength(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
      }
    }
  })

  test('cada momento: válido, pede a previsão, depois a situação; caminhos, razões e a festa', () => {
    for (const [aula, pair] of Object.entries(Y3_AULAS))
      for (const [index, item] of pair.entries()) {
        const chave = `${aula}-${index + 1}`
        const passo = PASSO[chave]
        if (!passo) throw new Error(chave)
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(start.play).toMatchObject({
          previsao: null,
          situacaoMetodo: null,
          situacaoRazao: null,
        })
        expect(start.play).not.toHaveProperty('porque')
        expect(start.play).not.toHaveProperty('revisaoLinha')
        expect(start.play).not.toHaveProperty('fronteiraCaso')
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        // A jogada inicial não passa: pede a previsão.
        const inicio = evaluateFaiscaGame(config, solution, start)
        expect(inicio).toMatchObject({ result: 'not_yet', feedback: passo.prever })
        expect(inicio.marks).toEqual(['previsao'])
        const brinquedo = BRINQUEDO[chave] ?? {}
        // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
        expect(check(item, brinquedo).marks).toEqual(['previsao'])
        // Com a previsão e o brinquedo certo: leva à situação e compara com a previsão.
        const pronto = { ...brinquedo, previsao: passo.previsao }
        const certa = check(item, pronto)
        expect(certa).toMatchObject({ result: 'not_yet', feedback: K_SITUACAO_PEDIDO })
        expect(certa.marks).toEqual(['situacao', 'previsao-certa'])
        const outra = check(item, { ...brinquedo, previsao: passo.previsao === 0 ? 1 : 0 })
        expect(outra.marks).toEqual(['situacao', 'previsao-diferente'])
        // Um caminho que não usa a mesma matemática devolve a sua fala exata; decide na hora.
        expect(decides(item, pronto, { ...pronto, situacaoMetodo: 0 })).toBe(true)
        expect(Object.keys(passo.caminhosErrados)).toHaveLength(2)
        for (const [i, fala] of Object.entries(passo.caminhosErrados)) {
          const caminho = check(item, { ...pronto, situacaoMetodo: Number(i) })
          expect(caminho.result).toBe('not_yet')
          expect(caminho.feedback).toBe(fala)
          expect(caminho.marks).toEqual(['situacao', `situacao-metodo-${i}`, 'previsao-certa'])
        }
        // O caminho certo devolve a fala dele (“É a mesma matemática…”) e pede a razão.
        const achou = { ...pronto, situacaoMetodo: passo.metodo }
        const razao = check(item, achou)
        expect(razao).toMatchObject({ result: 'not_yet', feedback: passo.falaMetodo })
        expect(passo.falaMetodo.startsWith('É a mesma matemática da aula')).toBe(true)
        expect(razao.marks).toEqual(['situacao', 'situacao-razao', 'previsao-certa'])
        // Cada razão errada devolve o seu porquê exato.
        expect(Object.keys(passo.errados)).toHaveLength(2)
        for (const [i, fala] of Object.entries(passo.errados)) {
          expect(decides(item, achou, { ...achou, situacaoRazao: Number(i) })).toBe(true)
          const errado = check(item, { ...achou, situacaoRazao: Number(i) })
          expect(errado.result).toBe('not_yet')
          expect(errado.feedback).toBe(fala)
          expect(errado.marks).toEqual([
            'situacao',
            'situacao-razao',
            `situacao-razao-${i}`,
            'previsao-certa',
          ])
        }
        // A certa passa, com a fala da festa.
        const vence = check(item, { ...achou, situacaoRazao: passo.certa })
        expect(vence).toMatchObject({ result: 'passed', feedback: passo.festa })
        // Antes do brinquedo certo, tocar na situação não adianta.
        expect(check(item, { previsao: 0, situacaoMetodo: passo.metodo }).result).toBe('not_yet')
        // A solução fica no servidor.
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
          'falasMetodos',
          'erros',
          'certo',
          'certa',
          'outro',
          'mediana',
          'valor',
          'resto',
        ])
          expect(learner).not.toContain(`"${privado}"`)
        // O prompt é a primeira fala do brinquedo, depois da previsão.
        const comeco = check(item, { previsao: passo.previsao })
        expect(comeco.feedback).toBe(item.prompt)
        expect(comeco.marks).toContain('etapa-1')
      }
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (aula: number, m: 1 | 2): Record<string, unknown> => ({ ...momento(aula, m).config })
    const bad: unknown[] = [
      { ...c(8, 1), medidas: [9, 2, 9] },
      { ...c(8, 1), medidas: [9, 2, 14] },
      { ...c(8, 1), ler: undefined },
      { ...c(8, 1), ler: 3 },
      { ...c(9, 1), direita: 13 },
      { ...c(9, 1), junto: 12 },
      { ...c(9, 1), caixas: 4 },
      { ...c(16, 1), passos: 4 },
      { ...c(16, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(8, 1), { mediana: 9 }],
      [momento(8, 1), { registro: [{ certo: 4 }] }],
      [momento(8, 2), { registro: [{ certo: 4 }] }],
      [momento(9, 1), { valor: 6 }],
      [momento(9, 1), { registro: [{ certo: 5 }] }],
      [momento(9, 2), { registro: [{ certo: 10 }, { certo: 4 }] }],
      [momento(16, 1), { resto: 2 }],
      [momento(16, 1), { registro: [{ certo: 3 }] }],
      [momento(16, 2), { registro: [{ certo: 3 }] }],
      [momento(16, 2), { situacao: undefined }],
      [momento(9, 1), { previsao: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
    // Uma aula tem a situação, nunca o porquê junto.
    const comPorque = {
      ...momento(8, 1).config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse({
          ...momento(8, 1).solution,
          porque: { certo: 0, falas: ['a', 'b', 'c'] },
        }),
      ),
    ).not.toBeNull()
  })
})

describe('R08 · A medida do centro', () => {
  const m1 = momento(8, 1)
  const m2 = momento(8, 2)
  const c1 = m1.config as Parameters<typeof reaMedianaFala.comeco>[0]
  const c2 = m2.config as Parameters<typeof reaMedianaFala.comeco>[0]

  test('a ordem e as barras fora de ordem (a tela as recusa sozinha, com o porquê)', () => {
    expect(reaMediana(c1)).toMatchObject({ ordem: [1, 2, 0], valores: [2, 4, 9], mediana: 4 })
    expect(reaMediana(c2)).toMatchObject({ ordem: [2, 0, 1], valores: [4, 6, 11], mediana: 6 })
    expect(reaMedianaRecusa(c1, [], 0)).toBe('A barra A é a mais alta: ela fica no fim da fila.')
    expect(reaMedianaRecusa(c1, [], 2)).toBe(
      'Ainda há uma barra mais baixa que a C. A fila vai da menor para a maior.',
    )
    expect(reaMedianaRecusa(c1, [], 1)).toBeNull()
    expect(reaMedianaRecusa(c1, [1], 1)).toBe('A barra B já está na fila.')
    expect(reaMedianaRecusa(c1, [1], 0)).toBe('A barra A é a mais alta: ela fica no fim da fila.')
    expect(reaMedianaRecusa(c2, [], 1)).toBe('A barra B é a mais alta: ela fica no fim da fila.')
    expect(reaMedianaRecusa(c2, [], 0)).toBe(
      'Ainda há uma barra mais baixa que a A. A fila vai da menor para a maior.',
    )
    expect(reaMedianaFala.lerPrimeiro(c1)).toBe(
      'Primeiro leia a barra A na escala e complete o registro.',
    )
  })

  test('M1: “barra A = ☐☐”: 8, 10, 4, 5 e outro número têm o seu porquê; 9 abre a fila', () => {
    const lida: [number, string][] = [
      [8, 'A barra passa da linha do 8 e não chega à do 10: para no meio. Cada linha vale 2.'],
      [10, 'A barra passa da linha do 8 e não chega à do 10: para no meio. Cada linha vale 2.'],
      [4, '4 é contar linhas. Cada linha vale 2: leia os números da escala.'],
      [5, '5 é contar linhas. Cada linha vale 2: leia os números da escala.'],
      [7, 'Leia na escala, à esquerda: onde fica o topo da barra A?'],
    ]
    for (const [v, fala] of lida)
      erro(8, 1, { registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-1'])
    expect(decides(m1, {}, { registro: [9] })).toBe(true)
    erro(
      8,
      1,
      { registro: [9] },
      'A = 9 cm. Agora ponha em ordem: toque nas barras da menor para a maior.',
      ['etapa-2'],
    )
    // Ordenar antes de ler a escala não é jogada possível (a tela recusa).
    invalida(m1, { ordem: [1] })
    invalida(m1, { registro: [8], ordem: [1] })
  })

  test('M1: a fila da menor para a maior; só a fila completa decide; a mediana e os erros', () => {
    const lido = { registro: [9] }
    erro(8, 1, { ...lido, ordem: [1] }, 'Isso: a B é a menor. E a próxima?', ['etapa-2'])
    erro(8, 1, { ...lido, ordem: [1, 2] }, 'Isso. Falta a mais alta.', ['etapa-2'])
    expect(decides(m1, lido, { ...lido, ordem: [1] })).toBe(false)
    expect(decides(m1, { ...lido, ordem: [1, 2] }, { ...lido, ordem: [1, 2, 0] })).toBe(true)
    invalida(m1, { ...lido, ordem: [0] })
    invalida(m1, { ...lido, ordem: [1, 0] })
    const fila = { ...lido, ordem: [1, 2, 0] }
    erro(8, 1, fila, 'Em ordem: 2, 4 e 9. Qual é a mediana? Complete o registro.', ['etapa-3'])
    const centro: [number, string][] = [
      [5, '5 é a média: 15 ÷ 3. A mediana é a medida do centro da fila.'],
      [15, '15 é a soma das medidas. A mediana é uma delas: a do centro.'],
      [2, '2 é a menor, a 1ª da fila. A mediana fica no centro.'],
      [9, '9 é a maior, a última da fila. A mediana fica no centro.'],
      [6, 'Olhe a barra do centro da fila e leia o valor dela na escala.'],
    ]
    for (const [v, fala] of centro)
      erro(8, 1, { ...fila, registro: [9, v] }, fala, ['lacuna', 'lacuna-1', 'etapa-3'])
    expect(decides(m1, fila, { ...fila, registro: [9, 4] })).toBe(true)
    invalida(m1, { ...lido, ordem: [1, 2], registro: [9, 4] })
    invalida(m1, { ...fila, registro: [9, 123] })
  })

  test('M2: sem ler antes e sem rótulos; a fila e a mediana na escala (7, 21, 4, 11, 3 voltam)', () => {
    erro(8, 2, {}, 'Agora sem rótulos. Toque nas barras da mais baixa para a mais alta.', [
      'etapa-1',
    ])
    erro(8, 2, { ordem: [2] }, 'Isso: a C é a menor. E a próxima?', ['etapa-1'])
    invalida(m2, { ordem: [1] })
    const fila = { ordem: [2, 0, 1] }
    erro(8, 2, fila, 'Em ordem. Qual é a mediana? Leia o valor na escala.', ['etapa-2'])
    const centro: [number, string][] = [
      [7, '7 é a média: 21 ÷ 3. A mediana é a medida do centro da fila.'],
      [21, '21 é a soma das medidas. A mediana é uma delas: a do centro.'],
      [4, '4 é a menor, a 1ª da fila. A mediana fica no centro.'],
      [11, '11 é a maior, a última da fila. A mediana fica no centro.'],
      [3, '3 é contar linhas. Cada linha vale 2: leia o número da escala.'],
      [8, 'Olhe a barra do centro da fila e leia o valor dela na escala.'],
    ]
    for (const [v, fala] of centro)
      erro(8, 2, { ...fila, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-2'])
    invalida(m2, { ordem: [2, 0], registro: [6] })
  })
})

describe('R09 · A balança', () => {
  const m1 = momento(9, 1)
  const m2 = momento(9, 2)
  const c1 = m1.config as Parameters<typeof reaBalancaFala.comeco>[0]
  const c2 = m2.config as Parameters<typeof reaBalancaFala.comeco>[0]

  test('as peças: a caixa fica; do prato mais leve não sai; pronta, mais nada sai', () => {
    expect(reaBalanca(c1, [])).toMatchObject({ esquerda: 12, direita: 12, igual: true })
    expect(reaBalancaRecusa(c1, [], 0)).toBe('caixa')
    expect(reaBalancaRecusa(c1, [], 2)).toBeNull()
    expect(reaBalancaRecusa(c1, [2], 3)).toBe('leve')
    expect(reaBalancaRecusa(c1, [2], 2)).toBe('fora')
    expect(reaBalancaRecusa(c1, [2, 4, 3, 5], 6)).toBe('pronto')
    expect(reaBalancaFala.caixa).toBe('A caixa fica: é o peso dela que queremos descobrir.')
    expect(reaBalancaFala.leve).toBe(
      'Esse prato já está mais leve. Tire do outro, para voltar ao equilíbrio.',
    )
    expect(reaBalancaFala.pronto(c1)).toBe('Agora complete o registro.')
    expect(reaBalancaFala.pronto(c2)).toBe('Agora digite quanto pesa cada caixa.')
    expect(reaBalancaFala.conferindo(c1)).toBe(
      'Conferindo: os 10 kg se repartem em 2 montes de 5, um para cada caixa.',
    )
    invalida(m1, { fora: [0] })
    invalida(m1, { fora: [2, 3] })
    invalida(m1, { fora: [30] })
  })

  test('M1: tirar de um lado só inclina (com o porquê); o mesmo dos dois lados equilibra', () => {
    erro(
      9,
      1,
      { fora: [2] },
      'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
      ['etapa-1', 'inclinada'],
    )
    erro(9, 1, { fora: [2, 4] }, 'Igual de novo! Continue: tire o mesmo dos dois lados.', [
      'etapa-1',
    ])
    erro(9, 1, { fora: [2, 4, 5] }, 'Inclinou. Agora tire do outro lado.', ['inclinada'])
    expect(decides(m1, { fora: [2] }, { fora: [2, 4] })).toBe(false)
    expect(decides(m1, { fora: [2, 4, 5] }, { fora: [2, 4, 5, 3] })).toBe(true)
    erro(
      9,
      1,
      { fora: [2, 4, 5, 3] },
      'Igual! Só as caixas contra 10 kg. Complete o registro: 12 − 2 é quanto?',
      ['etapa-1'],
    )
    invalida(m1, { fora: [2, 4], registro: [10] })
  })

  test('M1: “12 − 2 = ☐☐” e “÷ 2 = ☐”: 14, 10 e outros números têm o seu porquê', () => {
    const pronta = { fora: [2, 4, 5, 3] }
    erro(9, 1, { ...pronta, registro: [14] }, 'Tiramos 2 kg: o total diminui, não aumenta.', [
      'lacuna',
      'lacuna-0',
      'etapa-1',
    ])
    erro(9, 1, { ...pronta, registro: [9] }, 'Conte os pesos que ficaram no prato da direita.', [
      'lacuna-0',
    ])
    erro(
      9,
      1,
      { ...pronta, registro: [10] },
      'Isso: as duas caixas pesam 10 kg. Agora reparta: 10 ÷ 2.',
      ['etapa-2'],
    )
    erro(9, 1, { ...pronta, registro: [10, 10] }, '10 kg é o peso das duas caixas juntas.', [
      'lacuna-1',
      'etapa-2',
    ])
    erro(9, 1, { ...pronta, registro: [10, 3] }, 'Reparta os 10 kg em 2 montes iguais.', [
      'lacuna-1',
    ])
    expect(decides(m1, { ...pronta, registro: [10] }, { ...pronta, registro: [10, 5] })).toBe(true)
    invalida(m1, { ...pronta, registro: [10, null, 5] })
  })

  test('M2: só “cada caixa = ☐”; 6 e 8 têm o seu porquê; 4 de cabeça já confere', () => {
    erro(
      9,
      2,
      { registro: [6] },
      '6 só tira 2 kg da conta. São 4 kg junto às caixas: tire os 4 dos dois lados.',
      ['lacuna-0', 'etapa-2'],
    )
    erro(
      9,
      2,
      { fora: [6] },
      'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
      ['inclinada'],
    )
    const pronta = { fora: [6, 2, 3, 7, 8, 4, 5, 9] }
    expect(reaBalanca(c2, pronta.fora)).toMatchObject({ direita: 8, pronto: true })
    expect(decides(m2, { fora: pronta.fora.slice(0, -1) }, pronta)).toBe(true)
    erro(9, 2, pronta, 'Igual! 2 caixas contra 8 kg. Quanto pesa cada caixa?', ['etapa-2'])
    erro(9, 2, { ...pronta, registro: [8] }, '8 kg é o peso das duas caixas juntas.', ['lacuna-0'])
    erro(9, 2, { ...pronta, registro: [3] }, 'Confira: tire o mesmo dos dois lados e reparta.', [
      'lacuna-0',
    ])
    // De cabeça, antes de tirar: a balança confere.
    expect(check(m2, { previsao: 1, registro: [4] }).feedback).toBe(K_SITUACAO_PEDIDO)
  })
})

describe('R16 · A roda que gira', () => {
  const m1 = momento(16, 1)
  const m2 = momento(16, 2)
  const c1 = m1.config as Parameters<typeof reaGirosFala.comeco>[0]
  const c2 = m2.config as Parameters<typeof reaGirosFala.comeco>[0]

  test('as voltas, o resto e as falas dos passos (a tela guia sozinha)', () => {
    expect(reaGiros(c1)).toEqual({ voltas: 3, resto: 0 })
    expect(reaGiros(c2)).toEqual({ voltas: 3, resto: 2 })
    expect(reaGirosFala.passo(1)).toBe('1 passo.')
    expect(reaGirosFala.passo(3)).toBe('3 passos.')
    expect(reaGirosFala.passo(8)).toBe('8 passos: a seta voltou para cima.')
    expect(reaGirosFala.passaria(c1)).toBe('Mais uma volta passaria de 12 passos. Use +1 quarto.')
    expect(reaGirosFala.passaria(c2)).toBe('Mais uma volta passaria de 14 passos. Use +1 quarto.')
    expect(reaGirosFala.jaDeu(c1)).toBe('Já deu 12 passos. Agora responda.')
    erro(16, 1, { passos: 5 }, '5 passos.', ['etapa-2'])
    erro(16, 1, { passos: 2 }, '2 passos.', ['etapa-1'])
    expect(decides(m1, { passos: 4 }, { passos: 5 })).toBe(false)
    expect(decides(m1, { passos: 11 }, { passos: 12 })).toBe(true)
    invalida(m1, { passos: 13 })
    invalida(m1, { passos: 11, registro: [3] })
  })

  test('M1: “12 passos = ☐ voltas + ☐ quartos”: 12, 4 e outros têm o seu porquê; a seta', () => {
    const doze = { passos: 12 }
    erro(16, 1, doze, '12 passos! Complete o registro: quantas voltas inteiras?', ['etapa-2'])
    const voltas: [number, string][] = [
      [12, '12 são os passos. Cada 4 passos fazem uma volta.'],
      [4, '4 são os quartos de uma volta. Conte as voltas.'],
      [5, 'Conte os grupos de 4 passos: cada grupo é uma volta.'],
    ]
    for (const [v, fala] of voltas)
      erro(16, 1, { ...doze, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-2'])
    erro(
      16,
      1,
      { ...doze, registro: [3] },
      'Isso, 3 voltas. E quantos quartos sobram depois delas?',
      ['etapa-3'],
    )
    const quartos: [number, string][] = [
      [12, 'Cada 4 quartos é uma volta e a roda volta ao início.'],
      [4, '4 quartos fecham mais uma volta. Sobra algum passo?'],
      [2, 'Olhe os grupos: depois de 3 voltas, sobra algum passo?'],
    ]
    for (const [v, fala] of quartos)
      erro(16, 1, { ...doze, registro: [3, v] }, fala, ['lacuna-1', 'etapa-3'])
    const registro = { ...doze, registro: [3, 0] }
    erro(16, 1, registro, 'Sobram 0 quartos. Para onde a seta aponta?', ['etapa-3', 'direcao'])
    const setas: [number, string][] = [
      [1, 'Para a direita seria 1 quarto a mais. Sobraram 0.'],
      [2, 'Para baixo seriam 2 quartos a mais. Sobraram 0.'],
      [3, 'Para a esquerda seriam 3 quartos a mais. Sobraram 0.'],
    ]
    for (const [i, fala] of setas) {
      expect(decides(m1, registro, { ...registro, direcao: i })).toBe(true)
      erro(16, 1, { ...registro, direcao: i }, fala, ['direcao', `direcao-${i}`])
    }
    invalida(m1, { ...doze, registro: [3], direcao: 0 })
  })

  test('M2: sem registro de voltas: “quartos desde o início = ☐”; 14, 3, 4 e outros voltam', () => {
    erro(16, 2, { passos: 12 }, '12 passos: a seta voltou para cima.', ['etapa-2'])
    erro(16, 2, { passos: 14 }, '14 passos! Quantos quartos desde o início? Use o teclado.', [
      'etapa-3',
    ])
    const quartos: [number, string][] = [
      [14, 'Cada 4 quartos é uma volta e a roda volta ao início.'],
      [3, '3 são as voltas inteiras. A pergunta é o que sobra.'],
      [4, '4 quartos já fecham uma volta. Conte o que sobra.'],
      [6, 'Tire as voltas de 4. Conte os passos que ficam fora delas.'],
    ]
    for (const [v, fala] of quartos)
      erro(16, 2, { passos: 14, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-3'])
    invalida(m2, { passos: 14, registro: [2], direcao: 2 })
  })
})
