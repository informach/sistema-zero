import { describe, expect, test } from 'bun:test'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { A3_AULAS } from '../src/activity-games/explorador/a3-aulas'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaFaiscaMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = A3_AULAS[aula]?.[m - 1]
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
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalid = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
const naoAinda = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
  feedback: RegExp,
  marks: readonly string[],
) => {
  const result = check(item, patch)
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toMatch(feedback)
  expect(result.marks ?? []).toEqual(marks as string[])
}
const passa = (item: AulaFaiscaMomento, patch: Record<string, unknown>, feedback: string) =>
  expect(check(item, patch)).toMatchObject({ result: 'passed', feedback })

describe('aulas da Faísca, grupo 3 (A09–A12)', () => {
  test('as quatro aulas têm os dois momentos, com as mecânicas das aulas', () => {
    expect(Object.keys(A3_AULAS).map(Number)).toEqual([9, 10, 11, 12])
    const mecanicas = ['aula_semente', 'aula_pistas', 'aula_sacola', 'aula_pares']
    for (const [indice, mechanic] of mecanicas.entries()) {
      const aula = indice + 9
      const pair = A3_AULAS[aula]
      expect(pair).toHaveLength(2)
      expect(AULAS_FAISCA[aula]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(true)
        expect((item.config as { momento?: number }).momento).toBe(index + 1)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não conta como resposta', () => {
    for (const pair of Object.values(A3_AULAS))
      for (const item of pair) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        expect(item.hints.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeLessThanOrEqual(3)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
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
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('"ordem"')
      }
  })

  test('só o momento 2 da aula 12 tem botão (o “Pronto” do protótipo)', () => {
    const botoes = [9, 10, 11, 12].map((aula) =>
      [1, 2].map((m) => faiscaGameHasCheckButton(momento(aula, m as 1 | 2).config)),
    )
    expect(botoes).toEqual([
      [false, false],
      [false, false],
      [false, false],
      [false, true],
    ])
  })

  test('erros de edição são recusados', () => {
    const m1 = momento(9, 1)
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...m1.config, dias: 7 } as unknown as typeof m1.config),
    ).toThrow()
    const pistas = momento(10, 2)
    expect(() =>
      FaiscaGameConfigSchema.parse({
        ...pistas.config,
        pecas: [
          { id: 'a', forma: 'triangulo', dentro: true },
          { id: 'b', forma: 'triangulo', dentro: true },
        ],
      } as unknown as typeof pistas.config),
    ).toThrow()
    const sacola = momento(11, 1)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(sacola.config),
        FaiscaGameSolutionSchema.parse({
          mechanic: 'aula_sacola',
          cestos: [
            { id: 'estrela', cesto: 'pode' },
            { id: 'lua', cesto: 'pode' },
          ],
          explanation: 'x',
        }),
      ),
    ).not.toBeNull()
    const pares = momento(12, 1)
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...pares.config, baixo: 4 } as unknown as typeof pares.config),
    ).toThrow()
  })
})

