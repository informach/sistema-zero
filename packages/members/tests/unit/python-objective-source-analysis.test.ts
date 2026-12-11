import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  preparePythonProjectExecution,
  type SectionPythonProjectCheck,
} from '@sistemazero/core/learning'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { StudioPythonBindingsSchema } from '@sistemazero/core/studio/python-bindings'
import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import {
  PythonMissionValidationReportSchema,
  pythonMissionRecipe,
  verifyPythonMissionRequest,
} from '@sistemazero/core/studio/python-mission-execution'
import { normalizePythonMissionSelection } from '@sistemazero/core/studio/python-mission-selection'
import type { StudioPythonNamespaceSdk } from '@sistemazero/core/studio/python-namespace-sdk'
import type { checkStudioPythonRevision } from '@sistemazero/core/studio/python-runtime-client'
import {
  createStudioPythonSdkReceipt,
  StudioPythonSdkScopeSchema,
  studioPythonSdkJobId,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReference,
} from '@sistemazero/core/studio/python-sdk-service'
import type { StudioPythonSourceBatchReport } from '@sistemazero/core/studio/python-source-analysis'
import {
  createStudioPythonSourceReceipt,
  studioPythonSourceJobId,
  studioPythonSourceScope,
  verifyStudioPythonSourceOpen,
} from '@sistemazero/core/studio/python-source-service'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/server-python-snapshot'
import { pythonSourceTestReport } from '../../../core/tests/fixtures/python-source'
import { pythonDistributionFixture } from '../../../studio-runtime/tests/python-distribution-fixture'
import { PythonObjectiveNamespaceService } from '../../src/application/studio/python-objective-namespace.service'
import { capturePythonObjectiveReferences } from '../../src/application/studio/python-objective-references'
import { PythonObjectiveSourceAnalysisService } from '../../src/application/studio/python-objective-source-analysis.service'
import { PythonProjectCheckerService } from '../../src/application/studio/python-project-checker.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { createStudioAuthoringPolicy } from '../../src/domain/studio/authoring-policy'
import {
  type PythonCheckOwner,
  pythonCheckOwnerSha256,
} from '../../src/domain/studio/python-check-owner'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { controlledPythonValidation } from '../fakes/python-execution-evidence'
import { authoringFixture } from '../fakes/studio-authoring-policy'

// Controlled HTTP/compiler transport only. Real snapshots, policies, hashes, requests,
// reports, receipt verification and authorization are exercised; no grading is faked.
async function fixture(
  namespaces = false,
  probes?: 'supported' | 'legacy' | 'handles-only',
  owner: PythonCheckOwner = { userId: 'learner', accountId: 'family' },
) {
  const original = await authoringFixture('python', 'pro')
  const project = original.project
  if (project.programmingLanguage !== 'python' || project.kind !== 'pro')
    throw new Error('Expected Python Pro')
  project.python.entrypoint = 'main.py'
  project.tree = {
    'main.py': { kind: 'file', content: 'ready=False\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  project.assets = [
    {
      id: 'dot',
      name: 'dot',
      kind: 'image',
      dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    },
  ]
  const runtime = await pythonDistributionFixture({
    sourceAnalysis: true,
    namespaces,
    moduleProbes: probes === 'supported' || probes === 'handles-only',
    spriteFrames: probes !== 'handles-only',
    ...(probes ? { capabilities: ['edit', 'execute'] } : {}),
  })
  const selection = {
    profileId: runtime.deployment.release.profileId,
    releaseId: runtime.deployment.release.releaseId,
    manifestSha256: runtime.deployment.release.manifestSha256,
  }
  if (probes) {
    project.runtime = selection
    project.python.dependencyLock.runtimeManifestSha256 = selection.manifestSha256
  }
  const configuration = {
    ...original.configuration,
    catalog: {
      profiles: [
        ...original.configuration.catalog.profiles,
        {
          id: selection.profileId,
          languages: ['python' as const],
          kinds: ['pro' as const],
          modes: ['code' as const],
          levels: ['avancado' as const],
          releases: [{ id: selection.releaseId, manifestSha256: selection.manifestSha256 }],
        },
      ],
      releases: [...original.configuration.catalog.releases, runtime.deployment.release],
    },
    releases: [
      ...original.configuration.releases,
      {
        runtime: selection,
        status: 'active' as const,
        proTemplateIds: ['python-blank'],
        blockIds: [],
        categoryIds: [],
      },
    ],
  }
  const fixedAuthoring = await createStudioAuthoringPolicy(configuration)
  const current = fixedAuthoring.describe()
  const policy = await createStudioRuntimePolicy(
    configuration,
    createStudioRuntimeHosts(configuration.catalog, [
      { runtime: project.runtime, origin: 'https://runtime.example' },
    ]),
  )
  const checks = [
    {
      id: 'memory',
      label: 'A memória',
      programmingLanguage: 'python' as const,
      profileId: project.runtime.profileId,
      rule: { type: 'declaresVariable' as const, name: 'ready' },
    },
  ]
  const identity = {
    version: 1 as const,
    kind: 'lesson-section' as const,
    id: 'lesson/block/section',
    revision: 'e'.repeat(64),
  }
  const calls: string[] = [],
    uploads = new Map<string, Uint8Array>()
  let allowed = true,
    currentReferences = true
  let open: Awaited<ReturnType<typeof verifyStudioPythonSourceOpen>> | undefined
  let reference: Awaited<ReturnType<typeof verifyStudioPythonSourceReferenceForFixture>> | undefined
  let receipt: Awaited<ReturnType<typeof createStudioPythonSourceReceipt>> | undefined
  let beforeAnalyze = () => {}
  let changeReport = (value: StudioPythonSourceBatchReport) => value
  let metadata: unknown = runtime.deployment
  const makeReferences = (initial = project, solution = project) =>
    capturePythonObjectiveReferences({
      ...owner,
      identity,
      initial,
      solution,
      async assertCurrent() {
        if (!currentReferences) throw new AccessDeniedError('Reference context withdrawn')
      },
    })
  const references = makeReferences()
  const sdkRequests: Awaited<ReturnType<typeof verifyStudioPythonSdkOpen>>[] = []
  const sdkJobs = new Map<
    string,
    {
      open: Awaited<ReturnType<typeof verifyStudioPythonSdkOpen>>
      reference: Awaited<ReturnType<typeof verifyStudioPythonSdkReference>>
      receipt?: Awaited<ReturnType<typeof createStudioPythonSdkReceipt>>
      retired?: boolean
    }
  >()
  let peakLiveSdkJobs = 0
  let sdkCleanupFails = false
  let sourceCleanupFails = false
  let sdkCapture = (
    open: Awaited<ReturnType<typeof verifyStudioPythonSdkOpen>>,
  ): StudioPythonNamespaceSdk => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: open.request.imports.map((name) => ({
      name,
      kind: 'module',
      preloaded: false,
      members: [{ name: 'sqrt', module: null }],
      starExports: 'public',
    })),
    mainGlobals: [],
    builtins: [],
  })
  let beforeSdkCurate = async () => {}
  const fetchImpl = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const request = new Request(input, init),
        path = new URL(request.url).pathname
      calls.push(path)
      if (path.startsWith('/v1/runtime-deployments/')) {
        expect(request.headers.get('Authorization')).toBeNull()
        return Response.json(metadata)
      }
      expect(request.headers.get('Authorization')).toBe('Bearer server-only-token')
      if (path.startsWith('/v1/python/sdk-curations')) {
        if (path === '/v1/python/sdk-curations') {
          const sdkOpen = await verifyStudioPythonSdkOpen(await request.json())
          sdkRequests.push(sdkOpen)
          const sdkReference = await verifyStudioPythonSdkReference({
            version: 1,
            kind: 'python-sdk-curation',
            jobId: await studioPythonSdkJobId(sdkOpen.scope),
            generation: crypto.randomUUID(),
            scope: sdkOpen.scope,
          })
          sdkJobs.set(sdkReference.jobId, { open: sdkOpen, reference: sdkReference })
          peakLiveSdkJobs = Math.max(
            peakLiveSdkJobs,
            [...sdkJobs.values()].filter((job) => !job.retired).length,
          )
          return Response.json({ ok: true, input: sdkReference })
        }
        const body = await request.json()
        if (path.endsWith('/remove')) {
          if (sdkCleanupFails) return Response.json({ error: 'cleanup pending' }, { status: 503 })
          const scope = StudioPythonSdkScopeSchema.parse(body)
          const sdkJob = sdkJobs.get(await studioPythonSdkJobId(scope))
          if (sdkJob) sdkJob.retired = true
          return Response.json({ ok: true, retired: true, cleanupConfirmed: true })
        }
        const sdkJob = sdkJobs.get(path.endsWith('/receipt') ? body.reference.jobId : body.jobId)
        if (!sdkJob) throw new Error('SDK admission required')
        if (path.endsWith('/receipt'))
          return sdkJob.retired
            ? Response.json({ error: 'retired' }, { status: 410 })
            : Response.json({ ok: true, receipt: sdkJob.receipt })
        await beforeSdkCurate()
        if (sdkJob.retired) return Response.json({ error: 'retired' }, { status: 410 })
        const sdk = sdkCapture(sdkJob.open)
        sdkJob.receipt = await createStudioPythonSdkReceipt({
          version: 1,
          kind: 'python-sdk-namespace',
          reference: sdkJob.reference,
          configuration: '1'.repeat(64),
          contextSha256: sdkJob.open.request.contextSha256,
          curatorSha256: sdkJob.open.request.curatorSha256,
          target: {
            projectId: sdkJob.open.request.target.projectId,
            revision: sdkJob.open.request.target.revision,
            runtimeManifestSha256: sdkJob.open.request.target.configuration.runtime.manifestSha256,
          },
          sdkSha256: await sha256Hex(canonicalJson(sdk)),
        })
        return Response.json({ ok: true, sdk, receipt: sdkJob.receipt })
      }
      if (path.endsWith('/remove'))
        return Response.json({ ok: true, retired: true, cleanupConfirmed: !sourceCleanupFails })
      if (path === '/v1/python/source-inputs') {
        open = await verifyStudioPythonSourceOpen(await request.json())
        reference = await verifyStudioPythonSourceReferenceForFixture(open)
        return Response.json({ ok: true, input: reference })
      }
      if (path.includes('/upload/')) {
        const hash = path.split('/').at(-1)!,
          bytes = new Uint8Array(await request.arrayBuffer())
        expect(await sha256Hex(new TextDecoder().decode(bytes))).toBe(hash)
        uploads.set(hash, bytes)
        return Response.json({ ok: true, file: { sha256: hash, bytes: bytes.byteLength } })
      }
      if (!open || !reference) throw new Error('No private admission')
      if (path.endsWith('/receipt')) return Response.json({ ok: true, receipt })
      if (path.endsWith('/analyze')) {
        beforeAnalyze()
        const report = changeReport(pythonSourceTestReport(open.batch))
        if (report.inputs.every((item) => item.status === 'passed')) {
          const learner = open.batch.inputs[0]!.snapshot
          receipt = await createStudioPythonSourceReceipt({
            version: 1,
            kind: 'python-source-compilation',
            reference,
            contextSha256: open.batch.contextSha256,
            compiler: open.batch.compiler,
            reportSha256: await sha256Hex(canonicalJson(report)),
            learner: {
              projectId: learner.projectId,
              revision: learner.revision,
              executionRuntimeManifestSha256: learner.configuration.runtime.manifestSha256,
              pythonVersion: learner.configuration.python.dependencyLock.pythonVersion,
            },
          })
        }
        return Response.json({ ok: true, report, ...(receipt ? { receipt } : {}) })
      }
      throw new Error('Unexpected private route')
    },
    { preconnect: fetch.preconnect },
  )
  const serviceOptions = {
    runtimeUrl: 'https://runtime.example',
    runtimeToken: 'server-only-token',
    policy,
    authoring: { describe: () => structuredClone(current) },
    fetchImpl,
  }
  const service = new PythonObjectiveSourceAnalysisService(serviceOptions)
  const input = {
    ...owner,
    project,
    checks,
    references,
    signal: new AbortController().signal,
    async authorize() {
      if (!allowed) throw new AccessDeniedError('Lesson permission withdrawn')
      return {}
    },
  }
  return {
    input,
    service,
    policy,
    serviceOptions,
    namespaceService: new PythonObjectiveNamespaceService({
      sourceAnalysis: service,
      runtimeUrl: serviceOptions.runtimeUrl,
      runtimeToken: serviceOptions.runtimeToken,
      fetchImpl,
    }),
    sdkRequests,
    liveSdkJobs: () => [...sdkJobs.values()].filter((job) => !job.retired).length,
    peakSdkJobs: () => peakLiveSdkJobs,
    setSdkCapture(next: typeof sdkCapture) {
      sdkCapture = next
    },
    setBeforeSdkCurate(next: typeof beforeSdkCurate) {
      beforeSdkCurate = next
    },
    setSourceCleanupFails(value: boolean) {
      sourceCleanupFails = value
    },
    setSdkCleanupFails(value: boolean) {
      sdkCleanupFails = value
    },
    project,
    checks,
    references,
    makeReferences,
    calls,
    uploads,
    selection,
    runtime,
    current,
    withdraw() {
      allowed = false
    },
    withdrawReferences() {
      currentReferences = false
    },
    setBeforeAnalyze(next: typeof beforeAnalyze) {
      beforeAnalyze = next
    },
    setReport(next: typeof changeReport) {
      changeReport = next
    },
    transformReport(next: typeof changeReport) {
      const previous = changeReport
      changeReport = (report) => next(previous(report))
    },
    setMetadata(next: unknown) {
      metadata = next
    },
    getOpen: () => open,
  }
}
async function verifyStudioPythonSourceReferenceForFixture(
  open: Awaited<ReturnType<typeof verifyStudioPythonSourceOpen>>,
) {
  const scope = studioPythonSourceScope(open)
  return {
    version: 1 as const,
    kind: 'python-source-analysis' as const,
    jobId: await studioPythonSourceJobId(scope),
    generation: crypto.randomUUID(),
    scope,
  }
}

