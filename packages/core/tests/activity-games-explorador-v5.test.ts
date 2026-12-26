import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_V5_ACTIVITIES } from '../src/activity-games/catalog-explorador-v5'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  diasdatasDepois,
  diasdatasNome,
  diasdatasPulos,
  perimetroBorda,
  perimetroCanto,
  perimetroContorno,
  perimetroRetangulos,
} from '../src/activity-games/explorador/v5'
import { EXPLORADOR_AVANCADO_STOPS } from '../src/activity-games/explorador-avancado'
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
  const item = EXPLORADOR_V5_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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

describe('catálogo do Explorador Avançado, acampamento 5', () => {
  test('os jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_V5_ACTIVITIES.map((item) => item.number)).toEqual([17, 18])
    for (const activity of EXPLORADOR_V5_ACTIVITIES) {
      const stop = EXPLORADOR_AVANCADO_STOPS.find((item) => item.number === activity.number)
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
    for (const activity of EXPLORADOR_V5_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(24)
        expect([1, 2, 3]).toContain(item.hints.length)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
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
        expect(learner).not.toContain('falas')
        expect(learner).not.toContain('explanation')
      }
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases = [
      [17, 1, 0, '4 são as datas: 29, 30, 1 e 2. Os dias são os pulos.'],
      [18, 2, 0, 'Contou deitado e em pé como diferentes.'],
      [18, 2, 4, 'Com largura 5 sobram quadradinhos: não fecha.'],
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

describe('V17 · Dias e datas', () => {
  test('os pulos entre as datas: o mês vira depois do último dia', () => {
    expect(diasdatasPulos({ month: 4, day: 28 }, { month: 5, day: 3 })).toBe(5)
    expect(diasdatasPulos({ month: 5, day: 27 }, { month: 6, day: 4 })).toBe(8)
    expect(diasdatasPulos({ month: 4, day: 29 }, { month: 5, day: 2 })).toBe(3)
    expect(diasdatasDepois({ month: 4, day: 28 }, 2)).toEqual({ month: 4, day: 30 })
    expect(diasdatasDepois({ month: 4, day: 28 }, 3)).toEqual({ month: 5, day: 1 })
    expect(diasdatasNome({ month: 5, day: 3 })).toBe('3 de maio')
  })

  test('R1 (contraexemplo): “Vale sempre” devolve o engano; “Não vale” só libera', () => {
    const item = at(17, 0)
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro diga: está certo ou não está?',
    })
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: pule de dia em dia até a chegada.',
    })
    expect(check(item, { veredito: 'errado', pulos: 2 })).toMatchObject({
      feedback: 'Pule de dia em dia até a chegada, no 3 de maio.',
    })
    expect(check(item, { veredito: 'errado', pulos: 5 })).toMatchObject({
      feedback: 'Escolha nas cartas quantos dias se passaram.',
    })
    // Pular um dia não decide; o sapinho não passa da chegada.
    expect(decides(item, { veredito: 'errado' }, { veredito: 'errado', pulos: 1 })).toBe(false)
    expect(() => check(item, { veredito: 'errado', pulos: 6 })).toThrow()
  })

  test('R1: as cartas erradas dizem o porquê e acendem o material', () => {
    const item = at(17, 0)
    const base = { veredito: 'errado', pulos: 5 }
    expect(check(item, { ...base, answer: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Seis são as datas. Conte os pulos de uma para a outra.',
      marks: ['carta-6', 'datas'],
    })
    expect(check(item, { ...base, answer: 7 })).toMatchObject({
      feedback: 'Passou da chegada: pare no 3.',
      marks: ['carta-7', 'chegada'],
    })
    expect(check(item, { ...base, answer: 4 })).toMatchObject({
      feedback: 'Faltou um pulo: do 2 para o 3.',
      marks: ['carta-4', 'ultimo'],
    })
    expect(decides(item, base, { ...base, answer: 6 })).toBe(true)
  })

  test('R1: o 5 pede o porquê; o errado devolve a fala e o certo passa', () => {
    const item = at(17, 0)
    const base = { veredito: 'errado', pulos: 5, answer: 5 }
    expect(check(item, base)).toMatchObject({
      result: 'not_yet',
      feedback: 'Cinco pulos! Mas são 6 datas. Por que 6 datas e só 5 dias?',
      marks: ['porque'],
    })
    expect(check(item, { ...base, porque: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Abril tem 30. Olhe o calendário.',
      marks: ['porque', 'porque-0'],
    })
    expect(check(item, { ...base, porque: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Todo mês começa no 1. O que conta são os pulos.',
      marks: ['porque', 'porque-2'],
    })
    expect(check(item, { ...base, porque: 1 })).toMatchObject({
      result: 'passed',
      feedback: 'Seis datas, cinco pulos. Os dias que passam são os pulos!',
    })
    expect(decides(item, base, { ...base, porque: 1 })).toBe(true)
    // Disse “Vale sempre”, pulou e achou: passa do mesmo jeito.
    expect(check(item, { ...base, veredito: 'certo', porque: 1 })).toMatchObject({
      result: 'passed',
    })
  })

  test('R2 (vale sempre): até o fim de maio, depois até a chegada; 8 passa', () => {
    const item = at(17, 1)
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro até o fim de maio. Depois o resto.',
    })
    expect(check(item, { etapa: 2 })).toMatchObject({
      feedback: 'Escolha nas cartas quantos dias ao todo.',
    })
    expect(check(item, { etapa: 2, answer: 9 })).toMatchObject({
      feedback: 'Nove são as datas. Conte os pulos de uma para a outra.',
      marks: ['carta-9', 'datas'],
    })
    expect(check(item, { etapa: 2, answer: 7 })).toMatchObject({
      feedback: 'Faltou um pulo: maio tem 31.',
      marks: ['carta-7', 'ultimo'],
    })
    expect(check(item, { etapa: 2, answer: 23 })).toMatchObject({
      feedback: 'Fez 27 − 4: o mês virou.',
      marks: ['carta-23', 'mes'],
    })
    expect(check(item, { etapa: 2, answer: 8 })).toMatchObject({
      result: 'passed',
      feedback: '4 até o fim de maio, mais 4: 8 dias. Vale para qualquer virada de mês!',
    })
    expect(decides(item, {}, { etapa: 1 })).toBe(false)
    expect(decides(item, { etapa: 2 }, { etapa: 2, answer: 8 })).toBe(true)
    // A reta não tem sapinho de calendário nem placa.
    expect(() => check(item, { pulos: 1 })).toThrow()
    expect(() => check(item, { veredito: 'certo' })).toThrow()
  })

  test('R3: o brinquedo é o calendário do 29 de abril ao 2 de maio (3 pulos)', () => {
    const item = at(17, 2)
    expect(check(item, { pulos: 3 })).toMatchObject({ result: 'not_yet' })
    expect(() => check(item, { pulos: 4 })).toThrow()
    // A alternativa do cartão vem dos pulos.
    const solution = item.solution as { card: { answer: number; reasons: readonly string[] } }
    expect(
      faiscaGameSolutionIssue(item.config, {
        ...item.solution,
        card: { ...solution.card, answer: 0 },
      } as typeof item.solution),
    ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
  })

  test('a solução errada e a config fora do desenho são recusadas', () => {
    const r1 = at(17, 0)
    expect(
      faiscaGameSolutionIssue(r1.config, { ...r1.solution, answer: 6 } as typeof r1.solution),
    ).not.toBeNull()
    expect(
      faiscaGameSolutionIssue(r1.config, {
        ...r1.solution,
        porque: undefined,
      } as typeof r1.solution),
    ).toBe('O porquê precisa estar na config e na solução.')
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...r1.config, chegada: { month: 6, day: 3 } }),
    ).toThrow()
    // No celular só cabem as duas últimas semanas de abril.
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...r1.config, partida: { month: 4, day: 10 } }),
    ).toThrow()
  })
})

