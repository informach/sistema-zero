import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_I1_ACTIVITIES } from '../src/activity-games/catalog-explorador-i1'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  centenasMaior,
  centenasMesa,
  doispassosLugares,
  doispassosTeoErro,
  tunelFigura,
  tunelSapo,
  vistasErro,
  vistasFrente,
} from '../src/activity-games/explorador/i1'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from '../src/activity-games/explorador-intermediario'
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

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_I1_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const stateOf = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay, ...extra }
}
const check = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

describe('catálogo do Explorador Intermediário, acampamento 1', () => {
  test('quatro jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_I1_ACTIVITIES.map((item) => item.number)).toEqual([1, 2, 3, 4])
    for (const activity of EXPLORADOR_I1_ACTIVITIES) {
      const stop = EXPLORADOR_INTERMEDIARIO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.island as number).toBe(stop?.island ?? 0)
      expect(activity.rounds.map((item) => item.config.mechanic)).toEqual(
        Array(3).fill(stop?.mechanic),
      )
      const stages = activity.rounds.map((item) =>
        'stage' in item.config ? item.config.stage : null,
      )
      expect(stages).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_I1_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(24)
        expect([1, 2, 3]).toContain(item.hints.length)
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
        expect(learner).not.toContain('whys')
        expect(learner).not.toContain('agree')
        expect(learner).not.toContain('explanation')
      }
  })

  test('a solução errada é recusada (a resposta e a alternativa vêm do brinquedo)', () => {
    const r1 = at(1, 0)
    expect(
      faiscaGameSolutionIssue(r1.config, { ...r1.solution, answer: 143 } as typeof r1.solution),
    ).not.toBeNull()
    const card = at(3, 2)
    const solution = card.solution as { card: { answer: number; reasons: readonly string[] } }
    expect(
      faiscaGameSolutionIssue(card.config, {
        ...card.solution,
        card: { ...solution.card, answer: 0 },
      } as typeof card.solution),
    ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
  })

  test('ninguém tem botão Conferir, menos as barras do Dedé (I04 R2)', () => {
    for (const activity of EXPLORADOR_I1_ACTIVITIES)
      activity.rounds.forEach((item, index) => {
        expect(faiscaGameHasCheckButton(item.config)).toBe(activity.number === 4 && index === 1)
      })
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases = [
      [1, 2, 0, 'A maior carta vai nas centenas.'],
      [2, 2, 0, 'No 22 o bloco recomeça: é estrela.'],
      [3, 2, 1, 'Somou as fileiras. De frente, a mais alta esconde a outra.'],
      [4, 1, 4, 'Com 8 em cada caixa, daria 29.'],
    ] as const
    for (const [number, right, wrong, why] of cases) {
      const item = at(number, 2)
      const start = createFaiscaGameState(item.config)
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: right }),
      ).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong }),
      ).toMatchObject({ result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` })
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong, tested: true }),
      ).toMatchObject({ feedback: why })
    }
  })
})

describe('I01 · A fábrica das centenas', () => {
  test('R1: duas trocas em cascata deixam 2 caixas, 4 envelopes e 3 soltas; 243 passa', () => {
    const item = at(1, 0)
    if (item.config.mechanic !== 'centenas') throw new Error('mecânica')
    expect(centenasMesa(item.config, { mechanic: 'centenas', soltas: 20, pacotes: 10 })).toEqual({
      caixas: 2,
      caixaAberta: 0,
      envelopes: 4,
      envelopeAberto: 0,
      soltas: 3,
    })
    expect(check(item, { soltas: 20, pacotes: 10, answer: 243 })).toMatchObject({
      result: 'passed',
      feedback: 'Duas caixas, quatro envelopes e três soltas: 243!',
    })
    expect(check(item, { answer: 143 })).toMatchObject({
      result: 'not_yet',
      feedback: 'E os dez envelopes a mais? Eles fecham mais uma caixa!',
      marks: ['carta-143', 'envelopes'],
    })
    expect(check(item, { answer: 36 })).toMatchObject({
      feedback: 'Contou pacotes como soltas. Uma caixa vale cem!',
    })
    expect(decides(item, {}, { answer: 243 })).toBe(true)
    expect(decides(item, {}, { soltas: 1 })).toBe(false)
    // Não dá para mexer em mais soltas do que havia.
    expect(() => check(item, { soltas: 30 })).toThrow()
  })

  test('R2 (conferir): “Está certo” decide e diz o porquê; 283 passa; 273 é o do Dedé', () => {
    const item = at(1, 1)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Confira no quadro: junte os pontos.',
      marks: ['unidades'],
    })
    expect(check(item, { veredito: 'errado', trocou: true, answer: 273 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse é o do Dedé. Faltou trocar dez pontos por uma barra.',
      marks: ['carta-273', 'unidades'],
    })
    expect(check(item, { veredito: 'errado', trocou: true, answer: 283 })).toMatchObject({
      result: 'passed',
      feedback: 'O Dedé esqueceu a troca: 13 pontos viram 1 barra e 3 pontos. São 283!',
    })
    // Concordou, viu o erro no quadro e depois achou: passa.
    expect(check(item, { veredito: 'certo', trocou: true, answer: 283 })).toMatchObject({
      result: 'passed',
    })
  })

  test('R3: o maior número com 0, 5 e 6 é 650', () => {
    expect(centenasMaior([0, 5, 6])).toBe(650)
  })
})

describe('I02 · O trem que entra no túnel', () => {
  test('R1: 7 estrelas até a bandeira; 6 esquece o vagão 19 (que acende)', () => {
    const item = at(2, 0)
    expect(tunelFigura(['estrela', 'bola', 'bola'], 19)).toBe('estrela')
    expect(check(item, { cars: 20, answer: 7 })).toMatchObject({
      result: 'passed',
      feedback: 'Seis blocos dão 18 vagões e 6 estrelas. O 19 é mais uma: 7!',
    })
    expect(check(item, { cars: 20, answer: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Faltou a estrela do vagão 19.',
      marks: ['carta-6', 'vagao-19'],
    })
    expect(check(item, { cars: 20, answer: 10 })).toMatchObject({
      feedback: 'Aqui só um em cada três é estrela.',
      marks: ['carta-10', 'vagao-1', 'vagao-2', 'vagao-3'],
    })
    expect(check(item, { cars: 18 })).toMatchObject({ feedback: 'Engate até a bandeira do 20.' })
    expect(() => check(item, { cars: 25 })).toThrow()
  })

  test('R2 (conferir): o sapo anda 8 por jogada e para no 32; concordar com o Dedé pede para mostrar', () => {
    const item = at(2, 1)
    if (item.config.mechanic !== 'tunel') throw new Error('mecânica')
    expect(tunelSapo(item.config, 4)).toBe(32)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: faça as 4 jogadas.',
    })
    expect(check(item, { veredito: 'errado', jogadas: 4, answer: 40 })).toMatchObject({
      feedback: 'Faltaram os escorregões: em cada jogada ele volta 2.',
    })
    expect(check(item, { veredito: 'errado', jogadas: 4, answer: 32 })).toMatchObject({
      result: 'passed',
    })
    expect(() => check(item, { jogadas: 5 })).toThrow()
  })
})

describe('I03 · Olhe de frente, olhe de cima', () => {
  test('R1 (dois jeitos): dois jeitos diferentes passam; repetido é recusado', () => {
    const item = at(3, 0)
    expect(vistasFrente([2, 3, 1, 0, 0, 0])).toEqual([2, 3, 1])
    expect(vistasErro([2, 3, 1], [2, 2, 1, 1, 0, 0])).toEqual({
      coluna: 1,
      texto: 'De frente, a coluna do meio fica com 2. Ela precisa de 3.',
    })
    expect(check(item, { achados: ['2,3,1,0,0,0'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Agora monte de outro jeito, com a mesma vista de frente.',
    })
    expect(
      decides(item, { achados: ['2,3,1,0,0,0'] }, { achados: ['2,3,1,0,0,0', '2,3,1,1,2,1'] }),
    ).toBe(true)
    expect(check(item, { achados: ['2,3,1,0,0,0', '2,3,1,1,2,1'] })).toMatchObject({
      result: 'passed',
      feedback: 'Dois jeitos, a mesma vista! A fileira de trás pode se esconder.',
    })
    // Outros dois jeitos também valem.
    expect(check(item, { achados: ['0,3,0,2,0,1', '1,1,1,2,3,1'] })).toMatchObject({
      result: 'passed',
    })
    // O repetido nem entra na jogada.
    expect(() => check(item, { achados: ['2,3,1,0,0,0', '2,3,1,0,0,0'] })).toThrow()
    // Um jeito com a vista errada: o porquê e a coluna.
    expect(check(item, { achados: ['2,3,1,0,0,0', '2,2,1,1,0,0'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'De frente, a coluna do meio fica com 2. Ela precisa de 3.',
      marks: ['coluna-1', 'achado-1'],
    })
  })

  test('R2 (conferir): 18 cubos; “Está certo” diz o porquê; 15 é o da Debinha', () => {
    const item = at(3, 1)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Separe as torres e conte cada uma.',
    })
    expect(check(item, { veredito: 'errado', separou: true, answer: 15 })).toMatchObject({
      feedback: 'Esse é o da Debinha: tem cubos escondidos atrás.',
    })
    expect(check(item, { veredito: 'errado', separou: true, answer: 18 })).toMatchObject({
      result: 'passed',
    })
  })
})

describe('I04 · Histórias em dois passos', () => {
  test('R1: o Dedé no 3 e a Debinha no 12; 8 entre eles; 9 conta um dos dois', () => {
    const item = at(4, 0)
    if (item.config.mechanic !== 'doispassos') throw new Error('mecânica')
    expect(doispassosLugares(item.config)).toEqual({ dede: 2, debinha: 11 })
    expect(check(item, {})).toMatchObject({
      feedback: 'Primeiro ponha o Dedé e a Debinha nos lugares certos.',
    })
    const tags = { dede: 2, debinha: 11 }
    expect(check(item, { tags, answer: 8 })).toMatchObject({
      result: 'passed',
      feedback: 'Três de um lado, quatro do outro: sobram 8 no meio.',
    })
    expect(check(item, { tags, answer: 9 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Contou um dos dois junto. Entre eles não conta nenhum.',
      marks: ['carta-9', 'entre'],
    })
    expect(() => check(item, { tags: { dede: 3, debinha: 3 } })).toThrow()
  })

  test('R2 (2 etapas): a barra do Dedé é conferida (47) e depois juntos dá 82', () => {
    const item = at(4, 1)
    if (item.config.mechanic !== 'doispassos') throw new Error('mecânica')
    expect(doispassosTeoErro(item.config, 21)).toBe(
      'O Dedé tem MAIS: a barra dele passa da Debinha.',
    )
    expect(check(item, { teo: [10, 10, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'O Dedé tem MAIS: a barra dele passa da Debinha.',
      marks: ['teo'],
    })
    expect(check(item, { teo: [10, 10, 10, 1, 1, 1, 1, 1] })).toMatchObject({
      feedback: 'Assim o Dedé fica igual à Debinha. Ele tem 12 a mais.',
    })
    const teo = [10, 10, 10, 10, 1, 1, 1, 1, 1, 1, 1]
    expect(check(item, { teo })).toMatchObject({
      feedback: 'O Dedé tem 47. Agora toque em Juntar as barras.',
    })
    expect(check(item, { teo, juntou: true, answer: 47 })).toMatchObject({
      feedback: 'Esse é só o Dedé. A pergunta é dos dois juntos.',
    })
    expect(check(item, { teo, juntou: true, answer: 82 })).toMatchObject({
      result: 'passed',
      feedback: 'Primeiro o Dedé: 47. Depois juntos: 82.',
    })
    expect(() => check(item, { teo: [10], juntou: true })).toThrow()
  })
})
