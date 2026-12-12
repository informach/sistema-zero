import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError, type SectionExecutionRule } from '@sistemazero/core/learning'
import { buildCheckScopeBootstrap } from '../../check/checkScopeBootstrap'
import { createCheckScope, instrumentCheckScript } from '../../check/instrumentCheckScript'
import { prepareClassicCheckDocument } from '../../check/serverCheck'
import { createEmptyProject } from '../../core/project'
import { generateJS } from '../../generators/js'
import { type JSStatement, SZIRV2Schema } from '../../ir/schema'
import { buildLoopGuardRuntime } from '../../preview/loopGuard'
import {
  evaluateStudioProjectStructure,
  prepareStudioSectionObjectives,
} from '../projectCheckAuthoring'

function blocks(statements: JSStatement[]) {
  const ir = SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    extensions: [],
    behavior: { molds: [], start: statements, events: [], loops: [] },
  })
  return {
    formatVersion: 2 as const,
    name: 'Projeto',
    installedExtensions: [],
    ir,
    files: {
      'index.html': '',
      'style.css': '',
      'script.js': generateJS({ behavior: ir.behavior }),
    },
  }
}
function source(code: string, raw = false) {
  if (raw) return blocks([{ type: 'rawJS', advanced: true, code }])
  return {
    formatVersion: 2 as const,
    name: 'Projeto',
    installedExtensions: [],
    files: { 'index.html': '', 'style.css': '', 'script.js': code },
  }
}
const empty = blocks([])
const valueRule = (path: string, value: boolean | number | string): SectionExecutionRule => ({
  type: 'behavior',
  steps: [],
  expect: { target: { kind: 'value', path }, compare: 'equals', value },
})
function grade(
  current: ReturnType<typeof source>,
  reference: unknown,
  rule: SectionExecutionRule,
  references: readonly unknown[] = [reference],
) {
  const before = JSON.stringify({ current, reference, rule })
  const prepared = prepareStudioSectionObjectives([{ id: 'one', rule }], current, empty, references)
  const bound = prepared.executionChecks[0]?.rule
  if (!bound) throw new Error('Missing bound criterion')
  const scope = createCheckScope()
  const realm: Record<string, unknown> = {}
  realm.globalThis = realm
  new Function('globalThis', buildCheckScopeBootstrap(scope))(realm)
  new Function('globalThis', scope, instrumentCheckScript(current.files['script.js'], scope))(
    realm,
    realm[scope],
  )
  const reader = realm[scope] as { get(name: string): { v: unknown } | null }
  let passed = false
  if (bound.type === 'behavior' && bound.expect.target.kind === 'value') {
    const [root, ...fields] = bound.expect.target.path.split('.')
    let actual = reader.get(root ?? '')?.v
    for (const field of fields)
      actual =
        actual !== null && (typeof actual === 'object' || typeof actual === 'function')
          ? Reflect.get(actual, field)
          : undefined
    passed = Object.is(actual, bound.expect.value)
  } else if (bound.type === 'functionReturns') {
    const fn = reader.get(bound.name)?.v
    passed =
      typeof fn === 'function' &&
      bound.cases.every(({ args, expected }) => Object.is(fn(...args), expected))
  }
  expect(JSON.stringify({ current, reference, rule })).toBe(before)
  return { bound, result: prepared.finish(new Map([['one', passed]])) }
}

for (const raw of [false, true]) {
  test(`source roots accept coherent memory names, raw IR=${raw}`, () => {
    const reference = source('let temChave = false;', raw)
    const current = source('let possoAbrir = false;', raw)
    const { bound, result } = grade(current, reference, valueRule('temChave', false))
    expect(bound).toEqual(valueRule('possoAbrir', false))
    expect(result.passed).toBe(true)
    expect(
      evaluateStudioProjectStructure(
        { type: 'declaresVariable', name: 'temChave' },
        current,
        empty,
        [reference],
      ),
    ).toBe(true)
    expect(
      grade(source('let possoAbrir = true;', raw), reference, valueRule('temChave', false)).result
        .passed,
    ).toBe(false)
  })
}

test('a typed model and native source use the same role and actual compiler identifier', () => {
  const reference = blocks([
    { type: 'var', __id: 'author', name: 'tem-chave', value: { type: 'bool', value: false } },
  ])
  const current = source('let lembrança = false;', true)
  expect(grade(current, reference, valueRule('tem_chave', false)).result.passed).toBe(true)
  expect(
    evaluateStudioProjectStructure(
      { type: 'declaresVariable', name: 'tem-chave' },
      current,
      empty,
      [reference],
    ),
  ).toBe(true)
})

