import { expect, test } from 'bun:test'
import { StudioPythonBindingsSchema } from './python-bindings'
import {
  prepareStudioPythonFileRoles,
  StudioPythonFileNamespaceRequiredError,
} from './python-file-roles'
import { prepareStudioPythonNamespace } from './python-namespace'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from './python-runtime-features'

// Controlled wire facts, not a native parser or a runtime-correctness proof.
function facts(imports: string[] = [], shape?: string) {
  return StudioPythonBindingsSchema.parse({
    version: 2,
    status: 'complete',
    issues: [],
    calls: [],
    scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
    imports: imports.map((module, index) => ({
      kind: 'module',
      scope: 's0',
      binding: `b${index}`,
      module,
      bound: 'module',
    })),
    symbols: [
      ...imports.map((_, index) => ({
        id: `b${index}`,
        scope: 's0',
        name: `alias${index}`,
        kinds: ['import'],
        reads: 0,
        writes: 1,
        definitions: [],
      })),
      ...(shape
        ? [
            {
              id: `b${imports.length}`,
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
                  tokens: [['shape', shape.repeat(64)]],
                },
              ],
            },
          ]
        : []),
    ],
    namespace: {
      version: 1,
      all: null,
      issues: [],
      reservedImports: [],
      mutations: [],
      unstable: [],
      events: [
        ...imports.map((_, index) => ({ kind: 'import', index })),
        ...(shape ? [{ kind: 'binding', binding: `b${imports.length}` }] : []),
      ],
    },
  })
}
function program(
  entrypoint: string,
  sources: Record<string, ReturnType<typeof facts>>,
  sdkModules = 0,
) {
  const files = Object.entries(sources).map(([path, bindings]) => ({
    path,
    bindings: structuredClone(bindings),
  }))
  const namespace = prepareStudioPythonNamespace({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint,
    files,
    directories: [],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      modules: Array.from({ length: sdkModules }, (_, index) => ({
        name: `sdk_${index}`,
        kind: 'module' as const,
        preloaded: true,
        members: [],
        starExports: 'public' as const,
      })),
      mainGlobals: [],
      builtins: [],
    },
  })
  return { entrypoint, files, namespace }
}
const pair = () => ({
  current: program('play.py', { 'play.py': facts(['calculo']), 'calculo.py': facts([], 'a') }),
  references: [program('main.py', { 'main.py': facts(['helper']), 'helper.py': facts([], 'a') })],
})

test('entrypoint roles use immutable configuration without requesting a namespace or guessing a filename', () => {
  const raw = pair()
  const roles = prepareStudioPythonFileRoles({
    current: { entrypoint: raw.current.entrypoint, files: raw.current.files },
    references: raw.references.map(({ entrypoint, files }) => ({ entrypoint, files })),
  })
  expect(roles.target(0, 'main.py')).toBe('play.py')
  expect(roles.modelFile(0, 'play.py')).toBe('main.py')
  expect(() => roles.target(0, 'helper.py')).toThrow(StudioPythonFileNamespaceRequiredError)
})

test('a uniquely reached helper is mapped after renaming; names and source order never seed identity', () => {
  const roles = prepareStudioPythonFileRoles(pair())
  expect(roles.target(0, 'helper.py')).toBe('calculo.py')
  expect(roles.modelFile(0, 'calculo.py')).toBe('helper.py')
  expect(roles.pairs(0)).toHaveLength(2)
})

test('distinct body profiles separate siblings even when the old physical filenames point to the opposite body', () => {
  const roles = prepareStudioPythonFileRoles({
    current: program('play.py', {
      'play.py': facts(['helper', 'outro']),
      'helper.py': facts([], 'b'),
      'outro.py': facts([], 'a'),
    }),
    references: [
      program('main.py', {
        'main.py': facts(['helper', 'extra']),
        'helper.py': facts([], 'a'),
        'extra.py': facts([], 'b'),
      }),
    ],
  })
  expect(roles.target(0, 'helper.py')).toBe('outro.py')
  expect(roles.target(0, 'extra.py')).toBe('helper.py')
})

test('identical loaded siblings remain ambiguous despite matching old names', () => {
  const roles = prepareStudioPythonFileRoles({
    current: program('play.py', {
      'play.py': facts(['helper', 'outro']),
      'helper.py': facts([], 'a'),
      'outro.py': facts([], 'a'),
    }),
    references: [
      program('main.py', {
        'main.py': facts(['helper', 'extra']),
        'helper.py': facts([], 'a'),
        'extra.py': facts([], 'a'),
      }),
    ],
  })
  expect(roles.target(0, 'helper.py')).toBeUndefined()
  expect(roles.reached(0, 'helper.py')).toBe(true)
  expect(roles.pairs(0)).toHaveLength(1)
})

test('unused decoys are excluded, while a sole dependency can have a different algorithm without being graded correct', () => {
  const roles = prepareStudioPythonFileRoles({
    current: program('play.py', {
      'play.py': facts(['calculo']),
      'calculo.py': facts([], 'b'),
      'helper.py': facts([], 'a'),
    }),
    references: [
      program('main.py', {
        'main.py': facts(['helper']),
        'helper.py': facts([], 'a'),
        'unused.py': facts([], 'a'),
      }),
    ],
  })
  expect(roles.target(0, 'helper.py')).toBe('calculo.py')
  expect(roles.reached(0, 'unused.py')).toBe(false)
  expect(roles.target(0, 'unused.py')).toBeUndefined()
})

