import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_REFLECTION_STATEMENT_MAX,
  ACTIVITY_REFLECTION_STATEMENTS_MAX,
  ActivityPublicationContentSchema,
  toLearnerActivityContent,
} from '../src/activity-library'
import { first, fixture, withVariant } from './support/activity-library-fixture'

/** A atividade do fixture com uma etapa de Contar no fim (construir e jogar continuam). */
function reflection(statements?: readonly string[]) {
  const content = fixture()
  const variant = first(content.variants)
  const play = variant.steps[1]
  if (!play) throw new Error('fixture sem a etapa de jogar')
  return withVariant(content, {
    steps: [
      ...variant.steps,
      {
        ...play,
        id: randomUUID(),
        workspace: statements ? { kind: 'reflection', statements } : { kind: 'reflection' },
      },
    ],
  })
}

test('o Contar aceita frases de autoria opcionais, poucas, curtas e sem repetir', () => {
  expect(ActivityPublicationContentSchema.safeParse(reflection()).success).toBe(true)
  expect(
    ActivityPublicationContentSchema.safeParse(reflection(['Descobri que a regra decide o ponto.']))
      .success,
  ).toBe(true)
  for (const statements of [
    [],
    ['Igual', 'Igual'],
    ['   '],
    ['x'.repeat(ACTIVITY_REFLECTION_STATEMENT_MAX + 1)],
    Array.from({ length: ACTIVITY_REFLECTION_STATEMENTS_MAX + 1 }, (_, index) => `Frase ${index}`),
  ])
    expect(ActivityPublicationContentSchema.safeParse(reflection(statements)).success).toBe(false)
})

test('a projeção da criança leva as frases do Contar', () => {
  const content = reflection(['Mudei a regra e o jogo mudou.', 'Tive uma ideia nova.'])
  const variant = first(content.variants)
  const projected = toLearnerActivityContent(content, variant.id)
  expect(projected?.steps[2]?.workspace).toEqual({
    kind: 'reflection',
    statements: ['Mudei a regra e o jogo mudou.', 'Tive uma ideia nova.'],
  })
})
