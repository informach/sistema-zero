import { expect, test } from 'bun:test'
import { StudioPythonBindingsSchema } from './python-bindings'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const empty = () => ({
  version: 2,
  status: 'complete',
  issues: [],
  imports: [],
  scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
  symbols: [],
  calls: [],
})
const symbol = () => ({
  id: 'b0',
  scope: 's0',
  name: 'memoria',
  kinds: ['variable'],
  reads: 0,
  writes: 1,
  definitions: [
    { scope: 's0', kind: 'variable', category: 'boolean', tokens: [['binding', 'b0']] },
  ],
})

test('binding facts detach scopes, identities and syntax without granting authority', () => {
  const raw = { ...empty(), symbols: [symbol()] }
  const parsed = StudioPythonBindingsSchema.parse(raw)
  raw.symbols[0]!.name = 'changed'
  raw.symbols[0]!.definitions[0]!.tokens[0]![1] = 'b999'
  expect(parsed.symbols[0]?.name).toBe('memoria')
  expect(parsed.symbols[0]?.definitions[0]?.tokens).toEqual([['binding', 'b0']])
  expect(parsed).not.toHaveProperty('verifiedBy')
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...empty(),
      status: 'unsupported',
      issues: ['dynamic-namespace'],
    }).success,
  ).toBe(true)
})

test('graphs reject cycles, duplicate identities, invalid names and dangling references', () => {
  const root = empty().scopes[0]!
  for (const raw of [
    { ...empty(), version: 1 },
    { ...empty(), scopes: [{ ...root, parent: 's0' }] },
    { ...empty(), scopes: [root, root] },
    { ...empty(), scopes: [root, { ...root, id: 's1', kind: 'function', parent: 's2' }] },
    { ...empty(), symbols: [symbol(), symbol()] },
    { ...empty(), symbols: [{ ...symbol(), scope: 's5' }] },
    { ...empty(), symbols: [{ ...symbol(), name: '\u212a' }] },
    {
      ...empty(),
      symbols: [
        {
          ...symbol(),
          definitions: [
            { scope: 's0', kind: 'variable', category: 'boolean', tokens: [['binding', 'b4']] },
          ],
        },
      ],
    },
    { ...empty(), calls: [{ scope: 's0', binding: 'b0', name: 'memoria', path: [] }] },
    {
      ...empty(),
      symbols: [symbol()],
      calls: [{ scope: 's0', binding: 'b0', name: 'different', path: [] }],
    },
    { ...empty(), verifiedBy: 'server' },
  ])
    expect(StudioPythonBindingsSchema.safeParse(raw).success).toBe(false)
  const cyclic: Record<string, unknown> = empty()
  cyclic.self = cyclic
  expect(StudioPythonBindingsSchema.safeParse(cyclic).success).toBe(false)
})

test('a call cannot refer to another function local, and total signature budgets are global', () => {
  const raw = {
    ...empty(),
    scopes: [
      ...empty().scopes,
      { id: 's1', parent: 's0', kind: 'function', name: 'one', line: 1 },
      { id: 's2', parent: 's0', kind: 'function', name: 'two', line: 2 },
    ],
    symbols: [{ ...symbol(), scope: 's1', definitions: [] }],
    calls: [{ scope: 's2', binding: 'b0', name: 'memoria', path: [] }],
  }
  expect(StudioPythonBindingsSchema.safeParse(raw).success).toBe(false)
  const tokens = Array.from({ length: limits.bindingTokens / 2 + 1 }, () => [
    'shape',
    '0'.repeat(64),
  ])
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...empty(),
      symbols: [
        {
          ...symbol(),
          definitions: [
            { scope: 's0', kind: 'variable', category: 'number', tokens },
            {
              scope: 's0',
              kind: 'variable',
              category: 'number',
              tokens: tokens.map((value) => [...value]),
            },
          ],
        },
      ],
    }).success,
  ).toBe(false)
})

