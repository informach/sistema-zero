import { describe, expect, test } from 'bun:test'
import {
  ACTIVITY_STUDIO_ALLOW_EXTENSIONS_MAX,
  ActivityPublicationContentSchema,
  toLearnerActivityContent,
} from '../src/activity-library'
import { first, fixture, required, withVariant } from './support/activity-library-fixture'

const training = {
  level: 'iniciante-2d',
  allowBlocks: ['controls_if', 'treino_rodada'],
  allowExtensions: ['jogo-de-treino'],
  assembler: true,
} as const

const accepts = (studio: unknown, change: Record<string, unknown> = {}) =>
  ActivityPublicationContentSchema.safeParse(withVariant(fixture(), { studio, ...change })).success

describe('o Estúdio da variante (Jogo de Treino)', () => {
  test('é opcional e aceita paleta, extensões e montador num projeto do Estúdio', () => {
    expect(first(fixture().variants).studio).toBeUndefined()
    expect(accepts(training)).toBe(true)
    expect(accepts({})).toBe(true)
    expect(accepts({ assembler: false })).toBe(true)
  })

  test('recusa degrau desconhecido, repetição, lista vazia, extensão torta e campo a mais', () => {
    expect(accepts({ level: 'iniciante' })).toBe(false)
    expect(accepts({ level: 'lenda' })).toBe(false)
    expect(accepts({ allowBlocks: ['a', 'a'] })).toBe(false)
    expect(accepts({ allowBlocks: [] })).toBe(false)
    expect(accepts({ allowBlocks: [' '] })).toBe(false)
    expect(accepts({ allowExtensions: ['jogo-de-treino', 'jogo-de-treino'] })).toBe(false)
    expect(accepts({ allowExtensions: ['Com Espaço'] })).toBe(false)
    expect(
      accepts({
        allowExtensions: Array.from(
          { length: ACTIVITY_STUDIO_ALLOW_EXTENSIONS_MAX + 1 },
          (_, i) => `extensao-${i}`,
        ),
      }),
    ).toBe(false)
    expect(accepts({ ...training, grantedBlockIds: [] })).toBe(false)
    expect(accepts({ assembler: 'sim' })).toBe(false)
  })

  test('só vale para um projeto base do Estúdio', () => {
    const content = fixture()
    const variant = first(content.variants)
    const pinta = (ref: typeof variant.baseline) => ({ ...ref, tool: 'pinta' })
    const result = ActivityPublicationContentSchema.safeParse(
      withVariant(content, {
        baseline: pinta(variant.baseline),
        solution: pinta(variant.solution),
        studio: training,
      }),
    )
    expect(result.success).toBe(false)
    expect(result.error?.issues.some((issue) => issue.path.join('.') === 'variants.0.studio')).toBe(
      true,
    )
  })

  test('chega à criança como veio; sem o campo, a projeção não o inventa', () => {
    const content = ActivityPublicationContentSchema.parse(
      withVariant(fixture(), { studio: training }),
    )
    const learner = required(toLearnerActivityContent(content, first(content.variants).id))
    expect(learner.studio).toEqual(training)
    const plain = fixture()
    const without = required(toLearnerActivityContent(plain, first(plain.variants).id))
    expect('studio' in without).toBe(false)
  })
})
