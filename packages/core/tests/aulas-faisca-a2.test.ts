import { describe, expect, test } from 'bun:test'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { A2_AULAS } from '../src/activity-games/explorador/a2-aulas'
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
  const item = A2_AULAS[aula]?.[m - 1]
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
const answered = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  isFaiscaGameAnswered(item.config, stateOf(item, patch))

describe('aulas da Faísca, grupo 2 (A05–A08)', () => {
  test('as quatro aulas têm os dois momentos, com as mecânicas das aulas', () => {
    expect(Object.keys(A2_AULAS).map(Number)).toEqual([5, 6, 7, 8])
    const mecanicas = ['aula_gira', 'aula_passos', 'aula_montar', 'aula_fitas']
    for (const [i, mechanic] of mecanicas.entries()) {
      const pair = A2_AULAS[i + 5]
      expect(pair).toHaveLength(2)
      expect(AULAS_FAISCA[i + 5]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(true)
        expect('momento' in item.config && item.config.momento).toBe(index === 0 ? 1 : 2)
        expect(item.hints.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeLessThanOrEqual(3)
        expect(item.rever).toStartWith('No vídeo:')
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não conta como resposta', () => {
    for (const pair of Object.values(A2_AULAS))
      for (const item of pair) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        // Nenhuma tem botão Conferir: o toque que decide já confere.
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
        expect(learner).not.toContain(solution.explanation)
      }
  })

  test('erros editoriais: solução que não bate e configuração trocada', () => {
    const gira = momento(5, 2)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(gira.config),
        FaiscaGameSolutionSchema.parse({ ...gira.solution, triangulos: [0, 1, 5] }),
      ),
    ).toBe('Os triângulos da solução não batem com as figuras.')
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...momento(5, 1).config, figuras: undefined, cartas: [2, 4] }),
    ).not.toThrow()
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse({ ...momento(5, 1).config, cartas: [2, 4] }),
        FaiscaGameSolutionSchema.parse(momento(5, 1).solution),
      ),
    ).toBe('A resposta certa precisa estar entre as cartas.')
    const passos = momento(6, 1)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(passos.config),
        FaiscaGameSolutionSchema.parse({ ...passos.solution, chegada: 3 }),
      ),
    ).toBe('A chegada não é o começo mais os passos.')
    expect(() => FaiscaGameConfigSchema.parse({ ...passos.config, passos: 6 })).toThrow(
      'A Debinha precisa chegar numa pedra da fileira.',
    )
    const montar = momento(7, 2)
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...montar.config, alvo: { x: 1, y: 1, w: 3, h: 3 } }),
    ).toThrow('As peças precisam ter a área do lugar tracejado.')
    expect(() =>
      FaiscaGameConfigSchema.parse({
        ...montar.config,
        alvo: { x: 0, y: 0, w: 3, h: 3 },
        pecas: [
          { w: 3, h: 2, cor: 'laranja' },
          { w: 3, h: 1, cor: 'azul' },
        ],
      }),
    ).not.toThrow()
    expect(() =>
      FaiscaGameConfigSchema.parse({
        ...montar.config,
        alvo: { x: 0, y: 0, w: 3, h: 3 },
        pecas: [
          { w: 2, h: 2, cor: 'laranja' },
          { w: 1, h: 3, cor: 'azul' },
          { w: 2, h: 1, cor: 'rosa' },
        ],
      }),
    ).not.toThrow()
    expect(() =>
      FaiscaGameConfigSchema.parse({
        ...montar.config,
        alvo: { x: 0, y: 0, w: 2, h: 2 },
        pecas: [
          { w: 3, h: 1, cor: 'laranja' },
          { w: 1, h: 1, cor: 'azul' },
        ],
      }),
    ).toThrow('As peças não cobrem o lugar tracejado.')
    const fitas = momento(8, 2)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(fitas.config),
        FaiscaGameSolutionSchema.parse({ ...fitas.solution, diferenca: 3 }),
      ),
    ).toBe('A diferença não bate com as fitas.')
    expect(() =>
      FaiscaGameConfigSchema.parse({
        ...momento(8, 1).config,
        fitas: [
          { tamanho: 6, inicio: 0, cor: 'verde' },
          { tamanho: 4, inicio: 0, cor: 'rosa' },
        ],
      }),
    ).toThrow('No momento 1 as fitas começam fora da linha.')
  })
})

