import { expect, test } from 'bun:test'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPythonBindingsSchema } from './python-bindings'
import { prepareStudioPythonImportIdentities } from './python-import-roles'
import {
  prepareStudioPythonImportCandidates,
  prepareStudioPythonNamespace,
} from './python-namespace'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from './python-runtime-features'
import {
  prepareStudioPythonRoleResolution,
  StudioPythonImportIdentityRequiredError,
} from './python-symbol-roles'

// Controlled graph/SDK metadata; the image smoke separately uses the real SDK.
function main(modules: string[], member?: string) {
  return StudioPythonBindingsSchema.parse({
    version: 2,
    status: 'complete',
    issues: [],
    calls: [],
    scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
    symbols: [
      {
        id: 'b0',
        scope: 's0',
        name: 'alias',
        kinds: ['import'],
        reads: 1,
        writes: modules.length,
        definitions: modules.map(() => ({
          kind: 'import',
          scope: 's0',
          category: 'import',
          tokens: [['shape', 'a'.repeat(64)]],
        })),
      },
    ],
    imports: modules.map((module) =>
      member
        ? { kind: 'member', scope: 's0', binding: 'b0', module, level: 0, imported: member }
        : { kind: 'module', scope: 's0', binding: 'b0', module, bound: 'module' },
    ),
    namespace: {
      version: 1,
      all: null,
      issues: [],
      reservedImports: [],
      mutations: [],
      unstable: [],
      events: modules.map((_, index) => ({ kind: 'import', index })),
    },
  })
}
function build(graph = main(['math'], 'sqrt'), wrapper = false, deferred = false) {
  const files = [{ path: 'main.py', bindings: graph }]
  const prepare = deferred ? prepareStudioPythonImportCandidates : prepareStudioPythonNamespace
  const namespace = prepare({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    entrypoint: 'main.py',
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    files,
    directories: [],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      mainGlobals: [],
      builtins: [],
      modules: [
        {
          name: 'math',
          kind: 'module',
          preloaded: false,
          members: [{ name: 'sqrt', module: null }],
          starExports: 'public',
        },
        {
          name: 'cmath',
          kind: 'module',
          preloaded: false,
          members: [{ name: 'sqrt', module: null }],
          starExports: 'public',
        },
        ...(wrapper
          ? [
              {
                name: 'wrapper',
                kind: 'module' as const,
                preloaded: false,
                members: [
                  { name: 'sqrt', module: null, origin: { module: 'math', member: 'sqrt' } },
                ],
                starExports: 'public' as const,
              },
            ]
          : []),
      ],
    },
  })
  return { files, namespace }
}
const identities = (input: ReturnType<typeof build>) =>
  prepareStudioPythonImportIdentities({
    ...input,
    fileRole: (path) => path,
    declarationRole: (request) => request,
  })

function localImport() {
  const graph = main(['math'], 'sqrt')
  graph.scopes.push({ id: 's1', parent: 's0', kind: 'function', name: 'draw', line: 1 })
  graph.symbols[0]!.scope = 's1'
  graph.symbols[0]!.definitions[0]!.scope = 's1'
  graph.imports[0]!.scope = 's1'
  graph.namespace!.events = []
  return graph
}

test('deferred function imports use their captured canonical identity without creating a global binding', () => {
  const graph = localImport()
  expect(() => identities(build(graph))('main.py', 'b0')).toThrow(ProjectSymbolResolutionError)
  const input = build(graph, false, true)
  expect(identities(input)('main.py', 'b0')).toEqual([
    JSON.stringify(['sdk-value', 'math', 'sqrt']),
  ])
  expect(input.namespace.lookup({ module: '__main__', path: ['alias'] }).status).toBe(
    'missing-declaration',
  )
})

test('a local import edge requires an explicit deferred origin and its native function scope', () => {
  const input = build(localImport(), false, true)
  const edges = input.namespace.importGraph()
  for (const edge of edges) delete edge.deferred
  expect(() =>
    identities({ ...input, namespace: { ...input.namespace, importGraph: () => edges } })(
      'main.py',
      'b0',
    ),
  ).toThrow(ProjectSymbolResolutionError)
})

test('a deferred tag cannot relabel a native module initializer import as a function import', () => {
  const input = build()
  const edges = input.namespace.importGraph().map((edge) => ({ ...edge, deferred: true as const }))
  expect(() =>
    identities({ ...input, namespace: { ...input.namespace, importGraph: () => edges } })(
      'main.py',
      'b0',
    ),
  ).toThrow(ProjectSymbolResolutionError)
})

test('curated SDK export aliases have the same canonical identity without comparing scalar values', () => {
  const left = identities(build())
  const right = identities(build(main(['wrapper'], 'sqrt'), true))
  expect(left('main.py', 'b0')).toEqual(right('main.py', 'b0'))
  expect(left('main.py', 'b0')).toEqual([JSON.stringify(['sdk-value', 'math', 'sqrt'])])
})

