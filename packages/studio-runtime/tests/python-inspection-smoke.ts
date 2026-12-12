import assert from 'node:assert/strict'
import { chmod, mkdir, open, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { studioPythonExecutionRevision } from '@sistemazero/core/studio/python-execution-content'
import {
  PYTHON_BINDING_EVIDENCE_FEATURE,
  PYTHON_PINTA_REGIONS_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../studio/scripts/build-python-runtime'
import { sha256 } from '../src/artifacts'
import { type PythonInspectionSandbox, runIsolatedPythonInspection } from '../src/python-inspection'

// Explicit Docker integration command; the fixtures are controlled and never grant catalog approval.
assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Native SDK proofs run in GitHub only.')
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
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'python-inspection-verify',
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
assert(build.manifest.features.includes(PYTHON_BINDING_EVIDENCE_FEATURE))
assert(build.manifest.features.includes(PYTHON_PINTA_REGIONS_FEATURE))
const runId = crypto.randomUUID().replaceAll('-', '')
const evidenceDirectory = path.join(root, '.cache/studio-python-l0/inspection-docker', runId)
for (const [scenario, source, expected] of [
  [
    'valid',
    '\uFEFFimport absent_student_package\nraise RuntimeError("Compilation must not execute this")\n',
    'passed',
  ],
  ['return', 'return 1\n', 'failed'],
  ['bindings', 'memoria=False\ndef local(memoria): return memoria\n', 'passed'],
  [
    'object-origins',
    'import absent_student_package as tools\npen = tools.Factory()\ncopy = pen\nmove = copy.forward\ndef draw(pen):\n    del pen\nraise RuntimeError("MUST_NOT_EXECUTE")\n',
    'passed',
  ],
  [
    'native-latin1',
    new Uint8Array(Buffer.from('# coding: latin-1\nação=False\n', 'latin1')),
    'passed',
  ],
  ['encoding', '# coding: ascii\nprint("ação")\n', 'failed'],
  ['bom', '\uFEFF# coding: latin-1\npass\n', 'failed'],
  ['hidden', 'print("dotfile source")\n', 'passed'],
] as const) {
  const entrypoint = scenario === 'hidden' ? '.source/.main.py' : 'main.py'
  const files = new Map([
    [entrypoint, typeof source === 'string' ? new TextEncoder().encode(source) : source],
    ['empty.py', new Uint8Array(0)],
  ])
  const content = {
    version: 1 as const,
    configuration: {
      runtime: {
        profileId: release.profileId,
        releaseId: release.releaseId,
        manifestSha256: release.manifestSha256,
      },
      extensions: [],
      python: {
        entrypoint,
        dependencyLock: {
          lockVersion: 1 as const,
          target: 'browser' as const,
          pythonVersion: build.manifest.pythonVersion,
          runtimeManifestSha256: release.manifestSha256,
          requirementsSha256: await sha256(new Uint8Array(0)),
          packages: [],
        },
      },
    },
    directories: [],
    files: await Promise.all(
      [...files].map(async ([path, bytes]) => ({
        path,
        kind: 'source' as const,
        sha256: await sha256(bytes),
        byteLength: bytes.byteLength,
      })),
    ),
  }
  const snapshot = {
    ...content,
    projectId: `inspection-${scenario}`,
    revision: await studioPythonExecutionRevision(content),
  }
  const directory = path.join(evidenceDirectory, scenario)
  await mkdir(directory, { recursive: true })
  // Match the writable job workspace of the real sandbox while retaining UID1000.
  // Only this owned fixture directory is shared; trusted image files stay read-only.
  const directoryGroup = (await stat(directory)).gid
  if (process.platform !== 'win32') await chmod(directory, 0o775)
  const containerName = `sz-python-inspect-${runId}-${scenario}`
  let running = false,
    disposed = false,
    containerCwd = ''
  function target(input: string) {
    if (!/^\/workspace\/python-inspection\/[a-f0-9]{32}(?:\/|$)/.test(input))
      throw new Error('Unexpected sandbox path')
    const relative = input.replace(/^\/workspace\/python-inspection\/[a-f0-9]{32}\/?/, '')
    const resolved = path.resolve(directory, relative)
    if (resolved !== directory && !resolved.startsWith(`${directory}${path.sep}`))
      throw new Error('Fixture path escapes workspace')
    return resolved
  }
  const sandbox: PythonInspectionSandbox = {
    async mkdir(input) {
      await mkdir(target(input), { recursive: true })
    },
    async writeFile(input, data) {
      if (typeof data === 'string') {
        await writeFile(target(input), data, 'utf8')
        return
      }
      const output = await open(target(input), 'w')
      const reader = data.getReader()
      try {
        for (;;) {
          const next = await reader.read()
          if (next.done) break
          let offset = 0
          while (offset < next.value.byteLength) {
            const result = await output.write(next.value, offset, next.value.byteLength - offset)
            offset += result.bytesWritten
          }
        }
      } finally {
        reader.releaseLock()
        await output.close()
      }
    },
    async readFile(input) {
      return { content: await readFile(target(input), 'utf8') }
    },
    async exec(command, options) {
      assert.equal(command, 'node /opt/sz-runtime/python-inspect.mjs')
      if (disposed) throw new Error('Job already retired')
      containerCwd = options.cwd
      const guard = `const fs = require('node:fs'); if(process.getuid()!==1000)throw Error('Production UID1000 required');fs.accessSync(process.cwd(),fs.constants.W_OK); let denied=false; try {fs.writeFileSync('/opt/sz-runtime/write-probe','bad')}catch(e){if(!['EACCES','EROFS'].includes(e.code))throw e; denied=true} if(!denied)throw Error('Trusted runtime is writable');`
      await writeFile(path.join(directory, 'trusted-guard.cjs'), guard)
      running = true
      const child = Bun.spawn(
        [
          'docker',
          'run',
          '--rm',
          '--name',
          containerName,
          ...(process.platform === 'win32' ? [] : ['--group-add', String(directoryGroup)]),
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
          `type=bind,source=${directory},target=${containerCwd}`,
          '--workdir',
          containerCwd,
          '--entrypoint',
          'node',
          image,
          '--require',
          `${containerCwd}/trusted-guard.cjs`,
          '/opt/sz-runtime/python-inspect.mjs',
        ],
        { windowsHide: true, stdout: 'pipe', stderr: 'pipe' },
      )
      const [exitCode, stdout, stderr] = await Promise.all([
        child.exited,
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
      ])
      running = false
      if (exitCode !== 0) console.error('Owned inspection fixture failed:', stderr.slice(-8000))
      await writeFile(
        path.join(directory, 'docker-output.json'),
        JSON.stringify({ exitCode, stdout, stderr }),
      )
      return { success: exitCode === 0, stdout, stderr }
    },
    async destroy() {
      disposed = true
      if (running) {
        const child = Bun.spawn(['docker', 'rm', '-f', containerName], {
          windowsHide: true,
          stdout: 'pipe',
          stderr: 'pipe',
        })
        if ((await child.exited) !== 0) throw new Error('Owned inspection container cleanup failed')
      }
    },
  }
  const started = performance.now()
  const report = await runIsolatedPythonInspection({
    structure: true,
    snapshot,
    approvedDeployment: { release, distribution: build.manifest },
    signal: new AbortController().signal,
    createSandbox: () => sandbox,
    readRuntime: async (file) => Bun.file(path.join(build.directory, file)).stream(),
    readProject: async (file) => new Blob([files.get(file)!]).stream(),
  })
  assert.equal(report.status, expected)
  for (const file of report.files) {
    if (file.status === 'passed') {
      assert(file.structure)
      assert.equal(file.structure.version, 2)
      assert.equal(file.structure.bindings.status, 'complete')
      assert.equal(file.structure.bindings.origins?.version, 1)
    } else assert.equal(file.structure, undefined)
  }
  if (scenario === 'bindings') {
    const facts = report.files.find((file) => file.path === entrypoint)?.structure?.bindings
    assert(facts)
    const memories = facts.symbols.filter((symbol) => symbol.name === 'memoria')
    assert.equal(memories.length, 2)
    assert.equal(memories.find((symbol) => symbol.scope === 's0')?.reads, 0)
    assert.equal(memories.find((symbol) => symbol.scope !== 's0')?.reads, 1)
    assert.equal(new Set(memories.map((symbol) => symbol.id)).size, 2)
  }
  if (scenario === 'object-origins') {
    const facts = report.files.find((file) => file.path === entrypoint)?.structure?.bindings
    assert(facts?.origins)
    const pen = facts.symbols.find((symbol) => symbol.scope === 's0' && symbol.name === 'pen')
    const copy = facts.symbols.find((symbol) => symbol.scope === 's0' && symbol.name === 'copy')
    const move = facts.symbols.find((symbol) => symbol.scope === 's0' && symbol.name === 'move')
    const shadow = facts.symbols.find((symbol) => symbol.scope !== 's0' && symbol.name === 'pen')
    assert(pen && copy && move && shadow)
    const constructorOrigin = facts.origins.items.find((item) => item.binding === pen.id)?.value
    assert(constructorOrigin?.kind === 'call')
    assert.equal(facts.calls[constructorOrigin.index]?.name, 'tools')
    assert.deepEqual(facts.calls[constructorOrigin.index]?.path, ['Factory'])
    assert.deepEqual(facts.origins.items.find((item) => item.binding === copy.id)?.value, {
      kind: 'path',
      binding: pen.id,
      name: 'pen',
      path: [],
    })
    assert.deepEqual(facts.origins.items.find((item) => item.binding === move.id)?.value, {
      kind: 'path',
      binding: copy.id,
      name: 'copy',
      path: ['forward'],
    })
    assert.notEqual(shadow.id, pen.id)
    assert.deepEqual(facts.origins.deletes, [{ binding: shadow.id, scope: shadow.scope }])
  }
  if (scenario === 'native-latin1')
    assert(
      report.files
        .find((file) => file.path === entrypoint)
        ?.structure?.bindings.symbols.some((symbol) => symbol.name === 'ação'),
    )
  assert.equal(report.files.find((file) => file.path === 'empty.py')?.status, 'passed')
  assert.equal(report.revision, snapshot.revision)
  assert.equal(disposed, true)
  assert.equal(running, false)
  await writeFile(
    path.join(directory, 'receipt.json'),
    JSON.stringify({
      scenario,
      status: report.status,
      image,
      sdk: build.hash,
      originsVersion: 1,
      originProbe: scenario === 'object-origins',
      sourceRetired: disposed,
      runtimeStopped: !running,
    }),
  )
  console.log(
    JSON.stringify({
      scenario,
      status: report.status,
      durationMs: Math.round(performance.now() - started),
      revision: report.revision,
      evidence: directory,
    }),
  )
}
