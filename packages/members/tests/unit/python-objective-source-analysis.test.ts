import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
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
import { capturePythonObjectiveReferences } from '../../src/application/studio/python-objective-references'
import { PythonObjectiveSourceAnalysisService } from '../../src/application/studio/python-objective-source-analysis.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { createStudioAuthoringPolicy } from '../../src/domain/studio/authoring-policy'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { authoringFixture } from '../fakes/studio-authoring-policy'

// Controlled HTTP/compiler transport only. Real snapshots, policies, hashes, requests,
// reports, receipt verification and authorization are exercised; no grading is faked.
async function fixture() {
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
  const runtime = await pythonDistributionFixture({ sourceAnalysis: true })
  const selection = {
    profileId: runtime.deployment.release.profileId,
    releaseId: runtime.deployment.release.releaseId,
    manifestSha256: runtime.deployment.release.manifestSha256,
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
      userId: 'learner',
      accountId: 'family',
      identity,
      initial,
      solution,
      async assertCurrent() {
        if (!currentReferences) throw new AccessDeniedError('Reference context withdrawn')
      },
    })
  const references = makeReferences()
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
      if (path.endsWith('/remove'))
        return Response.json({ ok: true, retired: true, cleanupConfirmed: true })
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
    userId: 'learner',
    accountId: 'family',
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
    serviceOptions,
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
