import assert from 'node:assert/strict'
import { chmod, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  judgePythonProjectExecution,
  preparePythonProjectExecution,
} from '@sistemazero/core/learning'
import { studioPythonExecutionRevision } from '@sistemazero/core/studio/python-execution-content'
import {
  readStudioPythonMissionProbe,
  StudioPythonMissionFrameObservationSchema,
  verifyStudioPythonMissionObservation,
} from '@sistemazero/core/studio/python-mission-observation'
import type { StudioPythonModuleAddress } from '@sistemazero/core/studio/python-module-probe'
import {
  StudioPythonPlaytestRecipeSchema,
  verifyStudioPythonPlaytestReport,
} from '@sistemazero/core/studio/python-playtest'
import { studioPythonLogicalFiles } from '@sistemazero/core/studio/python-runtime-distribution'
import { PYTHON_PROJECT_MODULE_PROBES_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import { pythonFrameContentSecurityPolicy } from '@sistemazero/core/studio/python-runtime-policy'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { z } from 'zod'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../studio/scripts/build-python-runtime'
import { sha256 } from '../src/artifacts'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Exact-SDK qualification runs only on GitHub.')
const root = path.resolve(import.meta.dirname, '../../..')
const cache =
  process.env.STUDIO_PYTHON_TEST_CACHE ?? path.join(root, '.cache/studio-python-runtime')
async function processOutput(command: string[]) {
  const child = Bun.spawn(command, { stdout: 'pipe', stderr: 'pipe', windowsHide: true })
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { exitCode, stdout, stderr }
}
const tag = process.env.STUDIO_PYTHON_TEST_IMAGE ?? 'sistemazero-studio-runtime:verify'
const pinned = await processOutput(['docker', 'image', 'inspect', tag, '--format', '{{.Id}}'])
assert.equal(pinned.exitCode, 0, pinned.stderr)
const image = pinned.stdout.trim()
assert.match(image, /^sha256:[a-f0-9]{64}$/)
const profile = await processOutput([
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
assert.equal(profile.exitCode, 0, profile.stderr)
assert.deepEqual(
  JSON.parse(profile.stdout),
  JSON.parse(
    await readFile(
      path.join(root, 'packages/studio-runtime/runtime/validation-profile.json'),
      'utf8',
    ),
  ),
)
const build = await buildPythonRuntimeDistribution({
  ...PYTHON_RELEASE_BUILD_OPTIONS,
  vendorDirectory: path.join(cache, 'vendor'),
  outputDirectory: path.join(cache, 'distributions'),
})
assert(build.manifest.features.includes(PYTHON_PROJECT_MODULE_PROBES_FEATURE))
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'module-probes-qa',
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
const sources = new Map([
  [
    'src/main.py',
    `score = 10
imports = 0
if __name__ == "__main__":
    import sys
    sys.dont_write_bytecode = False
    import helper as old
    from helper import score as copied
    from pathlib import Path
    cache_exists = Path(old.__cached__).is_file()
    old.score = 7
    del sys.modules["helper"]
    import helper as new
    new.score = 9
    old.__file__ = "/misleading.py"
    old.__name__ = "misleading"
    import main as other
    other.score = 2
    import builtins
    original_open = builtins.open
    def changed_open(*args, **kwargs):
        raise RuntimeError("Imports must use the loader API")
    builtins.open = changed_open
    try:
        import fresh as via_loader
    finally:
        builtins.open = original_open
def wrong(a, b):
    return a - b
`,
  ],
  [
    'src/helper.py',
    `import sys
sys.modules["__main__"].imports += 1
score = 0
def somar(a, b):
    return a + b
`,
  ],
  ['src/fresh.py', 'score = 11\n'],
  ['src/unused.py', 'raise RuntimeError("Observation must never import this file")\n'],
])
const files = await Promise.all(
  [...sources].map(async ([file, source]) => {
    const bytes = new TextEncoder().encode(source)
    return { path: file, kind: 'source', byteLength: bytes.byteLength, sha256: await sha256(bytes) }
  }),
)
const content = {
  version: 1,
  configuration: {
    runtime: {
      profileId: release.manifest.profileId,
      releaseId: release.manifest.releaseId,
      manifestSha256: release.manifestSha256,
    },
    extensions: [],
    python: {
      entrypoint: 'src/main.py',
      dependencyLock: {
        lockVersion: 1,
        target: 'browser',
        pythonVersion: build.manifest.pythonVersion,
        runtimeManifestSha256: release.manifestSha256,
        requirementsSha256: await sha256(new Uint8Array()),
        packages: [],
      },
    },
  },
  directories: ['src'],
  files,
}
const snapshot = {
  ...content,
  projectId: 'module-probes-qa',
  revision: await studioPythonExecutionRevision(content),
}
function witness(name = '__main__', file = 'src/main.py') {
  const found = files.find((item) => item.path === file)
  assert(found)
  return { name, file, sha256: found.sha256 }
}
function address(path: string[], module?: ReturnType<typeof witness>): StudioPythonModuleAddress {
  return { path, modules: module ? [witness(), module] : [witness()] }
}
const targets = [
  { path: ['old', 'score'], module: witness('helper', 'src/helper.py'), value: 7 },
  { path: ['new', 'score'], module: witness('helper', 'src/helper.py'), value: 9 },
  { path: ['copied'], value: 0 },
  { path: ['score'], value: 10 },
  { path: ['other', 'score'], module: witness('main'), value: 2 },
  { path: ['imports'], value: 2 },
  { path: ['cache_exists'], value: true },
  { path: ['via_loader', 'score'], module: witness('fresh', 'src/fresh.py'), value: 11 },
]
const valueProbes = targets.map((target) =>
  readStudioPythonMissionProbe({
    type: 'projectValue',
    address: address(target.path, target.module),
  }),
)
const functionProbes = [
  readStudioPythonMissionProbe({
    type: 'projectFunctionReturns',
    id: 'sum',
    address: address(['old', 'somar'], witness('helper', 'src/helper.py')),
    args: [
      [2, 3],
      [-1, 1],
    ],
  }),
  readStudioPythonMissionProbe({
    type: 'projectFunctionReturns',
    id: 'sum',
    address: address(['wrong']),
    args: [
      [2, 3],
      [-1, 1],
    ],
  }),
]
const absentProbe = readStudioPythonMissionProbe({
  type: 'projectValue',
  address: {
    path: ['score'],
    modules: [witness('unused', 'src/unused.py')],
  },
})
const probes = [...valueProbes, ...functionProbes, absentProbe]
const directory = path.join(
  root,
  '.cache/studio-python-l0/module-probes-docker',
  crypto.randomUUID(),
)
await mkdir(path.join(directory, 'project/src'), { recursive: true })
await mkdir(path.join(directory, 'runtime'))
for (const [file, source] of sources) await writeFile(path.join(directory, 'project', file), source)
await copyFile(
  path.join(import.meta.dirname, 'python-module-probes-browser.mjs'),
  path.join(directory, 'driver.mjs'),
)
await copyFile(
  path.join(import.meta.dirname, 'python-qa-browser-session.mjs'),
  path.join(directory, 'python-qa-browser-session.mjs'),
)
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
    payload: { version: 1, name: '', snapshot },
    probes,
  }),
)
await chmod(directory, 0o777)
const container = `sz-module-probes-${crypto.randomUUID().replaceAll('-', '')}`
const deadline = setTimeout(() => {
  void processOutput(['docker', 'stop', '--time', '1', container])
}, 80_000)
try {
  const result = await processOutput([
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
    image,
    '/workspace/probes/driver.mjs',
  ])
  await writeFile(path.join(directory, 'process.json'), JSON.stringify(result))
  assert.equal(result.exitCode, 0, result.stdout + result.stderr)
  const raw = z
    .strictObject({
      observations: z
        .array(
          z.discriminatedUnion('status', [
            z.strictObject({
              status: z.literal('observed'),
              result: StudioPythonMissionFrameObservationSchema,
            }),
            z.strictObject({ status: z.literal('technical'), error: z.string().min(1) }),
          ]),
        )
        .length(probes.length),
      report: z.unknown(),
    })
    .parse(JSON.parse(await readFile(path.join(directory, 'result.json'), 'utf8')))
  const observations = raw.observations.slice(0, -1).map((item, index) => {
    if (item.status !== 'observed') throw new Error(item.error)
    const probe = probes[index]
    assert(probe)
    return verifyStudioPythonMissionObservation(item.result.observation, probe)
  })
  for (const [index, target] of targets.entries()) {
    const item = observations[index]
    assert(item?.type === 'projectValue')
    assert.deepEqual(item.observed, { found: true, value: target.value })
  }
  const old = observations[0],
    fresh = observations[1],
    main = observations[3],
    other = observations[4]
  assert(
    old?.type === 'projectValue' &&
      fresh?.type === 'projectValue' &&
      main?.type === 'projectValue' &&
      other?.type === 'projectValue',
  )
  assert.notEqual(old.instances[1], fresh.instances[1])
  assert.notEqual(main.instances[0], other.instances[1])
  const plan = await preparePythonProjectExecution(
    {
      projectId: snapshot.projectId,
      revision: snapshot.revision,
      runtimeManifestSha256: release.manifestSha256,
      runId: crypto.randomUUID(),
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
    ],
  )
  for (const [index, passed] of [true, false].entries()) {
    const item = observations[targets.length + index]
    assert(item?.type === 'projectFunctionReturns')
    const verdict = judgePythonProjectExecution(plan, {
      version: 1,
      identity: plan.identity,
      observations: [
        { type: 'functionReturns', id: item.id, cases: item.cases, missing: item.missing },
      ],
    })
    assert.equal(verdict[0]?.passed, passed)
  }
  const unavailable = raw.observations.at(-1)
  assert(unavailable?.status === 'technical')
  assert.match(unavailable.error, /instância|módulo|confirmad/i)
  const report = await verifyStudioPythonPlaytestReport(
    raw.report,
    snapshot,
    StudioPythonPlaytestRecipeSchema.parse({
      version: 1,
      mission: true,
      capture: false,
      observeMs: 250,
    }),
  )
  assert.equal(report.stopped, true)
  // Technical observation may be retained in the session error list. It must not
  // be converted to a student's failed objective, or silently retried by importing.
  await writeFile(
    path.join(directory, 'receipt.json'),
    JSON.stringify({
      source: process.env.SOURCE_SHA,
      distribution: build.hash,
      image,
      profile: JSON.parse(profile.stdout),
      observations: observations.length,
      technical: unavailable.error,
      hostVerdicts: [true, false],
      stopped: report.stopped,
    }),
  )
  console.log(
    JSON.stringify({
      moduleProbes: observations.length,
      hostVerdicts: [true, false],
      technical: true,
      distribution: build.hash,
      evidence: directory,
    }),
  )
} finally {
  clearTimeout(deadline)
  await processOutput(['docker', 'rm', '-f', container])
}
