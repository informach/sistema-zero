import assert from 'node:assert/strict'
import { chmod, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { sha256Hex } from '@sistemazero/core/creations'
import {
  judgePythonProjectExecution,
  preparePythonProjectExecution,
} from '@sistemazero/core/learning'
import { prepareStudioPythonAccessIdentities } from '@sistemazero/core/studio/python-access-roles'
import { studioPythonExecutionRevision } from '@sistemazero/core/studio/python-execution-content'
import { prepareStudioPythonFileRoles } from '@sistemazero/core/studio/python-file-roles'
import { prepareStudioPythonImportIdentities } from '@sistemazero/core/studio/python-import-roles'
import { prepareStudioPythonMemberRoles } from '@sistemazero/core/studio/python-member-roles'
import {
  StudioPythonMissionFrameObservationSchema,
  verifyStudioPythonMissionObservation,
} from '@sistemazero/core/studio/python-mission-observation'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import { prepareStudioPythonNamespaceProbes } from '@sistemazero/core/studio/python-namespace-probe'
import {
  StudioPythonPlaytestRecipeSchema,
  verifyStudioPythonPlaytestReport,
} from '@sistemazero/core/studio/python-playtest'
import { studioPythonLogicalFiles } from '@sistemazero/core/studio/python-runtime-distribution'
import { pythonFrameContentSecurityPolicy } from '@sistemazero/core/studio/python-runtime-policy'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from '@sistemazero/core/studio/python-sdk-curation-source'
import { createStudioPythonSdkRequest } from '@sistemazero/core/studio/python-sdk-service'
import { prepareStudioPythonSourceBatch } from '@sistemazero/core/studio/python-source-analysis'
import { prepareStudioPythonRoleResolution } from '@sistemazero/core/studio/python-symbol-roles'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { z } from 'zod'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../studio/scripts/build-python-runtime'
import { sha256 } from '../src/artifacts'
import { runIsolatedPythonSdkCuration } from '../src/python-sdk-isolation'
import { runIsolatedPythonSourceAnalysis } from '../src/python-source-isolation'
import {
  namespaceSpriteFixture,
  PYTHON_NAMESPACE_SPRITE_FAMILIES,
} from './fixtures/python-namespace-sprites'
import { pythonSdkDockerSandbox } from './fixtures/python-sdk-docker'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Heavy native proof runs on GitHub only')
const root = path.resolve(import.meta.dirname, '../../..')
const cache =
  process.env.STUDIO_PYTHON_TEST_CACHE ?? path.join(root, '.cache/studio-python-runtime')
const build = await buildPythonRuntimeDistribution({
  ...PYTHON_RELEASE_BUILD_OPTIONS,
  vendorDirectory: path.join(cache, 'vendor'),
  outputDirectory: path.join(cache, 'distributions'),
})
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'namespace-probes-qa',
  releaseId: 'verify-1',
  programmingLanguage: 'python',
  kinds: ['classic', 'pro'],
  modes: ['blocks', 'bridge', 'code'],
  capabilities: ['execute'],
  extensions: ['python-turtle', 'python-pgzero', 'python-pygame'].map((id) => ({
    id,
    versions: ['1.0.0'],
  })),
  sourceTargets: ['browser', 'desktop'],
  requiredBrowserFeatures: ['wasm', 'worker', 'jspi', 'trusted-types'],
  artifacts: build.manifest.files.map(({ path, sha256 }) => ({ path, sha256 })),
  python: {
    version: build.manifest.pythonVersion,
    packages: [],
    providedModules: build.manifest.providedModules,
    features: build.manifest.features,
  },
})
const selection = {
  profileId: release.profileId,
  releaseId: release.releaseId,
  manifestSha256: release.manifestSha256,
}
const deployment = { release, distribution: build.manifest }
const readRuntime = async (file: string) => Bun.file(path.join(build.directory, file)).stream()
async function command(args: string[]) {
  const p = Bun.spawn(args, { stdout: 'pipe', stderr: 'pipe', windowsHide: true })
  const [exitCode, stdout, stderr] = await Promise.all([
    p.exited,
    new Response(p.stdout).text(),
    new Response(p.stderr).text(),
  ])
  return { exitCode, stdout, stderr }
}
const rows = []
const scenarios = PYTHON_NAMESPACE_SPRITE_FAMILIES.flatMap((family) =>
  [
    { wrong: false, renamedFiles: false },
    { wrong: true, renamedFiles: false },
    { wrong: false, renamedFiles: true },
    { wrong: true, renamedFiles: true },
  ].map((item) => ({ family, ...item })),
)
for (const { family, wrong, renamedFiles } of scenarios) {
  const spriteFixture = namespaceSpriteFixture(family)
  const learnerEntrypoint = renamedFiles ? 'src/play.py' : 'src/main.py'
  const learnerModule = renamedFiles ? 'calculo' : 'helper'
  const learnerHelper = `src/${learnerModule}.py`
  const leftModule = renamedFiles ? 'novo_a' : 'left'
  const rightModule = renamedFiles ? 'novo_b' : 'right'
  const workerName = renamedFiles ? 'motor' : 'worker'
  const methodName = renamedFiles ? 'fazer' : 'work'
  const directory = path.join(
    root,
    '.cache/studio-python-l0/namespace-probes-docker',
    crypto.randomUUID(),
  )
  await mkdir(directory, { recursive: true })
  const spriteLifecycleSource = spriteFixture.controls
  const sourceBytes = new Map<string, Uint8Array<ArrayBuffer>>()
  const inputs = []
  for (const id of ['learner', 'initial', 'solution'] as const) {
    const texts =
      id === 'learner'
        ? {
            [learnerEntrypoint]: `import ${learnerModule} as caixa\nfrom ${learnerModule} import moeda as copiada\nfrom ${learnerModule} import juntar as chamada\nfrom ${learnerModule} import desenho as guardada\nfrom math import sqrt as raiz\nimport math as numeros\ndef raiz_por_modulo(x): return numeros.sqrt(x)\nimport ${leftModule}.${workerName} as lado_a\nimport ${rightModule}.${workerName} as lado_b\nimport ${leftModule} as conjunto\ndef segunda(x): return lado_b.${methodName}(x)\ndef primeira(x): return lado_a.${methodName}(x)\ncaixa.moeda = 7\ndef errado(x,y): return x-y\n${wrong ? `caixa.juntar = errado\ncaixa.desenho = {"x":1,"y":2}\ndef fora(x): return x+10\nlado_a.${methodName} = fora\n` : ''}${spriteLifecycleSource}`,
            [learnerHelper]: spriteFixture.helper,
            [`src/${leftModule}/__init__.py`]: '',
            [`src/${leftModule}/${workerName}.py`]: `def ${methodName}(x): return x+1\n`,
            [`src/${rightModule}/__init__.py`]: '',
            [`src/${rightModule}/${workerName}.py`]: `def ${methodName}(x): return x+2\n`,
            'src/unused.py': 'raise RuntimeError("UNLOADED_SOURCE_MUST_NOT_EXECUTE")\n',
          }
        : {
            'src/main.py':
              'import helper as ferramentas\nfrom helper import somar as funcao_autora\nfrom math import sqrt as raiz_autora\nimport math as mathmod\ndef raiz_modelo(x): return mathmod.sqrt(x)\nimport left.worker as um\nimport right.worker as dois\nimport left as pacote\ndef original(x): return um.work(x)\ndef outra(x): return dois.work(x)\nraise RuntimeError("PRIVATE_REFERENCE_MUST_NOT_EXECUTE")\n',
            'src/helper.py': spriteFixture.model,
            'src/left/__init__.py': '',
            'src/left/worker.py': 'def work(x): return x+1\n',
            'src/right/__init__.py': '',
            'src/right/worker.py': 'def work(x): return x+2\n',
            'src/unused.py': 'raise RuntimeError("PRIVATE_UNUSED_MUST_NOT_EXECUTE")\n',
          }
    const files = []
    for (const [file, text] of Object.entries(texts)) {
      const bytes = new TextEncoder().encode(text)
      sourceBytes.set(`${id}/${file}`, bytes)
      files.push({
        path: file,
        kind: 'source',
        byteLength: bytes.byteLength,
        sha256: await sha256Hex(text),
      })
    }
    if (spriteFixture.asset) {
      const asset = new Uint8Array(
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
          'base64',
        ),
      )
      const file = 'src/images/hero.png'
      sourceBytes.set(`${id}/${file}`, asset)
      files.push({
        path: file,
        kind: 'asset',
        byteLength: asset.byteLength,
        sha256: await sha256(asset),
      })
    }
    const content = {
      version: 1,
      configuration: {
        runtime: selection,
        extensions: [{ id: spriteFixture.extension, version: '1.0.0' }],
        python: {
          entrypoint: id === 'learner' ? learnerEntrypoint : 'src/main.py',
          dependencyLock: {
            lockVersion: 1,
            target: 'browser',
            pythonVersion: build.manifest.pythonVersion,
            runtimeManifestSha256: selection.manifestSha256,
            requirementsSha256: await sha256Hex(''),
            packages: [],
          },
        },
      },
      directories: [
        ...new Set(
          files
            .map((file) => file.path)
            .flatMap((file) => {
              const parts = file.split('/')
              return parts.slice(1).map((_, index) => parts.slice(0, index + 1).join('/'))
            }),
        ),
      ].sort(),
      files,
    }
    inputs.push({
      id,
      snapshot: {
        ...content,
        projectId: `namespace_${family}_${id}_${wrong}_${renamedFiles}`,
        revision: await studioPythonExecutionRevision(content),
      },
    })
  }
  const batch = await prepareStudioPythonSourceBatch({
    version: 1,
    contextSha256: await sha256Hex('namespace-probe-bridge-qa'),
    compiler: {
      manifestSha256: release.manifestSha256,
      pythonVersion: build.manifest.pythonVersion,
      pyodideVersion: build.manifest.pyodideVersion,
    },
    inputs,
  })
  const compiled = await pythonSdkDockerSandbox(
    path.join(directory, 'compile'),
    'sistemazero-studio-runtime:verify',
    'source-analysis',
  )
  const report = await runIsolatedPythonSourceAnalysis({
    request: batch,
    approvedDeployment: deployment,
    signal: new AbortController().signal,
    assertCurrent() {},
    createSandbox: () => compiled.sandbox,
    readRuntime,
    async readSource(id, file) {
      const bytes = sourceBytes.get(`${id}/${file}`)
      assert(bytes)
      return new Blob([bytes]).stream()
    },
  })
  assert(compiled.confirmed())
  const current = batch.inputs[0]
  assert(current?.id === 'learner')
  const roleFiles = (id: 'learner' | 'initial' | 'solution') => {
    const result = report.inputs.find((item) => item.id === id)
    assert(result?.status === 'passed')
    return result.files.map((file) => {
      assert(file.structure)
      return { path: file.path, bindings: file.structure.bindings }
    })
  }
  const namespaceByInput = new Map<
    'learner' | 'initial' | 'solution',
    ReturnType<typeof prepareStudioPythonNamespace>
  >()
  const sdkStopped: boolean[] = []
  for (const input of batch.inputs) {
    const own = await pythonSdkDockerSandbox(
      path.join(directory, `sdk-${input.id}`),
      'sistemazero-studio-runtime:verify',
    )
    const request = await createStudioPythonSdkRequest({
      version: 1,
      contextSha256: batch.requestSha256,
      curatorSha256: await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE),
      target: input.snapshot,
      // Explicit imports of this trusted fixture, never inferred provenance.
      imports: spriteFixture.imports,
    })
    const sdk = await runIsolatedPythonSdkCuration({
      request,
      approvedDeployment: deployment,
      bootstrapProjectId: 'namespace_bridge_bootstrap',
      signal: new AbortController().signal,
      assertCurrent() {},
      createSandbox: () => own.sandbox,
      readRuntime,
    })
    assert(own.confirmed())
    sdkStopped.push(own.confirmed())
    namespaceByInput.set(
      input.id,
      prepareStudioPythonNamespace({
        revision: input.snapshot.revision,
        runtimeManifestSha256: selection.manifestSha256,
        compilerFeatures: build.manifest.features,
        entrypoint: input.snapshot.configuration.python.entrypoint,
        directories: input.snapshot.directories,
        files: roleFiles(input.id),
        sdk,
        discoverSdk: true,
      }),
    )
  }
  const program = (id: 'learner' | 'initial' | 'solution') => {
    const snapshot = batch.inputs.find((input) => input.id === id)?.snapshot
    const namespace = namespaceByInput.get(id)
    assert(snapshot && namespace)
    return {
      entrypoint: snapshot.configuration.python.entrypoint,
      files: roleFiles(id),
      namespace,
    }
  }
  const references = [program('initial'), program('solution')]
  const files = prepareStudioPythonFileRoles({ current: program('learner'), references })
  const helperRole = files.target(0, 'src/helper.py')
  assert.equal(helperRole, learnerHelper)
  assert(helperRole)
  const packageInitializers = [
    files.target(0, 'src/left/__init__.py'),
    files.target(0, 'src/right/__init__.py'),
  ]
  assert.deepEqual(packageInitializers, [
    `src/${leftModule}/__init__.py`,
    `src/${rightModule}/__init__.py`,
  ])
  const accessIdentities = new Map<
    number | null,
    ReturnType<typeof prepareStudioPythonAccessIdentities>
  >()
  const importIdentities = new Map<
    number | null,
    ReturnType<typeof prepareStudioPythonImportIdentities>
  >()
  const resolve: ReturnType<typeof prepareStudioPythonRoleResolution> =
    prepareStudioPythonRoleResolution({
      current: roleFiles('learner'),
      importIdentity: ({ owner, file, binding }) => {
        const source = owner === null ? program('learner') : references[owner]
        assert(source)
        const original = owner === null ? file : files.modelFile(owner, file)
        assert(original)
        let identify = importIdentities.get(owner)
        if (!identify) {
          identify = prepareStudioPythonImportIdentities({
            files: source.files,
            namespace: source.namespace,
            fileRole: (path) => (owner === null ? path : files.target(owner, path)),
            declarationRole: (request) => {
              if (owner === null) return request
              const role = files.target(owner, request.file)
              assert(role)
              const target = resolve({ ...request, file: role })
              assert(target.status === 'mapped')
              return target
            },
          })
          importIdentities.set(owner, identify)
        }
        return identify(original, binding)
      },
      accessIdentity: ({ owner, file, access }) => {
        const source = owner === null ? program('learner') : references[owner]
        assert(source)
        const original = owner === null ? file : files.modelFile(owner, file)
        assert(original)
        let identify = accessIdentities.get(owner)
        if (!identify) {
          identify = prepareStudioPythonAccessIdentities({
            files: source.files,
            namespace: source.namespace,
            fileRole: (path) => (owner === null ? path : files.target(owner, path)),
            declarationRole: (request) => {
              if (owner === null) return request
              const role = files.target(owner, request.file)
              assert(role)
              const target = resolve({ ...request, file: role })
              assert(target.status === 'mapped')
              return target
            },
          })
          accessIdentities.set(owner, identify)
        }
        return identify(original, access)
      },
      references: references.map((reference, index) =>
        reference.files.flatMap((file) => {
          const path = files.target(index, file.path)
          return path ? [{ path, bindings: file.bindings }] : []
        }),
      ),
    })
  const mapped = resolve({ file: helperRole, name: 'somar', kind: 'function' })
  assert(mapped.status === 'mapped')
  assert.equal(mapped.name, 'juntar')
  const variable = resolve({ file: helperRole, name: 'saldo', kind: 'variable' })
  assert(variable.status === 'mapped')
  assert.equal(variable.name, 'moeda')
  const first = resolve({ file: learnerEntrypoint, name: 'original', kind: 'function' })
  const second = resolve({ file: learnerEntrypoint, name: 'outra', kind: 'function' })
  assert(first.status === 'mapped' && second.status === 'mapped')
  assert.equal(first.name, 'primeira')
  assert.equal(second.name, 'segunda')
  const resolveMember = prepareStudioPythonMemberRoles({
    current: program('learner'),
    references,
    fileRole: (owner, path) => files.target(owner, path),
    declarationRole: (owner, request) => {
      const file = files.target(owner, request.file)
      assert(file)
      return resolve({ ...request, file })
    },
  })
  const memberVariable = resolveMember({ file: 'src/main.py', path: ['ferramentas', 'saldo'] })
  const memberFunction = resolveMember({ file: 'src/main.py', path: ['ferramentas', 'somar'] })
  const packageMember = resolveMember({ file: 'src/main.py', path: ['pacote', 'worker', 'work'] })
  assert.deepEqual(packageMember, {
    module: '__main__',
    path: ['conjunto', workerName, methodName],
  })
  assert.deepEqual(memberVariable, { module: '__main__', path: ['caixa', 'moeda'] })
  assert.deepEqual(memberFunction, { module: '__main__', path: ['caixa', 'juntar'] })
  const sdkMember = resolve({ file: learnerEntrypoint, name: 'raiz_modelo', kind: 'function' })
  assert(sdkMember.status === 'mapped')
  assert.equal(sdkMember.name, 'raiz_por_modulo')
  const sprite = resolve({ file: helperRole, name: 'modelo', kind: 'variable' })
  assert(sprite.status === 'mapped')
  assert.equal(sprite.name, 'desenho')
  const namespace = program('learner').namespace
  const probes = await prepareStudioPythonNamespaceProbes({
    snapshot: current.snapshot,
    originalDeployment: deployment,
    namespace,
    requests: [
      {
        selector: memberVariable,
        recipe: { type: 'projectValue' },
      },
      { selector: { module: '__main__', path: ['copiada'] }, recipe: { type: 'projectValue' } },
      {
        selector: memberFunction,
        recipe: {
          type: 'projectFunctionReturns',
          id: 'sum',
          args: [
            [2, 3],
            [-1, 1],
          ],
        },
      },
      {
        selector: { module: '__main__', path: ['raiz'] },
        recipe: { type: 'projectFunctionReturns', id: 'root', args: [[9]] },
      },
      {
        selector: { module: '__main__', path: ['chamada'] },
        recipe: { type: 'projectFunctionReturns', id: 'copySum', args: [[2, 3]] },
      },
      {
        selector: { module: '__main__', path: [first.name] },
        recipe: { type: 'projectFunctionReturns', id: 'wrappedFirst', args: [[1], [4]] },
      },
      {
        selector: { module: '__main__', path: [second.name] },
        recipe: { type: 'projectFunctionReturns', id: 'wrappedSecond', args: [[1], [4]] },
      },
    ],
  })
  const packageProbe = await prepareStudioPythonNamespaceProbes({
    snapshot: current.snapshot,
    originalDeployment: deployment,
    namespace,
    requests: [
      {
        selector: packageMember,
        recipe: { type: 'projectFunctionReturns', id: 'packaged', args: [[1], [3]] },
      },
    ],
  })
  assert.equal(packageProbe[0]?.address.modules.length, 3)
  probes.push(...packageProbe)
  const sdkMemberProbe = await prepareStudioPythonNamespaceProbes({
    snapshot: current.snapshot,
    originalDeployment: deployment,
    namespace,
    requests: [
      {
        selector: { module: '__main__', path: [sdkMember.name] },
        recipe: { type: 'projectFunctionReturns', id: 'sdkMember', args: [[9], [16]] },
      },
    ],
  })
  probes.push(...sdkMemberProbe)
  const spriteProbes = await prepareStudioPythonNamespaceProbes({
    snapshot: current.snapshot,
    originalDeployment: deployment,
    namespace,
    requests: [
      {
        selector: { module: '__main__', path: ['caixa', sprite.name] },
        recipe: { type: 'projectSprite' },
      },
      { selector: { module: '__main__', path: ['guardada'] }, recipe: { type: 'projectSprite' } },
    ],
  })
  probes.push(...spriteProbes)
  const copiedSpriteProbe = spriteProbes[1]
  assert(copiedSpriteProbe)
  const phaseProbes = await prepareStudioPythonNamespaceProbes({
    snapshot: current.snapshot,
    originalDeployment: deployment,
    namespace,
    requests: [1, 2, 3, 4, 5].map((phase) => ({
      selector: { module: '__main__', path: ['controle_visual'] },
      recipe: { type: 'projectFunctionReturns', id: `spritePhase${phase}`, args: [[phase]] },
    })),
  })
  for (const probe of phaseProbes) probes.push(probe, copiedSpriteProbe)
  const variableLookup = namespace.lookup(memberVariable)
  const functionLookup = namespace.lookup(memberFunction)
  assert(variableLookup.status === 'candidate' && functionLookup.status === 'candidate')
  assert.equal(variableLookup.storage.binding, variable.binding)
  assert.equal(functionLookup.storage.binding, mapped.binding)
  assert.equal(probes[0]?.address.modules.length, 2)
  assert.equal(probes[1]?.address.modules.length, 1)
  assert.equal(probes[2]?.address.modules.length, 2)
  assert(!JSON.stringify(probes).includes('expected'))
  await mkdir(path.join(directory, 'project/src'), { recursive: true })
  await mkdir(path.join(directory, 'runtime'))
  for (const file of current.snapshot.files) {
    const bytes = sourceBytes.get(`learner/${file.path}`)
    assert(bytes)
    const target = path.join(directory, 'project', file.path)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, bytes)
  }
  assert(
    !(await readFile(path.join(directory, 'project', learnerEntrypoint), 'utf8')).includes(
      'PRIVATE_REFERENCE_MUST_NOT_EXECUTE',
    ),
  )
  for (const file of ['python-module-probes-browser.mjs', 'python-qa-browser-session.mjs'])
    await copyFile(
      path.join(import.meta.dirname, file),
      path.join(directory, file === 'python-module-probes-browser.mjs' ? 'driver.mjs' : file),
    )
  await writeFile(
    path.join(directory, 'options.json'),
    JSON.stringify({
      version: 1,
      runtimeManifestSha256: selection.manifestSha256,
      runtimeFiles: studioPythonLogicalFiles(build.manifest),
      runtimeDeployment: deployment,
      runtimeContentSecurityPolicy: pythonFrameContentSecurityPolicy(
        `https://studio-python-runtime.invalid/v1/runtimes/${selection.manifestSha256}/`,
      ),
      payload: { version: 1, name: '', snapshot: current.snapshot },
      probes,
      waitCompleted: family !== 'pgzero',
    }),
  )
  await chmod(directory, 0o777)
  const container = `sz-namespace-probes-${crypto.randomUUID().replaceAll('-', '')}`
  const deadline = setTimeout(() => {
    void command(['docker', 'stop', '--time', '1', container])
  }, 80_000)
  try {
    const run = await command([
      'docker',
      'run',
      '--rm',
      '--name',
      container,
      '--network',
      'none',
      '--memory',
      '1g',
      '--cpus',
      '1',
      '--pids-limit',
      '256',
      '--read-only',
      '--cap-drop',
      'ALL',
      '--security-opt',
      'no-new-privileges',
      '--tmpfs',
      '/tmp:rw,nosuid,nodev,size=256m',
      '--mount',
      `type=bind,source=${directory},target=/workspace/probes`,
      '--mount',
      `type=bind,source=${build.directory},target=/workspace/probes/runtime,readonly`,
      '--workdir',
      '/workspace/probes',
      '--entrypoint',
      'node',
      'sistemazero-studio-runtime:verify',
      '/workspace/probes/driver.mjs',
    ])
    await writeFile(path.join(directory, 'process.json'), JSON.stringify(run))
    assert.equal(run.exitCode, 0, run.stdout + run.stderr)
    const raw = z
      .strictObject({
        observations: z
          .array(
            z.strictObject({
              status: z.literal('observed'),
              result: StudioPythonMissionFrameObservationSchema,
            }),
          )
          .length(21),
        report: z.unknown(),
      })
      .parse(JSON.parse(await readFile(path.join(directory, 'result.json'), 'utf8')))
    const observations = raw.observations.map((item, index) => {
      const probe = probes[index]
      assert(probe)
      return verifyStudioPythonMissionObservation(item.result.observation, probe)
    })
    const value = observations[0],
      copied = observations[1],
      func = observations[2],
      api = observations[3],
      copiedFunction = observations[4],
      wrappedFirst = observations[5],
      wrappedSecond = observations[6],
      packaged = observations[7],
      sdkMemberObservation = observations[8],
      currentSprite = observations[9],
      copiedSprite = observations[10]
    assert(
      value?.type === 'projectValue' &&
        copied?.type === 'projectValue' &&
        func?.type === 'projectFunctionReturns' &&
        api?.type === 'projectFunctionReturns' &&
        copiedFunction?.type === 'projectFunctionReturns' &&
        wrappedFirst?.type === 'projectFunctionReturns' &&
        wrappedSecond?.type === 'projectFunctionReturns' &&
        packaged?.type === 'projectFunctionReturns' &&
        sdkMemberObservation?.type === 'projectFunctionReturns' &&
        currentSprite?.type === 'projectSprite' &&
        copiedSprite?.type === 'projectSprite',
    )
    assert.equal(currentSprite.observed.found, !wrong)
    assert.equal(copiedSprite.observed.found, true)
    assert(copiedSprite.observed.objectId && copiedSprite.observed.objectId > 0)
    if (!wrong) assert.equal(currentSprite.observed.objectId, copiedSprite.observed.objectId)
    else assert.equal(currentSprite.observed.objectId, undefined)
    assert.equal(currentSprite.instances.length, 2)
    assert.equal(copiedSprite.instances.length, 1)
    const frames = raw.observations.map((item) => item.result)
    const initialPose = frames[10]?.pose
    assert(initialPose)
    assert.equal(initialPose.x, spriteFixture.initial[0])
    assert.equal(initialPose.y, spriteFixture.initial[1])
    assert(initialPose.frame > 0 && initialPose.generation > 0)
    assert.equal(initialPose.errors, 0)
    assert.equal(initialPose.paused, false)
    if (!wrong) {
      const currentPose = frames[9]?.pose
      assert(currentPose)
      // A cooperative game may present another frame between these two reads.
      assert.deepEqual(
        [currentPose.x, currentPose.y, currentPose.generation],
        [initialPose.x, initialPose.y, initialPose.generation],
      )
    } else assert.equal(frames[9]?.pose, null)
    for (const [index, phase] of [1, 2, 3, 4, 5].entries()) {
      const action = observations[11 + index * 2]
      const sprite = observations[12 + index * 2]
      assert(action?.type === 'projectFunctionReturns')
      assert.deepEqual(action.cases, [{ ok: true, value: phase }])
      assert(sprite?.type === 'projectSprite' && sprite.observed.found)
      assert.equal(sprite.observed.objectId, copiedSprite.observed.objectId)
    }
    // The Python position changed without update(): only the previously painted pose counts.
    const pendingPose = frames[12]?.pose
    assert(pendingPose)
    assert.deepEqual(
      [pendingPose.x, pendingPose.y, pendingPose.generation],
      [initialPose.x, initialPose.y, initialPose.generation],
    )
    assert(pendingPose.frame >= initialPose.frame)
    const presentedPose = frames[14]?.pose
    assert(presentedPose)
    assert.equal(presentedPose.x, spriteFixture.presented[0])
    assert.equal(presentedPose.y, spriteFixture.presented[1])
    assert(presentedPose.frame > pendingPose.frame)
    assert.equal(frames[16]?.pose, null)
    const restoredPose = frames[18]?.pose
    assert(restoredPose)
    assert.equal(restoredPose.x, spriteFixture.presented[0])
    assert.equal(restoredPose.y, spriteFixture.presented[1])
    assert(restoredPose.frame > presentedPose.frame)
    assert.equal(frames[20]?.pose, null)
    assert.deepEqual(value.observed, { found: true, value: 7 })
    assert.deepEqual(copied.observed, { found: true, value: 0 })
    const recipe = StudioPythonPlaytestRecipeSchema.parse({
      version: 1,
      mission: true,
      capture: false,
      observeMs: 250,
    })
    const execution = await verifyStudioPythonPlaytestReport(raw.report, current.snapshot, recipe)
    assert.equal(execution.status, 'passed')
    assert(execution.stopped)
    const plan = await preparePythonProjectExecution(
      {
        projectId: current.snapshot.projectId,
        revision: current.snapshot.revision,
        runtimeManifestSha256: selection.manifestSha256,
        runId: execution.runId,
      },
      [
        {
          id: 'sum',
          rule: {
            type: 'functionReturns',
            name: 'somar',
            cases: [
              { args: [2, 3], expected: 5 },
              { args: [-1, 1], expected: 0 },
            ],
          },
        },
        {
          id: 'root',
          rule: {
            type: 'functionReturns',
            name: 'raiz_autora',
            cases: [{ args: [9], expected: 3 }],
          },
        },
        {
          id: 'copySum',
          rule: {
            type: 'functionReturns',
            name: 'funcao_autora',
            cases: [{ args: [2, 3], expected: 5 }],
          },
        },
        {
          id: 'wrappedFirst',
          rule: {
            type: 'functionReturns',
            name: 'original',
            cases: [
              { args: [1], expected: 2 },
              { args: [4], expected: 5 },
            ],
          },
        },
        {
          id: 'wrappedSecond',
          rule: {
            type: 'functionReturns',
            name: 'outra',
            cases: [
              { args: [1], expected: 3 },
              { args: [4], expected: 6 },
            ],
          },
        },
        {
          id: 'packaged',
          rule: {
            type: 'functionReturns',
            name: 'work',
            cases: [
              { args: [1], expected: 2 },
              { args: [3], expected: 4 },
            ],
          },
        },
        {
          id: 'sdkMember',
          rule: {
            type: 'functionReturns',
            name: 'raiz_modelo',
            cases: [
              { args: [9], expected: 3 },
              { args: [16], expected: 4 },
            ],
          },
        },
      ],
    )
    const verdict = judgePythonProjectExecution(plan, {
      version: 1,
      identity: plan.identity,
      observations: [
        ...[
          func,
          api,
          copiedFunction,
          wrappedFirst,
          wrappedSecond,
          packaged,
          sdkMemberObservation,
        ].map((item) => ({
          type: 'functionReturns' as const,
          id: item.id,
          cases: item.cases,
          missing: item.missing,
        })),
      ],
    })
    assert.equal(verdict[0]?.passed, !wrong)
    assert.equal(verdict[1]?.passed, true)
    assert.equal(verdict[2]?.passed, true)
    assert.equal(verdict[3]?.passed, !wrong)
    assert.equal(verdict[4]?.passed, true)
    assert.equal(verdict[5]?.passed, !wrong)
    assert.equal(verdict[6]?.passed, true)
    assert.equal(probes[4]?.address.modules.length, 1)
    const row = {
      namespaceProbeBridge: true,
      family,
      source: process.env.SOURCE_SHA,
      sdk: build.hash,
      wrongRuntimeFunction: wrong,
      wrongRuntimeMember: wrong,
      renamedFiles,
      entrypoint: learnerEntrypoint,
      mappedFile: helperRole,
      mappedFunction: mapped.name,
      mappedVariable: variable.name,
      observations: 21,
      spriteFrame: {
        initial: [initialPose.x, initialPose.y],
        pendingRetained:
          frames[12]?.pose?.x === initialPose.x && frames[12]?.pose?.y === initialPose.y,
        presented: [presentedPose.x, presentedPose.y],
        hidden: frames[16]?.pose === null,
        restored: [restoredPose.x, restoredPose.y],
        removed: frames[20]?.pose === null,
      },
      spriteFound: currentSprite.observed.found,
      copiedSpriteFound: copiedSprite.observed.found,
      sameSpriteHandle: !wrong
        ? currentSprite.observed.objectId === copiedSprite.observed.objectId
        : null,
      sdkMemberPassed: verdict[6]?.passed,
      packageInitializers,
      mappedMemberPaths: [memberVariable, memberFunction, packageMember],
      packagedMemberPassed: verdict[5]?.passed,
      wrappedFunctions: [first.name, second.name],
      wrappedFunctionsPassed: [verdict[3]?.passed, verdict[4]?.passed],
      sdkApiPassed: verdict[1]?.passed,
      importedFunctionCopyPassed: verdict[2]?.passed,
      passed: verdict[0]?.passed,
      sourceCompilerStopped: compiled.confirmed(),
      sdkCuratorStopped: sdkStopped.length === 3 && sdkStopped.every(Boolean),
      stopped: execution.stopped,
    }
    rows.push(row)
    await writeFile(path.join(directory, 'receipt.json'), JSON.stringify(row))
    console.log(JSON.stringify(row))
  } finally {
    clearTimeout(deadline)
    await command(['docker', 'rm', '-f', container])
  }
}
assert.deepEqual(
  rows.map((row) => row.passed),
  PYTHON_NAMESPACE_SPRITE_FAMILIES.flatMap(() => [true, false, true, false]),
)
console.log(
  JSON.stringify({
    namespaceProbeBridge: true,
    observations: rows.reduce((total, row) => total + row.observations, 0),
    families: [...PYTHON_NAMESPACE_SPRITE_FAMILIES],
    hostVerdicts: rows.map((row) => row.passed),
    protectedProgramsExecuted: false,
  }),
)