describe('A09 · Antes, depois e o que se repete no dia', () => {
  test('M1: plantar, regar, broto passa; o broto fora do fim e regar antes de plantar explicam', () => {
    const item = momento(9, 1)
    passa(
      item,
      { lugares: ['plantar', 'regar', 'broto'] },
      'Isso! Primeiro plantar, depois regar, por último o broto.',
    )
    naoAinda(
      item,
      { lugares: ['broto', 'plantar', 'regar'] },
      /broto só aparece depois de plantar e regar/,
      ['figura-broto', 'figura-plantar', 'figura-regar'],
    )
    naoAinda(item, { lugares: ['regar', 'plantar', 'broto'] }, /Primeiro a semente/, [
      'figura-regar',
      'figura-plantar',
    ])
    naoAinda(item, { lugares: ['plantar', null, null] }, /três figuras/, ['etapa-1'])
    invalid(item, { lugares: ['plantar', 'plantar', null] })
  })

  test('M1: confere sozinho quando os três lugares ficam cheios (e de novo depois de trocar)', () => {
    const item = momento(9, 1)
    expect(
      decides(
        item,
        { lugares: ['plantar', 'regar', null] },
        { lugares: ['plantar', 'regar', 'broto'] },
      ),
    ).toBe(true)
    expect(
      decides(item, { lugares: [null, null, null] }, { lugares: ['plantar', null, null] }),
    ).toBe(false)
    expect(
      decides(
        item,
        { lugares: ['regar', 'plantar', 'broto'] },
        { lugares: ['plantar', 'regar', 'broto'] },
      ),
    ).toBe(true)
  })

  test('M2: marcar o dia de plantar ou depois do broto explica; 2, 3 e 4 abrem a pergunta', () => {
    const item = momento(9, 2)
    naoAinda(item, { marcados: [1] }, /O dia de plantar é o começo/, ['dia-1'])
    naoAinda(item, { marcados: [6] }, /O broto já tinha aparecido no dia quatro/, ['dia-6'])
    naoAinda(item, { marcados: [2] }, /Toque nos próximos dias/, ['etapa-1'])
    naoAinda(item, { marcados: [2, 3] }, /toque no dia do broto e pare/, ['etapa-1'])
    naoAinda(item, { marcados: [2, 4] }, /Ficou um dia sem xis/, ['etapa-1'])
    naoAinda(item, { marcados: [2, 4, 3] }, /^Conte os xis.*Toque na carta/, ['etapa-2'])
    expect(decides(item, { marcados: [] }, { marcados: [1] })).toBe(true)
    expect(decides(item, { marcados: [2] }, { marcados: [2, 6] })).toBe(true)
    expect(decides(item, { marcados: [] }, { marcados: [2] })).toBe(false)
    expect(decides(item, { marcados: [2, 4] }, { marcados: [2, 4, 3] })).toBe(true)
    invalid(item, { marcados: [8] })
  })

  test('M2: três passa; quatro conta o dia de plantar; dois faltou um', () => {
    const item = momento(9, 2)
    const todos = { marcados: [2, 3, 4] }
    passa(item, { ...todos, resposta: 3 }, 'Três dias passaram até o broto. Aula feita!')
    naoAinda(item, { ...todos, resposta: 4 }, /O dia de plantar é o começo, não passou ainda/, [
      'etapa-2',
      'dia-1',
      'carta-4',
    ])
    naoAinda(item, { ...todos, resposta: 2 }, /Faltou um/, ['etapa-2', 'xis', 'carta-2'])
    expect(decides(item, todos, { ...todos, resposta: 2 })).toBe(true)
    expect(decides(item, { ...todos, resposta: 2 }, { ...todos, resposta: 3 })).toBe(true)
    invalid(item, { ...todos, resposta: 7 })
  })
})

describe('A10 · O que as pistas deixam escolher', () => {
  test('M1: o triângulo passa; quadrado conta quatro lados; círculo não tem lado reto', () => {
    const item = momento(10, 1)
    passa(item, { escolha: 'triangulo' }, 'Isso! Três lados: a pista escolhe o triângulo.')
    naoAinda(item, { escolha: 'quadrado' }, /Conte os lados do quadrado: quatro/, [
      'peca-quadrado',
      'pista-0-nao',
      'contar',
    ])
    naoAinda(item, { escolha: 'circulo' }, /O círculo não tem lado reto/, [
      'peca-circulo',
      'pista-0-nao',
    ])
    expect(decides(item, { escolha: null }, { escolha: 'quadrado' })).toBe(true)
    expect(decides(item, { escolha: 'quadrado' }, { escolha: 'triangulo' })).toBe(true)
    invalid(item, { escolha: 'estrela' })
  })

  test('M2: só o triângulo de dentro combina com as duas pistas', () => {
    const item = momento(10, 2)
    passa(item, { escolha: 'triangulo-dentro' }, 'Combinou com as duas pistas. Aula feita!')
    naoAinda(item, { escolha: 'triangulo-fora' }, /Tem três lados, mas está fora da caixa/, [
      'peca-triangulo-fora',
      'pista-0-nao',
      'pista-1-sim',
    ])
    naoAinda(item, { escolha: 'quadrado-dentro' }, /Está na caixa, mas tem quatro lados/, [
      'peca-quadrado-dentro',
      'pista-0-sim',
      'pista-1-nao',
      'contar',
    ])
    naoAinda(item, { escolha: 'circulo-fora' }, /fora da caixa e não tem lado reto/, [
      'peca-circulo-fora',
      'pista-0-nao',
      'pista-1-nao',
    ])
  })
})