test('host prepares private references through exact compiler admission without changing learner SDK, source, lock or assets', async () => {
  const f = await fixture(),
    original = structuredClone(f.project)
  const result = await f.service.analyze(f.input)
  expect(f.project).toEqual(original)
  expect(result.batch.inputs.map((item) => item.id)).toEqual(['learner', 'initial', 'solution'])
  expect(result.batch.compiler.manifestSha256).toBe(f.selection.manifestSha256)
  expect(result.batch.inputs[0]!.snapshot.configuration.runtime).toEqual(f.project.runtime)
  expect(result.batch.inputs[0]!.snapshot.configuration.python).toEqual(f.project.python)
  expect(result.batch.inputs[0]!.snapshot.files.some((file) => file.kind === 'asset')).toBe(true)
  const hashes = new Set(
    result.batch.inputs.flatMap((item) =>
      item.snapshot.files
        .filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
        .map((file) => file.sha256),
    ),
  )
  expect([...f.uploads.keys()].sort()).toEqual([...hashes].sort())
  expect((await result.attest()).learner.revision).toBe(result.batch.inputs[0]!.snapshot.revision)
  await result.retire()
  expect(f.calls.at(-1)).toEndWith('/remove')
})
test('private source lease cannot be used under a different account/profile', async () => {
  const f = await fixture()
  await expect(f.service.analyze({ ...f.input, userId: 'other-child' })).rejects.toThrow()
  expect(f.calls).toHaveLength(0)
})

test('school private analysis uses the public owner through source and SDK requests', async () => {
  const owner = { userId: 'school-child', accountId: null }
  const f = await fixture(true, undefined, owner)
  f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolve('learner', [{ module: '__main__', path: ['chosen'] }])
    const expected = pythonCheckOwnerSha256(owner)
    expect(f.getOpen()?.owner).toBe(expected)
    expect(f.references.ownerSha256).toBe(expected)
    expect(f.sdkRequests).toHaveLength(2)
    expect(f.sdkRequests.every((request) => request.scope.owner === expected)).toBe(true)
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(3)
})

test('school private references reject another profile, family transfer and an omitted account state before remote work', async () => {
  for (const replacement of [
    { userId: 'other-child', accountId: null },
    { userId: 'school-child', accountId: 'new-family' },
    { userId: 'school-child', accountId: undefined },
  ]) {
    const f = await fixture(true, undefined, { userId: 'school-child', accountId: null })
    for (const service of [f.service, f.namespaceService])
      await expect(
        Reflect.apply(service.analyze, service, [{ ...f.input, ...replacement }]),
      ).rejects.toThrow()
    expect(f.calls).toHaveLength(0)
    expect(f.uploads.size).toBe(0)
    expect(f.sdkRequests).toHaveLength(0)
  }
  const family = await fixture(true)
  await expect(
    family.namespaceService.analyze({ ...family.input, accountId: null }),
  ).rejects.toThrow()
  expect(family.calls).toHaveLength(0)
})

test('school session withdrawal, reference withdrawal and cancellation prevent acceptance and retire private work', async () => {
  for (const mode of ['session', 'references', 'abort'] as const) {
    const f = await fixture(true, undefined, { userId: 'school-child', accountId: null })
    f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
    const controller = new AbortController()
    const lease = await f.namespaceService.analyze({ ...f.input, signal: controller.signal })
    try {
      const result = await lease.resolve('learner', [{ module: '__main__', path: ['chosen'] }])
      if (mode === 'session') f.withdraw()
      if (mode === 'references') f.withdrawReferences()
      if (mode === 'abort') controller.abort()
      await expect(lease.attest([result])).rejects.toThrow()
      expect(f.sdkRequests).toHaveLength(2)
    } finally {
      await lease.retire()
    }
    expect(f.liveSdkJobs()).toBe(0)
    expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(3)
  }
})
test('private compiler revocation or loss of reference authority after admission retires the request without releasing evidence', async () => {
  for (const mode of ['compiler', 'reference', 'permission'] as const) {
    const f = await fixture()
    f.setBeforeAnalyze(() => {
      if (mode === 'compiler')
        f.current.releases.find(
          (item) => item.runtime.manifestSha256 === f.selection.manifestSha256,
        )!.status = 'revoked'
      else if (mode === 'reference') f.withdrawReferences()
      else f.withdraw()
    })
    await expect(f.service.analyze(f.input)).rejects.toThrow()
    expect(f.calls.at(-1)).toEndWith('/remove')
  }
})
test('unknown, retired or incomplete compiler candidates fail before any source request', async () => {
  for (const mode of ['retired', 'missing-feature'] as const) {
    const f = await fixture()
    if (mode === 'retired')
      f.current.releases.find(
        (item) => item.runtime.manifestSha256 === f.selection.manifestSha256,
      )!.status = 'retired'
    else
      f.current.catalog.releases.find((item) => item.manifestSha256 === f.selection.manifestSha256)!
        .manifest.python!.features = []
    await expect(f.service.analyze(f.input)).rejects.toThrow('verificação Python está indisponível')
    expect(f.calls).toHaveLength(0)
  }
})
test('a deployment with another pin is never accepted merely because its version is compatible', async () => {
  const f = await fixture(),
    other = await pythonDistributionFixture()
  f.setMetadata(other.deployment)
  await expect(f.service.analyze(f.input)).rejects.toThrow('verificação Python está indisponível')
  expect(f.calls).toHaveLength(1)
  expect(f.uploads.size).toBe(0)
})
test('syntax failure in a protected teacher model is technical and never exposed as learner evidence', async () => {
  const f = await fixture()
  f.setReport((report) => ({
    ...report,
    inputs: report.inputs.map((item) =>
      item.id === 'solution'
        ? {
            ...item,
            status: 'failed',
            files: item.files.map((file) => ({
              ...file,
              status: 'failed',
              structure: undefined,
              diagnostics: [{ message: 'PRIVATE AUTHOR DIAGNOSTIC' }],
            })),
          }
        : item,
    ),
  }))
  await expect(f.service.analyze(f.input)).rejects.toThrow('verificação Python está indisponível')
  expect(f.calls.at(-1)).toEndWith('/remove')
})
test('learner syntax failure preserves its exact-revision evidence without inventing a receipt or a grading verdict', async () => {
  const f = await fixture()
  f.setReport((report) => ({
    ...report,
    inputs: report.inputs.map((item) =>
      item.id === 'learner'
        ? {
            ...item,
            status: 'failed',
            files: item.files.map((file) => ({
              ...file,
              status: 'failed',
              structure: undefined,
              diagnostics: [{ message: 'SyntaxError' }],
            })),
          }
        : item,
    ),
  }))
  const result = await f.service.analyze(f.input)
  expect(result.report.inputs[0]!.status).toBe('failed')
  expect(result.receipt).toBeUndefined()
  expect(f.calls.at(-1)).toEndWith('/remove')
  await expect(result.attest()).rejects.toThrow()
})
test('criteria and private program revisions both enter the context digest, while caller edits after start cannot change the captured source', async () => {
  const f = await fixture(),
    before = structuredClone(f.project)
  const pending = f.service.analyze(f.input)
  f.project.tree['main.py'] = { kind: 'file', content: 'caller edited after start' }
  const first = await pending
  await first.retire()
  const g = await fixture()
  g.project.tree['main.py'] = before.tree['main.py']!
  g.checks[0]!.label = 'Updated criterion'
  const second = await g.service.analyze(g.input)
  await second.retire()
  expect(first.batch.inputs[0]!.snapshot.revision).toBe(second.batch.inputs[0]!.snapshot.revision)
  expect(first.batch.contextSha256).not.toBe(second.batch.contextSha256)
  const solution = structuredClone(g.project)
  solution.tree['main.py'] = { kind: 'file', content: 'ready=True\n' }
  const third = await g.service.analyze({
    ...g.input,
    references: g.makeReferences(g.project, solution),
  })
  await third.retire()
  expect(second.batch.contextSha256).not.toBe(third.batch.contextSha256)
})
test('a tampered report is discarded and a withdrawn permission also invalidates an already returned receipt', async () => {
  const f = await fixture()
  f.setReport((report) => ({
    ...report,
    inputs: report.inputs.map((item) => ({ ...item, revision: '0'.repeat(64) })),
  }))
  await expect(f.service.analyze(f.input)).rejects.toThrow('verificação Python está indisponível')
  expect(f.calls.at(-1)).toEndWith('/remove')
  const g = await fixture(),
    result = await g.service.analyze(g.input)
  g.withdraw()
  await expect(result.attest()).rejects.toThrow('Lesson permission withdrawn')
  await result.retire()
})

test('material readers cannot relabel the project or its original execution SDK', async () => {
  const f = await fixture()
  const service = new PythonObjectiveSourceAnalysisService({
    ...f.serviceOptions,
    async prepareSnapshot(raw, options) {
      const candidate = StudioProjectDocumentSchema.parse(raw)
      if (candidate.programmingLanguage !== 'python') throw new Error('Expected Python')
      candidate.runtime = f.selection
      candidate.python.dependencyLock.runtimeManifestSha256 = f.selection.manifestSha256
      return preparePythonExecutionSnapshot(candidate, options)
    },
  })
  const pending = service.analyze(f.input).then(async (result) => {
    await result.retire()
    return result
  })
  await expect(pending).rejects.toThrow('verificação Python está indisponível')
  expect(f.calls.some((path) => path === '/v1/python/source-inputs')).toBe(false)
})

