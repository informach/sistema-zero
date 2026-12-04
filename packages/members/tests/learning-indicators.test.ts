import { describe, expect, test } from 'bun:test'
import { indicatorActivation } from '@sistemazero/core/learning-indicators'
import { biggestDrops } from '../src/infrastructure/persistence/drizzle/learning-indicators.repository'

/** A maior queda por curso (Indicadores, Lote 13): o piso de 10 e o "pelo menos". */
const COURSE = '11111111-1111-4111-8111-111111111111'
const lesson = (index: number, completed: number) => ({
  courseId: COURSE,
  courseTitle: 'Vilão em aliado',
  lessonId: `22222222-2222-4222-8222-22222222222${index}`,
  lessonTitle: `Aula ${index}`,
  completed,
})

test('a taxa não recompõe grupos pequenos por subtração e conserva extremos factuais', () => {
  expect(indicatorActivation(10, 1)).toEqual({ newParents: 10, activated: null, rate: null })
  expect(indicatorActivation(11, 10)).toEqual({ newParents: 11, activated: null, rate: null })
  expect(indicatorActivation(10, 10)).toEqual({ newParents: 10, activated: 10, rate: 1 })
  expect(indicatorActivation(10, 0)).toEqual({ newParents: 10, activated: 0, rate: 0 })
  expect(indicatorActivation(20, 10)).toEqual({ newParents: 20, activated: 10, rate: 0.5 })
  expect(indicatorActivation(9, 9)).toEqual({ newParents: null, activated: null, rate: null })
})

describe('a maior queda por curso', () => {
  test('aula com menos de 10 conclusões entra pelo teto e a queda vem como mínimo', () => {
    const drops = biggestDrops(
      [lesson(1, 200), lesson(2, 150), lesson(3, 6), lesson(4, 2)],
      new Map([[COURSE, 200]]),
    )
    // De 75% para no máximo 9/200 (4,5%): pelo menos 70 pontos; a aula 4 não compara mais.
    expect(drops).toEqual(
      [{ ...lesson(3, 6), drop: 0.7, atLeast: true }].map(
        ({ completed: _completed, ...rest }) => rest,
      ),
    )
  })

  test('com todas as aulas acima do piso, a queda é exata; curso pequeno não aparece', () => {
    expect(
      biggestDrops([lesson(1, 40), lesson(2, 30), lesson(3, 28)], new Map([[COURSE, 40]])),
    ).toEqual([
      {
        courseId: COURSE,
        courseTitle: 'Vilão em aliado',
        lessonId: lesson(2, 0).lessonId,
        lessonTitle: 'Aula 2',
        drop: 0.25,
        atLeast: false,
      },
    ])
    expect(biggestDrops([lesson(1, 9), lesson(2, 2)], new Map([[COURSE, 9]]))).toEqual([])
  })
})