test('native root dependencies bind renamed formulas without rewriting identifiers or literals', () => {
  const reference = source('const inicio = 3; const passo = inicio + 2; const total = passo * 2;')
  const current = source(
    'const começo = 3; const salto = começo + 2; const resultado = salto * 2;',
    true,
  )
  expect(grade(current, reference, valueRule('total', 10)).result.passed).toBe(true)
})

test('private functions support other correct implementations and arrow declarations', () => {
  const reference = source('function dobrar(numero) { return numero * 2 }')
  const current = source('const calcular = valor => valor + valor;')
  const rule: SectionExecutionRule = {
    type: 'functionReturns',
    name: 'dobrar',
    cases: [
      { args: [3], expected: 6 },
      { args: [-2], expected: -4 },
    ],
  }
  const { bound, result } = grade(current, reference, rule)
  expect(bound.type === 'functionReturns' && bound.name).toBe('calcular')
  expect(result.passed).toBe(true)
  expect(
    evaluateStudioProjectStructure({ type: 'definesFunction', name: 'dobrar' }, current, empty, [
      reference,
    ]),
  ).toBe(true)
})

test('two native private functions are disambiguated by syntax and lexical parameters', () => {
  const reference = source(
    'function dobrar(n) { return n * 2 } function triplicar(n) { return n * 3 }',
  )
  const current = source(
    'const triplo = valor => valor * 3; function duplo(item) { return item * 2 }',
  )
  expect(
    grade(current, reference, {
      type: 'functionReturns',
      name: 'dobrar',
      cases: [{ args: [5], expected: 10 }],
    }).result.passed,
  ).toBe(true)
})

test('destructured declarations retain property contracts while their private names are free', () => {
  const reference = source('const {flag: temChave, other: extra} = {flag: false, other: 2};')
  const current = source(
    'const {flag: consigoAbrir, other: pontos} = {flag: false, other: 2};',
    true,
  )
  expect(grade(current, reference, valueRule('temChave', false)).result.passed).toBe(true)
})

test('property names and expected strings remain literal across native aliases', () => {
  const reference = source('let memoria = {temChave: false}; const texto = "temChave";')
  const current = source('let lembrança = {possoAbrir: false}; const aviso = "possoAbrir";')
  const { bound, result } = grade(current, reference, valueRule('memoria.temChave', false))
  expect(bound).toEqual(valueRule('lembrança.temChave', false))
  expect(result.passed).toBe(false)
  expect(grade(current, reference, valueRule('texto', 'temChave')).result.passed).toBe(false)
})

test('local variables cannot impersonate a native game role', () => {
  const reference = source('let memoria = false;')
  const current = source('function helper() { let memoria = false; return memoria }')
  expect(
    evaluateStudioProjectStructure({ type: 'declaresVariable', name: 'memoria' }, current, empty, [
      reference,
    ]),
  ).toBe(false)
  const prepared = prepareStudioSectionObjectives(
    [{ id: 'one', rule: valueRule('memoria', false) }],
    current,
    empty,
    [reference],
  )
  expect(prepared.executionChecks).toHaveLength(0)
  expect(prepared.finish(new Map([['one', true]])).passed).toBe(false)
})

