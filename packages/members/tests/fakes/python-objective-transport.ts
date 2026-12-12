import { expect } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { StudioPythonNamespaceSdk } from '@sistemazero/core/studio/python-namespace-sdk'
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
import { pythonSourceTestReport } from '../../../core/tests/fixtures/python-source'
import { pythonDistributionFixture } from '../../../studio-runtime/tests/python-distribution-fixture'
import { PythonObjectiveNamespaceService } from '../../src/application/studio/python-objective-namespace.service'
import { capturePythonObjectiveReferences } from '../../src/application/studio/python-objective-references'
import { PythonObjectiveSourceAnalysisService } from '../../src/application/studio/python-objective-source-analysis.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { createStudioAuthoringPolicy } from '../../src/domain/studio/authoring-policy'
import type { PythonCheckOwner } from '../../src/domain/studio/python-check-owner'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { authoringFixture } from './studio-authoring-policy'

// Controlled HTTP/compiler transport only. Real snapshots, policies, hashes, requests,
// reports, receipt verification and authorization are exercised; no grading is faked.
export async function pythonObjectiveTransportFixture(
  namespaces = false,
  probes?: 'supported' | 'legacy' | 'handles-only',
  owner: PythonCheckOwner = { userId: 'learner', accountId: 'family' },
  provided?: Awaited<ReturnType<typeof authoringFixture>>,
) {
  const original = provided ?? (await authoringFixture('python', 'pro'))
  const project = original.project
  if (project.programmingLanguage !== 'python' || project.kind !== 'pro')
    throw new Error('Expected Python Pro')
  if (!provided) {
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
  }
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
  const sourceRetired = Promise.withResolvers<void>()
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
      if (path.endsWith('/remove')) {
        if (!sourceCleanupFails) sourceRetired.resolve()
        return Response.json({ ok: true, retired: true, cleanupConfirmed: !sourceCleanupFails })
      }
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
    sourceRetired: sourceRetired.promise,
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
