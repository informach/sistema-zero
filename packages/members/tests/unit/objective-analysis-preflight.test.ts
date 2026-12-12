import { expect, test } from 'bun:test'
import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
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

function model(name: string, include = true) {
  return {
    ir: {
      version: 2,
      html: [],
      css: [],
      extensions: [],
      behavior: {
        molds: [],
        events: [],
        loops: [],
        start: include
          ? [
              {
                type: 'funcDecl',
                __id: 'fn',
                name,
                params: [],
                body: [{ type: 'return', value: { type: 'num', value: 4 } }],
              },
            ]
          : [],
      },
    },
  }
}

test('the shared service sends the prepared private function binding to the executor', async () => {
  const names: string[] = []
  const { sectionProgression } = buildApp({
    projectExecutor: {
      async check(input) {
        for (const objective of input.objectives) {
          if (objective.rule.type === 'functionReturns') names.push(objective.rule.name)
        }
        return {
          results: input.objectives.map((objective) => ({ id: objective.id, passed: true })),
        }
      },
    },
  })
  const result = await sectionProgression.evaluateObjectives({
    requester: 'synthetic-author',
    screenshots: false,
    project: model('responder'),
    initialProject: model('consultar'),
    checks: [
      {
        id: 'function',
        rule: { type: 'functionReturns', name: 'consultar', cases: [{ args: [], expected: 4 }] },
      },
    ],
  })
  expect(names).toEqual(['responder'])
  expect(result.passed).toBe(true)
})

test('a proven absent runtime role is unmet without requesting execution', async () => {
  let requested = 0
  const { sectionProgression } = buildApp({
    projectExecutor: {
      async check() {
        requested++
        return { results: [] }
      },
    },
  })
  const result = await sectionProgression.evaluateObjectives({
    requester: 'synthetic-author',
    screenshots: false,
    project: model('responder', false),
    initialProject: model('consultar'),
    checks: [
      {
        id: 'function',
        rule: { type: 'functionReturns', name: 'consultar', cases: [{ args: [], expected: 4 }] },
      },
    ],
  })
  expect(result).toEqual({ results: [{ id: 'function', passed: false }], passed: false })
  expect(requested).toBe(0)
})

test('two indistinguishable runtime roles remain inconclusive before requesting execution', async () => {
  let requested = 0
  const { sectionProgression } = buildApp({
    projectExecutor: {
      async check() {
        requested++
        return { results: [] }
      },
    },
  })
  const project = model('primeira')
  project.ir.behavior.start = ['primeira', 'segunda'].flatMap((name, index) =>
    model(name).ir.behavior.start.map((node) => ({ ...node, __id: `recreated-${index}` })),
  )
  await expect(
    sectionProgression.evaluateObjectives({
      requester: 'synthetic-author',
      screenshots: false,
      project,
      initialProject: model('consultar'),
      checks: [
        {
          id: 'function',
          rule: { type: 'functionReturns', name: 'consultar', cases: [{ args: [], expected: 4 }] },
        },
      ],
    }),
  ).rejects.toBeInstanceOf(ProjectSymbolResolutionError)
  expect(requested).toBe(0)
})
