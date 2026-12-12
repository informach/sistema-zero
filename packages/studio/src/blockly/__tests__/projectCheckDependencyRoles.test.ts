import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError, type SectionExecutionRule } from '@sistemazero/core/learning'
import { generateJS } from '../../generators/js'
import { type JSStatement, SZIRV2Schema } from '../../ir/schema'
import { prepareStudioSectionObjectives } from '../projectCheckAuthoring'

function project(start: JSStatement[], three = false, molds: JSStatement[] = []) {
  const ir = SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    extensions: three ? [{ extensionId: 'game-3d' }] : [],
    behavior: { molds, start, events: [], loops: [] },
  })
  return { ir, files: { 'script.js': generateJS({ behavior: ir.behavior }) } }
}
function formulas(
  names: readonly [string, string, string, string, string],
  crossed = false,
  text = 'base',
) {
  const [a, b, yes, no, message] = names
  return project([
    { type: 'var', name: a, value: { type: 'bool', value: false } },
    { type: 'var', name: b, value: { type: 'bool', value: true } },
    { type: 'var', name: yes, value: { type: 'logicalNot', value: { type: 'var', name: a } } },
    {
      type: 'var',
      name: no,
      value: { type: 'logicalNot', value: { type: 'var', name: crossed ? a : b } },
    },
    { type: 'var', name: message, value: { type: 'str', value: text } },
  ])
}
const original = () => formulas(['base', 'outraBase', 'esperado', 'inverso', 'mensagem'])
const renamed = (crossed = false, text = 'base') =>
  formulas(['número', 'contrário', 'podeAbrir', 'podeFechar', 'aviso'], crossed, text)
const check = (path: string, value: boolean | string): SectionExecutionRule => ({
  type: 'behavior',
  steps: [],
  expect: { target: { kind: 'value', path }, compare: 'equals', value },
})

test('recreated dependent bindings survive coherent renaming without declaration IDs', () => {
  const actual = renamed()
  const prepared = prepareStudioSectionObjectives(
    [
      { id: 'yes', rule: check('esperado', true) },
      { id: 'no', rule: check('inverso', false) },
      { id: 'text', rule: check('mensagem', 'base') },
    ],
    actual,
    original(),
  )
  const seen = prepared.executionChecks.map(({ id, rule }) => {
    if (rule.type !== 'behavior' || rule.expect.target.kind !== 'value')
      throw new Error('Wrong criterion')
    const value = new Function(`${actual.files['script.js']}\nreturn ${rule.expect.target.path}`)()
    return [id, value === rule.expect.value] as const
  })
  expect(seen).toEqual([
    ['yes', true],
    ['no', true],
    ['text', true],
  ])
  expect(prepared.finish(new Map(seen)).passed).toBe(true)
})

test('recreated 3D resources retain their renamed world dependency', () => {
  const scene = (world: string, a: string, b: string) =>
    project(
      [
        { type: 'g3d:createFullscreenScene', varName: world, bg: '#ffffff' },
        { type: 'g3d:createBox', varName: a, worldVar: world, size: 1, color: '#00ff00' },
        { type: 'g3d:createBox', varName: b, worldVar: world, size: 2, color: '#00ff00' },
      ],
      true,
    )
  const actual = scene('universo', 'viajante', 'chegada')
  const before = JSON.stringify(actual)
  const prepared = prepareStudioSectionObjectives(
    [
      {
        id: 'move',
        rule: {
          type: 'behavior',
          steps: [
            {
              action: 'approachObject3d',
              actorPath: 'ator',
              targetPath: 'destino',
              timeoutMs: 1000,
            },
          ],
          expect: { target: { kind: 'value', path: 'ator.position.x' }, compare: 'changed' },
        },
      },
    ],
    actual,
    scene('palco', 'ator', 'destino'),
  )
  expect(prepared.executionChecks[0]?.rule).toEqual({
    type: 'behavior',
    steps: [
      { action: 'approachObject3d', actorPath: 'viajante', targetPath: 'chegada', timeoutMs: 1000 },
    ],
    expect: { target: { kind: 'value', path: 'viajante.position.x' }, compare: 'changed' },
  })
  expect(JSON.stringify(actual)).toBe(before)
})

test('two dependent bindings reading the same input cannot impersonate two distinct roles', () => {
  expect(() =>
    prepareStudioSectionObjectives(
      [{ id: 'no', rule: check('inverso', false) }],
      renamed(true),
      original(),
    ),
  ).toThrow(ProjectSymbolResolutionError)
})

test('a literal that matches a variable spelling remains part of the behavioral contract', () => {
  const actual = renamed(false, 'número')
  const prepared = prepareStudioSectionObjectives(
    [{ id: 'text', rule: check('mensagem', 'base') }],
    actual,
    original(),
  )
  const rule = prepared.executionChecks[0]?.rule
  if (rule?.type !== 'behavior' || rule.expect.target.kind !== 'value')
    throw new Error('Wrong criterion')
  expect(rule.expect.value).toBe('base')
  const value = new Function(`${actual.files['script.js']}\nreturn ${rule.expect.target.path}`)()
  expect(value).toBe('número')
  expect(prepared.finish(new Map([['text', value === rule.expect.value]])).passed).toBe(false)
})

test('a namespaced constructor keeps its public class names despite homonymous private classes', () => {
  const classes = (a: string, b: string): JSStatement[] =>
    [a, b].map((name) => ({ type: 'classDecl', name, ctorParams: [], ctorBody: [], methods: [] }))
  const instances = (a: string, b: string): JSStatement[] => [
    { type: 'newInstance', varName: a, namespace: 'THREE', className: 'Mesh', args: [] },
    { type: 'newInstance', varName: b, namespace: 'THREE', className: 'Scene', args: [] },
  ]
  const model = project(instances('primeiro', 'segundo'), false, classes('Mesh', 'Scene'))
  const actual = project(instances('objeto', 'outro'), false, classes('Forma', 'Mundo'))
  const before = JSON.stringify(actual)
  const prepared = prepareStudioSectionObjectives(
    [
      { id: 'one', rule: check('primeiro', true) },
      { id: 'two', rule: check('segundo', true) },
    ],
    actual,
    model,
  )
  const targets = prepared.executionChecks.map(({ rule }) => {
    if (rule.type !== 'behavior' || rule.expect.target.kind !== 'value')
      throw new Error('Wrong criterion')
    return rule.expect.target.path
  })
  expect(targets).toEqual(['objeto', 'outro'])
  expect(JSON.stringify(actual)).toBe(before)
})
