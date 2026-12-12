import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmod, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { StudioPythonBindingsSchema } from '@sistemazero/core/studio/python-bindings'
import { studioPythonExecutionRevision } from '@sistemazero/core/studio/python-execution-content'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import {
  StudioPythonDistributionSchema,
  studioPythonLogicalFiles,
} from '@sistemazero/core/studio/python-runtime-distribution'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import { pythonFrameContentSecurityPolicy } from '@sistemazero/core/studio/python-runtime-policy'
import { prepareStudioPythonSdkCuration } from '@sistemazero/core/studio/python-sdk-curation'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from '@sistemazero/core/studio/python-sdk-curation-source'
import { createStudioPythonSdkRequest } from '@sistemazero/core/studio/python-sdk-service'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { z } from 'zod'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../studio/scripts/build-python-runtime'
import { runIsolatedPythonSdkCuration } from '../src/python-sdk-isolation'
import { pythonSdkDockerSandbox } from './fixtures/python-sdk-docker'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Exact SDK proof runs on GitHub only.')
const root = path.resolve(import.meta.dirname, '../../..')
const originalArtifact = process.env.SDK_CURATION_ORIGINAL_ARTIFACT
async function command(args: string[]) {
  const child = Bun.spawn(args, { stdout: 'pipe', stderr: 'pipe', windowsHide: true })
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { exitCode, stdout, stderr }
}
const imageName = originalArtifact
  ? (await readFile(path.join(originalArtifact, 'image-id.txt'), 'utf8')).trim()
  : (process.env.STUDIO_PYTHON_TEST_IMAGE ?? 'sistemazero-studio-runtime:verify')
const imageQuery = await command(['docker', 'image', 'inspect', imageName, '--format', '{{.Id}}'])
assert.equal(imageQuery.exitCode, 0, imageQuery.stderr)
const image = imageQuery.stdout.trim()
assert.match(image, /^sha256:[a-f0-9]{64}$/)
const profileQuery = await command([
  'docker',
  'run',
  '--rm',
  '--network',
  'none',
  '--entrypoint',
  'cat',
  image,
  '/opt/sz-runtime/validation-profile.json',
])
assert.equal(profileQuery.exitCode, 0, profileQuery.stderr)
const profile = JSON.parse(
  await readFile(
    originalArtifact
      ? path.join(originalArtifact, 'validation-profile.json')
      : path.join(root, 'packages/studio-runtime/runtime/validation-profile.json'),
    'utf8',
  ),
)
assert.deepEqual(JSON.parse(profileQuery.stdout), profile)
async function originalDistribution(directory: string) {
  const folders = (await readdir(path.join(directory, 'python'), { withFileTypes: true })).filter(
    (entry) => entry.isDirectory(),
  )
  assert.equal(folders.length, 1)
  const folder = folders[0]
  assert(folder)
  const sdk = path.join(directory, 'python', folder.name)
  const manifest = StudioPythonDistributionSchema.parse(
    JSON.parse(await readFile(path.join(sdk, 'distribution.json'), 'utf8')),
  )
  assert.equal(await sha256Hex(canonicalJson(manifest)), folder.name)
  return { directory: sdk, hash: folder.name, manifest }
}
const cache =
  process.env.STUDIO_PYTHON_TEST_CACHE ?? path.join(root, '.cache/studio-python-runtime')