describe('A11 · Pode, não pode, vai acontecer', () => {
  test('M1: lua em “pode” e estrela em “não pode” explicam; certo espera os dois', () => {
    const item = momento(11, 1)
    naoAinda(item, { postos: [{ id: 'lua', cesto: 'pode' }] }, /tem alguma lua\? Não tem/, [
      'item-lua',
      'cesto-pode',
    ])
    naoAinda(item, { postos: [{ id: 'estrela', cesto: 'nao' }] }, /tem estrelas. Pode sair/, [
      'item-estrela',
      'cesto-nao',
    ])
    naoAinda(item, { postos: [{ id: 'estrela', cesto: 'pode' }] }, /Leve os outros/, ['etapa-1'])
    expect(decides(item, { postos: [] }, { postos: [{ id: 'lua', cesto: 'pode' }] })).toBe(true)
    expect(decides(item, { postos: [] }, { postos: [{ id: 'estrela', cesto: 'pode' }] })).toBe(
      false,
    )
  })

  test('M1: os dois certos abrem o passo do Zappy tirar uma peça; depois de tirar, passa', () => {
    const item = momento(11, 1)
    const certos = {
      postos: [
        { id: 'estrela', cesto: 'pode' },
        { id: 'lua', cesto: 'nao' },
      ],
    }
    naoAinda(item, certos, /tirar uma peça sem olhar/, ['etapa-2'])
    expect(decides(item, { postos: [{ id: 'estrela', cesto: 'pode' }] }, certos)).toBe(true)
    passa(
      item,
      { ...certos, tirou: true },
      'Saiu estrela! Lua não podia sair: não tem lua na sacola.',
    )
    expect(decides(item, certos, { ...certos, tirou: true })).toBe(true)
    invalid(item, { postos: [{ id: 'sol', cesto: 'pode' }] })
    invalid(item, { postos: [{ id: 'lua', cesto: 'vai' }] })
  })

  test('M2: cada cena com o porquê; as três certas passam', () => {
    const item = momento(11, 2)
    naoAinda(item, { postos: [{ id: 'misturada', cesto: 'vai' }] }, /não é certeza/, [
      'item-misturada',
      'cesto-vai',
    ])
    naoAinda(item, { postos: [{ id: 'quadrada', cesto: 'pode' }] }, /tem alguma quadrada/, [
      'item-quadrada',
      'cesto-pode',
    ])
    naoAinda(item, { postos: [{ id: 'quadrada', cesto: 'vai' }] }, /tem alguma quadrada/, [
      'item-quadrada',
      'cesto-vai',
    ])
    naoAinda(item, { postos: [{ id: 'redondas', cesto: 'pode' }] }, /é certeza. Vai acontecer/, [
      'item-redondas',
      'cesto-pode',
    ])
    naoAinda(item, { postos: [{ id: 'redondas', cesto: 'nao' }] }, /vai sair redonda/, [
      'item-redondas',
      'cesto-nao',
    ])
    naoAinda(item, { postos: [{ id: 'misturada', cesto: 'nao' }] }, /pode sair redonda/, [
      'item-misturada',
      'cesto-nao',
    ])
    const certos = {
      postos: [
        { id: 'redondas', cesto: 'vai' },
        { id: 'quadrada', cesto: 'nao' },
        { id: 'misturada', cesto: 'pode' },
      ],
    }
    passa(item, certos, 'Você olhou dentro antes de decidir. Aula feita!')
    expect(decides(item, { postos: certos.postos.slice(0, 2) }, certos)).toBe(true)
    invalid(item, { ...certos, tirou: true })
  })
})

describe('A12 · Mostre como você descobriu', () => {
  test('M1: cinco pares sem sobra passam (confere sozinho no quinto)', () => {
    const item = momento(12, 1)
    const cinco = {
      pares: [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
      ],
    }
    passa(item, cinco, 'Nenhuma sobrou: é o mesmo tanto, mesmo com a fila comprida.')
    naoAinda(item, { pares: cinco.pares.slice(0, 2) }, /Dois pares/, ['etapa-1'])
    expect(decides(item, { pares: cinco.pares.slice(0, 4) }, cinco)).toBe(true)
    expect(decides(item, { pares: [] }, { pares: cinco.pares.slice(0, 1) })).toBe(false)
    invalid(item, {
      pares: [
        [0, 0],
        [0, 1],
      ],
    })
    invalid(item, { pares: [[5, 0]] })
  })

  test('M2: pelo menos duas em cada; diferente sobra; iguais passam dizendo o número', () => {
    const item = momento(12, 2)
    naoAinda(item, { fila: 3, espalhada: 0 }, /pelo menos duas/, ['bandejas'])
    naoAinda(item, { fila: 3, espalhada: 2 }, /^Sobrou uma sem par/, ['pares', 'sobra'])
    naoAinda(item, { fila: 4, espalhada: 2 }, /^Sobraram duas sem par/, ['pares', 'sobra'])
    passa(item, { fila: 3, espalhada: 3 }, 'Três e três: nenhuma sobrou. É o mesmo tanto!')
    passa(item, { fila: 4, espalhada: 4 }, 'Quatro e quatro: nenhuma sobrou. É o mesmo tanto!')
    expect(decides(item, { fila: 2, espalhada: 2 }, { fila: 3, espalhada: 3 })).toBe(false)
    invalid(item, { fila: 5, espalhada: 0 })
    invalid(item, { fila: 4, espalhada: 5 })
  })
})
