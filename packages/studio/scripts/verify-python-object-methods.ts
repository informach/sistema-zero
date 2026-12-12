import assert from 'node:assert/strict'
import { z } from 'zod'
import { ProjectSymbolResolutionError } from '../../core/src/learning/project-symbol-resolution'
import { prepareStudioPythonAccessIdentities } from '../../core/src/studio/python-access-roles'
import { StudioPythonBindingsSchema } from '../../core/src/studio/python-bindings'
import { prepareStudioPythonConcepts } from '../../core/src/studio/python-concepts'
import { prepareStudioPythonImportIdentities } from '../../core/src/studio/python-import-roles'
import {
  prepareStudioPythonImportCandidates,
  prepareStudioPythonNamespace,
} from '../../core/src/studio/python-namespace'
import { StudioPythonNamespaceSdkSchema } from '../../core/src/studio/python-namespace-sdk'
import {
  prepareStudioPythonObjectAnalysis,
  prepareStudioPythonObjectMethods,
} from '../../core/src/studio/python-object-methods'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from '../../core/src/studio/python-runtime-features'
import { StudioPythonStructureFactsSchema } from '../../core/src/studio/python-structure'
import { prepareStudioPythonRoleResolution } from '../../core/src/studio/python-symbol-roles'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Native qualification runs only in GitHub.')
const revision = 'a'.repeat(64),
  pin = 'b'.repeat(64)
const sdk = StudioPythonNamespaceSdkSchema.parse({
  projectRevision: revision,
  runtimeManifestSha256: pin,
  mainGlobals: [],
  builtins: [],
  modules: ['turtle', 'other'].map((name) => ({
    name,
    kind: 'module',
    preloaded: false,
    starExports: 'public',
    members: [{ name: 'Turtle', module: null }],
  })),
  classes: {
    version: 1,
    items: ['turtle', 'other'].map((module) => ({
      module,
      member: 'Turtle',
      methods: [
        { name: 'forward', canonical: 'forward' },
        { name: 'fd', canonical: 'forward' },
        { name: 'back', canonical: 'back' },
        { name: 'backward', canonical: 'back' },
        { name: 'dot', canonical: 'dot' },
      ],
    })),
  },
})
sdk.modules.push(
  {
    name: 'builtins',
    kind: 'module',
    preloaded: true,
    starExports: 'public',
    members: ['range', 'eval'].map((name) => ({ name, module: null })),
  },
  {
    name: 'math',
    kind: 'module',
    preloaded: false,
    starExports: 'public',
    members: [{ name: 'sqrt', module: null }],
  },
  {
    name: 'sys',
    kind: 'module',
    preloaded: false,
    starExports: 'public',
    members: [{ name: 'path', module: null }],
  },
  {
    name: 'toolkit',
    kind: 'package',
    preloaded: false,
    starExports: 'public',
    members: [{ name: 'pen', module: 'toolkit.pen' }],
  },
  {
    name: 'toolkit.pen',
    kind: 'module',
    preloaded: false,
    starExports: 'public',
    members: [{ name: 'Turtle', module: null, origin: { module: 'turtle', member: 'Turtle' } }],
  },
)
sdk.builtins = ['range', 'steps'].map((name) => ({
  name,
  target: { module: 'builtins', member: 'range' },
}))
sdk.builtins.push({ name: 'run_code', target: { module: 'builtins', member: 'eval' } })
const fixtures = z
  .array(
    z.strictObject({
      name: z.string(),
      files: z.array(z.strictObject({ path: z.string(), bindings: StudioPythonBindingsSchema })),
      structures: z.array(
        z.strictObject({ path: z.string(), structure: StudioPythonStructureFactsSchema }),
      ),
      query: z.strictObject({ file: z.string(), name: z.string(), path: z.array(z.string()) }),
      expected: z.string().nullable(),
      owner: z.string(),
      deferred: z.boolean(),
      preloaded: z.boolean(),
    }),
  )
  .min(68)
  .parse(await Bun.file(process.argv[2] ?? '').json())
