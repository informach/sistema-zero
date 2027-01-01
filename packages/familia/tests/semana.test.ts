import { expect, test } from 'bun:test'
import { applyToolCommand, type ToolState, toolCommandSchema } from '../../core/src/course-tools'
import { type LearningAnswers, platformCompleted } from '../../core/src/learning'
import {
  days,
  week,
} from '../src/components/familia/lesson-activities/tres-jeitos-de-ajudar/content'

test('cada situação tem três jeitos, três reações e um resumo por frase', () => {
  expect(week.length).toBe(4)
  for (const item of week) {
    expect(item.hints.filter(Boolean)).toHaveLength(2)
    expect(item.hints[item.method]).toBe('')
    expect(item.choices).toHaveLength(3)
    expect(item.choices.filter((x) => x.independent)).toHaveLength(1)
    for (const choice of item.choices) {
      for (const text of [choice.phrase, choice.reaction, choice.line, ...item.concepts])
        expect(text.trim()).toBeTruthy()
      expect(choice.parts.length).toBeGreaterThanOrEqual(2)
      for (const part of choice.parts) {
        expect(part.weight).toBeGreaterThan(0)
        expect(part.text).toBeTruthy()
      }
    }
  }
  for (const day of days) expect(Object.values(day).every(Boolean)).toBe(true)
})
test('semana exige as quatro decisões, aceita qualquer frase e dispensa o tipo de dia', () => {
  const answers: LearningAnswers = { completed: true }
  const finished = () => platformCompleted('tres-jeitos-de-ajudar', answers)
  for (let i = 0; i < 4; i++) {
    expect(finished()).toBe(false)
    answers['method' + i] = 2
    answers['phrase' + i] = 0
  }
  expect(finished()).toBe(true)
  for (const invalid of [null, 1.2, -1, 3, '0']) {
    answers.phrase0 = invalid
    expect(finished()).toBe(false)
  }
  expect(platformCompleted('inexistente', answers)).toBe(false)
})
test('os três ritmos ficam só na ficha escolhida e o servidor recusa outro filho', () => {
  const id = '66666666-aaaa-4666-8666-666666666666'
  const state: ToolState = {
    children: [id, 'outro', 'terceiro'].map((id) => ({ id, answers: {}, source: {}, games: [] })),
  }
  const invalid = (): never => {
    throw Error('inexistente')
  }
  for (const participar of ['tempo', 'corrido', 'parar']) {
    const cmd = toolCommandSchema.parse({
      action: 'activity',
      lessonId: id,
      blockId: id,
      child: id,
      data: { participar },
    })
    applyToolCommand(state, cmd, 'agora', invalid)
    expect(state.children.map((x) => x.answers.participar)).toEqual([
      participar,
      undefined,
      undefined,
    ])
    if (cmd.action === 'activity')
      expect(() => applyToolCommand(state, { ...cmd, child: 'fora' }, 'agora', invalid)).toThrow()
  }
})