test('indistinguishable native memories stay technical even when one uses the author name', () => {
  const reference = source('let memoria = false;')
  const current = source('let memoria = false; let outra = false;')
  expect(() => grade(current, reference, valueRule('memoria', false))).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('native function calls honor local shadowing and syntactic binding identity', () => {
  const reference = source('function consultar() { return true }')
  const current = source(
    'const responder = () => true; (function(responder) { responder() })(() => false);',
  )
  expect(
    evaluateStudioProjectStructure({ type: 'callsFunction', name: 'consultar' }, current, empty, [
      reference,
    ]),
  ).toBe(false)
  expect(
    evaluateStudioProjectStructure(
      { type: 'callsFunction', name: 'consultar' },
      source('const responder = () => true; responder();'),
      empty,
      [reference],
    ),
  ).toBe(true)
})

test('a newer Bridge revision remains unavailable and does not reuse its old IR roles', () => {
  const reference = source('let memoria = false;')
  const current = {
    ...blocks([{ type: 'var', name: 'memoria', value: { type: 'bool', value: false } }]),
    bridgeCodeAhead: true,
  }
  expect(() => grade(current, reference, valueRule('memoria', false))).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('native entry and solution aliases share one role without requiring declaration IDs', () => {
  const entry = source('let temChave = false;')
  const solution = source('let memoria = false;', true)
  const current = source('let possoAbrir = false;')
  const prepared = prepareStudioSectionObjectives(
    [{ id: 'one', rule: valueRule('temChave', false) }],
    current,
    empty,
    [entry, solution],
  )
  expect(prepared.executionChecks[0]?.rule).toEqual(valueRule('possoAbrir', false))
  expect(grade(current, entry, valueRule('temChave', false)).result.passed).toBe(true)
})

test('private source concepts preserve the initial baseline after renaming and ignore local shadow declarations', () => {
  const reference = source('let memoria = false;')
  const current = source('let lembrança = false; function local() {let lembrança = false}')
  expect(
    evaluateStudioProjectStructure(
      { type: 'declaresVariable', name: 'memoria' },
      current,
      reference,
    ),
  ).toBe(false)
  const functionReference = source('function calcular(valor) {return valor * 2}')
  const functionCurrent = source('const dobro = item => item * 2;')
  expect(
    evaluateStudioProjectStructure(
      { type: 'definesFunction', name: 'calcular' },
      functionCurrent,
      functionReference,
    ),
  ).toBe(false)
})

test('a value path may observe a private function while its public properties remain literal', () => {
  expect(
    grade(
      source('const responder = item => item;'),
      source('function consultar(valor) {return valor}'),
      valueRule('consultar.length', 1),
    ).result.passed,
  ).toBe(true)
})

test('coalescing a source alias retains every typed author origin as candidate evidence', () => {
  const entry = source('let memoria = false;')
  const solution = blocks([
    { type: 'var', __id: 'saved-memory', name: 'chave', value: { type: 'bool', value: false } },
    { type: 'var', __id: 'old-helper', name: 'apoio', value: { type: 'bool', value: true } },
  ])
  const current = blocks([
    {
      type: 'var',
      __id: 'saved-memory',
      name: 'possoAbrir',
      value: { type: 'bool', value: false },
    },
    { type: 'var', __id: 'rebuilt-helper', name: 'outro', value: { type: 'bool', value: false } },
  ])
  expect(grade(current, entry, valueRule('memoria', false), [entry, solution]).result.passed).toBe(
    true,
  )
})

for (const raw of [false, true]) {
  test(`the real classic document observes captured source, raw IR=${raw}`, async () => {
    const reference = source('let temChave = false;', raw)
    for (const actualValue of [false, true]) {
      const captured = {
        ...createEmptyProject('source-role-document', 'Projeto de teste'),
        ...source(`let possoAbrir = ${actualValue};`, raw),
        ...(raw ? {} : { ir: null, blocksState: null }),
      }
      const before = JSON.stringify(captured)
      const prepared = prepareStudioSectionObjectives(
        [{ id: 'one', rule: valueRule('temChave', false) }],
        captured,
        empty,
        [reference],
      )
      expect(prepared.executionChecks[0]?.rule).toEqual(valueRule('possoAbrir', false))
      const scope = createCheckScope()
      const document = await prepareClassicCheckDocument(captured, scope)
      // Decode only the actual learner script emitted by the public/classic recipe.
      // Trusted bootstraps and external resources are never substituted by a test stub.
      const scripts = [
        ...document.matchAll(
          /<script\b[^>]*\bsrc="data:text\/javascript;base64,([^"]+)"[^>]*><\/script>/g,
        ),
      ]
        .map((match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8'))
        .filter((script) => script.includes(scope))
      expect(scripts).toHaveLength(1)
      const realm: Record<string, unknown> = {}
      realm.globalThis = realm
      const timers: ReturnType<typeof setTimeout>[] = []
      realm.setTimeout = (callback: () => void, delay: number) => {
        const timer = setTimeout(callback, delay)
        timers.push(timer)
        return timer
      }
      try {
        new Function('window', buildLoopGuardRuntime())(realm)
        new Function('globalThis', buildCheckScopeBootstrap(scope))(realm)
        new Function('globalThis', scope, '__szLoopTick', scripts[0] ?? '')(
          realm,
          realm[scope],
          realm.__szLoopTick,
        )
        const reader = realm[scope] as { get(name: string): { v: unknown } | null }
        expect(reader.get('possoAbrir')).toEqual({ v: actualValue })
        expect(
          prepared.finish(new Map([['one', reader.get('possoAbrir')?.v === false]])).passed,
        ).toBe(actualValue === false)
      } finally {
        for (const timer of timers) clearTimeout(timer)
      }
      expect(JSON.stringify(captured)).toBe(before)
    }
  })
}