describe('V18 · Ninguém tem contorno menor', () => {
  test('os retângulos e o contorno da malha sem um quadradinho', () => {
    expect(perimetroRetangulos(18)).toEqual(['1x18', '2x9', '3x6'])
    expect(perimetroRetangulos(12)).toEqual(['1x12', '2x6', '3x4'])
    const grade = { w: 3, h: 4 }
    expect(perimetroContorno(grade, null)).toBe(14)
    // O canto: saem 2 palitos e entram 2. O meio da borda: sai 1 e entram 3.
    expect(perimetroContorno(grade, 11)).toBe(14)
    expect(perimetroContorno(grade, 1)).toBe(16)
    expect(perimetroCanto(grade, 0)).toBe(true)
    expect(perimetroCanto(grade, 1)).toBe(false)
    expect(perimetroBorda(grade, 4)).toBe(false)
  })

  test('R1 (prova): os três no álbum e “Achei todos” pedem o porquê', () => {
    const item = at(18, 0)
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback:
        'Mude a largura e guarde cada retângulo. Quando achar todos, toque em “Achei todos”.',
    })
    // O erro típico: só o da Debinha e “Achei todos”.
    expect(check(item, { album: ['3x6'], achei: true })).toMatchObject({
      result: 'not_yet',
      feedback: 'Falta largura: tente 1, 2, 3…',
      marks: ['album'],
    })
    expect(decides(item, { album: ['3x6'] }, { album: ['3x6'], achei: true })).toBe(true)
    // Guardar não decide; achados diferentes passam, repetido é recusado.
    expect(decides(item, { album: ['3x6'] }, { album: ['3x6', '1x18'] })).toBe(false)
    expect(() => check(item, { album: ['3x6', '3x6'] })).toThrow()
    expect(() => check(item, { album: ['4x5'] })).toThrow()
    expect(() => check(item, { largura: 19 })).toThrow()
    const todos = { album: ['3x6', '1x18', '2x9'], achei: true }
    expect(check(item, { album: todos.album })).toMatchObject({
      feedback: 'Achou todos? Toque em “Achei todos”.',
    })
    expect(check(item, todos)).toMatchObject({
      result: 'not_yet',
      feedback: 'Contornos 38, 22 e 18. Como saber que 18 é o menor?',
      marks: ['porque'],
    })
    expect(check(item, { ...todos, porque: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Achar um não prova. Precisa ver todos.',
      marks: ['porque', 'porque-0'],
    })
    expect(check(item, { ...todos, porque: 1 })).toMatchObject({
      feedback: 'Ser par não prova. A lista completa prova.',
    })
    expect(check(item, { ...todos, porque: 2 })).toMatchObject({
      result: 'passed',
      feedback:
        'Os contornos são 38, 22 e 18. As larguras 4 e 5 não fecham, e a 6 repete o 3 por 6. O menor é 18!',
    })
    expect(decides(item, todos, { ...todos, porque: 2 })).toBe(true)
  })

  test('R2 (contraexemplo): “Vale sempre” devolve o engano; o canto derruba a frase', () => {
    const item = at(18, 1)
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro diga: vale sempre ou não vale?',
    })
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Tire um quadradinho do canto.',
    })
    expect(check(item, { veredito: 'errado' })).toMatchObject({
      feedback: 'Tire um quadradinho da borda e veja o contorno.',
    })
    // O do meio da borda aumenta para 16: como no protótipo, o Zappy pede o do canto.
    expect(decides(item, { veredito: 'errado' }, { veredito: 'errado', tirado: 1 })).toBe(true)
    expect(check(item, { veredito: 'errado', tirado: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse aumentou para 16! Tente um do canto.',
      marks: ['contorno'],
    })
    // O do meio da malha não sai.
    expect(() => check(item, { veredito: 'errado', tirado: 4 })).toThrow()
    const canto = { veredito: 'errado', tirado: 11 }
    expect(check(item, canto)).toMatchObject({
      result: 'not_yet',
      feedback: 'Tirou um, e o contorno ficou 14! Por que o contorno não mudou?',
      marks: ['porque'],
    })
    expect(check(item, { ...canto, porque: 0 })).toMatchObject({
      feedback: 'Todos são do mesmo tamanho. Conte os palitos.',
      marks: ['porque', 'porque-0'],
    })
    expect(check(item, { ...canto, porque: 2 })).toMatchObject({
      feedback: 'Tirou certo: é assim que o canto funciona.',
      marks: ['porque', 'porque-2'],
    })
    expect(check(item, { ...canto, porque: 1 })).toMatchObject({
      result: 'passed',
      feedback: "No canto saem dois palitos e entram dois. Um caso derruba o 'sempre'!",
    })
    // Disse “Vale sempre”, tirou o canto e achou o porquê: passa do mesmo jeito.
    expect(check(item, { ...canto, veredito: 'certo', porque: 1 })).toMatchObject({
      result: 'passed',
    })
  })

  test('R3: o brinquedo é o álbum com 24 quadradinhos', () => {
    const item = at(18, 2)
    expect(check(item, { album: ['1x24', '2x12', '3x8', '4x6'] })).toMatchObject({
      result: 'not_yet',
    })
    expect(() => check(item, { achei: true })).toThrow()
    const solution = item.solution as { card: { answer: number; reasons: readonly string[] } }
    expect(
      faiscaGameSolutionIssue(item.config, {
        ...item.solution,
        card: { ...solution.card, answer: 0 },
      } as typeof item.solution),
    ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
    const r1 = at(18, 0)
    expect(
      faiscaGameSolutionIssue(r1.config, { ...r1.solution, answer: 22 } as typeof r1.solution),
    ).toBe('O menor contorno não bate com os retângulos.')
  })
})
