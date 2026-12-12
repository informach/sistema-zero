import { expect, test } from 'bun:test'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { type StudioPythonBindings, StudioPythonBindingsSchema } from './python-bindings'
import { prepareStudioPythonNamespace } from './python-namespace'
import { StudioPythonSdkNamespaceRequiredError } from './python-namespace-demand'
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

test('object member initializers stay opaque without discarding the module graph', () => {
  const facts = graph('pen')
  facts.symbols.push({ ...structuredClone(facts.symbols[0]!), id: 'b1', name: 'move' })
  facts.namespace!.events.push({ kind: 'alias', binding: 'b1', source: ['pen', 'forward'] })
  const namespace = prepareStudioPythonNamespace({
    ...input(),
    files: [{ path: 'main.py', bindings: facts }],
  })
  expect(namespace.lookup({ module: '__main__', path: ['move'] })).toMatchObject({
    status: 'candidate',
    storage: { name: 'move', binding: 'b1' },
    value: { kind: 'unknown' },
  })
  expect(namespace.lookup({ module: '__main__', path: ['pen'] })).toMatchObject({
    status: 'candidate',
    value: { kind: 'declaration', name: 'pen' },
  })
  expect(() => namespace.lookup({ module: '__main__', path: ['pen', 'forward'] })).toThrow(
    ProjectSymbolResolutionError,
  )
})

test('only bare global lookup uses the captured builtin table; module members stay exact', () => {
  const raw = input()
  raw.sdk.modules = [
    {
      name: 'builtins',
      kind: 'module',
      preloaded: true,
      members: [{ name: 'range', module: null }],
      starExports: 'public',
    },
  ]
  raw.sdk.builtins = [{ name: 'steps', target: { module: 'builtins', member: 'range' } }]
  const projected = prepareStudioPythonNamespace(raw)
  expect(projected.lookup({ module: '__main__', path: ['steps'] }).status).toBe(
    'missing-declaration',
  )
  const result = projected.lookupGlobal({ module: '__main__', name: 'steps' })
  expect(result).toMatchObject({
    status: 'candidate',
    context: { revision, runtimeManifestSha256: pin },
    value: { kind: 'external', module: 'builtins', name: 'range' },
    storage: { module: '__main__', file: 'main.py', name: 'steps', binding: null, event: null },
  })
  if (result.status !== 'candidate') throw new Error('Captured builtin required')
  result.storage.name = 'changed'
  if (result.value.kind === 'external') result.value.name = 'changed'
  expect(projected.lookupGlobal({ module: '__main__', name: 'steps' })).toMatchObject({
    value: { kind: 'external', module: 'builtins', name: 'range' },
    storage: { name: 'steps' },
  })
  expect(projected.lookupGlobal({ module: '__main__', name: 'not_captured' }).status).toBe(
    'missing-declaration',
  )
  expect(projected.lookupGlobal({ module: 'builtins', name: 'steps' }).status).toBe(
    'missing-declaration',
  )
})

test('project global shadows, including opaque writes, never borrow the SDK builtin identity', () => {
  for (const opaque of [false, true]) {
    const raw = input()
    const facts = graph('steps')
    if (!facts.namespace) throw new Error('Namespace facts required')
    if (opaque) facts.namespace.unstable = ['b0']
    raw.files = [{ path: 'main.py', bindings: facts }]
    raw.sdk.modules = [
      {
        name: 'builtins',
        kind: 'module',
        preloaded: true,
        members: [{ name: 'range', module: null }],
        starExports: 'public',
      },
    ]
    raw.sdk.builtins = [{ name: 'steps', target: { module: 'builtins', member: 'range' } }]
    expect(
      prepareStudioPythonNamespace(raw).lookupGlobal({ module: '__main__', name: 'steps' }),
    ).toMatchObject({
      status: 'candidate',
      value: { kind: opaque ? 'unknown' : 'declaration' },
      storage: { binding: 'b0' },
    })
  }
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

function imported(module: string, member?: string) {
  const facts = graph('chosen')
  facts.symbols[0]!.kinds = ['import']
  facts.imports = [
    member
      ? { kind: 'member', scope: 's0', binding: 'b0', module, level: 0, imported: member }
      : { kind: 'module', scope: 's0', binding: 'b0', module, bound: 'module' },
  ]
  facts.namespace!.events = [{ kind: 'import', index: 0 }]
  return facts
}
function discovery(
  facts: StudioPythonBindings,
  sdkContract = sdk(),
  extra: { path: string; bindings: StudioPythonBindings }[] = [],
) {
  return prepareStudioPythonNamespace({
    ...input(),
    discoverSdk: true,
    files: [{ path: 'main.py', bindings: facts }, ...extra],
    sdk: sdkContract,
  })
}
function demand(run: () => unknown, module: string) {
  try {
    run()
    throw new Error('SDK demand required')
  } catch (error) {
    expect(error).toBeInstanceOf(StudioPythonSdkNamespaceRequiredError)
    if (!(error instanceof StudioPythonSdkNamespaceRequiredError)) throw error
    expect(error.module).toBe(module)
  }
}

test('private discovery requests the full external import, while reached own modules remain source declarations', () => {
  demand(() => discovery(imported('external.child')), 'external.child')
  const own = discovery(imported('helper', 'value'), sdk(), [
    { path: 'helper.py', bindings: graph() },
  ])
  expect(own.lookup({ module: '__main__', path: ['chosen'] })).toMatchObject({
    status: 'candidate',
    value: { kind: 'declaration', file: 'helper.py', name: 'value' },
  })
  demand(
    () => discovery(imported('helper'), sdk(), [{ path: 'helper.py', bindings: imported('math') }]),
    'math',
  )
})

test('from SDK value imports request only the provider; a missing package attribute requests the submodule', () => {
  demand(() => discovery(imported('math', 'sqrt')), 'math')
  const math: StudioPythonNamespaceSdk = {
    ...sdk(),
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: false,
        members: [{ name: 'sqrt', module: null }],
        starExports: 'public',
      },
    ],
  }
  expect(
    discovery(imported('math', 'sqrt'), math).lookup({ module: '__main__', path: ['chosen'] }),
  ).toMatchObject({ value: { kind: 'external', module: 'math', name: 'sqrt' } })
  const pkg: StudioPythonNamespaceSdk = {
    ...sdk(),
    modules: [
      { name: 'pkg', kind: 'package', preloaded: false, members: [], starExports: 'public' },
    ],
  }
  demand(() => discovery(imported('pkg', 'child'), pkg), 'pkg.child')
  expect(() => discovery(imported('math', 'missing'), math)).toThrow(ProjectSymbolResolutionError)
  try {
    discovery(imported('math', 'missing'), math)
  } catch (error) {
    expect(error).not.toBeInstanceOf(StudioPythonSdkNamespaceRequiredError)
  }
})

