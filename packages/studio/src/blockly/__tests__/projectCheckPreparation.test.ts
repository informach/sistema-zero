import { expect, test } from 'bun:test'
import {
  evaluateStudioSectionObjectives,
  prepareStudioSectionObjectives,
} from '../projectCheckAuthoring'

const variable = {
  type: 'usesBlock',
  blockType: 'sz_js_var_create',
  fields: { NAME: 'pontos' },
} as const
const callable = {
  type: 'functionReturns',
  name: 'dobrar',
  cases: [{ args: [2], expected: 4 }],
} as const
const checks = () => [
  { id: 'variable', rule: variable },
  { id: 'function', rule: { ...callable, cases: [{ args: [2], expected: 4 }] } },
]
const project = () => {
  const declaration = { type: 'sz_js_var_create', fields: { NAME: 'pontos' } }
  return {
    declaration,
    document: {
      blocksState: {
        blocks: {
          blocks: [
            {
              type: 'sz_frame_start',
              inputs: { CHILDREN: { block: declaration } },
            },
          ],
        },
      },
    },
  }
}

test('prepared results describe the captured source and cannot be overridden by runtime IDs', () => {
  const source = project()
  const criteria = checks()
  const prepared = prepareStudioSectionObjectives(criteria, source.document)
  source.declaration.fields.NAME = 'novaRevisao'
  const executed = new Map([
    ['variable', false],
    ['function', true],
  ])
  expect(prepared.finish(executed)).toEqual({
    results: [
      { checkId: 'variable', passed: true, optional: false },
      { checkId: 'function', passed: true, optional: false },
    ],
    passed: true,
  })
  expect(
    evaluateStudioSectionObjectives(criteria, source.document, undefined, executed).passed,
  ).toBe(false)
})

test('missing execution stays unfulfilled and cannot turn a structural rejection into approval', () => {
  const source = project()
  source.declaration.fields.NAME = 'outro'
  const before = JSON.stringify(source.document)
  const prepared = prepareStudioSectionObjectives(checks(), source.document)
  expect(
    prepared.finish(
      new Map([
        ['variable', true],
        ['unrelated', true],
      ]),
    ),
  ).toEqual({
    results: [
      { checkId: 'variable', passed: false, optional: false },
      { checkId: 'function', passed: false, optional: false },
    ],
    passed: false,
  })
  expect(JSON.stringify(source.document)).toBe(before)
})
