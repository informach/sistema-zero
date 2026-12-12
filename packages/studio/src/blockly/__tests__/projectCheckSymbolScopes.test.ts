import { expect, test } from 'bun:test'
import type { SectionStructureRule } from '@sistemazero/core/learning'
import { generateJS } from '../../generators/js'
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
function fixture(game: string, parameter: string, global?: string, after = false, moved = false) {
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
        molds:
          global && !moved
            ? [{ type: 'var', __id: 'global', name: global, value: { type: 'bool', value: false } }]
            : [],
        start: [
          ...(global && moved
            ? [{ type: 'var', __id: 'global', name: global, value: { type: 'bool', value: false } }]
            : []),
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
          ...(global && !moved ? [frame('molds', variable(global))] : []),
          frame(
            'start',
            global && moved
              ? {
                  ...variable(global),
                  next: { block: { ...variable(game), next: { block: call } } },
                }
              : { ...variable(game), next: { block: call } },
          ),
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

test('distinct model bindings are preserved across editing areas and pattern alternatives', () => {
  const initial = fixture('memoria', 'outro', 'modelo')
  const actual = fixture('dentro', 'outro', 'fora')
  expect(
    evaluateStudioProjectStructure(
      {
        type: 'usesBlock',
        blockType: 'sz_js_var_create',
        fields: { NAME: 'modelo' },
        area: 'molds',
      },
      actual,
      initial,
    ),
  ).toBe(true)
  expect(
    evaluateStudioProjectStructure(
      {
        type: 'usesBlock',
        blockType: 'sz_js_var_create',
        fieldOptions: { NAME: ['modelo', 'memoria'] },
        count: 2,
      },
      actual,
      initial,
    ),
  ).toBe(true)
})

test('moving a declaration between molds and start retains its actual project scope', () => {
  const initial = fixture('memoria', 'outro', 'modelo')
  const actual = fixture('dentro', 'outro', 'fora', false, true)
  expect(
    evaluateStudioProjectStructure(
      { type: 'usesBlock', blockType: 'sz_js_var_create', fields: { NAME: 'modelo' } },
      actual,
      initial,
    ),
  ).toBe(true)
})

function runGenerated(project: { ir: unknown }) {
  const parsed = SZIRV2Schema.parse(project.ir)
  const code = generateJS({ behavior: parsed.behavior })
  const printed: unknown[] = []
  new Function('console', `${code}\nmostrar(7)`)({ log: (value: unknown) => printed.push(value) })
  expect(printed).toEqual([false])
}

test('distinct DSL names remain distinct when the generator allocates a collision suffix', () => {
  const actual = fixture('lembranca viva', 'lembranca_viva')
  runGenerated(actual)
  expect(evaluateStudioProjectStructure(rule, actual, fixture('memoria', 'outro'))).toBe(true)
})

test('class name allocation does not merge distinct DSL labels', () => {
  const base = fixture('lembranca viva', 'outro')
  const actual = {
    ...base,
    ir: {
      ...base.ir,
      behavior: {
        ...base.ir.behavior,
        molds: [
          {
            type: 'classDecl',
            __id: 'class',
            name: 'lembranca_viva',
            ctorParams: [],
            ctorBody: [],
            methods: [],
          },
        ],
      },
    },
    blocksState: {
      blocks: {
        blocks: [
          frame('molds', { type: 'sz_js_class', fields: { NAME: 'lembranca_viva' } }),
          ...base.blocksState.blocks.blocks,
        ],
      },
    },
  }
  runGenerated(actual)
  expect(evaluateStudioProjectStructure(rule, actual, fixture('memoria', 'outro'))).toBe(true)
})
