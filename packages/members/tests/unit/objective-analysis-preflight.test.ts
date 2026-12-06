import { expect, test } from 'bun:test'
import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import { buildApp } from '../helpers'

test('an incomplete structural proof stops before requesting remote execution', async () => {
  let requested = 0
  const { sectionProgression } = buildApp({
    projectExecutor: {
      async check(input) {
        requested++
        return {
          results: input.objectives.map((objective) => ({ id: objective.id, passed: true })),
        }
      },
    },
  })
  const project = {
    ir: {
      behavior: {
        start: Array.from({ length: 10_001 }, () => ({
          type: 'var',
          name: 'memoria',
          value: { type: 'bool', value: false },
        })),
        events: [],
        molds: [],
        loops: [],
      },
    },
  }
  await expect(
    sectionProgression.evaluateObjectives({
      requester: 'synthetic-author',
      screenshots: false,
      project,
      checks: [
        {
          id: 'run',
          rule: { type: 'functionReturns', name: 'dobrar', cases: [{ args: [2], expected: 4 }] },
        },
        {
          id: 'memory',
          rule: {
            type: 'collectionMemory',
            dimension: '2d',
            actor: 'guia',
            item: 'chave',
            destination: 'porta',
          },
        },
      ],
    }),
  ).rejects.toBeInstanceOf(ProjectStructureAnalysisLimitError)
  expect(requested).toBe(0)
})

test('an ordinary unmet criterion still returns all structural and runtime verdicts', async () => {
  let requested = 0
  const { sectionProgression } = buildApp({
    projectExecutor: {
      async check(input) {
        requested++
        return {
          results: input.objectives.map((objective) => ({ id: objective.id, passed: true })),
        }
      },
    },
  })
  const result = await sectionProgression.evaluateObjectives({
    requester: 'synthetic-author',
    screenshots: false,
    project: { ir: { behavior: { start: [], events: [], molds: [], loops: [] } } },
    checks: [
      { id: 'loop', rule: { type: 'usesLoop' } },
      {
        id: 'run',
        rule: { type: 'functionReturns', name: 'dobrar', cases: [{ args: [2], expected: 4 }] },
      },
    ],
  })
  expect(requested).toBe(1)
  expect(result).toEqual({
    results: [
      { id: 'loop', passed: false },
      { id: 'run', passed: true },
    ],
    passed: false,
  })
})