// Native semantics are qualified separately by objectives-python.yml and the
// real SDK image. These tests exercise host selection/leases with controlled facts.
function namespaceGraph(module?: string, member?: string) {
  return StudioPythonBindingsSchema.parse({
    version: 2,
    accesses: { version: 1, items: [] },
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
        name: 'chosen',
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
function namespaceReport(report: StudioPythonSourceBatchReport, module?: string, member?: string) {
  const detached = structuredClone(report)
  for (const item of detached.inputs)
    for (const file of item.files) {
      if (!file.structure) throw new Error('Facts required')
      // The transport fixture may reuse the same structure for equal bytes.
      // Namespace scenarios customize each input independently.
      file.structure = { ...file.structure, bindings: namespaceGraph(module, member) }
    }
  return detached
}

// Controlled compiler/transport facts; actual CPython semantics are exercised by
// the compiled projects in objectives-python.yml, not by this fixture.
async function objectMethodFixture(knownConstructor = true, probes?: 'supported') {
  const f = await fixture(true, probes)
  f.setReport((report) => {
    const result = namespaceReport(report)
    for (const input of result.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Structure required')
        file.structure.bindings = StudioPythonBindingsSchema.parse({
          version: 2,
          status: 'complete',
          issues: [],
          scopes: [
            { id: 's0', parent: null, kind: 'module', name: 'top', line: 0 },
            { id: 's1', parent: 's0', kind: 'function', name: 'paint', line: 1 },
          ],
          symbols: [
            {
              id: 'b0',
              scope: 's0',
              name: 'paint',
              kinds: ['function'],
              reads: 0,
              writes: 1,
              definitions: [
                {
                  kind: 'function',
                  scope: 's0',
                  category: 'function',
                  tokens: [['shape', 'a'.repeat(64)]],
                },
              ],
            },
            {
              id: 'b1',
              scope: 's1',
              name: 'tools',
              kinds: ['import'],
              reads: 1,
              writes: 1,
              definitions: [
                {
                  kind: 'import',
                  scope: 's1',
                  category: 'import',
                  tokens: [['shape', 'b'.repeat(64)]],
                },
              ],
            },
            {
              id: 'b2',
              scope: 's1',
              name: 'pen',
              kinds: ['variable'],
              reads: 1,
              writes: 1,
              definitions: [
                {
                  kind: 'variable',
                  scope: 's1',
                  category: 'expression',
                  tokens: [['shape', 'c'.repeat(64)]],
                },
              ],
            },
          ],
          imports: [
            { kind: 'module', scope: 's1', binding: 'b1', module: 'turtle', bound: 'module' },
          ],
          calls: [
            {
              scope: 's1',
              binding: 'b1',
              name: 'tools',
              path: [knownConstructor ? 'Turtle' : 'unavailable'],
            },
            { scope: 's1', binding: 'b2', name: 'pen', path: ['fd'] },
          ],
          accesses: {
            version: 1,
            items: [
              {
                id: 'a0',
                scope: 's1',
                binding: 'b1',
                path: [knownConstructor ? 'Turtle' : 'unavailable'],
                mode: 'read',
              },
              { id: 'a1', scope: 's1', binding: 'b2', path: ['fd'], mode: 'read' },
            ],
          },
          origins: {
            version: 1,
            deletes: [],
            items: [{ binding: 'b2', definition: 0, value: { kind: 'call', index: 0 } }],
          },
          namespace: {
            version: 1,
            all: null,
            issues: [],
            events: [{ kind: 'binding', binding: 'b0' }],
            reservedImports: [0],
            mutations: [],
            unstable: [],
          },
        })
      }
    return result
  })
  f.setSdkCapture(turtleSdkCapture)
  return f
}

function turtleSdkCapture(
  open: Awaited<ReturnType<typeof verifyStudioPythonSdkOpen>>,
): StudioPythonNamespaceSdk {
  return {
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: true,
        members: open.request.imports.includes('math') ? [{ name: 'sqrt', module: null }] : null,
        starExports: open.request.imports.includes('math') ? 'public' : null,
      },
      ...open.request.imports
        .filter((name) => name !== 'math')
        .map((name) => ({
          name,
          kind: 'module' as const,
          preloaded: false,
          members: [{ name: 'Turtle', module: null }],
          starExports: 'public' as const,
        })),
    ],
    mainGlobals: [],
    builtins: [],
    classes: {
      version: 1,
      items: open.request.imports.includes('turtle')
        ? [
            {
              module: 'turtle',
              member: 'Turtle',
              methods: [
                { name: 'fd', canonical: 'forward' },
                { name: 'forward', canonical: 'forward' },
                { name: 'back', canonical: 'backward' },
                { name: 'backward', canonical: 'backward' },
                { name: 'dot', canonical: 'dot' },
                { name: 'circle', canonical: 'circle' },
              ],
            },
          ]
        : [],
    },
  }
}

async function scopedMethodsFixture(nativeOrigins = true) {
  const f = await fixture(true, 'supported')
  f.project.tree['main.py'] = {
    kind: 'file',
    content:
      'def voltar():\n import turtle as tools\n pen=tools.Turtle()\n pen.backward(5)\ndef desenhar():\n import turtle as tools\n pen=tools.Turtle()\n pen.fd(5)\n',
  }
  const model = structuredClone(f.project)
  model.tree['main.py'] = {
    kind: 'file',
    content:
      'def original():\n import turtle as tools\n pen=tools.Turtle()\n pen.forward(5)\ndef outra():\n import turtle as tools\n pen=tools.Turtle()\n pen.back(5)\n',
  }
  f.setSdkCapture(turtleSdkCapture)
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Facts required')
        const learner = input.id === 'learner'
        const functions = learner ? ['voltar', 'desenhar'] : ['original', 'outra']
        const methods = learner ? ['backward', 'fd'] : ['forward', 'back']
        file.structure.bindings = StudioPythonBindingsSchema.parse({
          version: 2,
          status: 'complete',
          issues: [],
          scopes: [
            { id: 's0', parent: null, kind: 'module', name: 'top', line: 0 },
            ...functions.map((name, index) => ({
              id: `s${index + 1}`,
              parent: 's0',
              kind: 'function',
              name,
              line: index * 4 + 1,
            })),
          ],
          symbols: functions.flatMap((name, index) => {
            const scope = `s${index + 1}`
            const imported = `b${index * 3 + 1}`
            const pen = `b${index * 3 + 2}`
            return [
              {
                id: `b${index * 3}`,
                scope: 's0',
                name,
                kinds: ['function'],
                reads: 0,
                writes: 1,
                definitions: [
                  {
                    kind: 'function',
                    scope: 's0',
                    category: 'function',
                    tokens: [
                      ['shape', 'a'.repeat(64)],
                      ['binding', imported],
                      ['access', `a${index * 2}`],
                      ['binding', pen],
                      ['access', `a${index * 2 + 1}`],
                    ],
                  },
                ],
              },
              {
                id: imported,
                scope,
                name: 'tools',
                kinds: ['import'],
                reads: 1,
                writes: 1,
                definitions: [
                  {
                    kind: 'import',
                    scope,
                    category: 'import',
                    tokens: [['shape', 'b'.repeat(64)]],
                  },
                ],
              },
              {
                id: pen,
                scope,
                name: 'pen',
                kinds: ['variable'],
                reads: 1,
                writes: 1,
                definitions: [
                  {
                    kind: 'variable',
                    scope,
                    category: 'expression',
                    tokens: [['shape', 'c'.repeat(64)]],
                  },
                ],
              },
            ]
          }),
          imports: functions.map((_, index) => ({
            kind: 'module',
            scope: `s${index + 1}`,
            binding: `b${index * 3 + 1}`,
            module: 'turtle',
            bound: 'module',
          })),
          calls: functions.flatMap((_, index) => [
            {
              scope: `s${index + 1}`,
              binding: `b${index * 3 + 1}`,
              name: 'tools',
              path: ['Turtle'],
            },
            {
              scope: `s${index + 1}`,
              binding: `b${index * 3 + 2}`,
              name: 'pen',
              path: [methods[index]],
            },
          ]),
          accesses: {
            version: 1,
            items: functions.flatMap((_, index) => [
              {
                id: `a${index * 2}`,
                scope: `s${index + 1}`,
                binding: `b${index * 3 + 1}`,
                path: ['Turtle'],
                mode: 'read',
              },
              {
                id: `a${index * 2 + 1}`,
                scope: `s${index + 1}`,
                binding: `b${index * 3 + 2}`,
                path: [methods[index]],
                mode: 'read',
              },
            ]),
          },
          ...(nativeOrigins
            ? {
                origins: {
                  version: 1,
                  deletes: [],
                  items: functions.map((_, index) => ({
                    binding: `b${index * 3 + 2}`,
                    definition: 0,
                    value: { kind: 'call', index: index * 2 },
                  })),
                },
              }
            : {}),
          namespace: {
            version: 1,
            all: null,
            issues: [],
            events: functions.map((_, index) => ({ kind: 'binding', binding: `b${index * 3}` })),
            reservedImports: [0, 1],
            mutations: [],
            unstable: [],
          },
        })
      }
    return output
  })
  return { f, input: { ...f.input, references: f.makeReferences(model, model) } }
}

const scopedFunctionProbe = [
  {
    symbol: { file: 'main.py', name: 'original', kind: 'function' as const },
    probe: { type: 'projectFunctionReturns' as const, id: 'draw', args: [[]] },
  },
]

