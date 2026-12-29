import { describe, expect, test } from 'bun:test'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { A1_AULAS } from '../src/activity-games/explorador/a1-aulas'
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
  const item = A1_AULAS[aula]?.[m - 1]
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

describe('aulas da Faísca, grupo 1 (A01–A04)', () => {
  test('as quatro aulas têm os dois momentos, com as mecânicas das aulas', () => {
    expect(Object.keys(A1_AULAS).map(Number)).toEqual([1, 2, 3, 4])
    const mecanicas = ['aula_lugares', 'aula_chegou', 'aula_iguais', 'aula_bloco']
    for (const [aula, mechanic] of mecanicas.entries()) {
      const pair = A1_AULAS[aula + 1]
      expect(pair).toHaveLength(2)
      expect(AULAS_FAISCA[aula + 1]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(true)
        expect('momento' in item.config ? Number(item.config.momento) : 0).toBe(index + 1)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não conta como resposta', () => {
    for (const pair of Object.values(A1_AULAS))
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
        // Nada de botão: o jogo confere no toque que decide.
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
        expect(learner).not.toContain('proximo')
        expect(learner).not.toContain('explanation')
      }
  })

  test('erros editoriais: cartão, lugares de menos, total fora das cartas, fila sem repetir', () => {
    const bad = [
      { mechanic: 'aula_lugares', momento: 1, pecas: 4, lugares: 4 },
      { mechanic: 'aula_lugares', momento: 2, pecas: 5, cartas: [4, 6, 7] },
      {
        mechanic: 'aula_chegou',
        momento: 2,
        velhas: 5,
        novas: 2,
        pergunta: 'Quantas?',
        cartas: [2, 5, 8],
      },
      { mechanic: 'aula_iguais', momento: 1, pratos: [5, 4] },
      { mechanic: 'aula_bloco', momento: 1, fila: ['sol', 'lua', 'lua', 'sol'], bandeja: ['sol'] },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const item = momento(2, 1)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(item.config),
        FaiscaGameSolutionSchema.parse({ ...item.solution, resposta: 4 }),
      ),
    ).not.toBeNull()
  })
})

