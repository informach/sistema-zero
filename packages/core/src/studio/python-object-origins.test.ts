import { expect, test } from 'bun:test'
import { StudioPythonBindingsSchema } from './python-bindings'
import type { StudioPythonObjectOrigins } from './python-object-origins'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const shape = 'a'.repeat(64)
function graph() {
  return {
    version: 2,
    status: 'complete',
    issues: [],
    imports: [],
    scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
    symbols: [
      {
        id: 'b0',
        scope: 's0',
        name: 'library',
        kinds: ['import'],
        reads: 1,
        writes: 1,
        definitions: [
          { kind: 'import', scope: 's0', category: 'import', tokens: [['shape', shape]] },
        ],
      },
      {
        id: 'b1',
        scope: 's0',
        name: 'pen',
        kinds: ['variable'],
        reads: 0,
        writes: 1,
        definitions: [
          { kind: 'variable', scope: 's0', category: 'expression', tokens: [['shape', shape]] },
        ],
      },
    ],
    calls: [{ scope: 's0', binding: 'b0', name: 'library', path: ['Turtle'] }],
    origins: {
      version: 1,
      deletes: [],
      items: [{ binding: 'b1', definition: 0, value: { kind: 'call', index: 0 } }],
    },
  }
}

test('native call origins detach without certifying a class or execution', () => {
  const raw = graph()
  const parsed = StudioPythonBindingsSchema.parse(raw)
  raw.origins.items[0]!.value.index = 9
  expect(parsed.origins?.items[0]).toEqual({
    binding: 'b1',
    definition: 0,
    value: { kind: 'call', index: 0 },
  })
  expect(parsed.origins).not.toHaveProperty('passed')
  expect(parsed.origins).not.toHaveProperty('class')
})

test('older compilers without provenance remain unknown', () => {
  expect(
    StudioPythonBindingsSchema.parse({ ...graph(), origins: undefined }).origins,
  ).toBeUndefined()
})

test('origin links must cover each variable definition exactly once', () => {
  const raw = graph()
  for (const items of [
    [],
    [...raw.origins.items, ...structuredClone(raw.origins.items)],
    [{ binding: 'b0', definition: 0, value: { kind: 'unknown' } }],
    [{ binding: 'b99', definition: 0, value: { kind: 'unknown' } }],
    [{ binding: 'b1', definition: 1, value: { kind: 'unknown' } }],
  ])
    expect(
      StudioPythonBindingsSchema.safeParse({ ...raw, origins: { version: 1, deletes: [], items } })
        .success,
    ).toBe(false)
})

test('a call origin must exist in the definition scope and expression category', () => {
  const absent = graph()
  absent.origins.items[0]!.value.index = 1
  expect(StudioPythonBindingsSchema.safeParse(absent).success).toBe(false)
  const otherScope = graph()
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...otherScope,
      scopes: [
        ...otherScope.scopes,
        { id: 's1', parent: 's0', kind: 'function', name: 'draw', line: 1 },
      ],
      calls: [{ ...otherScope.calls[0], scope: 's1' }],
    }).success,
  ).toBe(false)
  const scalar = graph()
  scalar.symbols[1]!.definitions[0]!.category = 'number'
  expect(StudioPythonBindingsSchema.safeParse(scalar).success).toBe(false)
})

test('lexical aliases preserve native binding, names and access evidence', () => {
  const raw = graph()
  const value = { kind: 'path', binding: 'b0', name: 'library', path: ['Turtle'] }
  const alias = {
    ...raw,
    accesses: {
      version: 1,
      items: [{ id: 'a0', scope: 's0', binding: 'b0', path: ['Turtle'], mode: 'read' }],
    },
    origins: { version: 1, deletes: [], items: [{ binding: 'b1', definition: 0, value }] },
  }
  expect(StudioPythonBindingsSchema.safeParse(alias).success).toBe(true)
  value.name = 'different'
  expect(StudioPythonBindingsSchema.safeParse(alias).success).toBe(false)
  value.name = 'library'
  alias.accesses.items[0]!.mode = 'write'
  expect(StudioPythonBindingsSchema.safeParse(alias).success).toBe(false)
})

test('an alias cannot contradict its native scalar category or declaration kind', () => {
  const raw = graph()
  const origins = {
    version: 1,
    deletes: [],
    items: [
      {
        binding: 'b1',
        definition: 0,
        value: { kind: 'path', binding: null, name: 'Actor', path: [] },
      },
    ],
  }
  raw.symbols[1]!.definitions[0]!.category = 'number'
  expect(StudioPythonBindingsSchema.safeParse({ ...raw, origins }).success).toBe(false)
  raw.symbols[1]!.definitions[0]!.category = 'expression'
  raw.symbols[1]!.kinds = ['function']
  expect(StudioPythonBindingsSchema.safeParse({ ...raw, origins }).success).toBe(false)
})

