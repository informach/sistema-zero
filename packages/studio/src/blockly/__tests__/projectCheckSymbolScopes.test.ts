import { expect, test } from 'bun:test'
import type { SectionStructureRule } from '@sistemazero/core/learning'
import { SZIRV2Schema } from '../../ir/schema'
import { evaluateStudioProjectStructure } from '../projectCheckAuthoring'

const log = (name: string) => ({ type: 'sz_js_console_log_var', fields: { NAME: name } })
const variable = (name: string) => ({
  type: 'sz_js_var_create',
  fields: { NAME: name },
  inputs: { VALUE: { shadow: { type: 'sz_val_bool', fields: { VALUE: 'FALSE' } } } },
})
const frame = (area: string, block: unknown) => ({
  type: `sz_frame_${area}`,
  inputs: { CHILDREN: { block } },
})
function fixture(game: string, parameter: string, global?: string, after = false) {
  const call = {
    type: 'sz_js_function',
    fields: { NAME: 'mostrar' },
    extraState: { params: [{ name: parameter, id: 'parameter' }] },
    inputs: { BODY: { block: log(game) } },
    ...(after ? { next: { block: log(game) } } : {}),
  }
  const project = {
    ir: {
      version: 2,
      html: [],
      css: [],
      extensions: [],
      behavior: {
        molds: global
          ? [{ type: 'var', __id: 'global', name: global, value: { type: 'num', value: 0 } }]
          : [],
        start: [
          { type: 'var', __id: 'game', name: game, value: { type: 'bool', value: false } },
          {
            type: 'funcDecl',
            __id: 'function',
            name: 'mostrar',
            params: [parameter],
            body: [{ type: 'consoleLog', value: { type: 'var', name: game } }],
          },
          ...(after ? [{ type: 'consoleLog', value: { type: 'var', name: game } }] : []),
        ],
        events: [],
        loops: [],
      },
    },
    blocksState: {
      blocks: {
        blocks: [
          ...(global
            ? [frame('molds', { ...variable(global), next: { block: log(global) } })]
            : []),
          frame('start', { ...variable(game), next: { block: call } }),
        ],
      },
    },
  }
  const parsed = SZIRV2Schema.safeParse(project.ir)
  expect(parsed.success, parsed.success ? '' : parsed.error.message).toBe(true)
  return project
}
const rule: SectionStructureRule = {
  type: 'usesBlock',
  blockType: 'sz_js_console_log_var',
  fields: { NAME: 'memoria' },
}

test('a local parameter cannot impersonate the model binding with the same spelling', () => {
  const initial = fixture('memoria', 'outro')
  expect(evaluateStudioProjectStructure(rule, fixture('lembrança', 'lembrança'), initial)).toBe(
    false,
  )
})

test('a model binding remains visible inside a function with unrelated parameters', () => {
  expect(
    evaluateStudioProjectStructure(
      rule,
      fixture('lembrança', 'outro'),
      fixture('memoria', 'outro'),
    ),
  ).toBe(true)
})

test('local bindings do not leak into a following sibling in the game scope', () => {
  expect(
    evaluateStudioProjectStructure(
      { ...rule, count: 1 },
      fixture('lembrança', 'lembrança', undefined, true),
      fixture('memoria', 'outro'),
    ),
  ).toBe(true)
})

test('molds and game bindings are resolved in their own areas, including an unscoped pattern count', () => {
  const initial = fixture('memoria', 'outro', 'memoria')
  const actual = fixture('dentro', 'outro', 'fora')
  expect(evaluateStudioProjectStructure({ ...rule, area: 'molds' }, actual, initial)).toBe(true)
  expect(evaluateStudioProjectStructure({ ...rule, count: 2 }, actual, initial)).toBe(true)
})
