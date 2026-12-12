import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { prepareStudioPythonAccessIdentities } from './python-access-roles'
import { StudioPythonBindingsSchema } from './python-bindings'
import { prepareStudioPythonNamespace } from './python-namespace'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from './python-runtime-features'
import { StudioPythonAccessIdentityRequiredError } from './python-symbol-roles'

// Controlled source/SDK metadata. Native compiler and original SDK are separate gates.
function program(renamed = false, shadow = false, mutated = false, mode = 'read') {
  const alias = renamed ? 'caixa' : 'tools',
    member = renamed ? 'juntar' : 'somar'
  const main = StudioPythonBindingsSchema.parse({
    version: 2,
    status: 'complete',
    issues: [],
    calls: [],
    scopes: [
      { id: 's0', parent: null, kind: 'module', name: 'top', line: 0 },
      { id: 's1', parent: 's0', kind: 'function', name: 'run', line: 2 },
    ],
    symbols: [
      {
        id: 'b0',
        scope: 's0',
        name: alias,
        kinds: ['import'],
        reads: 1,
        writes: 1,
        definitions: [
          { kind: 'import', scope: 's0', category: 'import', tokens: [['shape', 'a'.repeat(64)]] },
        ],
      },
      ...(shadow
        ? [
            {
              id: 'b1',
              scope: 's1',
              name: alias,
              kinds: ['parameter'],
              reads: 1,
              writes: 1,
              definitions: [],
            },
          ]
        : []),
    ],
    imports: [{ kind: 'module', scope: 's0', binding: 'b0', module: 'helper', bound: 'module' }],
    accesses: {
      version: 1,
      items: [{ id: 'a0', scope: 's1', binding: shadow ? 'b1' : 'b0', path: [member], mode }],
    },
    namespace: {
      version: 1,
      all: null,
      issues: [],
      reservedImports: [],
      unstable: [],
      mutations: [],
      events: [
        { kind: 'import', index: 0 },
        ...(mutated ? [{ kind: 'mutation', path: [alias, member] }] : []),
      ],
    },
  })
  const helper = StudioPythonBindingsSchema.parse({
    version: 2,
    status: 'complete',
    issues: [],
    calls: [],
    imports: [],
    scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
    symbols: [
      {
        id: 'b0',
        scope: 's0',
        name: member,
        kinds: ['function'],
        reads: 0,
        writes: 1,
        definitions: [
          {
            kind: 'function',
            scope: 's0',
            category: 'function',
            tokens: [['shape', 'b'.repeat(64)]],
          },
        ],
      },
    ],
    accesses: { version: 1, items: [] },
    namespace: {
      version: 1,
      all: null,
      issues: [],
      reservedImports: [],
      unstable: [],
      mutations: [],
      events: [{ kind: 'binding', binding: 'b0' }],
    },
  })
  const files = [
    { path: 'main.py', bindings: main },
    { path: 'helper.py', bindings: helper },
  ]
  const namespace = prepareStudioPythonNamespace({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: 'main.py',
    files,
    directories: [],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      modules: [],
      mainGlobals: [],
      builtins: [],
    },
  })
  return { files, namespace }
}
function identify(input: ReturnType<typeof program>) {
  return prepareStudioPythonAccessIdentities({
    ...input,
    fileRole: (path) => path,
    declarationRole: (request) => request,
  })
}
test('renamed attributes use actual own storage identities, not the access spelling', () => {
  expect(identify(program())('main.py', 'a0')).toBe(identify(program(true))('main.py', 'a0'))
  expect(identify(program())('main.py', 'a0')).toBe(
    JSON.stringify(['read', 'project-storage', 'helper.py', 'b0']),
  )
})
test('a shadowed local root cannot borrow the identity of a same-named module', () => {
  expect(identify(program(false, true))('main.py', 'a0')).toBeUndefined()
})

test('scoped analysis must belong to the namespace revision and original SDK', () => {
  const input = program()
  for (const context of [
    { revision: 'c'.repeat(64), runtimeManifestSha256: 'a'.repeat(64) },
    { revision: 'b'.repeat(64), runtimeManifestSha256: 'c'.repeat(64) },
  ])
    expect(() =>
      prepareStudioPythonAccessIdentities({
        ...input,
        fileRole: (path) => path,
        declarationRole: (request) => request,
        objectAnalysis: {
          context: () => context,
          access: () => ({ status: 'unresolved' }),
          namespaceAccess: () => undefined,
        },
      }),
    ).toThrow(ProjectSymbolResolutionError)
})

test('an explicitly inconclusive scoped access cannot fall back to a global storage spelling', () => {
  const input = program()
  const scoped = prepareStudioPythonAccessIdentities({
    ...input,
    fileRole: (path) => path,
    declarationRole: (request) => request,
    objectAnalysis: {
      context: () => ({ revision: 'b'.repeat(64), runtimeManifestSha256: 'a'.repeat(64) }),
      access: () => ({ status: 'unresolved' }),
      namespaceAccess: () => undefined,
    },
  })
  expect(scoped('main.py', 'a0')).toBeUndefined()
  expect(identify(input)('main.py', 'a0')).toBeDefined()
})
test('a mutated function retains its observed storage instead of the original value origin', () => {
  expect(identify(program(true, false, true))('main.py', 'a0')).toBe(
    identify(program())('main.py', 'a0'),
  )
})
test('write, update and delete do not acquire a read identity', () => {
  const ids = ['read', 'write', 'update', 'delete'].map((mode) =>
    identify(program(false, false, false, mode))('main.py', 'a0'),
  )
  expect(new Set(ids).size).toBe(4)
})
test('missing leases and nonexistent native access IDs cannot fall back to names', () => {
  const input = program()
  const without = prepareStudioPythonAccessIdentities({
    files: input.files,
    fileRole: (path) => path,
    declarationRole: (request) => request,
  })
  expect(() => without('main.py', 'a0')).toThrow(StudioPythonAccessIdentityRequiredError)
  expect(() => identify(input)('main.py', 'a999')).toThrow(ProjectSymbolResolutionError)
})

function sdkProgram(mutated = false) {
  const source = program()
  const main = source.files[0]!.bindings
  main.imports[0] = { kind: 'module', scope: 's0', binding: 'b0', module: 'math', bound: 'module' }
  main.accesses!.items[0]!.path = ['sqrt']
  if (mutated) main.namespace!.events.push({ kind: 'mutation', path: ['tools', 'sqrt'] })
  const files = [source.files[0]!]
  const namespace = prepareStudioPythonNamespace({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: 'main.py',
    files,
    directories: [],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      modules: [
        {
          name: 'math',
          kind: 'module',
          preloaded: false,
          starExports: 'public',
          members: [{ name: 'sqrt', module: null }],
        },
      ],
      mainGlobals: [],
      builtins: [],
    },
  })
  return { files, namespace }
}
test('SDK member identities come from curated exports, not project binding numbers', () => {
  expect(identify(sdkProgram())('main.py', 'a0')).toBe(
    JSON.stringify(['read', 'sdk-value', 'math', 'sqrt']),
  )
})
test('a changed SDK member cannot keep its old canonical API identity', () => {
  expect(identify(sdkProgram(true))('main.py', 'a0')).toBeUndefined()
})
