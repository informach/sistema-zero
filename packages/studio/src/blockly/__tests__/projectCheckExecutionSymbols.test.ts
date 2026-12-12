import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError, type SectionExecutionRule } from '@sistemazero/core/learning'
import { generateJS } from '../../generators/js'
import { SZIRV2Schema } from '../../ir/schema'
import { prepareStudioSectionObjectives } from '../projectCheckAuthoring'

function project(variable: string, fn: string, extra?: string) {
  const ir = {
    version: 2,
    html: [],
    css: [],
    extensions: [],
    behavior: {
      molds: [],
      start: [
        { type: 'var', __id: 'memory', name: variable, value: { type: 'bool', value: false } },
        ...(extra
          ? [{ type: 'var', __id: 'extra', name: extra, value: { type: 'bool', value: true } }]
          : []),
        {
          type: 'funcDecl',
          __id: 'function',
          name: fn,
          params: [],
          body: [{ type: 'return', value: { type: 'var', name: variable } }],
        },
      ],
      events: [],
      loops: [],
    },
  }
  const parsed = SZIRV2Schema.parse(ir)
  return { ir: parsed }
}
const initial = () => project('memoria', 'consultar')
type ProjectFixture = ReturnType<typeof project> & {
  files?: Record<string, string>
  bridgeCodeAhead?: boolean
}
function prepare(
  rule: SectionExecutionRule,
  actual: ProjectFixture = project('lembrança', 'responder'),
  model: ProjectFixture = initial(),
) {
  return prepareStudioSectionObjectives([{ id: 'objective', rule }], actual, model)
}
function firstRule(prepared: ReturnType<typeof prepare>) {
  const rule = prepared.executionChecks[0]?.rule
  if (!rule) throw new Error('Missing prepared execution rule')
  return rule
}
function evaluateGenerated(actual: ReturnType<typeof project>, expression: string) {
  return new Function(`${generateJS({ behavior: actual.ir.behavior })}\nreturn ${expression}`)()
}

test('private function targets follow the model binding and execute the renamed function', () => {
  const actual = project('lembrança', 'responder')
  const rule = firstRule(
    prepare(
      { type: 'functionReturns', name: 'consultar', cases: [{ args: [], expected: false }] },
      actual,
    ),
  )
  expect(rule.type).toBe('functionReturns')
  if (rule.type !== 'functionReturns') return
  expect(rule.name).toBe('responder')
  expect(evaluateGenerated(actual, `${rule.name}()`)).toBe(false)
})

test('behavior paths use the compiler allocation when distinct labels normalize alike', () => {
  const actual = project('a b', 'responder', 'a_b')
  const rule = firstRule(
    prepare(
      {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'value', path: 'memoria' }, compare: 'equals', value: false },
      },
      actual,
    ),
  )
  if (rule.type !== 'behavior' || rule.expect.target.kind !== 'value') throw new Error('Wrong rule')
  expect(evaluateGenerated(actual, rule.expect.target.path)).toBe(false)
  expect(evaluateGenerated(actual, 'responder()')).toBe(false)
})

test('navigation, click targets and checkpoints bind roots without rewriting properties or literals', () => {
  const authored: SectionExecutionRule = {
    type: 'behavior',
    steps: [
      {
        action: 'approachObject3d',
        actorPath: 'memoria.position',
        targetPath: 'memoria.target',
        avoidPaths: ['memoria.obstacle'],
        timeoutMs: 7000,
      },
      {
        action: 'clickTarget',
        target: { kind: 'sprite', path: 'memoria', groupPath: 'memoria.group' },
      },
      { action: 'clickTarget', target: { kind: 'outsideGroup', path: 'memoria.group' } },
    ],
    checkpoints: [
      {
        afterStep: 0,
        expect: {
          target: { kind: 'value', path: 'memoria.memoria' },
          compare: 'equals',
          value: 'memoria',
        },
      },
    ],
    expect: { target: { kind: 'spritePosition', path: 'memoria', axis: 'x' }, compare: 'changed' },
  }
  const before = JSON.stringify(authored)
  expect(firstRule(prepare(authored))).toEqual({
    ...authored,
    steps: [
      {
        action: 'approachObject3d',
        actorPath: 'lembrança.position',
        targetPath: 'lembrança.target',
        avoidPaths: ['lembrança.obstacle'],
        timeoutMs: 7000,
      },
      {
        action: 'clickTarget',
        target: { kind: 'sprite', path: 'lembrança', groupPath: 'lembrança.group' },
      },
      { action: 'clickTarget', target: { kind: 'outsideGroup', path: 'lembrança.group' } },
    ],
    checkpoints: [
      {
        afterStep: 0,
        expect: {
          target: { kind: 'value', path: 'lembrança.memoria' },
          compare: 'equals',
          value: 'memoria',
        },
      },
    ],
    expect: {
      target: { kind: 'spritePosition', path: 'lembrança', axis: 'x' },
      compare: 'changed',
    },
  })
  expect(JSON.stringify(authored)).toBe(before)
})

test('module exports, DOM selectors, scripts and expected text retain their explicit contracts', () => {
  const rules: SectionExecutionRule[] = [
    {
      type: 'functionReturns',
      module: 'src/memoria.ts',
      name: 'consultar',
      cases: [{ args: ['memoria'], expected: 'memoria' }],
    },
    {
      type: 'behavior',
      steps: [],
      expect: {
        target: { kind: 'moduleValue', module: 'src/memoria.ts', path: 'memoria' },
        compare: 'equals',
        value: 'memoria',
      },
    },
    {
      type: 'behavior',
      steps: [],
      expect: {
        target: { kind: 'text', selector: '#memoria' },
        compare: 'contains',
        value: 'memoria',
      },
    },
    { type: 'script', steps: [], code: 'return jogo.memoria === "memoria";' },
  ]
  for (const rule of rules) expect(firstRule(prepare(rule))).toEqual(rule)
})

test('runtime paths can identify a model label through its emitted compiler name', () => {
  const model = project('uma memoria', 'consultar')
  const actual = project('outro nome', 'responder')
  const rule = firstRule(
    prepare(
      {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'value', path: 'uma_memoria' }, compare: 'equals', value: false },
      },
      actual,
      model,
    ),
  )
  if (rule.type !== 'behavior' || rule.expect.target.kind !== 'value') throw new Error('Wrong rule')
  expect(rule.expect.target.path).toBe('outro_nome')
  expect(evaluateGenerated(actual, rule.expect.target.path)).toBe(false)
})

test('an explicit newer Bridge revision never supplies stale model bindings', () => {
  const actual = { ...project('lembrança', 'responder'), bridgeCodeAhead: true }
  expect(() =>
    prepare(
      { type: 'functionReturns', name: 'consultar', cases: [{ args: [], expected: false }] },
      actual,
    ),
  ).toThrow(ProjectSymbolResolutionError)
})

test('a captured source file must expose the resolved runtime binding', () => {
  const base = project('lembrança', 'responder')
  const actual = { ...base, files: { 'script.js': generateJS({ behavior: base.ir.behavior }) } }
  const rule = {
    type: 'functionReturns',
    name: 'consultar',
    cases: [{ args: [], expected: false }],
  } as const
  const check = { ...rule, cases: [{ args: [], expected: false }] }
  expect(firstRule(prepare(check, actual)).type).toBe('functionReturns')
  expect(() =>
    prepare(check, { ...actual, files: { 'script.js': 'function antigo() { return false }' } }),
  ).toThrow(ProjectSymbolResolutionError)
})