test('opaque module shells request their own inventory when dereferenced; absent ordinary values are not guessed', () => {
  const contract: StudioPythonNamespaceSdk = {
    ...sdk(),
    modules: [
      {
        name: 'pkg',
        kind: 'package',
        preloaded: false,
        members: [{ name: 'child', module: 'pkg.child' }],
        starExports: 'public',
      },
      { name: 'pkg.child', kind: 'module', preloaded: false, members: null, starExports: null },
    ],
  }
  const projected = discovery(imported('pkg', 'child'), contract)
  demand(() => projected.lookup({ module: '__main__', path: ['chosen', 'work'] }), 'pkg.child')
})

test('bare own namespace portions require original SDK discovery before a concrete SDK package can be excluded', () => {
  demand(
    () => discovery(imported('pkg.child'), sdk(), [{ path: 'pkg/child.py', bindings: graph() }]),
    'pkg',
  )
  const contract: StudioPythonNamespaceSdk = {
    ...sdk(),
    modules: [
      { name: 'pkg', kind: 'namespace', preloaded: false, members: [], starExports: 'public' },
    ],
  }
  const projected = discovery(imported('pkg.child'), contract, [
    { path: 'pkg/child.py', bindings: graph() },
  ])
  expect(projected.lookup({ module: '__main__', path: ['chosen', 'value'] })).toMatchObject({
    value: { kind: 'declaration', file: 'pkg/child.py' },
  })
})

test('already captured preloads outrank own files; dynamic import state remains a technical refusal, not another SDK request', () => {
  const contract: StudioPythonNamespaceSdk = {
    ...sdk(),
    modules: [
      {
        name: 'helper',
        kind: 'module',
        preloaded: true,
        members: [{ name: 'value', module: null }],
        starExports: 'public',
      },
    ],
  }
  expect(
    discovery(imported('helper', 'value'), contract, [
      { path: 'helper.py', bindings: graph() },
    ]).lookup({ module: '__main__', path: ['chosen'] }),
  ).toMatchObject({ value: { kind: 'external', module: 'helper', name: 'value' } })
  const facts = imported('math')
  facts.namespace!.issues = ['import-state']
  try {
    discovery(facts)
    throw new Error('Refusal required')
  } catch (error) {
    expect(error).toBeInstanceOf(ProjectSymbolResolutionError)
    expect(error).not.toBeInstanceOf(StudioPythonSdkNamespaceRequiredError)
  }
})

test('member snapshots expose only reached dictionary slots and cannot mutate the projection', () => {
  const projected = prepareStudioPythonNamespace(input())
  const first = projected.members('__main__')
  expect(first).toMatchObject([
    { name: 'value', storage: { binding: 'b0' }, value: { kind: 'declaration' } },
  ])
  first[0]!.name = 'changed'
  first[0]!.storage.binding = 'b999'
  if (first[0]!.value.kind === 'declaration') first[0]!.value.name = 'changed'
  first.length = 0
  expect(projected.members('__main__')).toMatchObject([
    { name: 'value', storage: { binding: 'b0' }, value: { name: 'value' } },
  ])
  expect(() => projected.members('not_loaded')).toThrow(ProjectSymbolResolutionError)
})
