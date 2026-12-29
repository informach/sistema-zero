import { describe, expect, test } from 'bun:test'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  visTabelaCasa,
  visTabelaCertos,
  visTabelaDaSoma,
  visTabelaFala,
} from '../src/activity-games/explorador/w4'
import { W4_AULAS } from '../src/activity-games/explorador/w4-aulas'
import { WR2_AULAS } from '../src/activity-games/explorador/wr2-aulas'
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

const momento = (m: 1 | 2): AulaFaiscaMomento => {
  const item = W4_AULAS[20]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula 20, momento ${m}`)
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
  objeto: string
  soma?: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque?: unknown
  revisao?: unknown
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
  porque?: unknown
  revisao?: unknown
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const TODAS_36 = Array.from({ length: 36 }, (_, k) => k)
/** As 6 casas da soma 7: (1, 6), (2, 5), … (6, 1). */
const SETE = [5, 10, 15, 20, 25, 30]
/** A jogada do brinquedo que chega ao fim (sem a previsão e a fronteira). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
  '20-1': { casas: [0, 1, 3, 2], registro: [4, 3] },
  '20-2': { casas: TODAS_36, marcadas: SETE, registro: [6] },
}

/**
 * O passo do Visionário de cada momento, como no protótipo `v20.py` (`PREVER` e `FRONTEIRA`): a
 * pergunta e a opção que acontece; a afirmação; os casos que não testam, com a fala exata; o caso
 * que testa e a fala dele; a pergunta da condição; as condições erradas com o porquê exato; a certa
 * (a festa: `MSG.ok` no momento 1 e `MSG.fim` no 2).
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      afirmacao: string
      casos: readonly string[]
      casosQueNaoTestam: Readonly<Record<number, string>>
      caso: number
      falaCaso: string
      pergunta: string
      condicoes: readonly string[]
      errados: Readonly<Record<number, string>>
      certa: number
      festa: string
    }>
  >
> = {
  '20-1': {
    prever:
      'Lançando duas moedas justas de forma independente, a chance de sair pelo menos uma cara passa de 1/2?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'A chance de "A ou B" é sempre a de A mais a de B.',
    casos: ['2 caras ou 2 coroas', '1ª cara ou 2ª cara', '1ª cara ou 1ª coroa'],
    casosQueNaoTestam: {
      0: '1/4 + 1/4 = 2/4, e a tabela tem 2 casas assim. Este caso só confirma.',
      2: '1/2 + 1/2 = 1: uma das duas sempre sai. Também só confirma.',
    },
    caso: 1,
    falaCaso: '1/2 + 1/2 = 1, mas a tabela mostra 3 casas de 4. A afirmação cai!',
    pergunta: 'Quando dá para somar as chances de A e de B?',
    condicoes: [
      'Quando as moedas são justas.',
      'Quando A e B têm a mesma chance.',
      'Quando A e B não podem acontecer juntos.',
    ],
    errados: {
      0: 'As moedas são justas, e 1/2 + 1/2 = 1 passa de 3/4.',
      1: '1ª cara e 2ª cara têm 1/2 cada, e a soma 1 passa de 3/4.',
    },
    certa: 2,
    festa: 'Isso! 4 casos com a mesma chance; só coroa-coroa fica sem cara: 3/4.',
  },
  '20-2': {
    prever: 'Agora 2 dados. A soma 7 e a soma 2 têm a mesma chance?',
    opcoes: ['Mesma chance', 'A 7 tem mais', 'A 2 tem mais'],
    previsao: 1,
    afirmacao: 'Resultados que dá para listar têm sempre a mesma chance.',
    casos: ['Os 36 pares da tabela', 'As 6 faces de 1 dado', 'As 11 somas de 2 dados'],
    casosQueNaoTestam: {
      0: 'Cada par é uma casa: 1/36 para cada um. Este caso só confirma.',
      1: 'Dado justo: 1/6 para cada face. Este caso também só confirma.',
    },
    caso: 2,
    falaCaso: 'A soma 2 tem 1 casa e a soma 7 tem 6: chances diferentes. A afirmação cai!',
    pergunta: 'Quando os resultados listados têm a mesma chance?',
    condicoes: [
      'Quando cada resultado ocupa uma só casa da tabela.',
      'Quando os dados são justos.',
      'Quando há menos de 12 resultados.',
    ],
    errados: {
      1: 'Os dados são justos, e a soma 7 tem 6 casas contra 1 da soma 2.',
      2: 'São só 11 somas, e a 7 tem 6 casas contra 1 da soma 2.',
    },
    certa: 0,
    festa: 'Isso! A soma 7 ocupa 6 das 36 casas: 6/36 = 1/6.',
  },
}

/** Os textos de cada momento, como no protótipo: a 1ª fala, a dica, o "No vídeo:" e o plano. */
const TEXTOS = {
  '20-1': {
    prompt: 'Duas moedas. Toque numa face da 1ª moeda para testar as faces da 2ª.',
    dica: 'Toque numa face da 1ª moeda: ela testa as duas faces da 2ª.',
    rever: 'No vídeo: o contrário é nenhuma cara, com chance 1/4. Logo, 1 − 1/4 = 3/4.',
    plano: ['Todos os casos', 'Tirar sem cara', 'A chance'],
  },
  '20-2': {
    prompt: 'Agora dois dados. Toque num número do 1º dado: a linha ganha as somas.',
    dica: 'Preencha a tabela e procure as casas com soma 7.',
    rever: 'No vídeo: há 6 pares com soma 7 entre os 36. 6/36 = 1/6.',
    plano: ['Todos os pares', 'Marcar soma 7', 'A chance'],
  },
} as const

/** Com a previsão feita: o brinquedo do momento. */
const comPrevisao = (m: 1 | 2, patch: Record<string, unknown>) => ({
  previsao: PASSO[`20-${m}`]?.previsao ?? 0,
  ...patch,
})
/** O passo do brinquedo devolve a sua fala, exata, e as marcas pedidas (exatas, se `exatas`). */
const passo = (
  m: 1 | 2,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[],
) => {
  const result = check(momento(m), comPrevisao(m, patch))
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  expect(result.marks).toEqual([...marks])
}

describe('aulas do Visionário, grupo w4 (V20 a tabela das moedas)', () => {
  test('a aula 20 tem os dois momentos, com o plano, o tema e o passo do Visionário', () => {
    expect(Object.keys(W4_AULAS).map(Number)).toEqual([20])
    const pair = W4_AULAS[20]
    expect(pair).toHaveLength(2)
    expect(AULAS_VISIONARIO_BASE[20]).toBe(pair as never)
    // A V20 saiu do grupo que reaproveita o Arquiteto (wr2): o brinquedo é novo.
    expect(WR2_AULAS[20]).toBeUndefined()
    for (const [index, item] of (pair ?? []).entries()) {
      const chave = index === 0 ? '20-1' : '20-2'
      const p = PASSO[chave]
      const textos = TEXTOS[chave]
      const config = cfg(item)
      expect(item.config.mechanic).toBe('aula_vis_tabela_casos')
      expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
      expect(config.momento).toBe(index + 1)
      expect(config.tema).toBe('#b5470a')
      expect(config.plano).toEqual(textos.plano)
      expect(item.prompt).toBe(textos.prompt)
      expect(item.hints).toEqual([textos.dica])
      expect(item.rever).toBe(textos.rever)
      // Nem o “Por quê?” do Inventor nem a revisão do Arquiteto: o Visionário testa a fronteira.
      expect(config.porque).toBeUndefined()
      expect(config.revisao).toBeUndefined()
      expect(sol(item).porque).toBeUndefined()
      expect(sol(item).revisao).toBeUndefined()
      expect(config.previsao.pergunta).toBe(p?.prever ?? '')
      expect(config.previsao.opcoes).toEqual(p?.opcoes ?? [])
      expect(config.fronteira.afirmacao).toBe(p?.afirmacao ?? '')
      expect(config.fronteira.pedido).toBeUndefined()
      expect(config.fronteira.casos).toEqual(p?.casos ?? [])
      expect(config.fronteira.pergunta).toBe(p?.pergunta ?? '')
      expect(config.fronteira.condicoes).toEqual(p?.condicoes ?? [])
      expect(sol(item).previsao).toBe(p?.previsao ?? -1)
      expect(sol(item).fronteira.caso).toBe(p?.caso ?? -1)
      expect(sol(item).fronteira.certa).toBe(p?.certa ?? -1)
      expect(sol(item).explanation).toBe(p?.festa ?? '')
      expect(sol(item).fronteira.falas[sol(item).fronteira.certa]).toBe(p?.festa ?? '')
    }
    // Os números do protótipo: moedas 2 × 2 = 4 e 4 − 1 = 3; dados, soma 7 em 6 de 36: 1/6.
    expect(cfg(momento(1)).objeto).toBe('moedas')
    expect(cfg(momento(2))).toMatchObject({ objeto: 'dados', soma: 7 })
    expect(visTabelaCertos(cfg(momento(1)) as never)).toEqual([4, 3])
    expect(visTabelaCertos(cfg(momento(2)) as never)).toEqual([6])
    expect(visTabelaDaSoma(cfg(momento(2)) as never)).toEqual(SETE)
  })

  test('cada momento: válido, pede a previsão, depois a fronteira; casos, condições e a festa', () => {
    for (const [index, item] of (W4_AULAS[20] ?? []).entries()) {
      const chave = `20-${index + 1}`
      const p = PASSO[chave]
      if (!p) throw new Error(chave)
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        casas: [],
        marcadas: [],
        registro: [],
        previsao: null,
        fronteiraCaso: null,
        fronteiraCondicao: null,
      })
      expect(start.play).not.toHaveProperty('porque')
      expect(start.play).not.toHaveProperty('revisaoLinha')
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      // A jogada inicial não passa: pede a previsão.
      const inicio = evaluateFaiscaGame(config, solution, start)
      expect(inicio).toMatchObject({ result: 'not_yet', feedback: p.prever })
      expect(inicio.marks).toEqual(['previsao'])
      const brinquedo = BRINQUEDO[chave] ?? {}
      // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
      expect(check(item, brinquedo).marks).toEqual(['previsao'])
      // Com a previsão e o brinquedo certo: pede o caso e compara com a previsão.
      const pronto = { ...brinquedo, previsao: p.previsao }
      const certa = check(item, pronto)
      expect(certa).toMatchObject({ result: 'not_yet', feedback: K_FRONTEIRA_PEDIDO })
      expect(certa.marks).toEqual(['fronteira', 'previsao-certa'])
      const outra = check(item, { ...brinquedo, previsao: p.previsao === 0 ? 1 : 0 })
      expect(outra.marks).toEqual(['fronteira', 'previsao-diferente'])
      // Um caso que não testa devolve a sua fala exata; o caso decide na hora.
      expect(decides(item, pronto, { ...pronto, fronteiraCaso: 0 })).toBe(true)
      expect(Object.keys(p.casosQueNaoTestam)).toHaveLength(2)
      for (const [i, fala] of Object.entries(p.casosQueNaoTestam)) {
        const caso = check(item, { ...pronto, fronteiraCaso: Number(i) })
        expect(caso.result).toBe('not_yet')
        expect(caso.feedback).toBe(fala)
        expect(caso.marks).toEqual(['fronteira', `fronteira-caso-${i}`, 'previsao-certa'])
      }
      // O caso que testa devolve a fala dele e pede a condição.
      const achou = { ...pronto, fronteiraCaso: p.caso }
      const condicao = check(item, achou)
      expect(condicao).toMatchObject({ result: 'not_yet', feedback: p.falaCaso })
      expect(condicao.marks).toEqual(['fronteira', 'fronteira-condicao', 'previsao-certa'])
      // Cada condição errada devolve o seu porquê exato.
      expect(Object.keys(p.errados)).toHaveLength(2)
      for (const [i, fala] of Object.entries(p.errados)) {
        expect(decides(item, achou, { ...achou, fronteiraCondicao: Number(i) })).toBe(true)
        const errado = check(item, { ...achou, fronteiraCondicao: Number(i) })
        expect(errado.result).toBe('not_yet')
        expect(errado.feedback).toBe(fala)
        expect(errado.marks).toEqual([
          'fronteira',
          'fronteira-condicao',
          `fronteira-condicao-${i}`,
          'previsao-certa',
        ])
      }
      // A certa passa, com a fala da festa.
      const vence = check(item, { ...achou, fronteiraCondicao: p.certa })
      expect(vence).toMatchObject({ result: 'passed', feedback: p.festa })
      // Antes do brinquedo certo, tocar na fronteira não adianta.
      expect(check(item, { previsao: 0, fronteiraCaso: p.caso }).result).toBe('not_yet')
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
        'falasCasos',
        'erros',
        'certo',
        'certa',
        'outro',
        'realce',
      ])
        expect(learner).not.toContain(`"${privado}"`)
      // O prompt é a primeira fala do brinquedo, depois da previsão.
      const comeco = check(item, { previsao: p.previsao })
      expect(comeco.feedback).toBe(item.prompt)
      expect(comeco.marks).toEqual(['etapa-1'])
    }
  })

  test('M1, moedas: a tabela 2 × 2; “2 × 2 = ☐” → 4 (3 e 2 voltam) e “4 − 1 = ☐” → 3 (4, 2, 1)', () => {
    const cheia = { casas: [0, 1, 3, 2] }
    // A tabela pela metade ainda é o 1º passo.
    passo(1, { casas: [0, 1] }, visTabelaFala.comeco({ objeto: 'moedas' }), ['etapa-1'])
    // Cheia: o registro de todos os casos.
    passo(1, cheia, 'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?', [
      'etapa-1',
    ])
    const todos: readonly (readonly [number, string])[] = [
      [3, '3 conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.'],
      [2, '2 são as moedas. Cada uma tem 2 faces: conte as casas, 2 linhas de 2.'],
      [5, 'Conte as casas da tabela: 2 linhas de 2.'],
    ]
    // Qualquer erro em “2 × 2” mostra as 2 casas de cada linha.
    for (const [valor, fala] of todos)
      passo(1, { ...cheia, registro: [valor] }, fala, [
        'lacuna',
        'lacuna-0',
        'etapa-1',
        'contas-todas',
      ])
    passo(
      1,
      { ...cheia, registro: [4] },
      'Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem cara.',
      ['etapa-2'],
    )
    const podem: readonly (readonly [number, string, readonly string[]])[] = [
      [4, '4 conta também coroa-coroa, que não tem cara. Tire esse caso.', ['sem-cara']],
      [2, 'Cara-coroa e coroa-cara são casos diferentes, e os dois têm cara.', ['contas']],
      [1, 'Ao menos uma cara vale também para as casas com uma cara só.', ['contas']],
      [0, 'Confira: 4 menos o caso sem cara.', []],
    ]
    for (const [valor, fala, realce] of podem)
      passo(1, { ...cheia, registro: [4, valor] }, fala, [
        'lacuna',
        'lacuna-1',
        'etapa-2',
        ...realce,
      ])
    // O número decide; encher a tabela a tela guia.
    expect(decides(momento(1), { casas: [0] }, { casas: [0, 1] })).toBe(false)
    expect(decides(momento(1), cheia, { ...cheia, registro: [4] })).toBe(true)
    expect(decides(momento(1), { ...cheia, registro: [4] }, { ...cheia, registro: [4, 3] })).toBe(
      true,
    )
    // Jogadas impossíveis: número antes da tabela cheia, casa marcada nas moedas, 2 algarismos.
    invalida(momento(1), { casas: [0, 1], registro: [4] })
    invalida(momento(1), { ...cheia, marcadas: [0] })
    invalida(momento(1), { ...cheia, registro: [44] })
    invalida(momento(1), { ...cheia, registro: [null, 3] })
    invalida(momento(1), { casas: [0, 4] })
    invalida(momento(1), { casas: [0, 0] })
  })

  test('M2, dados: a tabela 6 × 6; marca as 6 casas da soma 7; “1/☐” → 6 (11, 36 e 7 voltam)', () => {
    const cheia = { casas: TODAS_36 }
    passo(2, { casas: [0, 1, 2, 3, 4, 5] }, visTabelaFala.comeco({ objeto: 'dados' }), ['etapa-1'])
    passo(2, cheia, 'Tabela pronta. Agora toque nas casas com soma 7.', ['etapa-2'])
    passo(
      2,
      { ...cheia, marcadas: SETE.slice(0, 5) },
      'Tabela pronta. Agora toque nas casas com soma 7.',
      ['etapa-2'],
    )
    const marcou = { ...cheia, marcadas: [30, 25, 20, 15, 10, 5] }
    passo(2, marcou, '6 casas com soma 7, entre 36. A chance é 1 em quantas?', ['etapa-3'])
    const erros: readonly (readonly [number, string])[] = [
      [11, 'Há 11 somas, de 2 a 12, mas não valem igual: a 7 tem 6 casas; a 2, só 1.'],
      [36, '36 são todos os pares. A soma 7 tem 6 deles: 6 em 36 é 1 em quantas?'],
      [7, '7 é a soma pedida. A chance vem das casas: 6 em 36.'],
      [9, 'Separe as 36 casas em grupos de 6, um para cada soma 7 marcada.'],
    ]
    // Qualquer erro faz as casas da soma 7 piscarem.
    for (const [valor, fala] of erros)
      passo(2, { ...marcou, registro: [valor] }, fala, ['lacuna', 'lacuna-0', 'etapa-3', 'soma'])
    // Marcar e encher não decidem; o número sim.
    expect(decides(momento(2), cheia, { ...cheia, marcadas: [5] })).toBe(false)
    expect(decides(momento(2), marcou, { ...marcou, registro: [6] })).toBe(true)
    // Jogadas impossíveis: outra soma marcada, marcar antes de encher, número antes de marcar.
    invalida(momento(2), { ...cheia, marcadas: [visTabelaCasa({ objeto: 'dados' }, 2, 4)] })
    invalida(momento(2), { casas: [5], marcadas: [5] })
    invalida(momento(2), { ...cheia, marcadas: SETE.slice(0, 5), registro: [6] })
    invalida(momento(2), { ...marcou, registro: [123] })
  })

  test('as falas da tela são as do protótipo', () => {
    const moedas = { objeto: 'moedas' } as const
    const dados = { objeto: 'dados', soma: 7 } as const
    expect(visTabelaFala.linha(moedas, 0, 2)).toBe(
      'A 1ª deu cara: a 2ª pode dar cara ou coroa. Agora a outra face.',
    )
    expect(visTabelaFala.casa(moedas, 1, 1)).toBe(
      'Coroa-coroa: nenhuma cara. É um caso possível, mas fica sem cara.',
    )
    expect(visTabelaFala.casa(moedas, 0, 1)).toBe('cara-coroa.')
    expect(visTabelaFala.linha(dados, 0, 30)).toBe(
      'O 1º dado deu 1: somas de 2 a 7. Faltam 30 casas.',
    )
    expect(visTabelaFala.casa(dados, 1, 2)).toBe('2 + 3 = 5.')
    expect(visTabelaFala.outraSoma(dados, 2, 4)).toBe('3 + 5 = 8, e não 7.')
    expect(visTabelaFala.marcou(dados, 0, 5, 1)).toBe('1 + 6 = 7. Achou 1.')
    expect(visTabelaFala.marcou(dados, 1, 4, 2)).toBe('2 + 5 = 7. Já são 2.')
    expect(visTabelaFala.marcar(dados)).toBe('Agora toque nas casas com soma 7.')
    expect(visTabelaFala.repetida).toBe('Esse par já está na tabela.')
    expect(visTabelaFala.linhaCheia).toBe('Essa linha já está completa.')
    expect(visTabelaFala.jaMarcada).toBe('Essa casa já está marcada.')
    expect(visTabelaFala.teclado(true)).toBe('Agora complete com o teclado.')
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (m: 1 | 2): Record<string, unknown> => ({ ...momento(m).config })
    const bad: unknown[] = [
      { ...c(1), soma: 7 },
      { ...c(2), soma: undefined },
      // A soma 6 tem 5 casas: 36 ÷ 5 não é inteiro.
      { ...c(2), soma: 6 },
      { ...c(2), objeto: 'cartas' },
      { ...c(1), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    // A soma 2 (1 casa) dá 1/36: vale.
    expect(FaiscaGameConfigSchema.safeParse({ ...c(2), soma: 2 }).success).toBe(true)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(1), { registro: [{ certo: 4 }, { certo: 2 }] }],
      [momento(1), { registro: [{ certo: 4 }] }],
      [momento(2), { registro: [{ certo: 36 }] }],
      [momento(2), { realce: [{ lacuna: 1, marca: 'soma' }] }],
      [momento(2), { fronteira: undefined }],
      [momento(1), { previsao: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
    // Uma aula tem a fronteira, nunca o porquê junto.
    const comPorque = {
      ...momento(1).config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    const solComPorque = { ...momento(1).solution, porque: { certo: 0, falas: ['a', 'b', 'c'] } }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse(solComPorque),
      ),
    ).not.toBeNull()
  })
})