test('each repeated import occurrence keeps its own ordered identity instead of reading the final alias', () => {
  const identify = identities(build(main(['math', 'cmath'])))
  expect(identify('main.py', 'b0')).toEqual([
    JSON.stringify(['sdk-module', 'math']),
    JSON.stringify(['sdk-module', 'cmath']),
  ])
  const copy = identify('main.py', 'b0')
  copy[0] = 'changed'
  expect(identify('main.py', 'b0')[0]).toBe(JSON.stringify(['sdk-module', 'math']))
})

test('a missing namespace or a missing binding cannot fall back to written import names', () => {
  const input = build()
  const identify = prepareStudioPythonImportIdentities({
    files: input.files,
    fileRole: (path) => path,
    declarationRole: (request) => request,
  })
  expect(() => identify('main.py', 'b0')).toThrow(StudioPythonImportIdentityRequiredError)
  expect(() => identities(input)('main.py', 'b9')).toThrow(ProjectSymbolResolutionError)
})

test('later rebinding does not replace the original import-time evidence', () => {
  const graph = main(['math'])
  if (!graph.namespace) throw new Error('Namespace required')
  graph.namespace.events.push({ kind: 'unknown', bindings: ['b0'] })
  const input = build(graph)
  expect(input.namespace.lookup({ module: '__main__', path: ['alias'] })).toMatchObject({
    value: { kind: 'unknown' },
  })
  expect(identities(input)('main.py', 'b0')).toEqual([JSON.stringify(['sdk-module', 'math'])])
})

test('a module with the old SDK spelling is identified as project source when it shadows the SDK', () => {
  const graph = main(['math'], 'sqrt')
  const own = main([])
  own.symbols = [
    {
      id: 'b0',
      scope: 's0',
      name: 'sqrt',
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
  ]
  if (!own.namespace) throw new Error('Namespace required')
  own.namespace.events = [{ kind: 'binding', binding: 'b0' }]
  const files = [
    { path: 'main.py', bindings: graph },
    { path: 'math.py', bindings: own },
  ]
  const namespace = prepareStudioPythonNamespace({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    entrypoint: 'main.py',
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    files,
    directories: [],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      mainGlobals: [],
      builtins: [],
      modules: [
        {
          name: 'math',
          kind: 'module',
          preloaded: false,
          members: [{ name: 'sqrt', module: null }],
          starExports: 'public',
        },
      ],
    },
  })
  const identify = prepareStudioPythonImportIdentities({
    files,
    namespace,
    fileRole: (path) => path,
    declarationRole: (request) => request,
  })
  expect(identify('main.py', 'b0')).toEqual([JSON.stringify(['project-value', 'math.py', 'b0'])])
  expect(identify('main.py', 'b0')).not.toEqual(identities(build())('main.py', 'b0'))
})

test('a source-visible SDK mutation cannot acquire the old nominal API identity', () => {
  const graph = main(['math', 'math'], 'sqrt')
  graph.imports[0] = { kind: 'module', scope: 's0', binding: 'b0', module: 'math', bound: 'module' }
  graph.imports[1] = {
    kind: 'member',
    scope: 's0',
    binding: 'b1',
    module: 'math',
    level: 0,
    imported: 'sqrt',
  }
  const first = graph.symbols[0]
  if (!first || !graph.namespace) throw new Error('Facts required')
  first.definitions = first.definitions.slice(0, 1)
  graph.symbols.push({ ...structuredClone(first), id: 'b1', name: 'second' })
  graph.namespace.events = [
    { kind: 'import', index: 0 },
    { kind: 'mutation', path: ['alias', 'sqrt'] },
    { kind: 'import', index: 1 },
  ]
  expect(() => identities(build(graph))('main.py', 'b1')).toThrow(ProjectSymbolResolutionError)
})

test('recursive identity callbacks fail technically and leave the resolver reusable', () => {
  const graph = main(['math'])
  graph.symbols.push({
    id: 'b1',
    scope: 's0',
    name: 'fn',
    kinds: ['function'],
    reads: 0,
    writes: 1,
    definitions: [
      {
        kind: 'function',
        scope: 's0',
        category: 'function',
        tokens: [
          ['binding', 'b0'],
          ['shape', 'c'.repeat(64)],
        ],
      },
    ],
  })
  let recurse = true
  let resolve: ReturnType<typeof prepareStudioPythonRoleResolution> | undefined
  resolve = prepareStudioPythonRoleResolution({
    current: [{ path: 'main.py', bindings: graph }],
    references: [[{ path: 'main.py', bindings: graph }]],
    importIdentity: () => {
      if (recurse) {
        if (!resolve) throw new Error('Resolver required')
        resolve({ file: 'main.py', name: 'fn', kind: 'function' })
      }
      return [JSON.stringify(['sdk-module', 'math'])]
    },
  })
  expect(() => resolve?.({ file: 'main.py', name: 'fn', kind: 'function' })).toThrow(
    ProjectSymbolResolutionError,
  )
  recurse = false
  expect(resolve({ file: 'main.py', name: 'fn', kind: 'function' })).toMatchObject({
    status: 'mapped',
    name: 'fn',
  })
})
