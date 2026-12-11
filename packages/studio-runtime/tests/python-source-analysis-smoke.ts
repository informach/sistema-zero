import assert from 'node:assert/strict'
import { chmod, copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { studioPythonExecutionRevision } from '@sistemazero/core/studio/python-execution-content'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import {
  studioPythonLogicalFiles,
  studioPythonRuntimeRoute,
} from '@sistemazero/core/studio/python-runtime-distribution'
import {
  PYTHON_PINTA_REGIONS_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  PYTHON_SOURCE_ANALYSIS_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import { pythonFrameContentSecurityPolicy } from '@sistemazero/core/studio/python-runtime-policy'
import {
  prepareStudioPythonSourceBatch,
  verifyStudioPythonSourceBatchReport,
} from '@sistemazero/core/studio/python-source-analysis'
import { prepareStudioPythonRoleResolution } from '@sistemazero/core/studio/python-symbol-roles'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../studio/scripts/build-python-runtime'
import { sha256 } from '../src/artifacts'
import type { PythonInspectionSandbox } from '../src/python-inspection'
import { runIsolatedPythonSourceAnalysis } from '../src/python-source-isolation'
import { writePrivatePythonFile } from './fixtures/python-private-files'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Heavy exact-SDK proof runs in GitHub only.')
const root = path.resolve(import.meta.dirname, '../../..')
const cache =
  process.env.STUDIO_PYTHON_TEST_CACHE ?? path.join(root, '.cache/studio-python-runtime')
const build = await buildPythonRuntimeDistribution({
  ...PYTHON_RELEASE_BUILD_OPTIONS,
  vendorDirectory: path.join(cache, 'vendor'),
  outputDirectory: path.join(cache, 'distributions'),
})
if (process.env.STUDIO_PYTHON_TEST_EXPECTED_SDK)
  assert.equal(build.hash, process.env.STUDIO_PYTHON_TEST_EXPECTED_SDK)
const image = process.env.STUDIO_PYTHON_TEST_IMAGE ?? 'sistemazero-studio-runtime:verify'
assert(build.manifest.features.includes(PYTHON_SOURCE_ANALYSIS_FEATURE))
assert(build.manifest.features.includes(PYTHON_PUBLIC_NAMESPACE_FEATURE))
assert(build.manifest.features.includes(PYTHON_PINTA_REGIONS_FEATURE))
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'python-source-analysis-verify',
  releaseId: 'verify-1',
  programmingLanguage: 'python',
  kinds: ['classic', 'pro'],
  modes: ['blocks', 'bridge', 'code'],
  capabilities: ['execute'],
  extensions: [],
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
const runId = crypto.randomUUID().replaceAll('-', '')
const outputRoot = path.join(root, '.cache/studio-python-l0/source-analysis-docker', runId)
const longPath = `${Array(15).fill('a').join('/')}/${'z'.repeat(207)}.py`
assert.equal(longPath.length, 240)
const encoder = new TextEncoder()
const historical = '8c171f661ed8ab7fc8977161719585ca9152d4ea565198af4b88e5e5edf5dbcc'
const secondHistorical = '45fcd517e18b31bf972baac82785e139492977f495adfb00ee896ac4c2b8a7c2'
const compiler = {
  manifestSha256: release.manifestSha256,
  pythonVersion: build.manifest.pythonVersion,
  pyodideVersion: build.manifest.pyodideVersion,
}
for (const scenario of [
  'valid',
  'invalid-source',
  'wrong-compiler',
  'tampered-bytes',
  'service-adapter',
] as const) {
  const directory = path.join(outputRoot, scenario)
  await mkdir(directory, { recursive: true })
  const group = (await stat(directory)).gid
  await chmod(directory, 0o775)
  const files = new Map<string, Uint8Array<ArrayBuffer>>()
  const inputs = await Promise.all(
    (['learner', 'initial', 'solution'] as const).map(async (id) => {
      const main =
        id === 'solution'
          ? encoder.encode(
              'from own_helper import value as copied\nimport own_helper as helper\nready=False\ndef local(ready): return ready\nraise RuntimeError("author-code-must-not-execute")\n',
            )
          : scenario === 'invalid-source' && id === 'learner'
            ? encoder.encode('return 1\n')
            : new Uint8Array(
                Buffer.from(
                  '# coding: latin-1\nfrom own_helper import value as copied\nimport own_helper as helper\nação=False\ndef local(ação): return ação\nraise RuntimeError("learner-or-author-code-must-not-execute")\n',
                  'latin1',
                ),
              )
      const sources = new Map([
        ['main.py', main],
        ['empty.pyi', new Uint8Array(0)],
        ['own_helper.py', encoder.encode('value=False\n')],
        [
          'namespace_probe.py',
          encoder.encode(
            'import helpers as model\nfrom .helpers import work as act\nfrom . import nested\nfrom helpers import *\nimport sys as runtime_state\ncopy=model.work\n__all__=["copy","act"]\nraise RuntimeError("namespace-source-must-not-execute")\n',
          ),
        ],
        [
          'never-execute.py',
          encoder.encode(
            'import absent_author_package\nraise RuntimeError("never execute this program")\nwhile True: pass\n',
          ),
        ],
        [longPath, encoder.encode('pass\n')],
      ])
      for (const [file, bytes] of sources) files.set(`${id}/${file}`, bytes)
      const executionPin = id === 'learner' ? historical : secondHistorical
      const content = {
        version: 1 as const,
        configuration: {
          runtime: {
            profileId: 'python-browser',
            releaseId: 'historical-fixture',
            manifestSha256: executionPin,
          },
          extensions: [],
          python: {
            entrypoint: 'main.py',
            dependencyLock: {
              lockVersion: 1 as const,
              target: 'browser' as const,
              pythonVersion: build.manifest.pythonVersion,
              runtimeManifestSha256: executionPin,
              requirementsSha256: await sha256(new Uint8Array(0)),
              packages: [],
            },
          },
        },
        directories: [],
        files: [
          ...(await Promise.all(
            [...sources].map(async ([file, bytes]) => ({
              path: file,
              kind: 'source' as const,
              sha256: await sha256(bytes),
              byteLength: bytes.byteLength,
            })),
          )),
          {
            path: 'models/not-materialized.glb',
            kind: 'asset' as const,
            sha256: 'd'.repeat(64),
            byteLength: 20_000_000,
          },
          {
            path: 'private-notes.md',
            kind: 'source' as const,
            sha256: 'e'.repeat(64),
            byteLength: 100,
          },
        ],
      }
      return {
        id,
        snapshot: {
          ...content,
          projectId: `batch-${id}`,
          revision: await studioPythonExecutionRevision(content),
        },
      }
    }),
  )
  const request = await prepareStudioPythonSourceBatch({
    version: 1,
    contextSha256: await sha256(encoder.encode('owned-private-fixture-context')),
    compiler:
      scenario === 'wrong-compiler' ? { ...compiler, manifestSha256: 'f'.repeat(64) } : compiler,
    inputs,
  })
  const originalRequest = JSON.stringify(request)
  if (scenario !== 'service-adapter') {
    for (const file of studioPythonLogicalFiles(build.manifest)) {
      const target = path.join(directory, 'runtime', file.path)
      await mkdir(path.dirname(target), { recursive: true })
      await copyFile(path.join(build.directory, file.path), target)
    }
    for (const [file, bytes] of files) {
      const target = path.join(directory, 'sources', file)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(
        target,
        scenario === 'tampered-bytes' && file === 'learner/main.py'
          ? encoder.encode('changed')
          : bytes,
      )
    }
    // No project/asset directory exists. This cannot accidentally use the old full-snapshot adapter.
    await writeFile(
      path.join(directory, 'python-source-analysis-options.json'),
      JSON.stringify({
        version: 1,
        sourceBatch: request,
        runtimeManifestSha256: release.manifestSha256,
        runtimeContentSecurityPolicy: pythonFrameContentSecurityPolicy(
          `https://studio-python-runtime.invalid${studioPythonRuntimeRoute(release.manifestSha256)}`,
        ),
        runtimeFiles: studioPythonLogicalFiles(build.manifest),
        runtimeDeployment: { release, distribution: build.manifest },
      }),
    )
  }
  await writeFile(
    path.join(directory, 'trusted-guard.cjs'),
    `const fs=require('node:fs');if(process.getuid()!==1000)throw Error('UID1000 required');fs.accessSync(process.cwd(),fs.constants.W_OK);let denied=false;try{fs.writeFileSync('/opt/sz-runtime/write-probe','bad')}catch(e){if(!['EACCES','EROFS'].includes(e.code))throw e;denied=true}if(!denied)throw Error('Runtime is writable');`,
  )
  const containerName = `sz-source-analysis-${runId}-${scenario}`
  let running = false,
    disposed = false
  let exitCode = -1,
    stdout = '',
    stderr = ''
  const execute = async (cwd: string) => {
    running = true
    const child: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(
      [
        'docker',
        'run',
        '--rm',
        '--name',
        containerName,
        '--group-add',
        String(group),
        '--network',
        'none',
        '--memory',
        '1g',
        '--cpus',
        '1',
        '--pids-limit',
        '256',
        '--read-only',
        '--tmpfs',
        '/tmp:rw,nosuid,nodev,size=256m',
        '--mount',
        `type=bind,source=${directory},target=${cwd}`,
        '--workdir',
        cwd,
        '--entrypoint',
        'node',
        image,
        '--require',
        `${cwd}/trusted-guard.cjs`,
        '/opt/sz-runtime/python-source-analysis.mjs',
      ],
      { windowsHide: true, stdout: 'pipe', stderr: 'pipe' },
    )
    const output: [number, string, string] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    await writeFile(
      path.join(directory, 'docker-output.json'),
      JSON.stringify({ exitCode: output[0], stdout: output[1], stderr: output[2] }),
    )
    running = false
    ;[exitCode, stdout, stderr] = output
    return { success: exitCode === 0, stdout, stderr }
  }

  if (scenario === 'service-adapter') {
    function target(input: string) {
      if (!/^\/workspace\/python-source-analysis\/[a-f0-9]{32}(?:\/|$)/.test(input))
        throw new Error('Unexpected private source workspace')
      const relative = input.replace(/^\/workspace\/python-source-analysis\/[a-f0-9]{32}\/?/, '')
      const resolved = path.resolve(directory, relative)
      if (resolved !== directory && !resolved.startsWith(`${directory}${path.sep}`))
        throw new Error('Private source workspace escape')
      return resolved
    }
    const sandbox: PythonInspectionSandbox = {
      async mkdir(input) {
        await mkdir(target(input), { recursive: true })
      },
      async writeFile(input, body) {
        await writePrivatePythonFile(target(input), body)
      },
      async readFile(input) {
        return { content: await readFile(target(input), 'utf8') }
      },
      async exec(command, options) {
        assert.equal(command, 'node /opt/sz-runtime/python-source-analysis.mjs')
        assert.equal(disposed, false)
        return execute(options.cwd)
      },
      async destroy() {
        disposed = true
        if (running) {
          const child = Bun.spawn(['docker', 'rm', '-f', containerName], {
            windowsHide: true,
            stdout: 'pipe',
            stderr: 'pipe',
          })
          if ((await child.exited) !== 0)
            throw new Error('Private source adapter container cleanup failed')
        }
      },
    }
    await runIsolatedPythonSourceAnalysis({
      request,
      approvedDeployment: { release, distribution: build.manifest },
      signal: new AbortController().signal,
      assertCurrent() {},
      createSandbox: () => sandbox,
      readRuntime: async (file) => Bun.file(path.join(build.directory, file)).stream(),
      readSource: async (id, file) => new Blob([files.get(`${id}/${file}`)!]).stream(),
    })
    assert.equal(disposed, true)
    assert.equal(running, false)
    assert.equal(
      await Bun.file(path.join(directory, 'sources/learner/private-image.png')).exists(),
      false,
    )
  } else await execute('/workspace/source-analysis')
  if (scenario === 'wrong-compiler' || scenario === 'tampered-bytes') {
    assert.notEqual(exitCode, 0, 'Negative control must fail before producing evidence')
    assert.match(
      stderr,
      scenario === 'wrong-compiler' ? /approved compiler/ : /resource (hash|size) changed/,
    )
    assert.equal(
      await Bun.file(path.join(directory, 'python-source-analysis-result.json')).exists(),
      false,
    )
    continue
  }
  assert.equal(exitCode, 0, stderr.slice(-8000))
  const report = await verifyStudioPythonSourceBatchReport(
    JSON.parse(await readFile(path.join(directory, 'python-source-analysis-result.json'), 'utf8')),
    request,
  )
  const summary = JSON.parse(stdout.trim().split('\n').at(-1)!)
  assert.equal(summary.analysisFrames, 1)
  assert.equal(JSON.stringify(request), originalRequest)
  assert.equal(report.inputs[0]!.executionRuntimeManifestSha256, historical)
  assert.equal(report.compiler.manifestSha256, release.manifestSha256)
  const unique = new Set(
    request.inputs.flatMap((input) =>
      input.snapshot.files
        .filter((file) => /\.pyi?$/.test(file.path))
        .map((file) => `${file.path}:${file.sha256}`),
    ),
  )
  assert.deepEqual(report.compilation, {
    uniqueSources: unique.size,
    cacheHits:
      request.inputs.reduce(
        (total, input) =>
          total + input.snapshot.files.filter((file) => /\.pyi?$/.test(file.path)).length,
        0,
      ) - unique.size,
  })
  assert.equal(
    report.inputs.find((input) => input.id === 'learner')!.status,
    scenario === 'valid' || scenario === 'service-adapter' ? 'passed' : 'failed',
  )
  assert(
    report.inputs
      .filter((input) => input.id !== 'learner')
      .every((input) => input.status === 'passed'),
  )
  for (const input of report.inputs) {
    for (const file of input.files)
      if (file.structure) {
        assert(file.structure.bindings.namespace)
        const origins = file.structure.bindings.origins
        assert(origins)
        assert.equal(origins.version, 1)
        assert(origins.deletes)
      }
    const facts = input.files.find((file) => file.path === 'namespace_probe.py')!.structure!
      .bindings
    assert.deepEqual(facts.namespace!.all, ['copy', 'act'])
    assert.deepEqual(facts.namespace!.issues, [])
    assert.deepEqual(facts.namespace!.reservedImports, [4])
    assert.deepEqual(
      facts
        .namespace!.events.filter((event) => event.kind === 'import')
        .map((event) => event.index),
      [0, 1, 2, 3, 4],
    )
    assert.deepEqual(
      facts.namespace!.events.find((event) => event.kind === 'alias'),
      {
        kind: 'alias',
        binding: facts.symbols.find((symbol) => symbol.scope === 's0' && symbol.name === 'copy')!
          .id,
        source: ['model', 'work'],
      },
    )
    assert.equal(facts.imports[1]!.kind, 'member')
    assert.equal(facts.imports[2]!.module, null)
  }
  if (scenario === 'valid' || scenario === 'service-adapter') {
    for (const input of request.inputs) {
      const result = report.inputs.find((result) => result.id === input.id)!
      const bindings = new Map(result.files.map((file) => [file.path, file.structure!.bindings]))
      const projection = prepareStudioPythonNamespace({
        revision: input.snapshot.revision,
        runtimeManifestSha256: input.snapshot.configuration.runtime.manifestSha256,
        compilerFeatures: build.manifest.features,
        entrypoint: input.snapshot.configuration.python.entrypoint,
        files: input.snapshot.files.map((file) => {
          const facts = bindings.get(file.path)
          return facts ? { path: file.path, bindings: facts } : { path: file.path }
        }),
        directories: input.snapshot.directories,
        sdk: {
          runtimeManifestSha256: input.snapshot.configuration.runtime.manifestSha256,
          projectRevision: input.snapshot.revision,
          modules: [],
          mainGlobals: [],
          builtins: [],
        },
      })
      assert.deepEqual(
        projection.modules().map((module) => module.module),
        ['__main__', 'own_helper'],
      )
      const copied = projection.lookup({ module: '__main__', path: ['copied'] })
      const live = projection.lookup({ module: '__main__', path: ['helper', 'value'] })
      assert.equal(copied.status, 'candidate')
      assert.equal(live.status, 'candidate')
      if (copied.status !== 'candidate' || live.status !== 'candidate')
        throw new Error('Native multi-file projection required.')
      assert.equal(copied.storage.module, '__main__')
      assert.equal(copied.storage.name, 'copied')
      assert.equal(live.storage.module, 'own_helper')
      assert.equal(live.storage.name, 'value')
      assert.deepEqual(copied.value, live.value)
      assert.equal(copied.value.kind, 'declaration')
      // These remain declaration candidates: none of the raises/import probes
      // in author/learner fixtures may run during analysis or namespace projection.
    }

    const source = (id: 'learner' | 'initial' | 'solution') =>
      report.inputs
        .find((input) => input.id === id)!
        .files.map((file) => {
          assert(file.structure)
          return { path: file.path, bindings: file.structure.bindings }
        })
    const resolve = prepareStudioPythonRoleResolution({
      current: source('learner'),
      references: [source('initial'), source('solution')],
    })
    assert.deepEqual(resolve({ file: 'main.py', name: 'ready', kind: 'variable' }), {
      status: 'mapped',
      file: 'main.py',
      name: 'ação',
      binding: report.inputs[0]!.files.find(
        (file) => file.path === 'main.py',
      )!.structure!.bindings.symbols.find(
        (symbol) => symbol.scope === 's0' && symbol.name === 'ação',
      )!.id,
    })
  }
  await writeFile(
    path.join(directory, 'receipt.json'),
    JSON.stringify({
      scenario,
      verified: true,
      image,
      sdk: build.hash,
      compiler: report.compiler.manifestSha256,
      originsVersion: 1,
      compilation: report.compilation,
      sourceRetired: disposed,
      runtimeStopped: !running,
    }),
  )
  console.log(
    JSON.stringify({
      scenario,
      verified: true,
      originalSdkPreserved: true,
      analysisFrames: summary.analysisFrames,
      compilation: report.compilation,
    }),
  )
}
