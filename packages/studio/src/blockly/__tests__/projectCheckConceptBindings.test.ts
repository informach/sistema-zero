import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError } from '@sistemazero/core/learning'
import { generateJS } from '../../generators/js'
import { type JSStatement, SZIRV2Schema } from '../../ir/schema'
import { evaluateStudioProjectStructure } from '../projectCheckAuthoring'

function project(statements: JSStatement[]) {
  const ir = SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    extensions: [],
    behavior: { molds: [], start: statements, events: [], loops: [] },
  })
  return { ir, files: { 'script.js': generateJS({ behavior: ir.behavior }) } }
}
const fn = (name: string, id: string): JSStatement => ({
  type: 'funcDecl',
  __id: id,
  name,
  params: [],
  body: [{ type: 'return', value: { type: 'bool', value: true } }],
})
const memory = (name: string, id: string): JSStatement => ({
  type: 'var',
  __id: id,
  name,
  value: { type: 'bool', value: false },
})
const code = (value: string): JSStatement => ({ type: 'rawJS', code: value, advanced: true })
const initial = project([])
const witness = project([fn('consultar', 'author-function')])
const checkCall = (actual: unknown) =>
  evaluateStudioProjectStructure({ type: 'callsFunction', name: 'consultar' }, actual, initial, [
    witness,
  ])

test('concepts accept the learner private variable and function names without editing documents', () => {
  const reference = project([
    memory('temChave', 'author-memory'),
    fn('consultar', 'author-function'),
  ])
  const actual = project([
    memory('possoAbrir', 'learner-memory'),
    fn('responder', 'learner-function'),
  ])
  const before = JSON.stringify({ reference, actual })
  expect(
    evaluateStudioProjectStructure(
      { type: 'declaresVariable', name: 'temChave' },
      actual,
      initial,
      [reference],
    ),
  ).toBe(true)
  expect(
    evaluateStudioProjectStructure(
      { type: 'definesFunction', name: 'consultar' },
      actual,
      initial,
      [reference],
    ),
  ).toBe(true)
  expect(JSON.stringify({ reference, actual })).toBe(before)
})

test('private function calls resolve across real lexical closures and call/apply', () => {
  for (const call of [
    'responder()',
    'function usar() { return responder() } usar()',
    'responder.call(null)',
    'responder.apply(null, [])',
    'responder?.()',
    '{ const outro = true; responder() }',
  ])
    expect(checkCall(project([fn('responder', 'learner-function'), code(call)]))).toBe(true)
})

test('homonymous methods, text and local parameters cannot impersonate a private function call', () => {
  for (const call of [
    'const objeto = { consultar() { return true } }; objeto.consultar()',
    'const objeto = { consultar() { return true } }; objeto["consultar"]()',
    '(function(consultar) { consultar() })(() => true)',
    'function local() { consultar(); function consultar() { return true } } local()',
    'const texto = "consultar()"; // consultar()',
  ])
    expect(checkCall(project([fn('consultar', 'learner-function'), code(call)]))).toBe(false)
})

test('lexical loop and catch binders do not leak into a following root call', () => {
  for (const call of [
    'for (const responder of [() => true]) { responder() } responder()',
    'try { throw () => true } catch (responder) { responder() } responder()',
    '{ const responder = () => true; responder() } responder()',
  ])
    expect(checkCall(project([fn('responder', 'learner-function'), code(call)]))).toBe(true)
})

test('hoisted var, loop and catch bindings exclude their local calls', () => {
  for (const call of [
    'function local() { consultar(); var consultar = () => true }',
    'for (const consultar of [() => true]) { consultar() }',
    'try { throw () => true } catch (consultar) { consultar() }',
    '{ const consultar = () => true; consultar() }',
    '(function consultar() { consultar() })()',
  ])
    expect(checkCall(project([fn('consultar', 'learner-function'), code(call)]))).toBe(false)
})

test('captured source cannot use a local declaration or method as the root function definition', () => {
  const actual = project([fn('responder', 'learner-function')])
  actual.files['script.js'] =
    'let responder = 1; const obj = { responder() {} }; function local() { function responder() {} }'
  expect(
    evaluateStudioProjectStructure(
      { type: 'definesFunction', name: 'consultar' },
      actual,
      initial,
      [witness],
    ),
  ).toBe(false)
})

test('ambiguous concepts remain technical before any execution', () => {
  const actual = project([fn('primeira', 'one'), fn('segunda', 'two')])
  expect(() => checkCall(actual)).toThrow(ProjectSymbolResolutionError)
})

test('baseline subtraction and public method names retain their existing literal contract', () => {
  const baseline = {
    kind: 'pro',
    tree: {
      'src/main.ts': { kind: 'file', content: 'const api = { executar() {} }; api.executar()' },
    },
  }
  expect(
    evaluateStudioProjectStructure({ type: 'callsFunction', name: 'executar' }, baseline, baseline),
  ).toBe(false)
  const actual = {
    kind: 'pro',
    tree: {
      'src/main.ts': {
        kind: 'file',
        content: 'const api = { executar() {} }; api.executar(); api.executar()',
      },
    },
  }
  expect(
    evaluateStudioProjectStructure({ type: 'callsFunction', name: 'executar' }, actual, baseline),
  ).toBe(true)
})

test('default parameters see the enclosing function even when the body shadows its name', () => {
  expect(
    checkCall(
      project([
        fn('consultar', 'learner-function'),
        code(
          'function usar(callback = consultar()) { var consultar = () => false; return callback } usar()',
        ),
      ]),
    ),
  ).toBe(true)
})

test('destructured parameters and class methods preserve local binding identity', () => {
  for (const call of [
    '(function({consultar}) { consultar() })({consultar: () => true})',
    'class Outra { usar(consultar) { consultar() } }; new Outra().usar(() => true)',
    'const obj = { usar(consultar) { consultar() } }; obj.usar(() => true)',
  ])
    expect(checkCall(project([fn('consultar', 'learner-function'), code(call)]))).toBe(false)
})

test('dynamic scope and multiple observable homonyms are technical rather than accepted guesses', () => {
  for (const source of [
    'function consultar() {} eval("consultar()")',
    'function consultar() {} with ({consultar() {}}) { consultar() }',
    'function consultar() {} function __szProjectRun() { function consultar() {} consultar() }',
  ]) {
    const actual = project([fn('consultar', 'learner-function')])
    actual.files['script.js'] = source
    expect(() => checkCall(actual)).toThrow(ProjectSymbolResolutionError)
  }
})

test('a concept not yet created is incomplete while ambiguous candidates remain technical', () => {
  for (const rule of [
    { type: 'definesFunction' as const, name: 'consultar' },
    { type: 'callsFunction' as const, name: 'consultar' },
  ])
    expect(evaluateStudioProjectStructure(rule, initial, initial, [witness])).toBe(false)
  const variableWitness = project([memory('temChave', 'author-memory')])
  expect(
    evaluateStudioProjectStructure(
      { type: 'declaresVariable', name: 'temChave' },
      initial,
      initial,
      [variableWitness],
    ),
  ).toBe(false)
})

test('a newer Bridge source or missing IR is not evidence that a private concept is absent', () => {
  const reference = project([memory('temChave', 'author-memory')])
  for (const actual of [
    { ...project([memory('possoAbrir', 'learner-memory')]), bridgeCodeAhead: true },
    { files: { 'script.js': 'let possoAbrir = false' } },
  ])
    expect(() =>
      evaluateStudioProjectStructure(
        { type: 'declaresVariable', name: 'temChave' },
        actual,
        initial,
        [reference],
      ),
    ).toThrow(ProjectSymbolResolutionError)
})
