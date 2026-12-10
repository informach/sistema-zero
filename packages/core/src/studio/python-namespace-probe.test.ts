import { expect, test } from 'bun:test'
import { currentPythonDeployment } from '../../tests/fixtures/python-provided-release'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPythonBindingsSchema } from './python-bindings'
import { studioPythonExecutionRevision } from './python-execution-content'
import { prepareStudioPythonNamespace } from './python-namespace'
import { prepareStudioPythonNamespaceProbes } from './python-namespace-probe'
import {
  PYTHON_PROJECT_MISSION_FEATURE,
  PYTHON_PROJECT_MODULE_PROBES_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  StudioPythonRuntimeFeaturesSchema,
} from './python-runtime-features'
import { createStudioRuntimeRelease } from './runtime-catalog'

// Controlled facts/metadata only; native SDK proof is a separate remote smoke.
function facts(module?: string, member?: string) {
  return StudioPythonBindingsSchema.parse({
    version: 2,
    status: 'complete',
    issues: [],
    calls: [],
    imports: module
      ? [
          member
            ? { kind: 'member', scope: 's0', binding: 'b0', module, level: 0, imported: member }
            : { kind: 'module', scope: 's0', binding: 'b0', module, bound: 'module' },
        ]
      : [],
    scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
    symbols: [
      {
        id: 'b0',
        scope: 's0',
        name: module ? 'alias' : 'value',
        kinds: [module ? 'import' : 'variable'],
        reads: 0,
        writes: 1,
        definitions: [],
      },
    ],
    namespace: {
      version: 1,
      all: null,
      issues: [],
      events: module ? [{ kind: 'import', index: 0 }] : [{ kind: 'binding', binding: 'b0' }],
      reservedImports: [],
      mutations: [],
      unstable: [],
    },
  })
}
async function fixture(
  options: {
    copied?: boolean
    legacy?: boolean
    sprites?: boolean
    spriteFrames?: boolean
    pygame?: boolean
    pygameDraws?: boolean
  } = {},
) {
  const original = await currentPythonDeployment()
  const python = original.release.manifest.python
  if (!python) throw new Error('Python fixture required')
  const features = StudioPythonRuntimeFeaturesSchema.parse(
    options.legacy
      ? [PYTHON_PROJECT_MISSION_FEATURE]
      : [
          PYTHON_PROJECT_MISSION_FEATURE,
          PYTHON_PROJECT_MODULE_PROBES_FEATURE,
          ...(options.pygameDraws ? ['python-pygame-group-draw-evidence-v1'] : []),
          ...(options.sprites
            ? [
                'python-project-sprite-probes-v1',
                ...(options.spriteFrames === false ? [] : ['python-project-sprite-frame-v1']),
              ]
            : []),
        ],
  )
  const distribution = { ...original.distribution, features }
  const release = await createStudioRuntimeRelease({
    ...original.release.manifest,
    ...(options.pygame ? { extensions: [{ id: 'python-pygame', versions: ['1.0.0'] }] } : {}),
    python: { ...python, features },
  })
  const selection = {
    profileId: release.profileId,
    releaseId: release.releaseId,
    manifestSha256: release.manifestSha256,
  }
  const content = {
    version: 1,
    configuration: {
      runtime: selection,
      extensions: options.pygame ? [{ id: 'python-pygame', version: '1.0.0' }] : [],
      python: {
        entrypoint: 'src/main.py',
        dependencyLock: {
          lockVersion: 1,
          target: 'browser',
          pythonVersion: distribution.pythonVersion,
          runtimeManifestSha256: selection.manifestSha256,
          requirementsSha256: await sha256Hex(''),
          packages: [],
        },
      },
    },
    directories: ['src'],
    files: await Promise.all(
      ['src/main.py', 'src/helper.py'].map(async (path) => ({
        path,
        kind: 'source',
        byteLength: 0,
        sha256: await sha256Hex(''),
      })),
    ),
  }
  const snapshot = {
    ...content,
    projectId: 'namespace_probe',
    revision: await studioPythonExecutionRevision(content),
  }
  const namespace = prepareStudioPythonNamespace({
    revision: snapshot.revision,
    runtimeManifestSha256: selection.manifestSha256,
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: 'src/main.py',
    directories: content.directories,
    files: [
      { path: 'src/main.py', bindings: facts('helper', options.copied ? 'value' : undefined) },
      { path: 'src/helper.py', bindings: facts() },
    ],
    sdk: {
      runtimeManifestSha256: selection.manifestSha256,
      projectRevision: snapshot.revision,
      modules: [],
      mainGlobals: [],
      builtins: [],
    },
  })
  return { snapshot, namespace, originalDeployment: { release, distribution } }
}
const request = () => ({
  selector: { module: '__main__', path: ['alias', 'value'] },
  recipe: { type: 'projectValue' },
})