test('native issue reasons, import origins and definition scopes cannot be omitted or forged', () => {
  const imported = {
    ...symbol(),
    kinds: ['import'],
    definitions: [{ scope: 's0', kind: 'import', category: 'import', tokens: [['binding', 'b0']] }],
  }
  const origin = { kind: 'module', scope: 's0', binding: 'b0', module: 'turtle', bound: 'module' }
  expect(
    StudioPythonBindingsSchema.safeParse({ ...empty(), symbols: [imported], imports: [origin] })
      .success,
  ).toBe(true)
  const star = { kind: 'star', scope: 's0', module: 'turtle', level: 0 }
  expect(
    StudioPythonBindingsSchema.safeParse({
      ...empty(),
      status: 'unsupported',
      issues: ['star-import'],
      imports: [star],
    }).success,
  ).toBe(true)
  for (const raw of [
    { ...empty(), status: 'unsupported' },
    { ...empty(), issues: ['dynamic-namespace'] },
    { ...empty(), status: 'unsupported', issues: ['star-import'] },
    { ...empty(), imports: [star] },
    { ...empty(), symbols: [imported], imports: [{ ...origin, binding: 'b5' }] },
    { ...empty(), symbols: [symbol()], imports: [origin] },
    { ...empty(), symbols: [imported], imports: [{ ...origin, scope: 's5' }] },
    {
      ...empty(),
      symbols: [imported],
      imports: [
        { kind: 'member', scope: 's0', binding: 'b0', module: null, level: 0, imported: 'forward' },
      ],
    },
    {
      ...empty(),
      symbols: [
        {
          ...symbol(),
          definitions: [
            { scope: 's5', kind: 'variable', category: 'boolean', tokens: [['binding', 'b0']] },
          ],
        },
      ],
    },
  ])
    expect(StudioPythonBindingsSchema.safeParse(raw).success).toBe(false)
})

test('bound member evidence detaches lexical roots and separates member tokens from literal shapes', () => {
  const raw = {
    ...empty(),
    symbols: [symbol()],
    accesses: {
      version: 1,
      items: [{ id: 'a0', scope: 's0', binding: 'b0', path: ['value'], mode: 'read' }],
    },
  }
  raw.symbols[0]!.definitions[0]!.tokens.push(['access', 'a0'])
  const parsed = StudioPythonBindingsSchema.parse(raw)
  raw.accesses.items[0]!.path[0] = 'changed'
  expect(parsed).toHaveProperty('accesses.items.0.path', ['value'])
  expect(parsed).toHaveProperty('symbols.0.definitions.0.tokens.1', ['access', 'a0'])
})

test('member evidence rejects dangling, duplicate, oversized and cross-scope access references', () => {
  const base = {
    ...empty(),
    symbols: [symbol()],
    accesses: {
      version: 1,
      items: [{ id: 'a0', scope: 's0', binding: 'b0', path: ['value'], mode: 'read' }],
    },
  }
  for (const change of [
    { accesses: { version: 1, items: [{ ...base.accesses.items[0], binding: 'b9' }] } },
    { accesses: { version: 1, items: [{ ...base.accesses.items[0], scope: 's9' }] } },
    { accesses: { version: 1, items: [base.accesses.items[0], base.accesses.items[0]] } },
    { accesses: { version: 1, items: [{ ...base.accesses.items[0], id: 'a1' }] } },
    { accesses: { version: 1, items: [{ ...base.accesses.items[0], path: ['unsafe.name'] }] } },
    {
      accesses: {
        version: 1,
        items: [{ ...base.accesses.items[0], path: Array.from({ length: 129 }, () => 'x') }],
      },
    },
    { accesses: { version: 1, items: [{ ...base.accesses.items[0], mode: 'execute' }] } },
    {
      symbols: [
        {
          ...symbol(),
          definitions: [
            { scope: 's0', kind: 'variable', category: 'boolean', tokens: [['access', 'a9']] },
          ],
        },
      ],
    },
  ])
    expect(StudioPythonBindingsSchema.safeParse({ ...base, ...change }).success).toBe(false)
  const cross = {
    ...base,
    scopes: [
      ...empty().scopes,
      { id: 's1', parent: 's0', kind: 'function', name: 'one', line: 1 },
      { id: 's2', parent: 's0', kind: 'function', name: 'two', line: 2 },
    ],
    symbols: [
      {
        ...symbol(),
        scope: 's1',
        definitions: [
          { scope: 's1', kind: 'variable', category: 'boolean', tokens: [['access', 'a0']] },
        ],
      },
    ],
    accesses: { version: 1, items: [{ ...base.accesses.items[0], scope: 's2' }] },
  }
  expect(StudioPythonBindingsSchema.safeParse(cross).success).toBe(false)
})