test('private host maps reordered renamed scoped SDK methods into a normal original-program probe without rewriting source', async () => {
  const { f, input } = await scopedMethodsFixture()
  const original = structuredClone(f.project)
  const lease = await f.namespaceService.analyze(input)
  try {
    // Mission preparation starts with ordinary module paths before root-role
    // discovery expands the SDK capture for function-local imports.
    const member = await lease.resolveMemberPaths([
      {
        file: 'main.py',
        path: ['original'],
        probe: scopedFunctionProbe[0]!.probe,
      },
    ])
    expect(member.memberRoles?.[0]?.target.path).toEqual(['desenhar'])
    expect(member.probes?.[0]?.probe.address.path).toEqual(['desenhar'])
    expect(member.declarationImports).toBeUndefined()
    const result = await lease.resolveSymbols(scopedFunctionProbe)
    expect(result.roles?.[0]?.target.name).toBe('desenhar')
    expect(result.probes?.[0]?.probe.address).toMatchObject({
      path: ['desenhar'],
      modules: [{ name: '__main__', file: 'main.py' }],
    })
    expect(result.modules.filter((module) => module.source === 'project')).toHaveLength(1)
    expect(result.declarationImports).toBeUndefined()
    expect(result.objectMethods).toBeUndefined()
    expect(result.objectIdentities).toBeUndefined()
    expect(result.sdkDependencies?.map((item) => item.inputId)).toEqual(['initial', 'solution'])
    expect(f.project).toEqual(original)
    expect(
      f.sdkRequests.every(
        (request) =>
          request.request.target.configuration.runtime.manifestSha256 ===
          original.runtime.manifestSha256,
      ),
    ).toBe(true)
    await lease.attest([result])
    const admitted = f.sdkRequests.length
    const repeated = await lease.resolveSymbols(scopedFunctionProbe)
    expect(repeated.roles).toEqual(result.roles)
    expect(f.sdkRequests).toHaveLength(admitted)
    await lease.attest([result, repeated])
    await lease.attest([result, repeated, member])
    expect(f.peakSdkJobs()).toBeLessThanOrEqual(3)
    expect(f.calls.some((path) => path.includes('/executions'))).toBe(false)
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('private scoped SDK roles require native object origins and never infer method aliases from spelling', async () => {
  const { f, input } = await scopedMethodsFixture(false)
  const lease = await f.namespaceService.analyze(input)
  try {
    await expect(lease.resolveSymbols(scopedFunctionProbe)).rejects.toThrow()
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('recapturing a scoped role dependency invalidates its already issued executable probe', async () => {
  const { f, input } = await scopedMethodsFixture()
  const lease = await f.namespaceService.analyze(input)
  try {
    const result = await lease.resolveSymbols(scopedFunctionProbe)
    await lease.attest([result])
    await lease.resolve('initial', [{ module: 'math', path: ['sqrt'] }])
    await expect(lease.attest([result])).rejects.toThrow()
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('withdrawn reference authorization prevents cached scoped identities from releasing a probe', async () => {
  const { f, input } = await scopedMethodsFixture()
  const lease = await f.namespaceService.analyze(input)
  try {
    await lease.resolveSymbols(scopedFunctionProbe)
    f.withdrawReferences()
    await expect(lease.resolveSymbols(scopedFunctionProbe)).rejects.toThrow()
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('host seals deferred object-method candidates against original SDK leases without probes or global locals', async () => {
  const f = await objectMethodFixture()
  const original = structuredClone(f.project)
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveObjectMethods('learner', [{ file: 'main.py', callIndex: 1 }])
    expect(result.declarationImports).toBe(true)
    expect(result.lookups).toEqual([])
    expect(result.probes).toBeUndefined()
    expect(result.objectMethods).toEqual([
      {
        file: 'main.py',
        callIndex: 1,
        candidate: {
          status: 'candidate',
          owner: { module: 'turtle', name: 'Turtle' },
          method: 'forward',
          receiver: { file: 'main.py', call: 0 },
        },
      },
    ])
    expect(f.sdkRequests.map((request) => request.request.imports)).toEqual([[], ['turtle']])
    expect(
      f.sdkRequests.every(
        (request) =>
          request.request.target.configuration.runtime.manifestSha256 ===
          f.project.runtime.manifestSha256,
      ),
    ).toBe(true)
    expect(f.project.runtime.manifestSha256).not.toBe(f.selection.manifestSha256)
    const regular = await lease.resolve('learner', [{ module: '__main__', path: ['pen'] }])
    expect(regular.lookups[0]?.status).toBe('missing-declaration')
    expect(regular.declarationImports).toBeUndefined()
    expect(regular.objectMethods).toBeUndefined()
    await lease.attest([result, regular])
    expect(f.project).toEqual(original)
    expect(JSON.stringify(f.sdkRequests)).not.toContain('"expected"')
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('unknown object origins stay inconclusive under a sealed SDK context', async () => {
  const f = await objectMethodFixture(false)
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveObjectMethods('learner', [{ file: 'main.py', callIndex: 1 }])
    expect(result.objectMethods?.[0]?.candidate).toEqual({ status: 'unresolved' })
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('host seals access and retained-binding identities without turning SDK declarations into execution lookups', async () => {
  const f = await objectMethodFixture()
  f.transformReport((report) => {
    for (const input of report.inputs)
      for (const file of input.files) {
        const graph = file.structure?.bindings
        if (!graph?.origins) throw new Error('Origins required')
        graph.symbols.push({
          id: 'b3',
          scope: 's1',
          name: 'move',
          kinds: ['variable'],
          reads: 1,
          writes: 1,
          definitions: [
            {
              kind: 'variable',
              scope: 's1',
              category: 'expression',
              tokens: [['shape', 'd'.repeat(64)]],
            },
          ],
        })
        graph.origins.items.push({
          binding: 'b3',
          definition: 0,
          value: { kind: 'path', binding: 'b2', name: 'pen', path: ['fd'] },
        })
      }
    return report
  })
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveObjectIdentities('learner', [
      { file: 'main.py', kind: 'access', access: 'a1' },
      { file: 'main.py', kind: 'binding', binding: 'b3' },
      { file: 'main.py', kind: 'access', access: 'a0' },
    ])
    expect(result.declarationImports).toBe(true)
    expect(result.lookups).toEqual([])
    expect(result.objectMethods).toBeUndefined()
    expect(result.probes).toBeUndefined()
    expect(result.objectIdentities?.slice(0, 2)).toEqual([
      {
        file: 'main.py',
        kind: 'access',
        access: 'a1',
        candidate: {
          status: 'candidate',
          owner: { module: 'turtle', name: 'Turtle' },
          method: 'forward',
          receiver: { file: 'main.py', call: 0 },
        },
      },
      {
        file: 'main.py',
        kind: 'binding',
        binding: 'b3',
        candidate: {
          status: 'candidate',
          owner: { module: 'turtle', name: 'Turtle' },
          method: 'forward',
          receiver: { file: 'main.py', call: 0 },
        },
      },
    ])
    expect(result.objectIdentities?.[2]).toMatchObject({
      candidate: { status: 'unresolved' },
      namespace: {
        status: 'candidate',
        value: { kind: 'external', module: 'turtle', name: 'Turtle' },
      },
    })
    await lease.attest([result])
    const changed = structuredClone(result)
    const candidate = changed.objectIdentities?.[0]?.candidate
    if (candidate?.status !== 'candidate') throw new Error('Method required')
    candidate.method = 'back'
    await expect(lease.attest([changed])).rejects.toThrow()
    await expect(lease.attest([{ ...result, objectMethods: [] }])).rejects.toThrow()
    const expanded = await lease.resolve('learner', [{ module: 'math', path: ['sqrt'] }])
    await expect(lease.attest([result])).rejects.toThrow()
    await lease.attest([expanded])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('nonexistent native access IDs cannot create an identity and owned sessions are retired', async () => {
  const f = await objectMethodFixture()
  const lease = await f.namespaceService.analyze(f.input)
  await expect(
    lease.resolveObjectIdentities('learner', [{ file: 'main.py', kind: 'access', access: 'a999' }]),
  ).rejects.toThrow()
  await lease.retire()
  expect(f.liveSdkJobs()).toBe(0)
})

test('access identity requests detach their native selectors before SDK admission awaits', async () => {
  const f = await objectMethodFixture()
  let entered: (() => void) | undefined, unblock: (() => void) | undefined
  const started = new Promise<void>((resolve) => {
    entered = resolve
  })
  const paused = new Promise<void>((resolve) => {
    unblock = resolve
  })
  f.setBeforeSdkCurate(async () => {
    entered?.()
    await paused
  })
  const lease = await f.namespaceService.analyze(f.input)
  const requested = [{ file: 'main.py', kind: 'access' as const, access: 'a1' }]
  const pending = lease.resolveObjectIdentities('learner', requested)
  try {
    await started
    requested[0]!.access = 'a0'
    unblock?.()
    const result = await pending
    expect(result.objectIdentities?.[0]).toMatchObject({
      access: 'a1',
      candidate: { status: 'candidate', method: 'forward' },
    })
    await lease.attest([result])
  } finally {
    unblock?.()
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('missing original-SDK method inventory cannot produce candidates through a module-name fallback', async () => {
  const f = await objectMethodFixture()
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: open.request.imports.map((name) => ({
      name,
      kind: 'module',
      preloaded: false,
      members: [{ name: 'Turtle', module: null }],
      starExports: 'public',
    })),
    mainGlobals: [],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  await expect(
    lease.resolveObjectMethods('learner', [{ file: 'main.py', callIndex: 1 }]),
  ).rejects.toThrow()
  await lease.retire()
  expect(f.liveSdkJobs()).toBe(0)
})

test('object candidates cannot be edited, relabeled as probes or reused after SDK expansion', async () => {
  const f = await objectMethodFixture()
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveObjectMethods('learner', [{ file: 'main.py', callIndex: 1 }])
    const changed = structuredClone(result)
    const candidate = changed.objectMethods?.[0]?.candidate
    if (candidate?.status !== 'candidate') throw new Error('Candidate required')
    candidate.method = 'back'
    await expect(lease.attest([changed])).rejects.toThrow()
    await expect(
      lease.attest([
        {
          ...result,
          lookups: [
            {
              status: 'missing-declaration',
              context: { revision: 'a'.repeat(64), runtimeManifestSha256: 'b'.repeat(64) },
              access: { module: '__main__', path: ['paint'] },
            },
          ],
        },
      ]),
    ).rejects.toThrow()
    const relabeled = structuredClone(result)
    delete relabeled.declarationImports
    await expect(lease.attest([relabeled])).rejects.toThrow()
    await lease.attest([result])
    const expanded = await lease.resolve('learner', [{ module: 'math', path: ['sqrt'] }])
    await expect(lease.attest([result])).rejects.toThrow()
    await lease.attest([expanded])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test.each([
  'authorization',
  'references',
  'abort',
] as const)('deferred SDK capture cannot issue candidates after %s withdrawal', async (mode) => {
  const f = await objectMethodFixture()
  const controller = new AbortController()
  f.setBeforeSdkCurate(async () => {
    if (mode === 'authorization') f.withdraw()
    if (mode === 'references') f.withdrawReferences()
    if (mode === 'abort') controller.abort()
  })
  const lease = await f.namespaceService.analyze({ ...f.input, signal: controller.signal })
  await expect(
    lease.resolveObjectMethods('learner', [{ file: 'main.py', callIndex: 1 }]),
  ).rejects.toThrow()
  await lease.retire()
  expect(f.liveSdkJobs()).toBe(0)
})

test('object-method requests detach native IDs before SDK admission awaits', async () => {
  const f = await objectMethodFixture()
  let entered: (() => void) | undefined, unblock: (() => void) | undefined
  const started = new Promise<void>((resolve) => {
    entered = resolve
  })
  const pause = new Promise<void>((resolve) => {
    unblock = resolve
  })
  f.setBeforeSdkCurate(async () => {
    entered?.()
    await pause
  })
  const lease = await f.namespaceService.analyze(f.input)
  const requests = [{ file: 'main.py', callIndex: 1 }]
  const pending = lease.resolveObjectMethods('learner', requests)
  try {
    await started
    requests[0]!.callIndex = 0
    unblock?.()
    const result = await pending
    expect(result.objectMethods?.[0]).toMatchObject({
      callIndex: 1,
      candidate: { status: 'candidate', method: 'forward' },
    })
    await lease.attest([result])
  } finally {
    unblock?.()
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('private namespace coordinator obtains original SDK only on demand, reuses same snapshot and retires the joint lease', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
  const lease = await f.namespaceService.analyze(f.input)
  expect(f.sdkRequests).toHaveLength(0)
  const result = await lease.resolve('learner', [{ module: '__main__', path: ['chosen'] }])
  expect(result.lookups[0]).toMatchObject({
    status: 'candidate',
    value: { kind: 'external', module: 'math', name: 'sqrt' },
  })
  expect(f.sdkRequests.map((item) => item.request.imports)).toEqual([[], ['math']])
  expect(
    f.sdkRequests.every(
      (item) =>
        canonicalJson(item.request.target.configuration.runtime) ===
        canonicalJson(f.project.runtime),
    ),
  ).toBe(true)
  expect(
    f.sdkRequests.every(
      (item) =>
        item.request.target.configuration.runtime.manifestSha256 !== f.selection.manifestSha256,
    ),
  ).toBe(true)
  expect(f.sdkRequests.every((item) => !JSON.stringify(item).includes('ready=False'))).toBe(true)
  await lease.resolve('learner', [{ module: '__main__', path: ['chosen'] }])
  expect(f.sdkRequests).toHaveLength(2)
  await lease.attest([result])
  await lease.retire()
  await expect(lease.attest([result])).rejects.toThrow()
  expect(f.calls.filter((path) => path === '/v1/python/sdk-curations/remove')).toHaveLength(2)
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
})

test('each protected snapshot has its own original revision/SDK context; source authority withdrawal closes all owned sessions', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report))
  const solution = structuredClone(f.project)
  solution.id = 'protected_solution'
  if (solution.programmingLanguage !== 'python') throw new Error('Python required')
  solution.tree['main.py'] = { kind: 'file', content: 'private_answer=True\n' }
  const references = f.makeReferences(f.project, solution)
  const lease = await f.namespaceService.analyze({ ...f.input, references })
  await lease.resolve('learner', [])
  await lease.resolve('solution', [])
  expect(f.sdkRequests).toHaveLength(2)
  expect(f.sdkRequests[0]!.request.target.revision).not.toBe(
    f.sdkRequests[1]!.request.target.revision,
  )
  expect(f.sdkRequests[1]!.request.target.projectId).toBe('protected_solution')
  expect(f.sdkRequests[0]!.request.contextSha256).toBe(f.sdkRequests[1]!.request.contextSha256)
  f.withdrawReferences()
  await expect(lease.resolve('initial', [])).rejects.toThrow()
  expect(f.sdkRequests).toHaveLength(2)
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(3)
})

test('unfulfilled/repeated SDK demands terminate technically and retire instead of looping or returning a wrong-answer verdict', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [],
    mainGlobals: [],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  await expect(lease.resolve('learner', [])).rejects.toThrow()
  expect(f.sdkRequests.map((item) => item.request.imports)).toEqual([[], ['math']])
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(3)
})

test('namespace setup refuses unsupported compilers and altered reports before SDK admission', async () => {
  const unsupported = await fixture()
  await expect(unsupported.namespaceService.analyze(unsupported.input)).rejects.toThrow()
  expect(unsupported.sdkRequests).toHaveLength(0)
  expect(unsupported.calls).toHaveLength(0)
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report))
  const source = await f.service.analyze(f.input)
  source.report.inputs[0]!.files[0]!.structure!.bindings = namespaceGraph('math')
  const service = new PythonObjectiveNamespaceService({
    sourceAnalysis: { analyze: async () => source },
    runtimeUrl: f.serviceOptions.runtimeUrl,
    runtimeToken: f.serviceOptions.runtimeToken,
    fetchImpl: f.serviceOptions.fetchImpl,
  })
  await expect(service.analyze(f.input)).rejects.toThrow()
  expect(f.sdkRequests).toHaveLength(0)
})

test('revocation during SDK capture yields no namespace and cleanup remains independent of authorization', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report))
  f.setBeforeSdkCurate(async () => {
    f.withdraw()
  })
  const lease = await f.namespaceService.analyze(f.input)
  await expect(lease.resolve('learner', [])).rejects.toThrow()
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(2)
})

test('concurrent retirement aborts pending SDK admission without deadlock and cleans the late owned session', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report))
  let unblock: (() => void) | undefined
  let entered: (() => void) | undefined
  const started = new Promise<void>((resolve) => {
    entered = resolve
  })
  const paused = new Promise<void>((resolve) => {
    unblock = resolve
  })
  f.setBeforeSdkCurate(async () => {
    entered?.()
    await paused
  })
  const lease = await f.namespaceService.analyze(f.input)
  const resolving = lease.resolve('learner', [])
  // Attach rejection observation without invoking Bun's async matcher before
  // the latch is released; the matcher can eagerly drain pending timers.
  const settled = resolving.then(
    () => ({ status: 'fulfilled' as const }),
    (error: unknown) => ({ status: 'rejected' as const, error }),
  )
  await Promise.race([
    started,
    settled.then(() => {
      throw new Error('SDK did not reach the paused capture')
    }),
  ])
  const retiring = lease.retire()
  unblock?.()
  expect((await settled).status).toBe('rejected')
  await retiring
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(2)
})

test('failed joint cleanup is visible and retryable without reauthorizing a withdrawn context', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report))
  const lease = await f.namespaceService.analyze(f.input)
  await lease.resolve('learner', [])
  f.setSdkCleanupFails(true)
  f.withdrawReferences()
  await expect(lease.retire()).rejects.toThrow()
  f.setSdkCleanupFails(false)
  await lease.retire()
  expect(f.calls.filter((path) => path === '/v1/python/sdk-curations/remove')).toHaveLength(2)
})

test('attestation binds the detached mapping and retires earlier results after SDK expansion', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'math'))
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: true,
        members: open.request.imports.includes('math') ? [{ name: 'sqrt', module: null }] : null,
        starExports: open.request.imports.includes('math') ? 'public' : null,
      },
    ],
    mainGlobals: [],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  const first = await lease.resolve('learner', [{ module: '__main__', path: ['chosen'] }])
  await lease.attest([first])
  const latest = await lease.resolve('learner', [{ module: '__main__', path: ['chosen', 'sqrt'] }])
  await expect(lease.attest([first])).rejects.toThrow()
  await lease.attest([latest])
  const changed = structuredClone(latest)
  changed.lookups.length = 0
  await expect(lease.attest([changed])).rejects.toThrow()
  await lease.attest([latest])
  await lease.retire()
})

test('joint retirement can retry a lost source-cleanup acknowledgment after permission withdrawal', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report))
  const lease = await f.namespaceService.analyze(f.input)
  await lease.resolve('learner', [])
  f.setSourceCleanupFails(true)
  f.withdraw()
  await expect(lease.retire()).rejects.toThrow()
  f.setSourceCleanupFails(false)
  await lease.retire()
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(2)
})

test('identical full targets and imports reuse captures within one authorized batch while outputs retain their input identity', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const results = []
    for (const id of ['learner', 'initial', 'solution'] as const)
      results.push(await lease.resolve(id, [{ module: '__main__', path: ['chosen'] }]))
    expect(f.sdkRequests.map((item) => item.request.imports)).toEqual([[], ['math']])
    expect(new Set(results.map((result) => result.sdkReceiptSha256)).size).toBe(1)
    expect(new Set(results.map((result) => result.resultSha256)).size).toBe(3)
    await lease.attest(results)
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
  expect(f.calls.filter((path) => path === '/v1/python/sdk-curations/remove')).toHaveLength(2)
})

test('identical initial/solution references reuse their capture while a different learner ID remains separate', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
  const learner = structuredClone(f.project)
  learner.id = 'another_learner_project'
  const lease = await f.namespaceService.analyze({ ...f.input, project: learner })
  try {
    const results = []
    for (const id of ['learner', 'initial', 'solution'] as const)
      results.push(await lease.resolve(id, [{ module: '__main__', path: ['chosen'] }]))
    expect(f.sdkRequests).toHaveLength(4)
    expect(results[0]!.sdkReceiptSha256).not.toBe(results[1]!.sdkReceiptSha256)
    expect(results[1]!.sdkReceiptSha256).toBe(results[2]!.sdkReceiptSha256)
    expect(f.peakSdkJobs()).toBeLessThanOrEqual(3)
    await lease.attest(results)
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('a different original ID, source revision, execution pin or empty directory cannot reuse another full target', async () => {
  for (const change of ['id', 'revision', 'pin', 'directory'] as const) {
    const f = await fixture(true)
    f.setReport((report) => namespaceReport(report, 'math', 'sqrt'))
    const model = structuredClone(f.project)
    if (model.programmingLanguage !== 'python' || model.kind !== 'pro')
      throw new Error('Python Pro required')
    if (change === 'id') model.id = 'other_protected_project'
    if (change === 'revision')
      model.tree['main.py'] = { kind: 'file', content: 'ready=False\n# another source revision\n' }
    if (change === 'pin') {
      model.runtime = {
        ...model.runtime,
        releaseId: 'other-original',
        manifestSha256: '4'.repeat(64),
      }
      model.python.dependencyLock.runtimeManifestSha256 = model.runtime.manifestSha256
    }
    if (change === 'directory') model.tree.other = { kind: 'dir' }
    const references = f.makeReferences(f.project, model)
    const lease = await f.namespaceService.analyze({ ...f.input, references })
    try {
      const results = []
      for (const id of ['learner', 'initial', 'solution'] as const)
        results.push(await lease.resolve(id, [{ module: '__main__', path: ['chosen'] }]))
      expect(f.sdkRequests).toHaveLength(4)
      expect(results[0]!.sdkReceiptSha256).toBe(results[1]!.sdkReceiptSha256)
      expect(results[2]!.sdkReceiptSha256).not.toBe(results[0]!.sdkReceiptSha256)
      await lease.attest(results)
    } finally {
      await lease.retire()
    }
    expect(f.liveSdkJobs()).toBe(0)
  }
})

test('expansion retires only the current input mapping and preserves a sibling still using the immutable earlier capture', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'math'))
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: true,
        members: open.request.imports.includes('math') ? [{ name: 'sqrt', module: null }] : null,
        starExports: open.request.imports.includes('math') ? 'public' : null,
      },
    ],
    mainGlobals: [],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const original = await lease.resolve('learner', [{ module: '__main__', path: ['chosen'] }])
    const sibling = await lease.resolve('initial', [{ module: '__main__', path: ['chosen'] }])
    const expanded = await lease.resolve('learner', [
      { module: '__main__', path: ['chosen', 'sqrt'] },
    ])
    expect(f.sdkRequests.map((item) => item.request.imports)).toEqual([[], ['math']])
    await expect(lease.attest([original])).rejects.toThrow()
    await lease.attest([sibling, expanded])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('bounded capture eviction preserves every sibling receipt and releases all idle captures at retirement', async () => {
  const f = await fixture(true)
  f.setReport((report) => namespaceReport(report, 'pkg'))
  const children = ['a', 'b', 'c', 'd']
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [
      {
        name: 'pkg',
        kind: 'package',
        preloaded: true,
        members: children.map((name) => ({ name, module: `pkg.${name}` })),
        starExports: 'public',
      },
      ...children.map((name) => ({
        name: `pkg.${name}`,
        kind: 'module' as const,
        preloaded: false,
        members: open.request.imports.includes(`pkg.${name}`)
          ? [{ name: 'work', module: null }]
          : null,
        starExports: null,
      })),
    ],
    mainGlobals: [],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    await lease.resolve('learner', [{ module: '__main__', path: ['chosen', 'a', 'work'] }])
    const b = await lease.resolve('initial', [
      { module: '__main__', path: ['chosen', 'b', 'work'] },
    ])
    const c = await lease.resolve('solution', [
      { module: '__main__', path: ['chosen', 'c', 'work'] },
    ])
    const d = await lease.resolve('learner', [
      { module: '__main__', path: ['chosen', 'd', 'work'] },
    ])
    expect(f.sdkRequests).toHaveLength(5)
    expect(f.peakSdkJobs()).toBeLessThanOrEqual(3)
    expect(f.liveSdkJobs()).toBe(3)
    await lease.attest([b, c, d])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('host seals executable own-module probes with the namespace mapping and original SDK metadata', async () => {
  const f = await fixture(true, 'supported')
  f.setReport((report) => namespaceReport(report))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolve('learner', [
      { module: '__main__', path: ['chosen'], probe: { type: 'projectValue' } },
    ])
    expect(result.probes).toHaveLength(1)
    expect(result.probes![0]).toMatchObject({
      lookupIndex: 0,
      probe: {
        type: 'projectValue',
        address: { path: ['chosen'], modules: [{ name: '__main__', file: 'main.py' }] },
      },
    })
    await lease.attest([result])
    const changed = structuredClone(result)
    changed.probes!.length = 0
    await expect(lease.attest([changed])).rejects.toThrow()
    await lease.attest([result])
    expect(f.calls.filter((path) => path.startsWith('/v1/runtime-deployments/'))).toHaveLength(2)
    await lease.resolve('learner', [
      {
        module: '__main__',
        path: ['chosen'],
        probe: { type: 'projectFunctionReturns', id: 'check', args: [[3]] },
      },
    ])
    expect(f.calls.filter((path) => path.startsWith('/v1/runtime-deployments/'))).toHaveLength(2)
  } finally {
    await lease.retire()
  }
})

test('legacy original SDK refuses module probes before curation without using compiler capabilities or a legacy import fallback', async () => {
  const f = await fixture(true, 'legacy')
  f.setReport((report) => namespaceReport(report))
  const lease = await f.namespaceService.analyze(f.input)
  await expect(
    lease.resolve('learner', [
      { module: '__main__', path: ['chosen'], probe: { type: 'projectValue' } },
    ]),
  ).rejects.toThrow()
  expect(f.sdkRequests).toHaveLength(0)
  expect(f.calls.at(-1)).toBe('/v1/python/source-inputs/remove')
})

test('changed original deployment and withdrawn access cannot release executable probes', async () => {
  for (const mode of ['deployment', 'permission'] as const) {
    const f = await fixture(true, 'supported')
    f.setReport((report) => namespaceReport(report))
    const lease = await f.namespaceService.analyze(f.input)
    if (mode === 'deployment')
      f.setMetadata({
        ...f.runtime.deployment,
        release: { ...f.runtime.deployment.release, manifestSha256: 'f'.repeat(64) },
      })
    else f.withdraw()
    await expect(
      lease.resolve('learner', [
        { module: '__main__', path: ['chosen'], probe: { type: 'projectValue' } },
      ]),
    ).rejects.toThrow()
    expect(f.sdkRequests).toHaveLength(0)
  }
})

test('private file-local symbol mapping connects a model spelling to the learner storage and seals the generated probe', async () => {
  const f = await fixture(true, 'supported')
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Facts required')
        const symbol = file.structure.bindings.symbols[0]
        if (!symbol) throw new Error('Symbol required')
        symbol.name = input.id === 'learner' ? 'renamed' : 'original'
        symbol.definitions = [
          {
            kind: 'variable',
            scope: 's0',
            category: 'number',
            tokens: [['shape', 'a'.repeat(64)]],
          },
        ]
      }
    return output
  })
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const symbol = { file: 'main.py', name: 'original', kind: 'variable' as const }
    const operation = lease.resolveSymbols([
      { symbol, probe: { type: 'projectValue' } },
      { symbol, probe: { type: 'projectValue' } },
    ])
    symbol.name = 'changed_after_start'
    const result = await operation
    expect(result.roles?.map((role) => role.lookupIndex)).toEqual([0, 1])
    expect(result.probes?.map((item) => item.lookupIndex)).toEqual([0, 1])
    expect(result.lookups).toHaveLength(2)
    for (const role of result.roles ?? [])
      expect(role).toMatchObject({
        reference: { name: 'original' },
        target: { status: 'mapped', name: 'renamed', binding: 'b0' },
      })
    expect(result.probes![0]).toMatchObject({
      probe: {
        type: 'projectValue',
        address: { path: ['renamed'], modules: [{ name: '__main__', file: 'main.py' }] },
      },
    })
    await lease.attest([result])
    const changed = structuredClone(result)
    changed.roles![0]!.target.name = 'other'
    await expect(lease.attest([changed])).rejects.toThrow()
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