describe('A01 · Um lugar para cada peça', () => {
  const m1 = momento(1, 1)
  const m2 = momento(1, 2)

  test('M1: as peças nos lugares e o toque no lugar vazio vence', () => {
    expect(check(m1, { onde: [0, 1, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Leve uma peça para cada lugar.',
      marks: ['peca-2'],
    })
    expect(check(m1, { onde: [0, 1, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque no lugar que ficou sem peça.',
    })
    expect(check(m1, { onde: [0, 1, 3], vazio: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Falta uma peça para cada lugar ter a sua.',
    })
  })

  test('M1: tocar um lugar com peça explica e treme o lugar', () => {
    expect(check(m1, { onde: [0, 1, 3], vazio: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse lugar tem peça. Procure o que ficou vazio.',
      marks: ['lugar-1'],
    })
  })

  test('M1: duas peças no mesmo lugar não é jogada', () => {
    expect(() => parseFaiscaGameState(m1.config, stateOf(m1, { onde: [0, 0, null] }))).toThrow()
  })

  test('M2: contar todas, depois a carta: 5 vence; 6 não coloca; 4 não tira', () => {
    expect(check(m2, { contadas: [0, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque em cada peça para contar. Uma vez cada uma.',
    })
    const contadas = [0, 1, 2, 3, 4]
    expect(check(m2, { contadas, resposta: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Espalhar não coloca peça nova. Ainda são as mesmas.',
      marks: ['carta-6'],
    })
    expect(check(m2, { contadas, resposta: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Espalhar não tira peça. Nenhuma saiu.',
      marks: ['carta-4'],
    })
    expect(check(m2, { contadas, resposta: 5 })).toMatchObject({
      result: 'passed',
      feedback: 'Espalhar não muda a quantidade. Aula feita!',
    })
  })

  test('M2: contar de novo a mesma peça não é jogada', () => {
    expect(() =>
      parseFaiscaGameState(m2.config, stateOf(m2, { contadas: [0, 0, 1, 2, 3] })),
    ).toThrow()
  })

  test('decide: o toque no lugar vazio e a carta; levar peças e contar, não', () => {
    expect(decides(m1, { onde: [0, 1, null] }, { onde: [0, 1, 3] })).toBe(false)
    expect(decides(m1, { onde: [0, 1, 3] }, { onde: [0, 1, 3], vazio: 2 })).toBe(true)
    expect(decides(m2, { contadas: [0] }, { contadas: [0, 1] })).toBe(false)
    expect(
      decides(m2, { contadas: [0, 1, 2, 3, 4] }, { contadas: [0, 1, 2, 3, 4], resposta: 5 }),
    ).toBe(true)
  })
})

describe('A02 · O que chegou e o que saiu', () => {
  const m1 = momento(2, 1)
  const m2 = momento(2, 2)

  test('M1: levar as duas, contar seis, e a etapa 2 pede que duas saiam', () => {
    expect(check(m1, { chegaram: [4] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Leve as pedras do carrinho para o lago.',
    })
    expect(check(m1, { chegaram: [4, 5] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Quantas pedras agora?',
    })
    expect(check(m1, { chegaram: [4, 5], resposta: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Seis! Agora duas vão embora. Leve duas pedras para o carrinho.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { chegaram: [4, 5], resposta: 6, sairam: [0] })).toMatchObject({
      marks: ['etapa-2'],
    })
    expect(check(m1, { chegaram: [4, 5], resposta: 6, sairam: [0, 5] })).toMatchObject({
      result: 'passed',
      feedback: 'Chegaram duas: seis. Saíram duas: voltamos a quatro.',
    })
  })

  test('M1: 2 é só o que chegou (todas acendem); 4 faltou juntar (as novas acendem)', () => {
    expect(check(m1, { chegaram: [4, 5], resposta: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Duas é o que chegou. Conte todas!',
      marks: ['carta-2', 'todas'],
    })
    expect(check(m1, { chegaram: [5, 4], resposta: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Faltou juntar as que chegaram.',
      marks: ['carta-4', 'novas'],
    })
  })

  test('M1: só sai pedra do lago, e não mais que duas', () => {
    const play = { chegaram: [4], resposta: 6, sairam: [5] }
    expect(() => parseFaiscaGameState(m1.config, stateOf(m1, play))).toThrow()
    const demais = { chegaram: [4, 5], resposta: 6, sairam: [0, 1, 2] }
    expect(() => parseFaiscaGameState(m1.config, stateOf(m1, demais))).toThrow()
  })

  test('M2: 7 vence; 5 faltou juntar as duas; 2 é o que chegou', () => {
    const chegaram = [5, 6]
    expect(check(m2, { chegaram, resposta: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Faltou juntar as duas que chegaram.',
      marks: ['carta-5', 'novas'],
    })
    expect(check(m2, { chegaram, resposta: 2 })).toMatchObject({
      feedback: 'Duas é o que chegou. Conte todas!',
    })
    expect(check(m2, { chegaram, resposta: 7 })).toMatchObject({
      result: 'passed',
      feedback: 'Cinco e mais duas que chegaram: sete. Aula feita!',
    })
    // Sem segundo passo: não sai pedra.
    const sai = { chegaram, resposta: 7, sairam: [0] }
    expect(() => parseFaiscaGameState(m2.config, stateOf(m2, sai))).toThrow()
  })

  test('decide: a carta e a última pedra que sai; levar ao lago e a primeira que sai, não', () => {
    expect(decides(m1, { chegaram: [4] }, { chegaram: [4, 5] })).toBe(false)
    expect(decides(m1, { chegaram: [4, 5] }, { chegaram: [4, 5], resposta: 2 })).toBe(true)
    const certo = { chegaram: [4, 5], resposta: 6 }
    expect(decides(m1, certo, { ...certo, sairam: [0] })).toBe(false)
    expect(decides(m1, { ...certo, sairam: [0] }, { ...certo, sairam: [0, 1] })).toBe(true)
    expect(decides(m2, { chegaram: [5, 6] }, { chegaram: [5, 6], resposta: 7 })).toBe(true)
  })
})

describe('A03 · Como deixar os grupos iguais', () => {
  const m1 = momento(3, 1)
  const m2 = momento(3, 2)
  // Os morangos 0…4 começam na esquerda (5) e 5…7 na direita (3).
  const inicio1 = [0, 0, 0, 0, 0, 1, 1, 1]
  const inicio2 = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1]
  const passa = (lados: number[], ...ids: number[]) =>
    lados.map((lado, i) => (ids.includes(i) ? 1 - lado : lado))

  test('M1: passar um do maior deixa 4 e 4', () => {
    expect(createFaiscaGameState(m1.config).play).toMatchObject({ lados: inicio1 })
    expect(check(m1, { lados: passa(inicio1, 0) })).toMatchObject({
      result: 'passed',
      feedback: 'Passou uma: quatro e quatro. Os pares conferem!',
      summary: '4 e 4.',
    })
  })

  test('M1: do menor para o maior ficou mais diferente; voltar ao começo pede de novo', () => {
    expect(check(m1, { lados: passa(inicio1, 5) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Agora ficou mais diferente. Passe do prato que tem mais.',
      marks: ['prato-0'],
    })
    expect(check(m1, { lados: inicio1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Leve um morango do prato que tem mais para o que tem menos.',
    })
  })

  test('M2: passar dois é passar demais (devolva uma); passar um deixa 6 e 6', () => {
    expect(check(m2, { lados: passa(inicio2, 0, 1) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou demais: um perde e o outro ganha. Devolva uma.',
      marks: ['prato-1'],
      summary: '5 e 7.',
    })
    expect(check(m2, { lados: passa(inicio2, 3) })).toMatchObject({
      result: 'passed',
      feedback: 'Seis e seis: todos têm par. Aula feita!',
    })
    expect(check(m2, { lados: passa(inicio2, 7) })).toMatchObject({
      feedback: 'Agora ficou mais diferente. Passe do prato que tem mais.',
    })
  })

  test('decide: cada passagem confere', () => {
    expect(decides(m1, { lados: inicio1 }, { lados: passa(inicio1, 0) })).toBe(true)
    expect(decides(m1, { lados: inicio1 }, { lados: inicio1 })).toBe(false)
    expect(decides(m2, { lados: passa(inicio2, 0, 1) }, { lados: passa(inicio2, 1) })).toBe(true)
  })
})

describe('A04 · A parte que recomeça', () => {
  const m1 = momento(4, 1)
  const m2 = momento(4, 2)

  test('M1: toque no quinto: vamos do começo, e os cartões piscam', () => {
    expect(check(m1, { escolha: 'toque' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Vamos do começo: palma, toque, palma, toque... e agora?',
      marks: ['vazio', 'pisca'],
    })
  })

  test('M1: palma abre a etapa 2; a parte que recomeça vence (o 1º ou o 2º par)', () => {
    expect(check(m1, { escolha: 'palma' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso, palma! Agora toque na parte que recomeça.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { escolha: 'palma', parte: [0] })).toMatchObject({
      marks: ['etapa-2', 'fila-0'],
    })
    expect(check(m1, { escolha: 'palma', parte: [1, 0] })).toMatchObject({
      result: 'passed',
      feedback: 'Palma e toque: é a parte que recomeça!',
    })
    expect(check(m1, { escolha: 'palma', parte: [2, 3] })).toMatchObject({ result: 'passed' })
  })

  test('M1: separadas = juntinhas; toque, palma = a parte começa do começo', () => {
    expect(check(m1, { escolha: 'palma', parte: [0, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque em duas figuras juntinhas.',
      marks: ['etapa-2', 'fila-0', 'fila-2'],
    })
    expect(check(m1, { escolha: 'palma', parte: [1, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque, palma? A parte começa do começo: palma, toque.',
      marks: ['etapa-2', 'fila-1', 'fila-2'],
    })
  })

  test('M2: sol no sexto volta do começo; lua pergunta quantas; 2 vence', () => {
    expect(check(m2, { escolha: 'sol' })).toMatchObject({
      feedback: 'Vamos do começo: sol, lua, sol, lua, sol... e agora?',
      marks: ['vazio', 'pisca'],
    })
    expect(check(m2, { escolha: 'lua' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso, lua! Quantas figuras tem a parte que recomeça?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { escolha: 'lua', quantas: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'Sol e lua: duas figuras que recomeçam. Aula feita!',
    })
  })

  test('M2: 1 = só sol não recomeça (a lua pisca); 3 = já começou de novo (o sol pisca)', () => {
    expect(check(m2, { escolha: 'lua', quantas: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Só sol não recomeça: depois vem lua.',
      marks: ['etapa-2', 'carta-1', 'moldura-0-0', 'fila-1'],
    })
    expect(check(m2, { escolha: 'lua', quantas: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Sol, lua, sol já começou de novo.',
      marks: ['etapa-2', 'carta-3', 'moldura-0-2', 'fila-2'],
    })
  })

  test('decide: a figura no lugar vazio, a segunda figura tocada e a carta', () => {
    expect(decides(m1, {}, { escolha: 'toque' })).toBe(true)
    expect(decides(m1, { escolha: 'palma' }, { escolha: 'palma', parte: [0] })).toBe(false)
    expect(decides(m1, { escolha: 'palma', parte: [0] }, { escolha: 'palma', parte: [0, 1] })).toBe(
      true,
    )
    expect(decides(m2, { escolha: 'lua' }, { escolha: 'lua', quantas: 3 })).toBe(true)
  })
})