test('namespace trace and probe use actual storage owners in one traversal, preserving copied scalar storage', async () => {
  const f = await fixture()
  const trace = f.namespace.trace(request().selector)
  expect(trace.owners.map((owner) => [owner.module, owner.file])).toEqual([
    ['__main__', 'src/main.py'],
    ['helper', 'src/helper.py'],
  ])
  const probes = await prepareStudioPythonNamespaceProbes({ ...f, requests: [request()] })
  expect(probes).toEqual([
    {
      type: 'projectValue',
      address: {
        path: ['alias', 'value'],
        modules: [
          { name: '__main__', file: 'src/main.py', sha256: f.snapshot.files[0]!.sha256 },
          { name: 'helper', file: 'src/helper.py', sha256: f.snapshot.files[1]!.sha256 },
        ],
      },
    },
  ])
  trace.owners[0]!.file = 'changed.py'
  expect(f.namespace.trace(request().selector).owners[0]!.file).toBe('src/main.py')
  const copied = await fixture({ copied: true })
  const result = await prepareStudioPythonNamespaceProbes({
    ...copied,
    requests: [
      { selector: { module: '__main__', path: ['alias'] }, recipe: { type: 'projectValue' } },
    ],
  })
  expect(result[0]!.address.modules.map((owner) => owner.file)).toEqual(['src/main.py'])
  expect(copied.namespace.lookup({ module: '__main__', path: ['alias'] })).toMatchObject({
    value: { kind: 'declaration', file: 'src/helper.py' },
  })
})

test('function recipes send arguments only and detach original metadata, selectors, arguments and outputs', async () => {
  const f = await fixture({ copied: true })
  const requests = [
    {
      selector: { module: '__main__', path: ['alias'] },
      recipe: { type: 'projectFunctionReturns', id: 'sum', args: [[2, 3]] },
    },
  ]
  const pending = prepareStudioPythonNamespaceProbes({ ...f, requests })
  requests[0]!.recipe.args[0]![0] = 99
  requests[0]!.selector.path[0] = 'changed'
  const probes = await pending
  expect(probes[0]).toMatchObject({
    type: 'projectFunctionReturns',
    id: 'sum',
    args: [[2, 3]],
    address: { path: ['alias'] },
  })
  expect(canonicalJson(probes)).not.toContain('expected')
})

test('original SDK must support module-instance probes; compiler feature flags or another release do not supply this evidence', async () => {
  const legacy = await fixture({ legacy: true })
  await expect(
    prepareStudioPythonNamespaceProbes({ ...legacy, requests: [request()] }),
  ).rejects.toThrow(ProjectSymbolResolutionError)
  const current = await fixture()
  await expect(
    prepareStudioPythonNamespaceProbes({
      ...legacy,
      originalDeployment: current.originalDeployment,
      requests: [request()],
    }),
  ).rejects.toThrow(ProjectSymbolResolutionError)
})

test('foreign revision, SDK, invalid source bytes and missing declarations cannot become executable selectors', async () => {
  for (const change of ['revision', 'sdk', 'bytes', 'missing'] as const) {
    const f = await fixture()
    const snapshot = structuredClone(f.snapshot)
    let requests = [request()]
    if (change === 'revision') snapshot.projectId = 'other_project'
    if (change === 'sdk') snapshot.configuration.runtime.manifestSha256 = 'f'.repeat(64)
    if (change === 'bytes') snapshot.files[0]!.byteLength = 1
    if (change === 'missing')
      requests = [
        {
          selector: { module: '__main__', path: ['not_declared'] },
          recipe: { type: 'projectValue' },
        },
      ]
    // Project identity itself is bound by the caller's lease; revision/bytes are
    // checked here. A new valid content revision must not match the namespace.
    if (change === 'revision') {
      snapshot.directories.push('other')
      const { projectId: _projectId, revision: _revision, ...content } = snapshot
      snapshot.revision = await studioPythonExecutionRevision(content)
    }
    await expect(prepareStudioPythonNamespaceProbes({ ...f, snapshot, requests })).rejects.toThrow()
  }
})