test('ambiguous file-local roles never fall back to the model spelling or start an SDK job', async () => {
  const f = await fixture(true, 'supported')
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        const graph = file.structure?.bindings
        const symbol = graph?.symbols[0]
        if (!graph || !symbol || !graph.namespace) throw new Error('Facts required')
        symbol.name = 'original'
        symbol.definitions = [
          {
            kind: 'variable',
            scope: 's0',
            category: 'number',
            tokens: [['shape', 'a'.repeat(64)]],
          },
        ]
        if (input.id === 'learner') {
          graph.symbols.push({ ...structuredClone(symbol), id: 'b1', name: 'another' })
          graph.namespace.events.push({ kind: 'binding', binding: 'b1' })
        }
      }
    return output
  })
  const lease = await f.namespaceService.analyze(f.input)
  try {
    await expect(
      lease.resolveSymbols([
        {
          symbol: { file: 'main.py', name: 'original', kind: 'variable' },
          probe: { type: 'projectValue' },
        },
      ]),
    ).rejects.toThrow()
    expect(f.sdkRequests).toHaveLength(0)
  } finally {
    await lease.retire()
  }
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
})

async function importedRoleFixture(options: { differentApi?: boolean; duplicate?: boolean } = {}) {
  const f = await fixture(true, 'supported')
  f.setReport((report) => {
    const output = namespaceReport(report, 'math', 'sqrt')
    for (const input of output.inputs)
      for (const file of input.files) {
        const graph = file.structure?.bindings
        const symbol = graph?.symbols[0]
        if (!graph || !symbol || !graph.namespace) throw new Error('Facts required')
        symbol.name = input.id === 'learner' ? 'raiz' : 'original'
        if (input.id === 'learner' && options.differentApi) {
          const entry = graph.imports[0]
          if (entry?.kind !== 'member') throw new Error('Import required')
          entry.module = 'cmath'
        }
        if (input.id === 'learner' && options.duplicate) {
          graph.symbols.push({ ...structuredClone(symbol), id: 'b1', name: 'original' })
          const entry = graph.imports[0]
          if (entry?.kind !== 'member') throw new Error('Import required')
          graph.imports.push({ ...entry, binding: 'b1' })
          graph.namespace.events.push({ kind: 'import', index: 1 })
        }
      }
    return output
  })
  return f
}

test('imported SDK function roles follow the canonical API, observe the learner alias and seal reference SDK dependencies', async () => {
  const f = await importedRoleFixture()
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'main.py', name: 'original', kind: 'import' },
        probe: { type: 'projectFunctionReturns', id: 'root', args: [[9]] },
      },
    ])
    expect(result.roles?.[0]?.target.name).toBe('raiz')
    expect(result.probes?.[0]?.probe).toMatchObject({
      type: 'projectFunctionReturns',
      address: { path: ['raiz'], modules: [{ name: '__main__', file: 'main.py' }] },
    })
    expect(result.sdkDependencies?.map((item) => item.inputId).sort()).toEqual([
      'initial',
      'solution',
    ])
    await lease.attest([result])
    const changed = structuredClone(result)
    if (!changed.sdkDependencies?.[0]) throw new Error('Reference dependency required')
    changed.sdkDependencies[0].sdkReceiptSha256 = 'f'.repeat(64)
    await expect(lease.attest([changed])).rejects.toThrow()
    expect(JSON.stringify(f.sdkRequests)).not.toContain('"expected"')
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('import roles refuse a different API or ambiguous aliases even when one alias spells the model name', async () => {
  for (const options of [{ differentApi: true }, { duplicate: true }]) {
    const f = await importedRoleFixture(options)
    const lease = await f.namespaceService.analyze(f.input)
    try {
      await expect(
        lease.resolveSymbols([
          {
            symbol: { file: 'main.py', name: 'original', kind: 'import' },
            probe: { type: 'projectValue' },
          },
        ]),
      ).rejects.toThrow()
    } finally {
      await lease.retire()
    }
    expect(f.liveSdkJobs()).toBe(0)
  }
})

test('an SDK-export alias uses its curated canonical origin instead of the public spelling', async () => {
  const f = await importedRoleFixture()
  f.setReport((report) => {
    const output = namespaceReport(report, 'math', 'sqrt')
    for (const input of output.inputs)
      for (const file of input.files) {
        const graph = file.structure?.bindings
        if (!graph?.symbols[0]) throw new Error('Facts required')
        graph.symbols[0].name = input.id === 'learner' ? 'raiz' : 'original'
        if (input.id === 'learner') {
          const entry = graph.imports[0]
          if (entry?.kind !== 'member') throw new Error('Import required')
          entry.module = 'wrapper'
          entry.imported = 'root'
        }
      }
    return output
  })
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: false,
        members: [{ name: 'sqrt', module: null }],
        starExports: 'public',
      },
      {
        name: 'wrapper',
        kind: 'module',
        preloaded: false,
        members: [{ name: 'root', module: null, origin: { module: 'math', member: 'sqrt' } }],
        starExports: 'public',
      },
    ],
    mainGlobals: [],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'main.py', name: 'original', kind: 'import' },
        probe: { type: 'projectValue' },
      },
    ])
    expect(result.roles?.[0]?.target.name).toBe('raiz')
    expect(result.lookups[0]).toMatchObject({
      value: { kind: 'external', module: 'math', name: 'sqrt' },
    })
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

