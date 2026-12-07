import { expect, test } from 'bun:test'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { type StudioPythonBindings, StudioPythonBindingsSchema } from './python-bindings'
import { prepareStudioPythonNamespace } from './python-namespace'
import {
  type StudioPythonNamespaceSdk,
  StudioPythonNamespaceSdkSchema,
} from './python-namespace-sdk'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from './python-runtime-features'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const pin = 'a'.repeat(64),
  revision = 'b'.repeat(64)
const sdk = (): StudioPythonNamespaceSdk => ({
  runtimeManifestSha256: pin,
  projectRevision: revision,
  modules: [],
  mainGlobals: [],
  builtins: [],
})
const graph = (name = 'value'): StudioPythonBindings =>
  StudioPythonBindingsSchema.parse({
    version: 2,
    status: 'complete',
    issues: [],
    imports: [],
    calls: [],
    scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
    symbols: [
      { id: 'b0', scope: 's0', name, kinds: ['variable'], reads: 0, writes: 1, definitions: [] },
    ],
    namespace: {
      version: 1,
      all: null,
      issues: [],
      events: [{ kind: 'binding', binding: 'b0' }],
      reservedImports: [],
      mutations: [],
      unstable: [],
    },
  })
const input = () => ({
  revision,
  runtimeManifestSha256: pin,
  compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
  entrypoint: 'main.py',
  files: [{ path: 'main.py', bindings: graph() }],
  directories: [],
  sdk: sdk(),
})

test('projection detaches inputs and returned paths/storage/origins without a grading flag', () => {
  const raw = input()
  const projected = prepareStudioPythonNamespace(raw)
  raw.files[0]!.bindings.symbols[0]!.name = 'changed'
  raw.sdk.modules.push({
    name: 'other',
    kind: 'module',
    preloaded: true,
    members: [],
    starExports: 'public',
  })
  const result = projected.lookup({ module: '__main__', path: ['value'] })
  expect(result.status).toBe('candidate')
  if (result.status !== 'candidate') throw new Error('Candidate required')
  expect(result.storage).toEqual({
    module: '__main__',
    file: 'main.py',
    name: 'value',
    binding: 'b0',
    event: 0,
  })
  result.access.path.length = 0
  result.storage.name = 'changed'
  if (result.value.kind === 'declaration') result.value.name = 'changed'
  expect(projected.lookup({ module: '__main__', path: ['value'] })).toMatchObject({
    status: 'candidate',
    value: { name: 'value' },
    storage: { name: 'value' },
    access: { path: ['value'] },
    context: { revision, runtimeManifestSha256: pin },
  })
  expect(projected.modules().some((module) => module.module === 'other')).toBe(false)
  expect(result).not.toHaveProperty('passed')
})

test('absence of a declaration is not a runtime-absence or correctness verdict', () => {
  expect(
    prepareStudioPythonNamespace(input()).lookup({ module: '__main__', path: ['missing'] }),
  ).toEqual({
    status: 'missing-declaration',
    context: { revision, runtimeManifestSha256: pin },
    access: { module: '__main__', path: ['missing'] },
  })
})

test('compiler capability and original execution SDK pin are independent required fences', () => {
  expect(() => prepareStudioPythonNamespace({ ...input(), compilerFeatures: [] })).toThrow(
    ProjectSymbolResolutionError,
  )
  expect(() =>
    prepareStudioPythonNamespace({
      ...input(),
      sdk: { ...sdk(), runtimeManifestSha256: 'c'.repeat(64) },
    }),
  ).toThrow(ProjectSymbolResolutionError)
  expect(() =>
    prepareStudioPythonNamespace({
      ...input(),
      sdk: { ...sdk(), projectRevision: 'c'.repeat(64) },
    }),
  ).toThrow(ProjectSymbolResolutionError)
  const old = graph()
  delete old.namespace
  expect(() =>
    prepareStudioPythonNamespace({ ...input(), files: [{ path: 'main.py', bindings: old }] }),
  ).toThrow(ProjectSymbolResolutionError)
})

test('only declared imports are reached; lookup cannot load an unused source or execute a stub', () => {
  const old = graph()
  delete old.namespace
  const oldStub = graph()
  delete oldStub.namespace
  const projected = prepareStudioPythonNamespace({
    ...input(),
    files: [
      ...input().files,
      { path: 'unused.py', bindings: old },
      { path: 'stub.pyi', bindings: oldStub },
      { path: 'assets/image.png' },
    ],
    directories: ['empty'],
  })
  expect(projected.modules().map((module) => module.module)).toEqual(['__main__'])
  expect(() => projected.lookup({ module: 'unused', path: ['value'] })).toThrow(
    ProjectSymbolResolutionError,
  )
  expect(projected.modules().map((module) => module.module)).toEqual(['__main__'])
})

