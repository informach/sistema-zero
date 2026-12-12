import { describe, expect, test } from 'bun:test'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  type ActivityInteractionFigure,
  ActivityInteractionFigureSchema,
} from '../src/activity-interactions/figures'
import { questionNumeric } from './support/activity-question-fixtures'

const figure = {
  kind: 'illustration',
  title: 'Duas coleções',
  description: 'Três círculos de um lado e dois do outro.',
  width: 600,
  height: 300,
  elements: [{ shape: 'circle', center: [50, 70], radius: 20, color: 'teal', outline: false }],
} satisfies ActivityInteractionFigure
describe('ilustração matemática pública', () => {
  test('o player recebe o desenho sem a solução privada da pergunta', () => {
    const definition = ActivityInteractionDefinitionSchema.parse({ ...questionNumeric, figure })
    const learner = toLearnerActivityInteraction(definition)
    expect(learner.figure).toEqual(figure)
    expect(Object.hasOwn(learner, 'solution')).toBe(false)
    expect(Object.hasOwn(learner, 'review')).toBe(false)
    expect(Object.hasOwn(learner, 'answer')).toBe(false)
    const withBoard = ActivityInteractionDefinitionSchema.parse({
      ...questionNumeric,
      figure,
      representationTools: 'math-board',
    })
    expect(toLearnerActivityInteraction(withBoard).representationTools).toBe('math-board')
    expect(
      ActivityInteractionDefinitionSchema.safeParse({
        ...questionNumeric,
        representationTools: 'arbitrary-script',
      }).success,
    ).toBe(false)
  })
  test('preserva primitivas e descrição sem aceitar SVG executável ou campos privados', () => {
    expect(ActivityInteractionFigureSchema.safeParse(figure).success).toBe(true)
    expect(ActivityInteractionFigureSchema.safeParse({ ...figure, solution: '3' }).success).toBe(
      false,
    )
    expect(
      ActivityInteractionFigureSchema.safeParse({
        ...figure,
        elements: [{ ...figure.elements[0], onClick: 'alert(1)' }],
      }).success,
    ).toBe(false)
    expect(
      ActivityInteractionFigureSchema.safeParse({
        ...figure,
        elements: [{ shape: 'image', href: 'https://example.com/a.svg' }],
      }).success,
    ).toBe(false)
  })
  test('recusa formas fora da folha, dimensões inválidas e listas sem limite', () => {
    expect(
      ActivityInteractionFigureSchema.safeParse({
        ...figure,
        elements: [{ ...figure.elements[0], center: [5, 5] }],
      }).success,
    ).toBe(false)
    expect(
      ActivityInteractionFigureSchema.safeParse({
        ...figure,
        elements: [
          {
            shape: 'rect',
            origin: [590, 50],
            width: 20,
            height: 10,
            color: 'teal',
            outline: false,
          },
        ],
      }).success,
    ).toBe(false)
    expect(
      ActivityInteractionFigureSchema.safeParse({
        ...figure,
        elements: Array.from({ length: 257 }, () => figure.elements[0]),
      }).success,
    ).toBe(false)
    expect(
      ActivityInteractionFigureSchema.safeParse({ ...figure, width: Number.POSITIVE_INFINITY })
        .success,
    ).toBe(false)
  })
})