test('answer fields, injected addresses and path/argument budgets are rejected before preparation', async () => {
  const f = await fixture()
  for (const recipe of [
    { type: 'projectValue', expected: 3 },
    { type: 'projectValue', address: {} },
    { type: 'projectFunctionReturns', id: 'sum', args: [], expected: 3 },
  ])
    await expect(
      prepareStudioPythonNamespaceProbes({
        ...f,
        requests: [{ selector: request().selector, recipe }],
      }),
    ).rejects.toThrow()
  await expect(
    prepareStudioPythonNamespaceProbes({
      ...f,
      requests: [
        {
          selector: { module: '__main__', path: Array(33).fill('x') },
          recipe: { type: 'projectValue' },
        },
      ],
    }),
  ).rejects.toThrow()
})

test('SDK dictionary paths, known module values and ordinary object properties are unavailable, not guessed as own-source owners', async () => {
  const f = await fixture()
  await expect(
    prepareStudioPythonNamespaceProbes({
      ...f,
      requests: [
        { selector: { module: '__main__', path: ['alias'] }, recipe: { type: 'projectValue' } },
      ],
    }),
  ).rejects.toThrow(ProjectSymbolResolutionError)
  const namespace = prepareStudioPythonNamespace({
    revision: f.snapshot.revision,
    runtimeManifestSha256: f.snapshot.configuration.runtime.manifestSha256,
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: 'src/main.py',
    directories: ['src'],
    files: [{ path: 'src/main.py', bindings: facts('math') }],
    sdk: {
      runtimeManifestSha256: f.snapshot.configuration.runtime.manifestSha256,
      projectRevision: f.snapshot.revision,
      modules: [
        {
          name: 'math',
          kind: 'module',
          preloaded: true,
          members: [{ name: 'sqrt', module: null }],
          starExports: 'public',
        },
      ],
      mainGlobals: [],
      builtins: [],
    },
  })
  await expect(
    prepareStudioPythonNamespaceProbes({
      ...f,
      namespace,
      requests: [
        {
          selector: { module: '__main__', path: ['alias', 'sqrt'] },
          recipe: { type: 'projectFunctionReturns', id: 'sqrt', args: [[4]] },
        },
      ],
    }),
  ).rejects.toThrow(ProjectSymbolResolutionError)
  await expect(
    prepareStudioPythonNamespaceProbes({
      ...f,
      requests: [
        {
          selector: { module: 'helper', path: ['value', 'property'] },
          recipe: { type: 'projectValue' },
        },
      ],
    }),
  ).rejects.toThrow(ProjectSymbolResolutionError)
})

test('sprite recipes retain verified own-module storage and require their original runtime capability', async () => {
  const f = await fixture({ sprites: true })
  const probes = await prepareStudioPythonNamespaceProbes({
    ...f,
    requests: [{ selector: request().selector, recipe: { type: 'projectSprite' } }],
  })
  expect(probes).toMatchObject([
    {
      type: 'projectSprite',
      address: {
        path: ['alias', 'value'],
        modules: [
          { name: '__main__', file: 'src/main.py' },
          { name: 'helper', file: 'src/helper.py' },
        ],
      },
    },
  ])
  for (const old of [await fixture(), await fixture({ sprites: true, spriteFrames: false })])
    await expect(
      prepareStudioPythonNamespaceProbes({
        ...old,
        requests: [{ selector: request().selector, recipe: { type: 'projectSprite' } }],
      }),
    ).rejects.toThrow()
})

test('pygame sprite probes reject a frame-capable SDK that cannot attest group draw provenance', async () => {
  const current = await fixture({ sprites: true, pygame: true, pygameDraws: true })
  expect(
    await prepareStudioPythonNamespaceProbes({
      ...current,
      requests: [{ selector: request().selector, recipe: { type: 'projectSprite' } }],
    }),
  ).toHaveLength(1)
  const old = await fixture({ sprites: true, pygame: true })
  await expect(
    prepareStudioPythonNamespaceProbes({
      ...old,
      requests: [{ selector: request().selector, recipe: { type: 'projectSprite' } }],
    }),
  ).rejects.toThrow()
})