test('function writes do not erase a legitimate global storage slot or invent its value', () => {
  const facts = graph()
  facts.namespace!.unstable = ['b0']
  const projected = prepareStudioPythonNamespace({
    ...input(),
    files: [{ path: 'main.py', bindings: facts }],
  })
  expect(projected.lookup({ module: '__main__', path: ['value'] })).toMatchObject({
    status: 'candidate',
    storage: { binding: 'b0', name: 'value' },
    value: { kind: 'unknown' },
  })
})

test('unknown/reflected namespaces are technical and import-path state is never guessed', () => {
  for (const issue of ['dynamic-namespace', 'import-state', 'conditional-star'] as const) {
    const facts = graph()
    facts.namespace!.issues = [issue]
    const run = () =>
      prepareStudioPythonNamespace({
        ...input(),
        files: [{ path: 'main.py', bindings: facts }],
      }).lookup({ module: '__main__', path: ['value'] })
    expect(run).toThrow(ProjectSymbolResolutionError)
  }
  const facts = graph('__path__')
  expect(() =>
    prepareStudioPythonNamespace({ ...input(), files: [{ path: 'main.py', bindings: facts }] }),
  ).toThrow(ProjectSymbolResolutionError)
})

test('SDK contract rejects duplicate/foreign APIs and cannot take over __main__', () => {
  const module = {
    name: 'bridge',
    kind: 'module' as const,
    preloaded: true,
    members: [{ name: 'act', module: null }],
    starExports: ['act'],
  }
  expect(
    StudioPythonNamespaceSdkSchema.safeParse({
      ...sdk(),
      modules: [module],
      mainGlobals: [{ name: 'go', target: { module: 'bridge', member: 'act' } }],
    }).success,
  ).toBe(true)
  for (const raw of [
    { ...sdk(), modules: [module, module] },
    { ...sdk(), modules: [{ ...module, name: '__main__' }] },
    { ...sdk(), modules: [{ ...module, name: 'bridge.child' }] },
    {
      ...sdk(),
      modules: [module],
      mainGlobals: [{ name: 'go', target: { module: 'bridge', member: 'missing' } }],
    },
    { ...sdk(), modules: [{ ...module, members: [{ name: 'act', module: 'missing' }] }] },
    { ...sdk(), modules: [{ ...module, starExports: ['act', 'act'] }] },
    {
      ...sdk(),
      modules: [
        {
          ...module,
          members: [
            { name: 'act', module: null },
            { name: 'act', module: null },
          ],
        },
      ],
    },
  ])
    expect(StudioPythonNamespaceSdkSchema.safeParse(raw).success).toBe(false)
})

test('closed budgets, duplicate paths, misplaced facts and cyclic inputs fail before resolution', () => {
  expect(() =>
    prepareStudioPythonNamespace({
      ...input(),
      files: Array.from({ length: 81 }, (_, index) => ({
        path: `module${index}.py`,
        bindings: graph(),
      })),
    }),
  ).toThrow(ProjectStructureAnalysisLimitError)
  expect(() =>
    prepareStudioPythonNamespace({ ...input(), files: [...input().files, ...input().files] }),
  ).toThrow(ProjectSymbolResolutionError)
  expect(() =>
    prepareStudioPythonNamespace({
      ...input(),
      files: [...input().files, { path: 'text.txt', bindings: graph() }],
    }),
  ).toThrow(ProjectSymbolResolutionError)
  const projected = prepareStudioPythonNamespace(input())
  expect(() =>
    projected.lookup({ module: '__main__', path: Array(limits.bindingDepth + 1).fill('value') }),
  ).toThrow(ProjectStructureAnalysisLimitError)
  const raw = input()
  Reflect.set(raw.sdk, 'cycle', raw)
  expect(() => prepareStudioPythonNamespace(raw)).toThrow(ProjectSymbolResolutionError)
})

test('SDK cached aliases preserve canonical identity and require an explicit loaded parent attribute', () => {
  const modules: StudioPythonNamespaceSdk['modules'] = [
    {
      name: 'bridge',
      kind: 'module',
      preloaded: true,
      members: [{ name: 'nested', module: 'implementation' }],
      starExports: 'public',
    },
    { name: 'implementation', kind: 'module', preloaded: true, members: [], starExports: 'public' },
  ]
  expect(
    StudioPythonNamespaceSdkSchema.safeParse({
      ...sdk(),
      modules,
      cacheAliases: [{ name: 'bridge.nested', module: 'implementation' }],
    }).success,
  ).toBe(true)
  for (const cacheAliases of [
    [{ name: '__main__', module: 'implementation' }],
    [{ name: 'bridge', module: 'implementation' }],
    [{ name: 'bridge.missing', module: 'implementation' }],
    [{ name: 'alias', module: 'missing' }],
    [
      { name: 'alias', module: 'implementation' },
      { name: 'alias', module: 'implementation' },
    ],
  ])
    expect(
      StudioPythonNamespaceSdkSchema.safeParse({ ...sdk(), modules, cacheAliases }).success,
    ).toBe(false)
})