const build = originalArtifact
  ? await originalDistribution(originalArtifact)
  : await buildPythonRuntimeDistribution({
      ...PYTHON_RELEASE_BUILD_OPTIONS,
      vendorDirectory: path.join(cache, 'vendor'),
      outputDirectory: path.join(cache, 'distributions'),
    })
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'sdk-curation-proof',
  releaseId: 'verify-1',
  programmingLanguage: 'python',
  kinds: ['classic', 'pro'],
  modes: ['blocks', 'bridge', 'code'],
  capabilities: ['execute'],
  extensions: ['python-turtle', 'python-pgzero', 'python-raylib-2d', 'python-raylib-3d'].map(
    (id) => ({ id, versions: ['1.0.0'] }),
  ),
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
const cases = [
  {
    name: 'stdlib',
    imports: ['math', 'json'],
    extension: undefined,
    source: 'import math as lib\nproof = lib.sqrt\n',
    api: 'math',
    member: 'sqrt',
  },
  {
    name: 'namespace-topology',
    imports: ['empty', 'math'],
    extension: undefined,
    source: 'import empty as local\nfrom math import sqrt as proof\n',
    api: 'math',
    member: 'sqrt',
  },
  {
    name: 'turtle',
    imports: ['turtle'],
    extension: 'python-turtle',
    source: 'import turtle as lib\nproof = lib.Turtle\n',
    api: 'turtle',
    member: 'Turtle',
  },
  {
    name: 'pgzero',
    imports: ['pgzero.builtins'],
    extension: 'python-pgzero',
    source: 'factory = Actor\nfrom pgzero.actor import Actor as same\n',
    api: 'pgzero.builtins',
    member: 'Actor',
  },
  ...['2d', '3d'].map((dimension) => ({
    name: `raylib-${dimension}`,
    imports: ['pyray'],
    extension: `python-raylib-${dimension}`,
    source: 'import pyray as lib\nproof = lib.Vector3\n',
    api: 'pyray',
    member: 'Vector3',
  })),
]
const summaries = []
for (const item of cases) {
  const originalSource = `${item.source}raise RuntimeError("PRIVATE_MODEL_MUST_NOT_EXECUTE")\n`
  const sourcePath = 'lesson/main.py'
  const ownNamespace = item.name === 'namespace-topology'
  const ownChild = 'raise RuntimeError("PRIVATE_CHILD_MUST_NOT_EXECUTE")\n'
  const content = {
    version: 1,
    configuration: {
      runtime: {
        profileId: release.manifest.profileId,
        releaseId: release.manifest.releaseId,
        manifestSha256: release.manifestSha256,
      },
      extensions: item.extension ? [{ id: item.extension, version: '1.0.0' }] : [],
      python: {
        entrypoint: sourcePath,
        dependencyLock: {
          lockVersion: 1,
          target: 'browser',
          pythonVersion: build.manifest.pythonVersion,
          runtimeManifestSha256: release.manifestSha256,
          requirementsSha256: await sha256Hex(''),
          packages: [],
        },
      },
    },
    directories: ownNamespace ? ['lesson', 'lesson/empty'] : ['lesson'],
    files: [
      {
        path: sourcePath,
        kind: 'source',
        byteLength: new TextEncoder().encode(originalSource).byteLength,
        sha256: await sha256Hex(originalSource),
      },
      ...(ownNamespace
        ? [
            {
              path: 'lesson/empty/child.py',
              kind: 'source',
              byteLength: new TextEncoder().encode(ownChild).byteLength,
              sha256: await sha256Hex(ownChild),
            },
          ]
        : []),
    ],
  }
  const target = {
    ...content,
    projectId: `private_model_${item.name}`,
    revision: await studioPythonExecutionRevision(content),
  }
  const prepared = await prepareStudioPythonSdkCuration({
    target,
    imports: item.imports,
    runtimeFeatures: build.manifest.features,
    bootstrapProjectId: `sdk_bootstrap_${item.name}`,
  })
  assert.notEqual(prepared.snapshot.revision, target.revision)
  assert.equal(
    prepared.snapshot.configuration.runtime.manifestSha256,
    target.configuration.runtime.manifestSha256,
  )
  const source = prepared.source()
  assert(!new TextDecoder().decode(source).includes('PRIVATE_MODEL_MUST_NOT_EXECUTE'))
  const directory = path.join(
    root,
    '.cache/studio-python-l0/sdk-curation-docker',
    crypto.randomUUID(),
  )
  for (const folder of prepared.snapshot.directories)
    await mkdir(path.join(directory, 'project', folder), { recursive: true })
  await mkdir(path.join(directory, 'runtime'))
  const bootstrapFile = prepared.snapshot.files[0]
  assert(bootstrapFile)
  await writeFile(path.join(directory, 'project', bootstrapFile.path), source)
  for (const [from, to] of [
    ['python-sdk-curation-browser.mjs', 'driver.mjs'],
    ['python-qa-browser-session.mjs', 'python-qa-browser-session.mjs'],
  ]) {
    assert(from && to)
    await copyFile(path.join(import.meta.dirname, from), path.join(directory, to))
  }
  await writeFile(
    path.join(directory, 'options.json'),
    JSON.stringify({
      version: 1,
      runtimeManifestSha256: release.manifestSha256,
      runtimeFiles: studioPythonLogicalFiles(build.manifest),
      runtimeDeployment: { release, distribution: build.manifest },
      runtimeContentSecurityPolicy: pythonFrameContentSecurityPolicy(
        `https://studio-python-runtime.invalid/v1/runtimes/${release.manifestSha256}/`,
      ),
      payload: { version: 1, name: '', snapshot: prepared.snapshot },
      headerProbe: prepared.headerProbe,
    }),
  )
  await chmod(directory, 0o777)
  const container = `sdk-curation-${crypto.randomUUID().replaceAll('-', '')}`
  const timer = setTimeout(() => {
    void command(['docker', 'stop', '--time', '1', container])
  }, 110000)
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
      `type=bind,source=${directory},target=/workspace/curation`,
      '--mount',
      `type=bind,source=${build.directory},target=/workspace/curation/runtime,readonly`,
      '--workdir',
      '/workspace/curation',
      '--entrypoint',
      'node',
      image,
      '/workspace/curation/driver.mjs',
    ])
    await writeFile(path.join(directory, 'process.json'), JSON.stringify(run))
    assert.equal(run.exitCode, 0, run.stdout + run.stderr)
    const observed = z
      .strictObject({ header: z.unknown(), pages: z.array(z.unknown()), report: z.unknown() })
      .parse(JSON.parse(await readFile(path.join(directory, 'result.json'), 'utf8')))
    const sdk = await prepared.verify({
      header: observed.header,
      pages: observed.pages,
      execution: observed.report,
    })
    assert.equal(sdk.runtimeManifestSha256, target.configuration.runtime.manifestSha256)
    assert.equal(sdk.projectRevision, target.revision)
    assert.equal(sdk.classes?.version, 1)
    const turtle = sdk.classes?.items.find(
      (row) => row.module === 'turtle' && row.member === 'Turtle',
    )
    if (item.name === 'turtle') {
      assert(turtle, 'Original Turtle class identity required')
      const methods = new Map(turtle.methods.map((method) => [method.name, method.canonical]))
      for (const [name, canonical] of Object.entries({
        dot: 'dot',
        circle: 'circle',
        forward: 'forward',
        fd: 'forward',
        back: 'back',
        backward: 'back',
      }))
        assert.equal(methods.get(name), canonical, `Original Turtle method ${name}`)
    }
    if (!originalArtifact) {
      const owned = await pythonSdkDockerSandbox(path.join(directory, 'service-adapter'), image)
      const request = await createStudioPythonSdkRequest({
        version: 1,
        contextSha256: await sha256Hex(`private-sdk-service-${item.name}`),
        curatorSha256: await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE),
        target,
        imports: item.imports,
      })
      const serviceSdk = await runIsolatedPythonSdkCuration({
        request,
        approvedDeployment: { release, distribution: build.manifest },
        bootstrapProjectId: `service_sdk_${item.name}`,
        signal: new AbortController().signal,
        assertCurrent() {},
        createSandbox: () => owned.sandbox,
        readRuntime: async (file) => Bun.file(path.join(build.directory, file)).stream(),
      })
      assert.equal(owned.confirmed(), true)
      assert.deepEqual(serviceSdk, sdk)
      console.log(
        JSON.stringify({ sdkServiceAdapter: true, case: item.name, stoppedAndDestroyed: true }),
      )
    }
    assert(
      sdk.modules
        .find((module) => module.name === item.api)
        ?.members?.some((member) => member.name === item.member),
      item.api,
    )
    const compile = spawnSync(
      'python3',
      ['-I', '-B', path.join(root, 'packages/studio/scripts/python/emit-sdk-curation-bindings.py')],
      {
        input: JSON.stringify({ source: originalSource, path: sourcePath }),
        encoding: 'utf8',
        timeout: 10000,
        maxBuffer: 1024 * 1024,
      },
    )
    assert.equal(compile.status, 0, compile.stderr)
    const bindings = StudioPythonBindingsSchema.parse(JSON.parse(compile.stdout))
    const projected = prepareStudioPythonNamespace({
      revision: target.revision,
      runtimeManifestSha256: sdk.runtimeManifestSha256,
      compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
      entrypoint: sourcePath,
      directories: target.directories,
      files: target.files.map((file) => ({
        path: file.path,
        ...(file.path === sourcePath ? { bindings } : {}),
      })),
      discoverSdk: true,
      sdk,
    })
    const lookup = projected.lookup({
      module: '__main__',
      path: [item.name === 'pgzero' ? 'factory' : 'proof'],
    })
    assert.equal(lookup.status, 'candidate')
    if (lookup.status !== 'candidate') throw new Error('SDK declaration candidate required')
    assert.equal(lookup.value.kind, 'external')
    if (ownNamespace) {
      assert.equal(sdk.modules.find((module) => module.name === 'empty')?.kind, 'namespace')
      assert.equal(
        sdk.modules.some((module) => module.name === 'empty.child'),
        false,
      )
      const local = projected.lookup({ module: '__main__', path: ['local'] })
      assert(local.status === 'candidate')
      assert.deepEqual(local.value, { kind: 'module', module: 'empty' })
    }
    if (item.name === 'pgzero') {
      const copied = projected.lookup({ module: '__main__', path: ['same'] })
      assert(copied.status === 'candidate')
      assert.deepEqual(copied.value, lookup.value)
    }
    const receipt = {
      case: item.name,
      originalSdk: Boolean(originalArtifact),
      distribution: build.hash,
      targetRevision: target.revision,
      bootstrapRevision: prepared.snapshot.revision,
      modules: sdk.modules.length,
      classCount: sdk.classes?.items.length,
      ...(turtle
        ? {
            turtleMethods: turtle.methods.filter((method) =>
              ['dot', 'circle', 'forward', 'fd', 'back', 'backward'].includes(method.name),
            ),
          }
        : {}),
      pages: prepared.header(observed.header).pages,
      bytes: prepared.header(observed.header).bytes,
      value: lookup.value,
    }
    await writeFile(path.join(directory, 'receipt.json'), JSON.stringify(receipt))
    summaries.push(receipt)
    console.log(JSON.stringify(receipt))
  } finally {
    clearTimeout(timer)
    await command(['docker', 'rm', '-f', container])
  }
}
console.log(
  JSON.stringify({
    sdkCuration: true,
    originalSdk: Boolean(originalArtifact),
    distribution: build.hash,
    cases: summaries.length,
  }),
)