test('a path cannot borrow a binding from a sibling function scope', () => {
  const raw = graph()
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...raw,
      scopes: [
        ...raw.scopes,
        { id: 's1', parent: 's0', kind: 'function', name: 'one', line: 1 },
        { id: 's2', parent: 's0', kind: 'function', name: 'two', line: 2 },
      ],
      symbols: raw.symbols.map((symbol) => ({
        ...symbol,
        scope: symbol.id === 'b0' ? 's1' : 's2',
        definitions: symbol.definitions.map((definition) => ({
          ...definition,
          scope: symbol.id === 'b0' ? 's1' : 's2',
        })),
      })),
      calls: [],
      origins: {
        version: 1,
        deletes: [],
        items: [
          {
            binding: 'b1',
            definition: 0,
            value: { kind: 'path', binding: 'b0', name: 'library', path: [] },
          },
        ],
      },
    }).success,
  ).toBe(false)
})

test('unbound injected globals stay unbound and need separate original SDK proof', () => {
  const raw = graph()
  const origins: StudioPythonObjectOrigins = {
    version: 1,
    deletes: [],
    items: [
      {
        binding: 'b1',
        definition: 0,
        value: { kind: 'path', binding: null, name: 'Actor', path: [] },
      },
    ],
  }
  expect(StudioPythonBindingsSchema.parse({ ...raw, origins }).origins).toEqual(origins)
})

test('reassignments preserve each definition rather than choosing a current object', () => {
  const raw = graph()
  raw.symbols[1]!.writes = 2
  raw.symbols[1]!.definitions.push(structuredClone(raw.symbols[1]!.definitions[0]!))
  const items = [...raw.origins.items, { binding: 'b1', definition: 1, value: { kind: 'unknown' } }]
  const parsed = StudioPythonBindingsSchema.parse({
    ...raw,
    origins: { version: 1, deletes: [], items },
  })
  expect(parsed.origins?.items).toHaveLength(2)
  expect(parsed.symbols[1]?.writes).toBe(2)
})

test('deletion preserves native storage without inventing an assignment', () => {
  const raw = graph()
  const parsed = StudioPythonBindingsSchema.parse({
    ...raw,
    origins: {
      ...raw.origins,
      deletes: [{ binding: 'b1', scope: 's0' }],
    },
  })
  expect(parsed.origins?.deletes).toEqual([{ binding: 'b1', scope: 's0' }])
  expect(parsed.symbols[1]?.definitions).toHaveLength(1)
  expect(parsed.symbols[1]?.writes).toBe(1)
})

test('deletion validates scope even for a parameter without constructor facts', () => {
  const raw = graph()
  const context = {
    ...raw,
    scopes: [
      ...raw.scopes,
      { id: 's1', parent: 's0', kind: 'function', name: 'one', line: 1 },
      { id: 's2', parent: 's0', kind: 'function', name: 'two', line: 2 },
    ],
    symbols: [
      ...raw.symbols,
      {
        id: 'b2',
        scope: 's1',
        name: 'pen',
        kinds: ['parameter'],
        reads: 0,
        writes: 1,
        definitions: [
          { kind: 'parameter', scope: 's1', category: 'parameter', tokens: [['shape', shape]] },
        ],
      },
    ],
  }
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...context,
      origins: { ...raw.origins, deletes: [{ binding: 'b2', scope: 's1' }] },
    }).success,
  ).toBe(true)
  for (const deletion of [
    { binding: 'b2', scope: 's2' },
    { binding: 'b2', scope: 's9' },
    { binding: 'b9', scope: 's1' },
  ])
    expect(
      StudioPythonBindingsSchema.safeParse({
        ...context,
        origins: { ...raw.origins, deletes: [deletion] },
      }).success,
    ).toBe(false)
})

test('strict provenance rejects verdicts, private answers and unversioned payloads', () => {
  const raw = graph()
  for (const origins of [
    { ...raw.origins, passed: true },
    { ...raw.origins, version: 2 },
    { ...raw.origins, items: [{ ...raw.origins.items[0], expected: 42 }] },
    {
      ...raw.origins,
      items: [{ ...raw.origins.items[0], value: { kind: 'call', index: 0, type: 'Turtle' } }],
    },
  ])
    expect(StudioPythonBindingsSchema.safeParse({ ...raw, origins }).success).toBe(false)
})

test('provenance indices, paths and counts obey the shared limits', () => {
  const raw = graph()
  for (const index of [-1, limits.bindingCalls]) {
    raw.origins.items[0]!.value.index = index
    expect(StudioPythonBindingsSchema.safeParse(raw).success).toBe(false)
  }
  const items = Array.from({ length: limits.bindingDefinitions + 1 }, () => ({
    binding: 'b1',
    definition: 0,
    value: { kind: 'unknown' },
  }))
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...graph(),
      origins: { version: 1, deletes: [], items },
    }).success,
  ).toBe(false)
  const longPath = Array.from({ length: 8 }, () => 'a'.repeat(limits.nameChars))
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...graph(),
      origins: {
        version: 1,
        deletes: [],
        items: [
          {
            binding: 'b1',
            definition: 0,
            value: { kind: 'path', binding: null, name: 'Actor', path: longPath },
          },
        ],
      },
    }).success,
  ).toBe(false)
})