test('expanding a reference SDK invalidates an imported-role result even while the learner and sibling keep their captures', async () => {
  const f = await importedRoleFixture()
  f.setSdkCapture((open) => ({
    runtimeManifestSha256: open.request.target.configuration.runtime.manifestSha256,
    projectRevision: open.request.target.revision,
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: false,
        members: [{ name: 'sqrt', module: null }],
        starExports: 'public',
      },
      {
        name: 'pkg',
        kind: 'package',
        preloaded: true,
        members: [{ name: 'a', module: 'pkg.a' }],
        starExports: 'public',
      },
      {
        name: 'pkg.a',
        kind: 'module',
        preloaded: false,
        members: open.request.imports.includes('pkg.a') ? [{ name: 'work', module: null }] : null,
        starExports: null,
      },
    ],
    mainGlobals: [{ name: 'extra', target: { module: 'pkg', member: null } }],
    builtins: [],
  }))
  const lease = await f.namespaceService.analyze(f.input)
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'main.py', name: 'original', kind: 'import' },
        probe: { type: 'projectValue' },
      },
    ])
    await lease.attest([result])
    const expanded = await lease.resolve('solution', [
      { module: '__main__', path: ['extra', 'a', 'work'] },
    ])
    await lease.attest([expanded])
    await expect(lease.attest([result])).rejects.toThrow()
    const current = await lease.resolve('learner', [{ module: '__main__', path: ['raiz'] }])
    expect(current.sdkReceiptSha256).toBe(result.sdkReceiptSha256)
    await lease.attest([current])
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('own-source imported functions map the declaration role but probe the learner imported copy', async () => {
  const f = await fixture(true, 'supported')
  f.project.tree['main.py'] = { kind: 'file', content: 'from helper import juntar as escolhida\n' }
  f.project.tree['helper.py'] = { kind: 'file', content: 'def juntar(x,y): return x+y\n' }
  const model = structuredClone(f.project)
  model.tree['main.py'] = { kind: 'file', content: 'from helper import somar as original\n' }
  model.tree['helper.py'] = { kind: 'file', content: 'def somar(a,b): return a+b\n' }
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Facts required')
        const name = input.id === 'learner' ? 'juntar' : 'somar'
        const graph = file.path === 'main.py' ? namespaceGraph('helper', name) : namespaceGraph()
        const symbol = graph.symbols[0]
        if (!symbol) throw new Error('Symbol required')
        symbol.name =
          file.path === 'main.py' ? (input.id === 'learner' ? 'escolhida' : 'original') : name
        if (file.path === 'helper.py') {
          symbol.kinds = ['function']
          symbol.definitions = [
            {
              kind: 'function',
              scope: 's0',
              category: 'function',
              tokens: [['shape', 'b'.repeat(64)]],
            },
          ]
        }
        file.structure.bindings = graph
      }
    const files = output.inputs.flatMap((input) => input.files)
    const unique = new Set(files.map((file) => file.sha256)).size
    output.compilation = { uniqueSources: unique, cacheHits: files.length - unique }
    return output
  })
  const lease = await f.namespaceService.analyze({
    ...f.input,
    references: f.makeReferences(model, model),
  })
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'main.py', name: 'original', kind: 'import' },
        probe: { type: 'projectFunctionReturns', id: 'sum', args: [[2, 3]] },
      },
    ])
    expect(result.roles?.[0]?.target.name).toBe('escolhida')
    expect(result.probes?.[0]?.probe.address).toMatchObject({
      path: ['escolhida'],
      modules: [{ name: '__main__', file: 'main.py' }],
    })
    expect(result.lookups[0]).toMatchObject({
      value: { kind: 'declaration', file: 'helper.py', name: 'juntar' },
      storage: { file: 'main.py', name: 'escolhida' },
    })
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

async function renamedFilesFixture(
  options: { member?: boolean; duplicate?: boolean; decoy?: boolean; alias?: boolean } = {},
) {
  const f = await fixture(true, 'supported')
  const model = structuredClone(f.project)
  f.project.python.entrypoint = 'play.py'
  f.project.tree = {
    'play.py': {
      kind: 'file',
      content: options.member
        ? 'from calculo import juntar as escolhida\n'
        : `import calculo as ${options.alias ? 'caixa' : 'ferramenta'}\n`,
    },
    'calculo.py': { kind: 'file', content: 'def juntar(x,y): return x+y\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  model.python.entrypoint = 'main.py'
  model.tree = {
    'main.py': {
      kind: 'file',
      content: options.member
        ? 'from helper import somar as original\n'
        : 'import helper as ferramenta\n',
    },
    'helper.py': { kind: 'file', content: 'def somar(a,b): return a+b\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  if (options.decoy) f.project.tree['helper.py'] = structuredClone(model.tree['helper.py']!)
  if (options.duplicate) {
    f.project.tree['helper.py'] = { kind: 'file', content: 'def juntar(x,y): return x+y\n' }
    f.project.tree['play.py'] = { kind: 'file', content: 'import calculo\nimport helper\n' }
    model.tree['extra.py'] = { kind: 'file', content: 'def somar(a,b): return a+b\n' }
    model.tree['main.py'] = { kind: 'file', content: 'import helper\nimport extra\n' }
  }
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Facts required')
        const learner = input.id === 'learner'
        const main = file.path === (learner ? 'play.py' : 'main.py')
        const graph = main
          ? namespaceGraph(
              learner ? 'calculo' : 'helper',
              options.member ? (learner ? 'juntar' : 'somar') : undefined,
            )
          : namespaceGraph()
        const symbol = graph.symbols[0]
        if (!symbol || !graph.namespace) throw new Error('Facts required')
        symbol.name = main
          ? options.member
            ? learner
              ? 'escolhida'
              : 'original'
            : learner && options.alias
              ? 'caixa'
              : 'ferramenta'
          : learner
            ? 'juntar'
            : 'somar'
        if (!main) {
          symbol.kinds = ['function']
          symbol.definitions = [
            {
              kind: 'function',
              scope: 's0',
              category: 'function',
              tokens: [['shape', 'c'.repeat(64)]],
            },
          ]
        } else if (options.duplicate) {
          graph.symbols.push({ ...structuredClone(symbol), id: 'b1', name: 'segunda' })
          graph.imports.push({
            kind: 'module',
            scope: 's0',
            binding: 'b1',
            module: learner ? 'helper' : 'extra',
            bound: 'module',
          })
          graph.namespace.events.push({ kind: 'import', index: 1 })
        }
        file.structure.bindings = graph
      }
    const files = output.inputs.flatMap((input) => input.files)
    const unique = new Set(files.map((file) => file.sha256)).size
    output.compilation = { uniqueSources: unique, cacheHits: files.length - unique }
    return output
  })
  return { f, input: { ...f.input, references: f.makeReferences(model, model) } }
}

test('own module and entrypoint may be renamed without changing the private role or loading a second module instance', async () => {
  const { f, input } = await renamedFilesFixture()
  const lease = await f.namespaceService.analyze(input)
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'helper.py', name: 'somar', kind: 'function' },
        probe: { type: 'projectFunctionReturns', id: 'sum', args: [[2, 3]] },
      },
    ])
    expect(result.roles?.[0]).toMatchObject({
      reference: { file: 'helper.py' },
      target: { file: 'calculo.py', name: 'juntar' },
    })
    expect(result.probes?.[0]?.probe.address).toMatchObject({
      path: ['juntar'],
      modules: [{ name: 'calculo', file: 'calculo.py' }],
    })
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

test('imported-copy storage follows the entrypoint role when both the entrypoint and origin file were renamed', async () => {
  const { f, input } = await renamedFilesFixture({ member: true })
  const lease = await f.namespaceService.analyze(input)
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'main.py', name: 'original', kind: 'import' },
        probe: { type: 'projectFunctionReturns', id: 'sum', args: [[2, 3]] },
      },
    ])
    expect(result.roles?.[0]?.target).toMatchObject({ file: 'play.py', name: 'escolhida' })
    expect(result.probes?.[0]?.probe.address).toMatchObject({
      path: ['escolhida'],
      modules: [{ name: '__main__', file: 'play.py' }],
    })
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

test('a matching old filename cannot break an ambiguous loaded-module tie', async () => {
  const { f, input } = await renamedFilesFixture({ duplicate: true })
  const lease = await f.namespaceService.analyze(input)
  try {
    await expect(
      lease.resolveSymbols([
        {
          symbol: { file: 'helper.py', name: 'somar', kind: 'function' },
          probe: { type: 'projectValue' },
        },
      ]),
    ).rejects.toThrow()
  } finally {
    await lease.retire()
  }
})

test('an unimported file with the old name never displaces the real renamed dependency', async () => {
  const { f, input } = await renamedFilesFixture({ decoy: true })
  const lease = await f.namespaceService.analyze(input)
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'helper.py', name: 'somar', kind: 'function' },
        probe: { type: 'projectValue' },
      },
    ])
    expect(result.roles?.[0]?.target.file).toBe('calculo.py')
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

async function sameShapedModuleScenario(accessEvidence = false) {
  const method = accessEvidence ? 'fazer' : 'work'
  const f = await fixture(true, 'supported')
  f.project.python.entrypoint = 'play.py'
  f.project.tree = {
    'play.py': {
      kind: 'file',
      content: `import novo_a as lado_a\nimport novo_b as lado_b\ndef segunda(x): return lado_b.${method}(x)\ndef primeira(x): return lado_a.${method}(x)\n`,
    },
    'novo_a.py': { kind: 'file', content: `def ${method}(x): return x+1\n` },
    'novo_b.py': { kind: 'file', content: `def ${method}(x): return x+2\n` },
    'requirements.txt': { kind: 'file', content: '' },
  }
  const model = structuredClone(f.project)
  model.python.entrypoint = 'main.py'
  model.tree = {
    'main.py': {
      kind: 'file',
      content:
        'import left as um\nimport right as dois\ndef original(x): return um.work(x)\ndef outra(x): return dois.work(x)\n',
    },
    'left.py': { kind: 'file', content: `def ${method}(x): return x+1\n` },
    'right.py': { kind: 'file', content: `def ${method}(x): return x+2\n` },
    'requirements.txt': { kind: 'file', content: '' },
  }
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Facts required')
        const learner = input.id === 'learner'
        const main = file.path === (learner ? 'play.py' : 'main.py')
        if (main) {
          const graph = namespaceGraph(learner ? 'novo_a' : 'left')
          const first = graph.symbols[0]
          if (!first || !graph.namespace) throw new Error('Facts required')
          first.name = learner ? 'lado_a' : 'um'
          first.definitions = [
            {
              kind: 'import',
              scope: 's0',
              category: 'import',
              tokens: [['shape', 'e'.repeat(64)]],
            },
          ]
          graph.symbols.push({
            ...structuredClone(first),
            id: 'b1',
            name: learner ? 'lado_b' : 'dois',
          })
          graph.imports.push({
            kind: 'module',
            scope: 's0',
            binding: 'b1',
            module: learner ? 'novo_b' : 'right',
            bound: 'module',
          })
          for (let index = 0; index < 2; index++)
            graph.symbols.push({
              id: `b${index + 2}`,
              scope: 's0',
              name: learner
                ? index === 0
                  ? 'segunda'
                  : 'primeira'
                : index === 0
                  ? 'original'
                  : 'outra',
              kinds: ['function'],
              reads: 0,
              writes: 1,
              definitions: [
                {
                  kind: 'function',
                  scope: 's0',
                  category: 'function',
                  tokens: [
                    ['shape', 'f'.repeat(64)],
                    ['binding', `b${learner ? 1 - index : index}`],
                  ],
                },
              ],
            })
          if (accessEvidence)
            for (let index = 0; index < 2; index++) {
              graph.accesses!.items.push({
                id: `a${index}`,
                scope: 's0',
                binding: `b${learner ? 1 - index : index}`,
                path: [learner ? method : 'work'],
                mode: 'read',
              })
              graph.symbols[index + 2]!.definitions[0]!.tokens.push(['access', `a${index}`])
            }
          graph.namespace.events = [
            { kind: 'import', index: 0 },
            { kind: 'import', index: 1 },
            { kind: 'binding', binding: 'b2' },
            { kind: 'binding', binding: 'b3' },
          ]
          file.structure.bindings = graph
        } else {
          const graph = namespaceGraph()
          const symbol = graph.symbols[0]
          if (!symbol) throw new Error('Facts required')
          symbol.name = learner ? method : 'work'
          symbol.kinds = ['function']
          symbol.definitions = [
            {
              kind: 'function',
              scope: 's0',
              category: 'function',
              tokens: [
                [
                  'shape',
                  (file.path === (learner ? 'novo_a.py' : 'left.py') ? 'a' : 'b').repeat(64),
                ],
              ],
            },
          ]
          file.structure.bindings = graph
        }
      }
    const files = output.inputs.flatMap((input) => input.files)
    const unique = new Set(files.map((file) => file.sha256)).size
    output.compilation = { uniqueSources: unique, cacheHits: files.length - unique }
    return output
  })
  const lease = await f.namespaceService.analyze({
    ...f.input,
    references: f.makeReferences(model, model),
  })
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'main.py', name: 'original', kind: 'function' },
        probe: { type: 'projectFunctionReturns', id: 'first', args: [[1]] },
      },
      {
        symbol: { file: 'main.py', name: 'outra', kind: 'function' },
        probe: { type: 'projectFunctionReturns', id: 'second', args: [[1]] },
      },
    ])
    expect(result.roles?.map((role) => role.target.name)).toEqual(['primeira', 'segunda'])
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
}