let checked = 0
const preparedRoles = new Map<
  string,
  {
    files: (typeof fixtures)[number]['files']
    identifyAccess: ReturnType<typeof prepareStudioPythonAccessIdentities>
    identifyImport: ReturnType<typeof prepareStudioPythonImportIdentities>
    objects: ReturnType<typeof prepareStudioPythonObjectAnalysis>
  }
>()
function verifyFixture(fixture: (typeof fixtures)[number]) {
  const source = fixture.files.find((file) => file.path === fixture.query.file)
  assert.ok(source, fixture.name)
  const matching = source.bindings.calls.flatMap((call, index) =>
    call.name === fixture.query.name &&
    JSON.stringify(call.path) === JSON.stringify(fixture.query.path)
      ? [index]
      : [],
  )
  assert.equal(matching.length, 1, `Unique query: ${fixture.name}`)
  const index = matching[0]
  assert.notEqual(index, undefined, fixture.name)
  const prepare = () => {
    const fixtureSdk = StudioPythonNamespaceSdkSchema.parse({
      ...sdk,
      modules: sdk.modules.map((module) => ({
        ...module,
        preloaded: (module.name === 'turtle' && fixture.preloaded) || module.preloaded,
      })),
    })
    const input = {
      revision,
      runtimeManifestSha256: pin,
      compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
      entrypoint: 'main.py',
      files: fixture.files,
      directories: [],
      sdk: fixtureSdk,
    }
    const regular = prepareStudioPythonNamespace(input)
    const before = {
      modules: regular.modules(),
      imports: regular.importGraph(),
      members: regular.members('__main__'),
    }
    const namespace = fixture.deferred ? prepareStudioPythonImportCandidates(input) : regular
    assert.deepEqual(
      {
        modules: regular.modules(),
        imports: regular.importGraph(),
        members: regular.members('__main__'),
      },
      before,
      `Independent projection: ${fixture.name}`,
    )
    assert.equal(
      regular.importGraph().some((edge) => edge.deferred),
      false,
    )
    const expectedImports: Record<string, string[]> = {
      'deferred-module-import': ['sdk-module', 'turtle'],
      'deferred-member-import': ['sdk-value', 'turtle', 'Turtle'],
      'deferred-dotted-root': ['sdk-module', 'toolkit'],
      'deferred-dotted-as': ['sdk-module', 'toolkit.pen'],
    }
    const expected = expectedImports[fixture.name]
    if (expected) {
      const file = fixture.files.find((file) => file.path === 'main.py')
      const native = file?.bindings.imports[0]
      assert.ok(native && native.kind !== 'star')
      const identify = prepareStudioPythonImportIdentities({
        files: fixture.files,
        namespace,
        fileRole: (path) => path,
        declarationRole: (request) => request,
      })
      assert.deepEqual(identify('main.py', native.binding), [JSON.stringify(expected)])
    }
    for (const edge of namespace.importGraph())
      if (edge.deferred) {
        const file = fixture.files.find((file) => file.path === edge.from.file)
        const nativeImport = file?.bindings.imports[edge.index]
        assert.ok(
          nativeImport && nativeImport.kind !== 'star' && nativeImport.binding === edge.binding,
        )
        assert.equal(
          file?.bindings.scopes.find((scope) => scope.id === nativeImport.scope)?.kind,
          'function',
        )
      }
    const objectAnalysis = prepareStudioPythonObjectAnalysis({
      files: fixture.files,
      sdk: fixtureSdk,
      namespace,
    })
    const identifyAccess = prepareStudioPythonAccessIdentities({
      files: fixture.files,
      namespace,
      objectAnalysis,
      fileRole: (path) => path,
      declarationRole: (request) => request,
    })
    const identifyImport = prepareStudioPythonImportIdentities({
      files: fixture.files,
      namespace,
      objectAnalysis,
      fileRole: (path) => path,
      declarationRole: (request) => request,
    })
    for (const file of fixture.files)
      for (const access of file.bindings.accesses?.items ?? []) {
        const method = objectAnalysis.access(file.path, access.id)
        if (method.status === 'candidate') {
          assert.equal(
            identifyAccess(file.path, access.id),
            JSON.stringify([
              access.mode,
              'sdk-method',
              method.owner.module,
              method.owner.name,
              method.method,
            ]),
            fixture.name,
          )
          assert.equal(
            objectAnalysis.namespaceAccess(file.path, access.id),
            undefined,
            `Methods cannot masquerade as module lookups: ${fixture.name}`,
          )
        }
      }
    if (
      fixture.name === 'deferred-project-method-alias' ||
      fixture.name === 'deferred-top-level-method-import'
    ) {
      const file = fixture.files.find((file) => file.path === 'main.py')
      const native = file?.bindings.imports[0]
      assert.ok(native && native.kind !== 'star')
      assert.deepEqual(identifyImport('main.py', native.binding), [
        JSON.stringify(['sdk-method', 'turtle', 'Turtle', 'forward']),
      ])
    }
    if (fixture.name === 'opaque-SDK-value-prefix') {
      const access = fixture.files[0]?.bindings.accesses?.items.find(
        (access) => access.path.length === 2,
      )
      assert.ok(access)
      assert.equal(
        identifyAccess('main.py', access.id),
        undefined,
        'Opaque SDK values cannot inherit prefix identities',
      )
    }
    return {
      namespace,
      objectAnalysis,
      identifyAccess,
      identifyImport,
      resolve: objectAnalysis.call,
    }
  }
  if (fixture.expected === 'technical') {
    assert.throws(
      () => prepare().resolve(fixture.query.file, index ?? -1),
      ProjectSymbolResolutionError,
      fixture.name,
    )
    checked++
    return
  }
  const { namespace, resolve, identifyAccess, identifyImport, objectAnalysis } = prepare()
  preparedRoles.set(fixture.name, {
    files: fixture.files,
    identifyAccess,
    identifyImport,
    objects: objectAnalysis,
  })
  const result = resolve(fixture.query.file, index ?? -1)
  if (fixture.expected === null) assert.deepEqual(result, { status: 'unresolved' }, fixture.name)
  else {
    assert.equal(result.status, 'candidate', fixture.name)
    if (result.status !== 'candidate') throw new Error(fixture.name)
    assert.deepEqual(result.owner, { module: fixture.owner, name: 'Turtle' }, fixture.name)
    assert.equal(result.method, fixture.expected, fixture.name)
    assert.ok(
      fixture.files.some(
        (file) => file.path === result.receiver.file && file.bindings.calls[result.receiver.call],
      ),
      fixture.name,
    )
    assert.equal('passed' in result, false)
    const snapshot = structuredClone(result)
    result.owner.name = 'tampered'
    result.receiver.call = 999
    assert.deepEqual(
      resolve(fixture.query.file, index ?? -1),
      snapshot,
      `Detached result: ${fixture.name}`,
    )
  }
  if (fixture.name === 'bound-method-alias') {
    assert.equal(namespace.lookup({ module: '__main__', path: ['mover'] }).status, 'candidate')
    assert.throws(
      () => namespace.lookup({ module: '__main__', path: ['caneta', 'forward'] }),
      ProjectSymbolResolutionError,
    )
  }
  checked++
}
const failures: unknown[] = []
for (const fixture of fixtures) {
  try {
    verifyFixture(fixture)
    console.log(`Object method candidate passed: ${fixture.name}`)
  } catch (error) {
    failures.push(new Error(`Object method candidate failed: ${fixture.name}`, { cause: error }))
  }
}
if (failures.length) throw new AggregateError(failures, 'Native object-method candidate failures.')
function functionRole(modelName: string, currentName: string) {
  const model = preparedRoles.get(modelName),
    current = preparedRoles.get(currentName)
  assert.ok(model && current)
  return prepareStudioPythonRoleResolution({
    current: current.files,
    references: [model.files],
    importIdentity: ({ owner, file, binding }) =>
      (owner === null ? current : model).identifyImport(file, binding),
    accessIdentity: ({ owner, file, access }) =>
      (owner === null ? current : model).identifyAccess(file, access),
    scopedAccessIdentity: ({ owner, file, access }) =>
      (owner === null ? current : model).identifyAccess(file, access),
  })({ file: 'main.py', name: 'original', kind: 'function' })
}
for (const kind of ['local', 'global']) {
  assert.deepEqual(functionRole(`role-${kind}-model`, `role-${kind}-renamed`), {
    status: 'mapped',
    file: 'main.py',
    name: 'diferente',
    binding: preparedRoles
      .get(`role-${kind}-renamed`)
      ?.files[0]?.bindings.symbols.find((symbol) => symbol.name === 'diferente')?.id,
  })
}
const receiverRole = functionRole('role-receiver-model', 'role-receiver-mismatch')
assert.equal(receiverRole.status, 'mapped')
if (receiverRole.status !== 'mapped') throw new Error('Receiver role required')
assert.equal(
  receiverRole.name,
  'correta',
  'Reordered receiver dependencies must not merge same-class methods',
)
console.log(
  'Native access roles: local/global renaming and SDK aliases map; reordered receiver-specific functions remain distinct.',
)
function conceptProject(name: string) {
  const prepared = preparedRoles.get(name),
    fixture = fixtures.find((item) => item.name === name)
  assert.ok(prepared && fixture)
  return {
    revision,
    runtimeManifestSha256: pin,
    files: fixture.structures,
    objects: prepared.objects,
  }
}
function concept(
  model: string,
  current: string,
  rule: unknown,
  names: Record<string, string> = {},
) {
  const actual = conceptProject(current)
  const plan = prepareStudioPythonConcepts({
    current: actual,
    references: [conceptProject(model)],
    checks: [{ id: 'concept', rule }],
    fileRole: (_owner, file) => file,
  })
  return plan.evaluate((request) => {
    const name = names[request.name] ?? request.name
    const symbol = actual.files
      .find((file) => file.path === request.file)
      ?.structure.bindings.symbols.find((symbol) => symbol.scope === 's0' && symbol.name === name)
    assert.ok(symbol, `Missing controlled native role ${name}`)
    return { file: request.file, binding: symbol.id }
  })[0]?.present
}
assert.equal(
  concept(
    'role-global-model',
    'role-global-renamed',
    { type: 'callsFunction', name: 'pena.forward' },
    { pena: 'desenho' },
  ),
  true,
)
assert.equal(
  concept(
    'role-global-model',
    'role-global-renamed',
    { type: 'definesFunction', name: 'original' },
    { original: 'diferente' },
  ),
  true,
)
assert.equal(
  concept(
    'role-global-model',
    'role-global-renamed',
    { type: 'declaresVariable', name: 'pena' },
    { pena: 'desenho' },
  ),
  true,
)
assert.equal(concept('role-global-model', 'role-global-renamed', { type: 'usesLoop' }), false)
assert.equal(concept('role-global-model', 'concept-loop', { type: 'usesLoop' }), true)
for (const name of [
  'concept-builtin-wrong-operation',
  'concept-builtin-captured-alias',
  'concept-builtin-local-alias',
  'concept-builtin-project-shadow',
])
  assert.equal(
    concept(
      'role-global-model',
      name,
      { type: 'callsFunction', name: 'pena.forward' },
      { pena: 'caneta' },
    ),
    false,
    `A captured builtin or known project call must not hide an absent concept: ${name}`,
  )
