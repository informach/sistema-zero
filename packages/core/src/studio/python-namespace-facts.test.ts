import { expect, test } from 'bun:test'
import { StudioPythonBindingsSchema } from './python-bindings'
import { StudioPythonNamespaceFactsSchema } from './python-namespace-facts'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const namespace = () => ({
  version: 1,
  all: null,
  issues: [],
  reservedImports: [],
  events: [],
  mutations: [],
  unstable: [],
})
const graph = () => ({
  version: 2,
  status: 'complete',
  issues: [],
  imports: [],
  calls: [],
  namespace: namespace(),
  scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
  symbols: [
    {
      id: 'b0',
      scope: 's0',
      name: 'ação',
      kinds: ['variable'],
      reads: 0,
      writes: 1,
      definitions: [],
    },
  ],
})

test('namespace facts detach from caller data and carry no grade or authority', () => {
  const raw = {
    ...graph(),
    namespace: {
      ...namespace(),
      all: ['ação'],
      events: [{ kind: 'alias', binding: 'b0', source: ['modelo', 'ação'] }],
    },
  }
  const read = StudioPythonBindingsSchema.parse(raw)
  raw.namespace.events[0]!.source[0] = 'changed'
  raw.namespace.all.length = 0
  expect(read.namespace?.events).toEqual([
    { kind: 'alias', binding: 'b0', source: ['modelo', 'ação'] },
  ])
  expect(read.namespace?.all).toEqual(['ação'])
  expect(
    StudioPythonBindingsSchema.safeParse({ ...raw, namespace: { ...namespace(), passed: true } })
      .success,
  ).toBe(false)
})

test('pinned old evidence remains readable without inventing a namespace', () => {
  const raw = graph()
  const { namespace: _namespace, ...legacy } = raw
  expect(StudioPythonBindingsSchema.parse(legacy).namespace).toBeUndefined()
})

test('namespace binding events and unstable slots must belong to the root module', () => {
  for (const addition of [
    { events: [{ kind: 'binding', binding: 'b999' }] },
    { events: [{ kind: 'alias', binding: 'b999', source: ['x'] }] },
    { events: [{ kind: 'unknown', bindings: ['b999'] }] },
    { unstable: ['b999'] },
  ])
    expect(
      StudioPythonBindingsSchema.safeParse({
        ...graph(),
        namespace: { ...namespace(), ...addition },
      }).success,
    ).toBe(false)
  const raw = graph()
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...raw,
      scopes: [...raw.scopes, { id: 's1', parent: 's0', kind: 'function', name: 'local', line: 1 }],
      symbols: [{ ...raw.symbols[0]!, scope: 's1' }],
      namespace: { ...namespace(), events: [{ kind: 'binding', binding: 'b0' }] },
    }).success,
  ).toBe(false)
})

test('namespace imports must reference one actual module-level occurrence', () => {
  const raw = {
    ...graph(),
    symbols: [{ ...graph().symbols[0]!, kinds: ['import'] }],
    imports: [{ kind: 'module', scope: 's0', binding: 'b0', module: 'helpers', bound: 'module' }],
  }
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...raw,
      namespace: { ...namespace(), events: [{ kind: 'import', index: 0 }], reservedImports: [0] },
    }).success,
  ).toBe(true)
  for (const addition of [
    { events: [{ kind: 'import', index: 1 }] },
    {
      events: [
        { kind: 'import', index: 0 },
        { kind: 'import', index: 0 },
      ],
    },
    { reservedImports: [1] },
  ])
    expect(
      StudioPythonBindingsSchema.safeParse({ ...raw, namespace: { ...namespace(), ...addition } })
        .success,
    ).toBe(false)
})

test('literal exports distinguish empty from default and reject malformed declarations', () => {
  expect(StudioPythonNamespaceFactsSchema.parse({ ...namespace(), all: [] }).all).toEqual([])
  expect(StudioPythonNamespaceFactsSchema.parse(namespace()).all).toBeNull()
  for (const addition of [
    { all: ['x', 'x'] },
    { all: ['K'] },
    { all: ['x.y'] },
    { events: [{ kind: 'alias', binding: 'b0', source: [] }] },
    { events: [{ kind: 'unknown', bindings: [] }] },
    { events: [{ kind: 'unknown', bindings: ['b0', 'b0'] }] },
    { issues: ['dynamic-namespace', 'dynamic-namespace'] },
    { mutations: [['x'], ['x']] },
    { unstable: ['b0', 'b0'] },
  ])
    expect(
      StudioPythonNamespaceFactsSchema.safeParse({ ...namespace(), ...addition }).success,
    ).toBe(false)
})

test('namespace paths and event counts obey the closed evidence budget', () => {
  for (const addition of [
    { mutations: [Array(limits.bindingDepth + 1).fill('x')] },
    {
      events: Array.from({ length: limits.bindingDefinitions * 2 + 1 }, () => ({
        kind: 'binding',
        binding: 'b0',
      })),
    },
  ])
    expect(
      StudioPythonNamespaceFactsSchema.safeParse({ ...namespace(), ...addition }).success,
    ).toBe(false)
})