test('two same-shaped functions keep their roles through renamed module imports without source-order tie breaks', () =>
  sameShapedModuleScenario())
test('same-shaped function bodies normalize renamed members with native access identities', () =>
  sameShapedModuleScenario(true))

test('private member paths retain renamed storage, detach requests and seal the mapping and reference SDK leases', async () => {
  const { f, input } = await renamedFilesFixture({ alias: true })
  const lease = await f.namespaceService.analyze(input)
  try {
    const request = [
      {
        file: 'main.py',
        path: ['ferramenta', 'somar'],
        probe: { type: 'projectFunctionReturns' as const, id: 'sum', args: [[2, 3]] },
      },
    ]
    const pending = lease.resolveMemberPaths(request)
    request[0]!.path[0] = 'changed_after_request'
    const result = await pending
    expect(result.memberRoles).toEqual([
      {
        lookupIndex: 0,
        reference: { file: 'main.py', path: ['ferramenta', 'somar'] },
        target: { module: '__main__', path: ['caixa', 'juntar'] },
      },
    ])
    expect(result.probes?.[0]?.probe.address).toMatchObject({
      path: ['caixa', 'juntar'],
      modules: [
        { name: '__main__', file: 'play.py' },
        { name: 'calculo', file: 'calculo.py' },
      ],
    })
    expect(result.sdkDependencies?.map((item) => item.inputId)).toEqual(['initial', 'solution'])
    expect(JSON.stringify(result)).not.toContain('expected')
    await lease.attest([result])
    const forged = structuredClone(result)
    forged.memberRoles![0]!.target.path[1] = 'somar'
    await expect(lease.attest([forged])).rejects.toThrow()
    await lease.attest([result])
  } finally {
    await lease.retire()
  }
})

test('private member paths cannot use an old file name to break a loaded-module ambiguity', async () => {
  const { f, input } = await renamedFilesFixture({ duplicate: true })
  const lease = await f.namespaceService.analyze(input)
  try {
    await expect(
      lease.resolveMemberPaths([
        {
          file: 'main.py',
          path: ['ferramenta', 'somar'],
          probe: { type: 'projectFunctionReturns', id: 'sum', args: [[2, 3]] },
        },
      ]),
    ).rejects.toThrow()
  } finally {
    await lease.retire()
  }
})

test('a compiler advertising member evidence cannot omit the native access table', async () => {
  const f = await fixture(true, 'supported')
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) if (file.structure) delete file.structure.bindings.accesses
    return output
  })
  await expect(f.namespaceService.analyze(f.input)).rejects.toThrow()
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
  expect(f.calls.filter((path) => path === '/v1/python/sdk-curations')).toHaveLength(0)
})

test('private sprite preparation maps renamed own-module storage without claiming that the object is rendered', async () => {
  const f = await fixture(true, 'supported')
  const model = structuredClone(f.project)
  f.project.python.entrypoint = 'play.py'
  f.project.tree = {
    'play.py': { kind: 'file', content: 'import calculo as caixa\n' },
    'calculo.py': { kind: 'file', content: 'desenho=object()\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  model.python.entrypoint = 'main.py'
  model.tree = {
    'main.py': { kind: 'file', content: 'import helper as ferramentas\n' },
    'helper.py': { kind: 'file', content: 'modelo=object()\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  f.setReport((report) => {
    const output = namespaceReport(report)
    for (const input of output.inputs)
      for (const file of input.files) {
        if (!file.structure) throw new Error('Facts required')
        const learner = input.id === 'learner'
        const main = file.path === (learner ? 'play.py' : 'main.py')
        const graph = namespaceGraph(main ? (learner ? 'calculo' : 'helper') : undefined)
        graph.symbols[0]!.name = main
          ? learner
            ? 'caixa'
            : 'ferramentas'
          : learner
            ? 'desenho'
            : 'modelo'
        file.structure.bindings = graph
      }
    const sources = output.inputs.flatMap((input) => input.files)
    const unique = new Set(sources.map((file) => file.sha256)).size
    output.compilation = { uniqueSources: unique, cacheHits: sources.length - unique }
    return output
  })
  const lease = await f.namespaceService.analyze({
    ...f.input,
    references: f.makeReferences(model, model),
  })
  try {
    const result = await lease.resolveSymbols([
      {
        symbol: { file: 'helper.py', name: 'modelo', kind: 'variable' },
        probe: { type: 'projectSprite' },
      },
    ])
    expect(result.probes).toMatchObject([
      {
        lookupIndex: 0,
        probe: {
          type: 'projectSprite',
          address: { path: ['desenho'], modules: [{ name: 'calculo', file: 'calculo.py' }] },
        },
      },
    ])
    expect(result).not.toHaveProperty('passed')
    expect(result).not.toHaveProperty('objectId')
    await lease.attest([result])
    const forged = structuredClone(result)
    forged.probes![0]!.probe.address.path[0] = 'modelo'
    await expect(lease.attest([forged])).rejects.toThrow()
  } finally {
    await lease.retire()
  }
})

test('a handle-only SDK refuses visual preparation before capturing private namespaces on both entry points', async () => {
  for (const entry of ['symbols', 'members'] as const) {
    const f = await fixture(true, 'handles-only')
    f.setReport((report) => namespaceReport(report))
    const lease = await f.namespaceService.analyze(f.input)
    try {
      const operation =
        entry === 'symbols'
          ? lease.resolveSymbols([
              {
                symbol: { file: 'main.py', name: 'chosen', kind: 'variable' },
                probe: { type: 'projectSprite' },
              },
            ])
          : lease.resolveMemberPaths([
              { file: 'main.py', path: ['chosen', 'drawing'], probe: { type: 'projectSprite' } },
            ])
      await expect(operation).rejects.toThrow()
      expect(f.sdkRequests).toHaveLength(0)
    } finally {
      await lease.retire()
    }
    expect(f.liveSdkJobs()).toBe(0)
    expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
  }
})

async function globalConceptFixture(method = 'forward', actual = 'fd', loop = true) {
  const f = await objectMethodFixture(true, 'supported')
  const source = (name: string, pen: string, method: string, loop: boolean) =>
    `import turtle as tools\n${pen}=tools.Turtle()\ndef ${name}():\n ${pen}.${method}(5)\n return True\n${loop ? 'while False: pass\n' : ''}`
  f.project.tree['main.py'] = { kind: 'file', content: source('desenhar', 'pena', actual, loop) }
  const model = structuredClone(f.project)
  model.tree['main.py'] = { kind: 'file', content: source('braco', 't', method, true) }
  f.transformReport((report) => {
    for (const input of report.inputs)
      for (const file of input.files) {
        const structure = file.structure
        if (!structure) throw new Error('Facts required')
        const graph = structure.bindings
        const learner = input.id === 'learner'
        const name = learner ? 'desenhar' : 'braco'
        const pen = learner ? 'pena' : 't'
        for (const symbol of graph.symbols.slice(1)) {
          symbol.scope = 's0'
          for (const definition of symbol.definitions) definition.scope = 's0'
        }
        graph.symbols[0]!.name = name
        graph.symbols[0]!.definitions[0]!.tokens = [
          ['shape', 'a'.repeat(64)],
          ['binding', 'b2'],
          ['access', 'a1'],
        ]
        graph.symbols[2]!.name = pen
        graph.scopes[1]!.name = name
        graph.imports[0]!.scope = 's0'
        graph.calls[0]!.scope = 's0'
        graph.calls[1]!.name = pen
        graph.calls[1]!.path = [learner ? actual : method]
        graph.accesses!.items[0]!.scope = 's0'
        graph.accesses!.items[1]!.path = [learner ? actual : method]
        graph.namespace!.events = [
          { kind: 'import', index: 0 },
          { kind: 'binding', binding: 'b2' },
          { kind: 'binding', binding: 'b0' },
        ]
        structure.usesLoop = learner ? loop : true
        structure.definedFunctions = [name]
        structure.assignedNames = [pen]
        structure.callTargets = ['tools.Turtle', `${pen}.${learner ? actual : method}`]
      }
    return report
  })
  const rules = [
    { type: 'callsFunction' as const, name: `t.${method}` },
    { type: 'definesFunction' as const, name: 'braco' },
    { type: 'declaresVariable' as const, name: 't' },
    { type: 'usesLoop' as const },
  ]
  const checks: SectionPythonProjectCheck[] = rules.map((rule, index) => ({
    id: `concept-${index}`,
    label: `Conceito ${index}`,
    programmingLanguage: 'python',
    profileId: f.project.runtime.profileId,
    rule,
  }))
  return { f, input: { ...f.input, checks, references: f.makeReferences(model, model) } }
}

async function conceptHealthReport(
  options: Parameters<typeof controlledPythonValidation>[0],
  healthy: boolean,
) {
  const snapshot = await verifyStudioPythonExecutionMetadata(options.snapshot)
  return controlledPythonValidation(
    options,
    {
      version: 1,
      revision: snapshot.revision,
      runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
      pythonVersion: snapshot.configuration.python.dependencyLock.pythonVersion,
      status: 'passed',
      files: snapshot.files
        .filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
        .map(({ path, sha256 }) => ({ path, sha256, status: 'passed', diagnostics: [] })),
    },
    healthy,
  )
}

for (const [method, alias] of [
  ['forward', 'fd'],
  ['back', 'backward'],
  ['dot', 'dot'],
  ['circle', 'circle'],
])
  test(`the canonical grader composes ${method}/${alias}, renamed receiver/function and loop concepts with original execution health`, async () => {
    const { f, input } = await globalConceptFixture(method, alias)
    const original = structuredClone(f.project)
    let executions = 0
    const checker = new PythonProjectCheckerService({
      ...f.serviceOptions,
      namespace: f.namespaceService,
      validate: async (options) => {
        executions++
        expect(options.structure).toBe(false)
        expect(
          (await verifyStudioPythonExecutionMetadata(options.snapshot)).configuration.runtime
            .manifestSha256,
        ).toBe(original.runtime.manifestSha256)
        return conceptHealthReport(options, true)
      },
    })
    const result = await checker.grade(input)
    expect(result.passed).toBe(true)
    expect(result.results.every((item) => item.passed && item.kind === 'structure')).toBe(true)
    expect(executions).toBe(1)
    expect(f.project).toEqual(original)
    expect(f.liveSdkJobs()).toBe(0)
  })

test('a wrong known SDK operation and a missing loop fail their own concepts without nominal fallback', async () => {
  const { f, input } = await globalConceptFixture('forward', 'backward', false)
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    validate: (options) => conceptHealthReport(options, true),
  })
  const result = await checker.grade(input)
  expect(result.results.map((item) => item.passed)).toEqual([false, true, true, false])
  expect(result.passed).toBe(false)
  expect(f.liveSdkJobs()).toBe(0)
})

test('static concept presence never approves a program whose original runtime execution failed', async () => {
  const { f, input } = await globalConceptFixture()
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    validate: (options) => conceptHealthReport(options, false),
  })
  const result = await checker.grade(input)
  expect(result.results.every((item) => !item.passed)).toBe(true)
  expect(result.passed).toBe(false)
  expect(f.liveSdkJobs()).toBe(0)
})

test('private concepts cannot release a grade after their reference context is withdrawn during execution', async () => {
  const { f, input } = await globalConceptFixture()
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    validate: async (options) => {
      const result = await conceptHealthReport(options, true)
      f.withdrawReferences()
      return result
    },
  })
  await expect(checker.grade(input)).rejects.toThrow()
  expect(f.liveSdkJobs()).toBe(0)
})

test.each([
  true,
  false,
])('one canonical grade composes private concepts and observed function results (%s)', async (correct) => {
  const { f, input } = await globalConceptFixture()
  const checks: SectionPythonProjectCheck[] = [
    ...input.checks,
    {
      id: 'observed-return',
      label: 'Resultado',
      programmingLanguage: 'python',
      profileId: f.project.runtime.profileId,
      rule: {
        type: 'functionReturns',
        name: 'braco',
        cases: [
          { args: [], expected: true },
          { args: [], expected: true },
        ],
      },
    },
  ]
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    execute: async (options) => {
      const request = await verifyPythonMissionRequest(options.mission, options.snapshot)
      expect(request.probes[0]).toMatchObject({
        type: 'projectFunctionReturns',
        address: { path: ['desenhar'] },
      })
      expect(options.structure).toBe(false)
      return semanticFunctionReport(options, [correct, correct])
    },
  })
  const result = await checker.grade({ ...input, checks })
  expect(result.results.map((item) => item.passed)).toEqual([true, true, true, true, correct])
  expect(result.passed).toBe(correct)
  expect(f.liveSdkJobs()).toBe(0)
})