describe('A05 · a forma continua quando gira', () => {
  test('M1: contar e girar a tela guia; a carta 3 passa, 2 e 4 pedem contar de novo', () => {
    const m1 = momento(5, 1)
    expect(check(m1, { lados: [0] })).toMatchObject({ result: 'not_yet', marks: ['etapa-1'] })
    expect(check(m1, { lados: [0, 1, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Três lados! Agora gire o triângulo.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { lados: [], giro: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'A ponta virou para outro lado. Ainda tem quantos lados?',
      marks: ['etapa-3'],
    })
    for (const carta of [2, 4])
      expect(check(m1, { giro: 1, resposta: carta })).toMatchObject({
        result: 'not_yet',
        feedback: 'Conte de novo tocando nos lados.',
        marks: [`carta-${carta}`, 'recontar'],
      })
    expect(check(m1, { giro: 2, resposta: 3 })).toMatchObject({
      result: 'passed',
      feedback: 'Girou e continua com três lados. Ainda é um triângulo!',
    })
    // Recontar depois de girar também vale.
    expect(check(m1, { lados: [2, 0, 1], giro: 2, resposta: 3 })).toMatchObject({
      result: 'passed',
    })
    expect(check(m1, { lados: [0, 1, 2], resposta: 3 })).toMatchObject({
      result: 'not_yet',
      marks: ['etapa-2'],
    })
    // Só a carta confere; contar um lado ou girar não.
    expect(decides(m1, {}, { lados: [0] })).toBe(false)
    expect(decides(m1, { lados: [0, 1, 2] }, { giro: 1 })).toBe(false)
    expect(decides(m1, { giro: 1 }, { giro: 1, resposta: 4 })).toBe(true)
    expect(decides(m1, { giro: 1, resposta: 4 }, { giro: 1, resposta: 3 })).toBe(true)
    expect(answered(m1, { lados: [0, 1, 2], giro: 1 })).toBe(false)
    expect(() => parseFaiscaGameState(m1.config, stateOf(m1, { lados: [0, 0] }))).toThrow()
  })

  test('M2: losango e retângulo têm quatro lados, o círculo não tem lado reto; os três triângulos passam', () => {
    const m2 = momento(5, 2)
    expect(check(m2, { achados: [1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse tem quatro lados.',
      marks: ['figura-1', 'contar-lados'],
    })
    expect(check(m2, { achados: [0, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse tem quatro lados.',
      marks: ['figura-3', 'contar-lados'],
    })
    expect(check(m2, { achados: [2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse não tem lado reto.',
      marks: ['figura-2', 'sem-lado'],
    })
    expect(check(m2, { achados: [0, 4] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Mais um! Falta um.',
    })
    expect(check(m2, { achados: [0, 4, 5] })).toMatchObject({
      result: 'passed',
      feedback: 'Você achou os três triângulos, até os que viraram! Aula feita!',
    })
    // O triângulo que não é o último não confere; a figura errada e o último triângulo conferem.
    expect(decides(m2, {}, { achados: [0] })).toBe(false)
    expect(decides(m2, { achados: [0] }, { achados: [0, 4] })).toBe(false)
    expect(decides(m2, { achados: [0] }, { achados: [0, 1] })).toBe(true)
    expect(decides(m2, { achados: [0] }, { achados: [0, 2] })).toBe(true)
    expect(decides(m2, { achados: [0, 4] }, { achados: [0, 4, 5] })).toBe(true)
    expect(() => parseFaiscaGameState(m2.config, stateOf(m2, { giro: 1 }))).toThrow(
      'O momento 2 não gira nem tem cartas.',
    )
  })
})

describe('A06 · do começo até o destino', () => {
  test('M1: 6 pedras, avançar 2 → 3ª pedra; 2ª contou o começo, 4ª já são três passos', () => {
    const m1 = momento(6, 1)
    expect(check(m1, { pedra: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Dois passos: ela chegou na terceira pedra.',
    })
    expect(check(m1, { pedra: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Daqui ela deu só um passo. A pedra do começo não é passo.',
      marks: ['pedra-1', 'comeco'],
    })
    expect(check(m1, { pedra: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Aqui já são três passos. Era para avançar dois.',
      marks: ['pedra-3', 'passou'],
    })
    expect(check(m1, { pedra: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Essa é a pedra do começo. Aqui ela ainda não deu nenhum passo.',
      marks: ['comeco'],
    })
    expect(decides(m1, {}, { pedra: 2 })).toBe(true)
    expect(decides(m1, { pedra: 1 }, { pedra: 2 })).toBe(true)
    expect(() => parseFaiscaGameState(m1.config, stateOf(m1, { pedra: 6 }))).toThrow(
      'Pedra fora da fileira.',
    )
  })

  test('M2: 7 pedras, avançar 5 → 6ª pedra; 5ª contou o começo, 7ª já são seis', () => {
    const m2 = momento(6, 2)
    expect(check(m2, { pedra: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Daqui ela deu só quatro passos. A pedra do começo não é passo.',
      marks: ['pedra-4', 'comeco'],
    })
    expect(check(m2, { pedra: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Aqui já são seis passos. Era para avançar cinco.',
      marks: ['pedra-6', 'passou'],
    })
    expect(check(m2, { pedra: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Aqui são só dois passos. Era para avançar cinco.',
      marks: ['pedra-2'],
    })
    expect(check(m2, { pedra: 5 })).toMatchObject({
      result: 'passed',
      feedback: 'Cinco passos! A pedra do começo não conta. Aula feita!',
    })
  })
})

describe('A07 · peças que formam outra figura', () => {
  const pecas = (...lista: ([number, number] | null | readonly [[number, number], boolean])[]) =>
    lista.map((item) =>
      item === null
        ? { casa: null, girada: false }
        : typeof item[0] === 'number'
          ? { casa: item, girada: false }
          : { casa: item[0], girada: item[1] },
    )

  test('M1: duas peças em pé lado a lado; em cima da outra e saiu da borda têm o porquê', () => {
    const m1 = momento(7, 1)
    expect(check(m1, { pecas: pecas([1, 1], null) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ponha todas as peças no lugar tracejado.',
    })
    expect(check(m1, { pecas: pecas([1, 1], [1, 1]) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Uma ficou em cima da outra. Olhe o vermelho.',
      marks: ['dupla', 'casa-1-1', 'casa-1-2'],
    })
    expect(check(m1, { pecas: pecas([1, 1], [3, 1]) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Saiu da borda. Cubra só o lugar tracejado.',
      marks: ['fora', 'casa-3-1', 'casa-3-2'],
    })
    expect(check(m1, { pecas: pecas([1, 1], [2, 1]) })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! As duas peças formaram um quadrado, sem buraco.',
    })
    // Duas deitadas também formam o quadrado (só tocando).
    expect(check(m1, { pecas: pecas([[1, 1], true], [[1, 2], true]) })).toMatchObject({
      result: 'passed',
    })
    // Em pé embaixo da deitada sai da borda.
    expect(check(m1, { pecas: pecas([[1, 1], true], [1, 2]) })).toMatchObject({
      result: 'not_yet',
      marks: ['fora', 'casa-1-3'],
    })
    // Confere quando fica em cima, sai da borda ou cobre tudo; a primeira peça sozinha não.
    expect(decides(m1, {}, { pecas: pecas([1, 1], null) })).toBe(false)
    expect(decides(m1, { pecas: pecas([1, 1], null) }, { pecas: pecas([1, 1], [1, 1]) })).toBe(true)
    expect(decides(m1, { pecas: pecas([1, 1], null) }, { pecas: pecas([1, 1], [2, 1]) })).toBe(true)
    // Girar na bandeja não confere.
    const naBandeja = [
      { casa: null, girada: true },
      { casa: null, girada: false },
    ]
    expect(decides(m1, {}, { pecas: naBandeja })).toBe(false)
    expect(() =>
      parseFaiscaGameState(m1.config, stateOf(m1, { pecas: pecas([1, 3], null) })),
    ).toThrow('Peça fora da malha.')
  })

  test('M2: as três deitadas não cobrem sem girar; uma em pé, ou as três em pé, passam', () => {
    const m2 = momento(7, 2)
    expect(check(m2, { pecas: pecas([1, 1], [1, 2], [3, 1]) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Saiu da borda. Cubra só o lugar tracejado.',
      marks: ['fora', 'casa-4-1'],
    })
    expect(check(m2, { pecas: pecas([1, 1], [1, 2], [[3, 1], true]) })).toMatchObject({
      result: 'passed',
      feedback: 'Três peças, um retângulo sem buraco. Aula feita!',
    })
    expect(
      check(m2, { pecas: pecas([[1, 1], true], [[2, 1], true], [[3, 1], true]) }),
    ).toMatchObject({ result: 'passed' })
    expect(check(m2, { pecas: pecas([1, 1], [2, 1], null) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Uma ficou em cima da outra. Olhe o vermelho.',
      marks: ['dupla', 'casa-2-1'],
    })
  })
})

describe('A08 · comparar com o mesmo começo', () => {
  test('M1: encostar as duas abre o passo 2 (etapa-2); a de 4 parecia maior; a de 6 passa', () => {
    const m1 = momento(8, 1)
    expect(check(m1, { onde: [0, 60] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Encoste as duas fitas na linha de partida.',
      marks: ['etapa-1'],
    })
    expect(check(m1, { onde: [0, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'As duas começam na linha. Agora toque na fita mais comprida.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { onde: [0, 0], escolha: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Essa acaba antes. Ela parecia maior porque começava mais à frente.',
      marks: ['fita-1', 'fantasma'],
    })
    expect(check(m1, { onde: [0, 0], escolha: 0 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Com o mesmo começo, a fita de seis blocos vai mais longe.',
    })
    // Encostar a primeira (ou soltar longe da linha) não confere; encostar a última, sim.
    expect(decides(m1, {}, { onde: [0, 60] })).toBe(false)
    expect(decides(m1, {}, { onde: [10, 21] })).toBe(false)
    expect(decides(m1, { onde: [0, 60] }, { onde: [0, 0] })).toBe(true)
    expect(decides(m1, { onde: [0, 0] }, { onde: [0, 0], escolha: 1 })).toBe(true)
    expect(answered(m1, { onde: [0, 60] })).toBe(false)
    expect(answered(m1, { onde: [0, 0] })).toBe(true)
  })

  test('M2: medir as duas abre as cartas (etapa-2); 7 é a fita toda, 3 conta demais, 2 passa', () => {
    const m2 = momento(8, 2)
    expect(check(m2, { blocos: [5, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Meça as fitas: ponha blocos debaixo de cada uma.',
      marks: ['etapa-1'],
    })
    expect(check(m2, { blocos: [5, 7] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Cinco e sete. Quantos blocos a segunda fita tem a mais?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { blocos: [5, 7], resposta: 7 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Sete é a fita toda. Quanto ela tem a mais? Olhe depois da linha vermelha.',
      marks: ['carta-7', 'guia'],
    })
    expect(check(m2, { blocos: [5, 7], resposta: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Olhe depois da linha vermelha: conte só os blocos que passam da primeira fita.',
      marks: ['carta-3', 'guia'],
    })
    expect(check(m2, { blocos: [5, 7], resposta: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'Dois blocos a mais! Medimos com o mesmo começo. Aula feita!',
    })
    expect(decides(m2, { blocos: [5, 6] }, { blocos: [5, 7] })).toBe(true)
    expect(decides(m2, { blocos: [4, 7] }, { blocos: [5, 7] })).toBe(true)
    expect(decides(m2, { blocos: [1, 0] }, { blocos: [2, 0] })).toBe(false)
    expect(decides(m2, { blocos: [5, 7] }, { blocos: [5, 7], resposta: 7 })).toBe(true)
    expect(answered(m2, { blocos: [5, 6] })).toBe(false)
    // Bloco além da ponta não entra na jogada.
    expect(() => parseFaiscaGameState(m2.config, stateOf(m2, { blocos: [6, 0] }))).toThrow(
      'Bloco além da ponta da fita.',
    )
  })
})