for (const name of ['concept-builtin-opaque-shadow', 'concept-builtin-not-captured'])
  assert.throws(
    () =>
      concept(
        'role-global-model',
        name,
        { type: 'callsFunction', name: 'pena.forward' },
        { pena: 'caneta' },
      ),
    ProjectSymbolResolutionError,
    `An unknown call must remain inconclusive: ${name}`,
  )
assert.equal(
  concept('role-global-model', 'same-spelling-other-SDK-owner', {
    type: 'callsFunction',
    name: 'pena.forward',
  }),
  false,
)
assert.equal(
  concept(
    'role-receiver-model',
    'concept-wrong-receiver',
    { type: 'callsFunction', name: 'primeiro.forward' },
    { primeiro: 'um' },
  ),
  false,
)
assert.equal(
  concept('concept-SDK-call-model', 'concept-SDK-call-alias', {
    type: 'callsFunction',
    name: 'math.sqrt',
  }),
  true,
)
assert.equal(
  concept('concept-project-call-model', 'concept-project-call-alias', {
    type: 'callsFunction',
    name: 'somar',
  }),
  true,
)
assert.throws(
  () =>
    concept(
      'role-global-model',
      'parameter-shadow',
      { type: 'callsFunction', name: 'pena.forward' },
      { pena: 'caneta' },
    ),
  ProjectSymbolResolutionError,
)
assert.throws(
  () =>
    concept(
      'role-global-model',
      'method-overwritten',
      { type: 'callsFunction', name: 'pena.forward' },
      { pena: 'caneta' },
    ),
  ProjectSymbolResolutionError,
)
assert.throws(
  () =>
    concept('role-local-model', 'role-local-renamed', {
      type: 'callsFunction',
      name: 'pena.forward',
    }),
  ProjectSymbolResolutionError,
)
console.log(
  'Native concepts: 18 presence/absence/refusal cases; renamed roles, SDK aliases, captured builtins, wrong receiver/owner, shadow and mutation; static facts only.',
)
const first = fixtures[0]
assert.ok(first)
const namespace = prepareStudioPythonNamespace({
  revision,
  runtimeManifestSha256: pin,
  compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
  entrypoint: 'main.py',
  files: first.files,
  directories: [],
  sdk,
})
assert.throws(
  () =>
    prepareStudioPythonObjectMethods({
      files: first.files,
      sdk: { ...sdk, classes: undefined },
      namespace,
    }),
  ProjectSymbolResolutionError,
)
assert.throws(
  () =>
    prepareStudioPythonObjectMethods({ files: [...first.files, ...first.files], sdk, namespace }),
  ProjectSymbolResolutionError,
)
const oldFiles = first.files.map((file) => ({
  ...file,
  bindings: { ...file.bindings, origins: undefined },
}))
const oldResolver = prepareStudioPythonObjectMethods({ files: oldFiles, sdk, namespace })
assert.deepEqual(oldResolver('main.py', 1), { status: 'unresolved' })
const detachedFiles = structuredClone(first.files),
  detachedSdk = structuredClone(sdk)
const detached = prepareStudioPythonObjectMethods({
  files: detachedFiles,
  sdk: detachedSdk,
  namespace,
})
const before = detached('main.py', 1)
detachedFiles.length = 0
detachedSdk.classes = undefined
assert.deepEqual(detached('main.py', 1), before)
const wrongNamespace = {
  ...namespace,
  lookup: (request: { module: string; path: readonly string[] }) => ({
    ...namespace.lookup(request),
    context: { revision: 'c'.repeat(64), runtimeManifestSha256: pin },
  }),
}
assert.throws(
  () =>
    prepareStudioPythonObjectMethods({ files: first.files, sdk, namespace: wrongNamespace })(
      'main.py',
      1,
    ),
  ProjectSymbolResolutionError,
)
console.log(
  `Native object method candidates: ${checked} projects; identity only, no execution or grading grant.`,
)
