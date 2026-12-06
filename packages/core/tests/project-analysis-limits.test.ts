import { expect, test } from 'bun:test'
import {
  type CollectionMemoryRule,
  evaluateProjectStructure,
  ProjectStructureAnalysisLimitError,
} from '../src/learning'

const collection: CollectionMemoryRule = {
  type: 'collectionMemory',
  dimension: '2d',
  actor: 'guia',
  item: 'chave',
  destination: 'porta',
}
const bool = (value: boolean) => ({ type: 'bool', value })
const overlap = (other: string, body: unknown[]) => ({
  type: 'g2d:onOverlap',
  aVar: 'guia',
  bVar: other,
  body,
})
const collected = { type: 'assign', name: 'lembrou', value: bool(true) }
const reaction = { type: 'g2d:setImage', spriteVar: 'porta', image: 'aberta' }
const condition = (body: unknown[]) => ({
  type: 'if',
  cond: bool(true),
  // biome-ignore lint/suspicious/noThenProperty: SZIR conditional body, not a promise.
  then: body,
  else: [],
})
const project = (body: unknown[] = [collected]) => ({
  ir: {
    behavior: {
      molds: [],
      start: [
        { type: 'var', name: 'lembrou', value: bool(false) },
        ...['guia', 'chave', 'porta'].map((varName) => ({
          type: 'g2d:createImageSprite',
          varName,
          image: 'inicial',
          x: 0,
          y: 0,
          w: 32,
          h: 32,
        })),
      ],
      events: [
        overlap('chave', body),
        overlap('porta', [
          {
            type: 'if',
            cond: { type: 'var', name: 'lembrou' },
            // biome-ignore lint/suspicious/noThenProperty: SZIR conditional body, not a promise.
            then: [reaction],
            else: [],
          },
        ]),
      ],
      loops: [],
    },
  },
})

test('bounded collection and causality retain positive and negative controls', () => {
  expect(evaluateProjectStructure(collection, project())).toBe(true)
  expect(evaluateProjectStructure(collection, project([]))).toBe(false)
  const rule = { type: 'gameCausality', actor: 'guia', step: 'encounter' } as const
  expect(evaluateProjectStructure(rule, project())).toBe(true)
  const empty = project([])
  empty.ir.behavior.events = []
  expect(evaluateProjectStructure(rule, empty)).toBe(false)
})

test('collection analysis never grades an oversized start list as incorrect', () => {
  const oversized = project()
  oversized.ir.behavior.start.push(
    ...Array.from({ length: 10_001 }, () => ({
      type: 'var',
      name: 'outra',
      value: bool(false),
    })),
  )
  expect(() => evaluateProjectStructure(collection, oversized)).toThrow(
    ProjectStructureAnalysisLimitError,
  )
})

test('collection and causality reject incomplete constant analysis rather than return a verdict', () => {
  const large = project(Array.from({ length: 200_010 }, () => ({ type: 'comment', text: 'nota' })))
  for (const rule of [
    collection,
    { type: 'gameCausality', actor: 'guia', step: 'encounter' } as const,
  ])
    expect(() => evaluateProjectStructure(rule, large)).toThrow(ProjectStructureAnalysisLimitError)
})

test('collection depth exhaustion is a technical inconclusion', () => {
  let body: unknown[] = [collected]
  for (let depth = 0; depth < 6; depth++) body = [condition(body)]
  expect(() => evaluateProjectStructure(collection, project(body))).toThrow(
    ProjectStructureAnalysisLimitError,
  )
})

test('causality depth exhaustion cannot silently omit a live encounter effect', () => {
  let body: unknown[] = [collected]
  for (let depth = 0; depth < 34; depth++) body = [condition(body)]
  expect(() =>
    evaluateProjectStructure(
      { type: 'gameCausality', actor: 'guia', step: 'encounter' },
      project(body),
    ),
  ).toThrow(ProjectStructureAnalysisLimitError)
})