test('renamed chains and cycles converge without importing fresh instances or making positional matches', () => {
  const roles = prepareStudioPythonFileRoles({
    current: program('play.py', {
      'play.py': facts(['a1']),
      'a1.py': facts(['a2'], 'a'),
      'a2.py': facts(['a1'], 'b'),
    }),
    references: [
      program('main.py', {
        'main.py': facts(['helper']),
        'helper.py': facts(['extra'], 'a'),
        'extra.py': facts(['helper'], 'b'),
      }),
    ],
  })
  expect(roles.target(0, 'helper.py')).toBe('a1.py')
  expect(roles.target(0, 'extra.py')).toBe('a2.py')
})

test('import-time evidence survives alias rebinding and returned records cannot mutate it', () => {
  const rebound = facts(['calculo'])
  rebound.namespace!.events.push({ kind: 'unknown', bindings: ['b0'] })
  const current = program('play.py', { 'play.py': rebound, 'calculo.py': facts([], 'a') })
  expect(current.namespace.lookup({ module: '__main__', path: ['alias0'] })).toMatchObject({
    value: { kind: 'unknown' },
  })
  const imports = current.namespace.importGraph()
  expect(imports[0]?.loaded.file).toBe('calculo.py')
  imports[0]!.loaded.file = 'changed.py'
  expect(current.namespace.importGraph()[0]?.loaded.file).toBe('calculo.py')
  const roles = prepareStudioPythonFileRoles({ current, references: pair().references })
  current.entrypoint = 'changed.py'
  const result = roles.pairs(0)
  result[0]!.current = 'changed.py'
  expect(roles.target(0, 'main.py')).toBe('play.py')
  expect(roles.target(0, 'helper.py')).toBe('calculo.py')
})

test('invalid references, missing roots and duplicated live file instances are rejected', () => {
  const raw = pair()
  const roles = prepareStudioPythonFileRoles(raw)
  expect(() => roles.target(-1, 'helper.py')).toThrow()
  expect(() => roles.modelFile(4, 'play.py')).toThrow()
  expect(() => prepareStudioPythonFileRoles({ ...raw, references: [] })).toThrow()
  expect(() =>
    prepareStudioPythonFileRoles({ ...raw, current: { ...raw.current, entrypoint: 'missing.py' } }),
  ).toThrow()
  const duplicate = program('play.py', { 'play.py': facts(['play']), 'calculo.py': facts([], 'a') })
  expect(() => prepareStudioPythonFileRoles({ ...raw, current: duplicate }).pairs(0)).toThrow()
})

test('a full valid SDK inventory plus own modules keeps the namespace module budget', () => {
  const roles = prepareStudioPythonFileRoles({
    current: program(
      'play.py',
      { 'play.py': facts(['calculo']), 'calculo.py': facts([], 'a') },
      512,
    ),
    references: [
      program('main.py', { 'main.py': facts(['helper']), 'helper.py': facts([], 'a') }, 512),
    ],
  })
  expect(roles.target(0, 'helper.py')).toBe('calculo.py')
})

test('star exports do not multiply import history or reject a valid projection', () => {
  const bindings = facts()
  bindings.status = 'unsupported'
  bindings.issues = ['star-import']
  bindings.imports = Array.from({ length: 100 }, () => ({
    kind: 'star',
    scope: 's0',
    module: 'sdk',
    level: 0,
  }))
  if (!bindings.namespace) throw new Error('Namespace required')
  bindings.namespace.events = bindings.imports.map((_, index) => ({ kind: 'import', index }))
  const namespace = prepareStudioPythonNamespace({
    revision: 'b'.repeat(64),
    runtimeManifestSha256: 'a'.repeat(64),
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: 'main.py',
    directories: [],
    files: [{ path: 'main.py', bindings }],
    sdk: {
      runtimeManifestSha256: 'a'.repeat(64),
      projectRevision: 'b'.repeat(64),
      mainGlobals: [],
      builtins: [],
      modules: [
        {
          name: 'sdk',
          kind: 'module',
          preloaded: false,
          starExports: 'public',
          members: Array.from({ length: 256 }, (_, index) => ({
            name: `value${index}`,
            module: null,
          })),
        },
      ],
    },
  })
  expect(namespace.importGraph()).toHaveLength(100)
  expect(namespace.lookup({ module: '__main__', path: ['value255'] })).toMatchObject({
    value: { kind: 'external', module: 'sdk', name: 'value255' },
  })
})

test('package initializers follow their renamed children even when initializer bodies are identical', () => {
  const roles = prepareStudioPythonFileRoles({
    current: program('play.py', {
      'play.py': facts(['dos.work', 'uno.work']),
      'dos/__init__.py': facts(),
      'dos/work.py': facts([], 'b'),
      'uno/__init__.py': facts(),
      'uno/work.py': facts([], 'a'),
    }),
    references: [
      program('main.py', {
        'main.py': facts(['one.work', 'two.work']),
        'one/__init__.py': facts(),
        'one/work.py': facts([], 'a'),
        'two/__init__.py': facts(),
        'two/work.py': facts([], 'b'),
      }),
    ],
  })
  expect(roles.target(0, 'one/__init__.py')).toBe('uno/__init__.py')
  expect(roles.target(0, 'two/__init__.py')).toBe('dos/__init__.py')
  expect(roles.target(0, 'one/work.py')).toBe('uno/work.py')
})
