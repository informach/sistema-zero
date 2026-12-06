import { expect, test } from 'bun:test'
import { StudioPythonBindingsSchema } from './python-bindings'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const empty = () => ({
  version: 1,
  status: 'complete',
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
  definitions: [{ kind: 'variable', category: 'boolean', tokens: [['binding', 'b0']] }],
})

test('binding facts detach scopes, identities and syntax without granting authority', () => {
  const raw = { ...empty(), symbols: [symbol()] }
  const parsed = StudioPythonBindingsSchema.parse(raw)
  raw.symbols[0]!.name = 'changed'
  raw.symbols[0]!.definitions[0]!.tokens[0]![1] = 'b999'
  expect(parsed.symbols[0]?.name).toBe('memoria')
  expect(parsed.symbols[0]?.definitions[0]?.tokens).toEqual([['binding', 'b0']])
  expect(parsed).not.toHaveProperty('verifiedBy')
  expect(StudioPythonBindingsSchema.safeParse({ ...empty(), status: 'unsupported' }).success).toBe(
    true,
  )
})

test('graphs reject cycles, duplicate identities, invalid names and dangling references', () => {
  const root = empty().scopes[0]!
  for (const raw of [
    { ...empty(), version: 2 },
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
          definitions: [{ kind: 'variable', category: 'boolean', tokens: [['binding', 'b4']] }],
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
    symbols: [{ ...symbol(), scope: 's1' }],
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
            { kind: 'variable', category: 'number', tokens },
            { kind: 'variable', category: 'number', tokens: tokens.map((value) => [...value]) },
          ],
        },
      ],
    }).success,
  ).toBe(false)
})
