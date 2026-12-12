import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError, type SectionExecutionRule } from '@sistemazero/core/learning'
import { generateJS } from '../../generators/js'
import { type JSStatement, SZIRV2Schema } from '../../ir/schema'
import {
  evaluateStudioProjectStructure,
  prepareStudioSectionObjectives,
} from '../projectCheckAuthoring'

const variable = (name: string, id: string): JSStatement => ({
  type: 'var',
  __id: id,
  name,
  value: { type: 'bool', value: false },
})
function project(statements: JSStatement[]) {
  const ir = SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    extensions: [],
    behavior: { molds: [], start: statements, events: [], loops: [] },
  })
  const variables = statements.filter((node) => node.type === 'var')
  return {
    ir,
    files: { 'script.js': generateJS({ behavior: ir.behavior }) },
    blocksState: {
      blocks: {
        blocks: variables.map((node) => ({
          type: 'sz_frame_start',
          inputs: {
            CHILDREN: { block: { type: 'sz_js_var_create', fields: { NAME: node.name } } },
          },
        })),
      },
    },
  }
}
const initial = () => project([])
const check = (path: string): SectionExecutionRule => ({
  type: 'behavior',
  steps: [],
  expect: { target: { kind: 'value', path }, compare: 'equals', value: false },
})
function bound(
  rule: SectionExecutionRule,
  current: unknown,
  baseline: unknown,
  references: readonly unknown[],
) {
  const prepared = prepareStudioSectionObjectives(
    [{ id: 'one', rule }],
    current,
    baseline,
    references,
  )
  const resolved = prepared.executionChecks[0]?.rule
  if (!resolved) throw new Error('Missing resolved criterion')
  return { prepared, resolved }
}

test('a private section witness can identify a learner-created memory with a new name and ID', () => {
  const witness = project([variable('temChave', 'author-memory')])
  const current = project([variable('possoAbrir', 'learner-memory')])
  const before = JSON.stringify({ witness, current })
  const { resolved } = bound(check('temChave'), current, initial(), [witness])
  expect(resolved).toEqual(check('possoAbrir'))
  expect(
    evaluateStudioProjectStructure(
      { type: 'usesBlock', blockType: 'sz_js_var_create', fields: { NAME: 'temChave' } },
      current,
      initial(),
      [witness],
    ),
  ).toBe(true)
  expect(JSON.stringify({ witness, current })).toBe(before)
})

test('entry and solution aliases of the same author role do not create duplicate declarations', () => {
  const baseline = project([variable('memoria', 'shared')])
  const witness = project([variable('lembranca', 'shared')])
  const current = project([variable('guardei', 'shared')])
  for (const name of ['memoria', 'lembranca'])
    expect(bound(check(name), current, baseline, [witness]).resolved).toEqual(check('guardei'))
})

test('a new private function role may use a different correct implementation', () => {
  const fn = (name: string, id: string, value: JSStatement[]): JSStatement => ({
    type: 'funcDecl',
    __id: id,
    name,
    params: [],
    body: value,
  })
  const witness = project([
    fn('consultar', 'author-fn', [{ type: 'return', value: { type: 'bool', value: false } }]),
  ])
  const current = project([
    fn('responder', 'learner-fn', [
      { type: 'return', value: { type: 'logicalNot', value: { type: 'bool', value: true } } },
    ]),
  ])
  const { resolved, prepared } = bound(
    { type: 'functionReturns', name: 'consultar', cases: [{ args: [], expected: false }] },
    current,
    initial(),
    [witness],
  )
  if (resolved.type !== 'functionReturns') throw new Error('Wrong criterion')
  expect(resolved.name).toBe('responder')
  expect(new Function(`${current.files['script.js']}\nreturn ${resolved.name}()`)()).toBe(false)
  expect(prepared.finish(new Map([['one', false]])).passed).toBe(false)
})

test('two indistinguishable learner memories remain inconclusive instead of requiring author spelling', () => {
  const witness = project([variable('temChave', 'author-memory')])
  const current = project([variable('primeira', 'first'), variable('segunda', 'second')])
  expect(() => bound(check('temChave'), current, initial(), [witness])).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('a witness cannot change the lesson environment or use an older Bridge representation', () => {
  const baseline = initial()
  const current = project([variable('possoAbrir', 'learner-memory')])
  const witness = project([variable('temChave', 'author-memory')])
  for (const invalid of [
    { ...witness, kind: 'pro', proMeta: { templateId: 'vanilla-js' } },
    { ...witness, bridgeCodeAhead: true },
  ])
    expect(() => bound(check('temChave'), current, baseline, [invalid])).toThrow(
      ProjectSymbolResolutionError,
    )
})
