import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  type StudioPythonBindings,
  StudioPythonBindingsSchema,
} from '@sistemazero/core/studio/python-bindings'
import {
  studioPythonExecutionRevision,
  verifyStudioPythonExecutionMetadata,
} from '@sistemazero/core/studio/python-execution-content'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import { StudioPythonNamespaceSdkSchema } from '@sistemazero/core/studio/python-namespace-sdk'
import {
  PYTHON_PROJECT_MISSION_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import { prepareStudioPythonSdkCuration } from '@sistemazero/core/studio/python-sdk-curation'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from '@sistemazero/core/studio/python-sdk-curation-source'
import { z } from 'zod'

const script = path.resolve(
  import.meta.dirname,
  '../../../scripts/tests/python_sdk_curation_test.py',
)
const originalPin = 'a'.repeat(64)
async function target(file = 'lesson/main.py') {
  const content = {
    version: 1,
    configuration: {
      runtime: { profileId: 'original_sdk', releaseId: 'original_1', manifestSha256: originalPin },
      extensions: [],
      python: {
        entrypoint: file,
        dependencyLock: {
          lockVersion: 1,
          target: 'browser',
          pythonVersion: '3.14.2',
          runtimeManifestSha256: originalPin,
          requirementsSha256: 'b'.repeat(64),
          packages: [],
        },
      },
    },
    directories: ['lesson'],
    files: [{ path: file, kind: 'source', sha256: 'c'.repeat(64), byteLength: 15 }],
  }
  return verifyStudioPythonExecutionMetadata({
    ...content,
    projectId: 'original_project',
    revision: await studioPythonExecutionRevision(content),
  })
}
async function prepared(roots: string[], file?: string) {
  return prepareStudioPythonSdkCuration({
    target: await target(file),
    imports: roots,
    runtimeFeatures: [PYTHON_PROJECT_MISSION_FEATURE],
    bootstrapProjectId: 'private_sdk_fixture',
  })
}
type Prepared = Awaited<ReturnType<typeof prepared>>
function execution(plan: Prepared) {
  return {
    version: 1,
    projectId: plan.snapshot.projectId,
    revision: plan.snapshot.revision,
    runtimeManifestSha256: originalPin,
    pythonVersion: '3.14.2',
    instanceId: crypto.randomUUID(),
    runId: crypto.randomUUID(),
    recipe: plan.recipe,
    status: 'passed',
    started: true,
    stopped: true,
    stateBeforeStop: 'completed',
    observedDurationMs: 250,
    stdout: '',
    stderr: '',
    omittedChars: 0,
    errors: [],
    input: { stdinRequests: 0, stdinSubmitted: 0, keysDispatched: 0, clicksDispatched: 0 },
  }
}
const fixtureSchema = z.strictObject({
  roots: z.array(z.string()),
  header: z.unknown(),
  pages: z.array(z.string()),
  data: z.unknown(),
  programs: z.record(z.string(), z.unknown()),
})
async function native() {
  expect(process.env.GITHUB_ACTIONS).toBe('true')
  const directory = await mkdtemp(path.join(tmpdir(), 'sdk-curation-'))
  try {
    const source = path.join(directory, 'curator.py')
    await writeFile(source, STUDIO_PYTHON_SDK_CURATION_SOURCE)
    const suite = spawnSync('python3', ['-I', '-B', script, source], {
      encoding: 'utf8',
      timeout: 20000,
      maxBuffer: 4 * 1024 * 1024,
    })
    expect(suite.status, suite.stderr).toBe(0)
    expect(suite.stderr).toMatch(/Ran 18 tests/)
    const fixture = spawnSync('python3', ['-I', '-B', script, source, '--fixture'], {
      encoding: 'utf8',
      timeout: 20000,
      maxBuffer: 4 * 1024 * 1024,
    })
    expect(fixture.status, fixture.stderr).toBe(0)
    const parsed = fixtureSchema.parse(JSON.parse(fixture.stdout))
    const programs: Record<string, StudioPythonBindings> = {}
    for (const [name, facts] of Object.entries(parsed.programs))
      programs[name] = StudioPythonBindingsSchema.parse(facts)
    return { ...parsed, programs }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
const fixture = native()
function headerReport(raw: unknown) {
  return { type: 'functionReturns', id: 'sdk_header', cases: [{ ok: true, value: raw }] }
}
function pageReports(plan: Prepared, header: unknown, pages: string[]) {
  return plan.pageProbes(header).map((probe, group) => ({
    type: 'functionReturns',
    id: probe.id,
    cases: probe.args.map((_, index) => ({ ok: true, value: pages[group * 8 + index] })),
  }))
}

test('controlled SDK producer runs native positive/negative cases without models or dynamic getters', async () => {
  const raw = await fixture
  const plan = await prepared(raw.roots)
  const original = await target()
  expect(plan.snapshot.configuration.runtime).toEqual(original.configuration.runtime)
  expect(plan.snapshot.configuration.python.dependencyLock).toEqual(
    original.configuration.python.dependencyLock,
  )
  expect(plan.snapshot.revision).not.toBe(original.revision)
  expect(plan.snapshot.files).toHaveLength(1)
  expect(plan.snapshot.files[0]?.path).toBe('lesson/_sz_sdk_bootstrap.py')
  expect(plan.headerProbe.args).toEqual([[raw.roots]])
  const header = headerReport(raw.header)
  const sdk = await plan.verify({
    header,
    pages: pageReports(plan, header, raw.pages),
    execution: execution(plan),
  })
  expect(sdk.runtimeManifestSha256).toBe(originalPin)
  expect(sdk.projectRevision).toBe(original.revision)
  expect(sdk.mainUnknown).toContain('mystery')
  expect(
    sdk.modules
      .find((row) => row.name === 'sdk_alias')
      ?.members?.find((row) => row.name === 'advance')?.origin,
  ).toEqual({ module: 'sdk_fixture', member: 'advance' })
}, 45000)

test('curated real aliases flow through the namespace projector, preserving storage and unknown metadata', async () => {
  const raw = await fixture
  const plan = await prepared(raw.roots)
  const header = headerReport(raw.header)
  const sdk = await plan.verify({
    header,
    pages: pageReports(plan, header, raw.pages),
    execution: execution(plan),
  })
  const make = (name: string) =>
    prepareStudioPythonNamespace({
      revision: sdk.projectRevision,
      runtimeManifestSha256: originalPin,
      compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
      entrypoint: 'main.py',
      directories: [],
      files: [{ path: 'main.py', bindings: raw.programs[name] }],
      sdk,
    })
  const alias = make('alias').lookup({ module: '__main__', path: ['mover'] })
  const owner = make('owner').lookup({ module: '__main__', path: ['mover'] })
  expect(alias).toMatchObject({
    status: 'candidate',
    value: { kind: 'external', module: 'sdk_fixture', name: 'advance' },
  })
  if (alias.status !== 'candidate' || owner.status !== 'candidate')
    throw new Error('Expected SDK candidates')
  expect(alias.value).toEqual(owner.value)
  expect(alias.storage.module).toBe('__main__')
  expect(make('parentOnly').lookup({ module: '__main__', path: ['box', 'child'] }).status).toBe(
    'missing-declaration',
  )
  expect(make('withChild').lookup({ module: '__main__', path: ['box', 'child'] })).toMatchObject({
    status: 'candidate',
    value: { kind: 'module', module: 'sdk_lazy.child' },
  })
  expect(make('metadata').lookup({ module: '__main__', path: ['copy'] })).toMatchObject({
    status: 'candidate',
    value: { kind: 'unknown' },
  })
}, 45000)

test('SDK aliases retain canonical identity when merged with an authored namespace directory', async () => {
  const raw = await fixture
  const plan = await prepared(raw.roots)
  const header = headerReport(raw.header)
  const sdk = await plan.verify({
    header,
    pages: pageReports(plan, header, raw.pages),
    execution: execution(plan),
  })
  const alias = sdk.modules.find((module) => module.name === 'sdk_alias')
  if (!alias) throw new Error('Alias fixture required')
  alias.kind = 'namespace'
  alias.preloaded = false
  const projected = prepareStudioPythonNamespace({
    revision: sdk.projectRevision,
    runtimeManifestSha256: originalPin,
    compilerFeatures: [PYTHON_PUBLIC_NAMESPACE_FEATURE],
    entrypoint: 'main.py',
    directories: ['sdk_alias'],
    files: [{ path: 'main.py', bindings: raw.programs.alias }],
    sdk,
  })
  expect(projected.lookup({ module: '__main__', path: ['mover'] })).toMatchObject({
    status: 'candidate',
    value: { kind: 'external', module: 'sdk_fixture', name: 'advance' },
  })
}, 45000)

test('pages and execution must match the private bootstrap, not the original model or another SDK', async () => {
  const raw = await fixture
  const plan = await prepared(raw.roots)
  const header = headerReport(raw.header)
  const reports = pageReports(plan, header, raw.pages)
  const valid = { header, pages: reports, execution: execution(plan) }
  await expect(plan.verify({ ...valid, pages: reports.slice(1) })).rejects.toThrow()
  const changed = structuredClone(reports)
  const first = changed[0]?.cases[0]
  if (!first || typeof first.value !== 'string') throw new Error('First page required')
  first.value = first.value.replace('{', '[')
  await expect(plan.verify({ ...valid, pages: changed })).rejects.toThrow()
  await expect(
    plan.verify({
      ...valid,
      execution: { ...execution(plan), runtimeManifestSha256: 'd'.repeat(64) },
    }),
  ).rejects.toThrow()
  await expect(
    plan.verify({
      ...valid,
      execution: { ...execution(plan), revision: (await target()).revision },
    }),
  ).rejects.toThrow()
  await expect(
    plan.verify({ ...valid, execution: { ...execution(plan), status: 'failed' } }),
  ).rejects.toThrow()
}, 45000)

test('potential authored bootstrap shadowing is technical and never resolved by executing the original', async () => {
  const raw = await fixture
  const plan = await prepared(raw.roots, 'lesson/sdk_fixture.py')
  const header = headerReport(raw.header)
  await expect(
    plan.verify({
      header,
      pages: pageReports(plan, header, raw.pages),
      execution: execution(plan),
    }),
  ).rejects.toThrow()
}, 45000)

test('SDK API origin claims cannot point to chains, missing members or modules', () => {
  const sdk = {
    runtimeManifestSha256: originalPin,
    projectRevision: 'b'.repeat(64),
    mainGlobals: [],
    builtins: [],
    modules: [
      {
        name: 'api',
        kind: 'module',
        preloaded: true,
        starExports: 'public',
        members: [
          { name: 'first', module: null },
          { name: 'second', module: null, origin: { module: 'api', member: 'first' } },
        ],
      },
    ],
  }
  expect(StudioPythonNamespaceSdkSchema.safeParse(sdk).success).toBe(true)
  for (const member of ['second', 'absent']) {
    const bad = structuredClone(sdk)
    bad.modules[0]?.members.push({ name: 'third', module: null, origin: { module: 'api', member } })
    expect(StudioPythonNamespaceSdkSchema.safeParse(bad).success).toBe(false)
  }
})

test('unsupported SDK transport, duplicate roots and executable names are refused before a run', async () => {
  const original = await target()
  for (const imports of [['math', 'math'], ['math;raise']])
    await expect(
      prepareStudioPythonSdkCuration({
        target: original,
        imports,
        runtimeFeatures: [PYTHON_PROJECT_MISSION_FEATURE],
        bootstrapProjectId: 'sdk_private',
      }),
    ).rejects.toThrow()
  await expect(
    prepareStudioPythonSdkCuration({
      target: original,
      imports: ['math'],
      runtimeFeatures: [],
      bootstrapProjectId: 'sdk_private',
    }),
  ).rejects.toThrow()
})