test('pure loop and conditional concepts use attested facts without admitting any SDK producer', async () => {
  const { f, input } = await globalConceptFixture()
  const checks: SectionPythonProjectCheck[] = [
    {
      id: 'loop',
      label: 'Laço',
      programmingLanguage: 'python',
      profileId: f.project.runtime.profileId,
      rule: { type: 'usesLoop' },
    },
    {
      id: 'condition',
      label: 'Condição',
      programmingLanguage: 'python',
      profileId: f.project.runtime.profileId,
      rule: { type: 'usesConditional' },
    },
  ]
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    validate: (options) => conceptHealthReport(options, true),
  })
  const result = await checker.grade({ ...input, checks })
  expect(result.results.map((item) => item.passed)).toEqual([true, false])
  expect(f.sdkRequests).toHaveLength(0)
  expect(f.liveSdkJobs()).toBe(0)
})

test('private concepts capture their criteria and refuse unknown checks and recaptured SDK dependencies', async () => {
  const { f, input } = await globalConceptFixture()
  const lease = await f.namespaceService.analyze(input)
  try {
    const prepared = await lease.prepareConcepts()
    input.checks[0]!.rule = { type: 'callsFunction', name: 'replacement' }
    expect(prepared.present('concept-0')).toBe(true)
    expect(() => prepared.present('not-admitted')).toThrow()
    await prepared.assertCurrent()
    await lease.resolve('initial', [{ module: 'math', path: ['sqrt'] }])
    await expect(prepared.assertCurrent()).rejects.toThrow()
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('an unmapped private concept is technical failure before executing the original program', async () => {
  const { f, input } = await globalConceptFixture()
  input.checks[0]!.rule = { type: 'callsFunction', name: 'not_in_the_models' }
  let executions = 0
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    validate: async (options) => {
      executions++
      return conceptHealthReport(options, true)
    },
  })
  await expect(checker.grade(input)).rejects.toThrow()
  expect(executions).toBe(0)
  expect(f.liveSdkJobs()).toBe(0)
})

function semanticFunctionChecks(profileId: string): SectionPythonProjectCheck[] {
  return ['own-module', 'imported-copy'].map((id, index) => ({
    id,
    label: 'Calcular',
    programmingLanguage: 'python',
    profileId,
    rule: {
      type: 'functionReturns',
      name: index === 0 ? 'somar' : 'original',
      ...(index === 0 ? { module: 'helper.py' } : {}),
      cases: [
        { args: [1, 2], expected: 3 },
        { args: [2, -2], expected: 0 },
      ],
    },
  }))
}
// Controlled authenticated execution evidence only. Native interpreter/renderer proof
// lives in the immutable-image scenarios; this tests the production host composition.
async function semanticFunctionReport(
  options: Parameters<typeof checkStudioPythonRevision>[0],
  values: [number | boolean, number | boolean] = [3, 0],
) {
  const snapshot = await verifyStudioPythonExecutionMetadata(options.snapshot)
  const request = await verifyPythonMissionRequest(options.mission, snapshot)
  const selections = request.probes.map((probe) => {
    if (probe.type !== 'projectFunctionReturns')
      throw new Error('A private selector fell back to its literal spelling')
    return {
      kind: 'function',
      frames: values.map((value) => ({
        observation: {
          type: 'projectFunctionReturns',
          id: probe.id,
          address: probe.address,
          instances: probe.address.modules.map(() => 1),
          cases: [{ ok: true, value }],
        },
      })),
    }
  })
  return PythonMissionValidationReportSchema.parse({
    version: 1,
    projectId: snapshot.projectId,
    status: 'passed',
    inspection: {
      version: 1,
      revision: snapshot.revision,
      runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
      pythonVersion: snapshot.configuration.python.dependencyLock.pythonVersion,
      status: 'passed',
      files: snapshot.files
        .filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
        .map(({ path, sha256 }) => ({ path, sha256, status: 'passed', diagnostics: [] })),
    },
    mission: {
      version: 1,
      identity: request.identity,
      observations: request.probes.map((probe, index) =>
        normalizePythonMissionSelection(probe, selections[index]),
      ),
    },
    executions: request.probes.map((probe, index) => ({
      id: probe.id,
      selection: selections[index],
      report: {
        version: 1,
        projectId: snapshot.projectId,
        revision: snapshot.revision,
        runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
        pythonVersion: snapshot.configuration.python.dependencyLock.pythonVersion,
        instanceId: crypto.randomUUID(),
        runId: crypto.randomUUID(),
        recipe: pythonMissionRecipe(probe),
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
      },
    })),
  })
}

test.each([
  true,
  false,
])('the same grader composes private renamed selectors and judges actual returns (%s)', async (correct) => {
  const { f, input } = await renamedFilesFixture({ member: true })
  const checks = semanticFunctionChecks(f.project.runtime.profileId)
  let executions = 0
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    execute: async (options) => {
      executions++
      const request = await verifyPythonMissionRequest(options.mission, options.snapshot)
      expect(request.probes).toMatchObject([
        {
          type: 'projectFunctionReturns',
          address: { path: ['juntar'], modules: [{ name: 'calculo', file: 'calculo.py' }] },
        },
        {
          type: 'projectFunctionReturns',
          address: { path: ['escolhida'], modules: [{ name: '__main__', file: 'play.py' }] },
        },
      ])
      expect(JSON.stringify(options.mission)).not.toContain('somar')
      expect(JSON.stringify(options.mission)).not.toContain('original')
      expect(JSON.stringify(options.mission)).not.toContain('expected')
      const snapshot = await verifyStudioPythonExecutionMetadata(options.snapshot)
      await options.authorize(snapshot, options.signal)
      return semanticFunctionReport(options, correct ? [3, 0] : [3, 99])
    },
  })
  const result = await checker.grade({ ...input, checks })
  expect(result.passed).toBe(correct)
  expect(result.results).toHaveLength(2)
  expect(
    result.results.every((item) => item.passed === correct && item.verifiedBy === 'server'),
  ).toBe(true)
  expect(result).not.toHaveProperty('request')
  expect(result).not.toHaveProperty('namespace')
  expect(result).not.toHaveProperty('batch')
  expect(executions).toBe(1)
  expect(f.liveSdkJobs()).toBe(0)
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
})

test('the composed grader captures criteria/project before analysis and never accepts caller edits during a wait', async () => {
  const { f, input } = await renamedFilesFixture({ member: true })
  const checks = semanticFunctionChecks(f.project.runtime.profileId)
  f.setBeforeAnalyze(() => {
    const rule = checks[0]!.rule
    if (rule.type !== 'functionReturns') throw new Error('Fixture')
    rule.cases[0]!.expected = 999
    f.project.tree['play.py'] = { kind: 'file', content: 'raise RuntimeError("late mutation")\n' }
  })
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    execute: semanticFunctionReport,
  })
  expect((await checker.grade({ ...input, checks })).passed).toBe(true)
  expect(f.liveSdkJobs()).toBe(0)
})

test.each([
  'references',
  'authorization',
  'cancel',
] as const)('private execution cannot return a verdict after %s is withdrawn', async (failure) => {
  const { f, input } = await renamedFilesFixture({ member: true })
  const cancellation = new AbortController()
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    execute: async (options) => {
      const report = await semanticFunctionReport(options)
      if (failure === 'references') f.withdrawReferences()
      else if (failure === 'authorization') f.withdraw()
      else cancellation.abort(new Error('Cancelled by owner'))
      return report
    },
  })
  await expect(
    checker.grade({
      ...input,
      signal: cancellation.signal,
      checks: semanticFunctionChecks(f.project.runtime.profileId),
    }),
  ).rejects.toThrow()
  expect(f.liveSdkJobs()).toBe(0)
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
})

test.each([
  'source',
  'sdk',
] as const)('an unconfirmed private %s retirement prevents an otherwise passing verdict', async (kind) => {
  const { f, input } = await renamedFilesFixture({ member: true })
  let cleanupWarnings = 0
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    cleanupFailed: () => {
      cleanupWarnings++
    },
    execute: async (options) => {
      const report = await semanticFunctionReport(options)
      if (kind === 'source') f.setSourceCleanupFails(true)
      else f.setSdkCleanupFails(true)
      return report
    },
  })
  await expect(
    checker.grade({ ...input, checks: semanticFunctionChecks(f.project.runtime.profileId) }),
  ).rejects.toThrow('indisponível')
  expect(cleanupWarnings).toBe(1)
})

test('private context never falls back when the namespace is unavailable or mismatched', async () => {
  for (const mode of ['no-namespace', 'wrong-owner'] as const) {
    const f = await fixture(true, 'supported')
    const checker = new PythonProjectCheckerService({
      ...f.serviceOptions,
      ...(mode !== 'no-namespace' ? { namespace: f.namespaceService } : {}),
      execute: async () => {
        throw new Error('Must not execute')
      },
    })
    await expect(
      checker.grade({
        ...f.input,
        ...(mode === 'wrong-owner' ? { userId: 'other' } : {}),
        checks: semanticFunctionChecks(f.project.runtime.profileId),
      }),
    ).rejects.toThrow('indisponível')
    expect(f.calls).toHaveLength(0)
  }
})

test('private preparation binds the analyzed criteria and snapshot and rejects a mutated issued request', async () => {
  const { f, input } = await renamedFilesFixture({ member: true })
  const checks = semanticFunctionChecks(f.project.runtime.profileId)
  const lease = await f.namespaceService.analyze({ ...input, checks })
  try {
    const snapshot = f.getOpen()?.batch.inputs.find((item) => item.id === 'learner')?.snapshot
    if (!snapshot) throw new Error('Source admission missing')
    const objectives = checks.flatMap((check) =>
      check.rule.type === 'functionReturns' ? [{ id: check.id, rule: check.rule }] : [],
    )
    const identity = {
      projectId: snapshot.projectId,
      revision: snapshot.revision,
      runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
      runId: crypto.randomUUID(),
    }
    const wrongPlan = await preparePythonProjectExecution(
      identity,
      objectives.map((item) => ({
        ...item,
        rule: { ...item.rule, cases: [{ args: [99], expected: 0 }] },
      })),
    )
    await expect(lease.prepareMission(wrongPlan)).rejects.toThrow()
    const wrongSnapshot = await preparePythonProjectExecution(
      { ...identity, revision: 'd'.repeat(64) },
      objectives,
    )
    await expect(lease.prepareMission(wrongSnapshot)).rejects.toThrow()
    const prepared = await lease.prepareMission(
      await preparePythonProjectExecution(identity, objectives),
    )
    await prepared.assertCurrent()
    const probe = prepared.request.probes[0]
    if (probe?.type !== 'projectFunctionReturns') throw new Error('Private probe missing')
    probe.address.path[0] = 'somar'
    await expect(prepared.assertCurrent()).rejects.toThrow()
  } finally {
    await lease.retire()
  }
  expect(f.liveSdkJobs()).toBe(0)
})

test('a namespace lease returned after grading cancellation is retired instead of escaping its owner', async () => {
  const { f, input } = await renamedFilesFixture({ member: true })
  const checks = semanticFunctionChecks(f.project.runtime.profileId)
  const lease = await f.namespaceService.analyze({ ...input, checks })
  await lease.resolve('learner', [{ module: '__main__', path: ['escolhida'] }])
  expect(f.liveSdkJobs()).toBeGreaterThan(0)
  const arrived = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const retired = Promise.withResolvers<void>()
  const cancellation = new AbortController()
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: {
      async analyze() {
        arrived.resolve()
        await release.promise
        return {
          ...lease,
          async retire() {
            await lease.retire()
            retired.resolve()
          },
        }
      },
    },
    execute: async () => {
      throw new Error('A cancelled grade must not execute')
    },
  })
  const pending = checker.grade({ ...input, checks, signal: cancellation.signal })
  await arrived.promise
  cancellation.abort(new Error('Cancelled before namespace handoff'))
  await expect(pending).rejects.toThrow()
  release.resolve()
  await retired.promise
  expect(f.liveSdkJobs()).toBe(0)
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
})

test('the semantic grader reports learner syntax diagnostics without relabeling compiler failure as an unavailable runtime or a verdict', async () => {
  const { f, input } = await renamedFilesFixture({ member: true })
  f.transformReport((report) => ({
    ...report,
    inputs: report.inputs.map((item) =>
      item.id !== 'learner'
        ? item
        : {
            ...item,
            status: 'failed',
            files: item.files.map((file) => ({
              ...file,
              status: 'failed',
              structure: undefined,
              diagnostics: [{ message: 'SyntaxError' }],
            })),
          },
    ),
  }))
  const checker = new PythonProjectCheckerService({
    ...f.serviceOptions,
    namespace: f.namespaceService,
    execute: async () => {
      throw new Error('Invalid source cannot execute')
    },
  })
  await expect(
    checker.grade({ ...input, checks: semanticFunctionChecks(f.project.runtime.profileId) }),
  ).rejects.toThrow('Um arquivo Python não compila')
  expect(f.sdkRequests).toHaveLength(0)
  expect(f.calls.filter((path) => path === '/v1/python/source-inputs/remove')).toHaveLength(1)
})
