import { randomUUID } from 'node:crypto'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import { awaitWithSignal, readJsonBodyWithLimit } from '@sistemazero/core/http'
import {
  type SectionPythonProjectCheck,
  SectionPythonProjectCheckDraftSchema,
} from '@sistemazero/core/learning'
import type { StudioProjectCuration } from '@sistemazero/core/studio/project-capabilities'
import { StudioProjectCurationSchema } from '@sistemazero/core/studio/project-capabilities'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import {
  studioPythonDeploymentRoute,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import {
  PYTHON_BINDING_EVIDENCE_FEATURE,
  PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  PYTHON_SOURCE_ANALYSIS_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import {
  prepareStudioPythonSourceBatch,
  type StudioPythonSourceInputId,
} from '@sistemazero/core/studio/python-source-analysis'
import { analyzeStudioPythonSourceBatch } from '@sistemazero/core/studio/python-source-client'
import { selectStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/server-python-snapshot'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { StudioAuthoringPolicy } from '../../domain/studio/authoring-policy'
import { pythonCheckOwnerSha256 } from '../../domain/studio/python-check-owner'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'
import type { StudioRuntimePolicy } from '../../domain/studio/runtime-policy'
import type { PythonObjectiveReferenceLease } from './python-objective-references'

/** Server-only preparation/analysis. Not a grader: authoring reports must never be
 * returned as a learner DTO or used as a verdict/permission. The original execution
 * SDK, full revision and every project byte remain unchanged.
 */
export class PythonObjectiveSourceAnalysisService {
  constructor(
    private readonly options: {
      runtimeUrl: string
      runtimeToken: string
      authoring: Pick<StudioAuthoringPolicy, 'describe'>
      policy: StudioRuntimePolicy
      fetchImpl?: typeof fetch
      /** Host-owned material reader for destinations with protected regional assets. */
      prepareSnapshot?: typeof preparePythonExecutionSnapshot
      cleanupFailed?(): void
    },
  ) {}
  async analyze(input: {
    userId: string
    accountId: string | null
    project: unknown
    checks: readonly SectionPythonProjectCheck[]
    references: PythonObjectiveReferenceLease
    signal: AbortSignal
    publicNamespace?: true
    memberEvidence?: true
    authorize(signal: AbortSignal): Promise<StudioProjectCuration>
  }) {
    const { runtimeUrl, runtimeToken, authoring, policy, cleanupFailed } = this.options
    const fetchImpl = this.options.fetchImpl ?? fetch
    const prepareSnapshot = this.options.prepareSnapshot ?? preparePythonExecutionSnapshot
    const {
      userId,
      accountId,
      references,
      authorize: authorizeProject,
      signal: callerSignal,
    } = input
    const project = StudioProjectDocumentSchema.parse(copyStudioProjectJson(input.project))
    if (project.programmingLanguage !== 'python')
      throw new StudioPythonProjectCheckUnavailableError()
    let checks: SectionPythonProjectCheck[]
    try {
      checks = SectionPythonProjectCheckDraftSchema.array().parse(
        copyStudioProjectJson(input.checks),
      )
    } catch {
      throw new StudioPythonProjectCheckUnavailableError()
    }
    const ownerSha256 = pythonCheckOwnerSha256({ userId, accountId })
    const identityJson = canonicalJson(references.identity)
    const identity = structuredClone(references.identity)
    const subject = studioRuntimeSubject(project)
    const publicNamespace = input.publicNamespace === true
    const memberEvidence = input.memberEvidence === true
    const version = project.python.dependencyLock.pythonVersion
    const signal = AbortSignal.any([callerSignal, AbortSignal.timeout(60_000)])
    const candidates = () => {
      const configuration = authoring.describe()
      return configuration.releases
        .filter((item) => {
          const release = selectStudioRuntimeRelease(configuration.catalog, item.runtime)
          return (
            item.status === 'active' &&
            release?.manifest.programmingLanguage === 'python' &&
            release.manifest.python?.version === version &&
            release.manifest.python.features.includes(PYTHON_SOURCE_ANALYSIS_FEATURE) &&
            release.manifest.python.features.includes(PYTHON_BINDING_EVIDENCE_FEATURE) &&
            (!memberEvidence ||
              release.manifest.python.features.includes(PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE)) &&
            (!publicNamespace ||
              release.manifest.python.features.includes(PYTHON_PUBLIC_NAMESPACE_FEATURE))
          )
        })
        .map((item) => item.runtime)
    }
    let compilerSelection: ReturnType<typeof candidates>[number] | undefined
    const authorize = async (operationSignal: AbortSignal = signal) => {
      operationSignal.throwIfAborted()
      if (
        references.ownerSha256 !== ownerSha256 ||
        canonicalJson(references.identity) !== identityJson
      )
        throw new LearningConflictError()
      const curation = StudioProjectCurationSchema.parse(
        await awaitWithSignal(() => authorizeProject(operationSignal), operationSignal),
      )
      operationSignal.throwIfAborted()
      policy.authorize({
        project: subject,
        operation: 'analyze',
        curation,
        grantedCapabilities: ['edit', 'execute'],
      })
      await awaitWithSignal(() => references.assertCurrent(operationSignal), operationSignal)
      operationSignal.throwIfAborted()
      if (
        compilerSelection &&
        !candidates().some((item) => canonicalJson(item) === canonicalJson(compilerSelection))
      )
        throw new LearningConflictError()
    }
    const sources = new Map<StudioPythonSourceInputId, Map<string, Uint8Array<ArrayBuffer>>>()
    let session: Awaited<ReturnType<typeof analyzeStudioPythonSourceBatch>> | undefined
    try {
      if (!runtimeToken) throw new StudioPythonProjectCheckUnavailableError()
      await authorize()
      const choices = candidates().sort((a, b) =>
        a.manifestSha256 < b.manifestSha256 ? -1 : a.manifestSha256 > b.manifestSha256 ? 1 : 0,
      )
      compilerSelection =
        choices.find((item) => canonicalJson(item) === canonicalJson(project.runtime)) ?? choices[0]
      if (!compilerSelection) throw new StudioPythonProjectCheckUnavailableError()
      const selected = compilerSelection
      const base = new URL(runtimeUrl)
      if (
        base.pathname !== '/' ||
        base.username ||
        base.password ||
        base.search ||
        base.hash ||
        (base.protocol !== 'https:' &&
          !(
            base.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
          ))
      )
        throw new StudioPythonProjectCheckUnavailableError()
      const metadataUrl = new URL(studioPythonDeploymentRoute(selected.manifestSha256), base.origin)
      const metadataSignal = AbortSignal.any([signal, AbortSignal.timeout(10000)])
      const response = await awaitWithSignal(
        () =>
          fetchImpl(metadataUrl, {
            method: 'GET',
            redirect: 'error',
            cache: 'no-store',
            credentials: 'omit',
            signal: metadataSignal,
          }),
        metadataSignal,
        (late) => {
          void late.body?.cancel(metadataSignal.reason).catch(() => {})
        },
      )
      if (!response.ok) {
        void response.body?.cancel().catch(() => {})
        throw new StudioPythonProjectCheckUnavailableError()
      }
      const metadata = await readJsonBodyWithLimit(response, 2 * 1024 * 1024, metadataSignal)
      const deployment = await awaitWithSignal(
        () => verifyStudioPythonDeployment(metadata),
        metadataSignal,
      )
      if (
        deployment.release.manifestSha256 !== selected.manifestSha256 ||
        deployment.release.profileId !== selected.profileId ||
        deployment.release.releaseId !== selected.releaseId ||
        deployment.distribution.pythonVersion !== version ||
        !deployment.distribution.features.includes(PYTHON_SOURCE_ANALYSIS_FEATURE) ||
        !deployment.distribution.features.includes(PYTHON_BINDING_EVIDENCE_FEATURE) ||
        (publicNamespace &&
          !deployment.distribution.features.includes(PYTHON_PUBLIC_NAMESPACE_FEATURE)) ||
        (memberEvidence &&
          !deployment.distribution.features.includes(PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE))
      )
        throw new StudioPythonProjectCheckUnavailableError()
      await authorize()
      const privateProjects = await awaitWithSignal(() => references.read(signal), signal)
      const inputs = []
      for (const [id, raw] of [
        ['learner', project],
        ['initial', privateProjects.initial],
        ['solution', privateProjects.solution],
      ] as const) {
        if (raw === undefined) continue
        const candidate = StudioProjectDocumentSchema.parse(copyStudioProjectJson(raw))
        if (
          candidate.programmingLanguage !== 'python' ||
          candidate.kind !== project.kind ||
          candidate.python.dependencyLock.pythonVersion !== version
        )
          throw new StudioPythonProjectCheckUnavailableError()
        const expectedProjectId = candidate.id
        const expectedConfiguration = canonicalJson({
          runtime: candidate.runtime,
          python: candidate.python,
          extensions: candidate.installedExtensions.map(({ id, version }) => ({ id, version })),
        })
        const snapshot = await awaitWithSignal(() => prepareSnapshot(candidate, { signal }), signal)
        // ORIGINAL_EXECUTION_IDENTITY_FENCE_START
        // A protected-material reader must never relabel the original execution SDK.
        if (
          snapshot.projectId !== expectedProjectId ||
          canonicalJson(snapshot.configuration) !== expectedConfiguration
        )
          throw new StudioPythonProjectCheckUnavailableError()
        // ORIGINAL_EXECUTION_IDENTITY_FENCE_END
        await authorize()
        sources.set(
          id,
          new Map(
            snapshot.files
              .filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
              .map((file) => [file.path, new Uint8Array(file.bytes)]),
          ),
        )
        inputs.push({
          id,
          snapshot: {
            ...snapshot,
            files: snapshot.files.map(({ bytes, ...file }) => ({
              ...file,
              byteLength: bytes.byteLength,
            })),
          },
        })
      }
      const contextSha256 = await sha256Hex(
        canonicalJson({
          version: 1,
          identity,
          checks,
          references: inputs
            .filter((item) => item.id !== 'learner')
            .map((item) => ({ id: item.id, snapshot: item.snapshot })),
        }),
      )
      const batch = await prepareStudioPythonSourceBatch({
        version: 1,
        contextSha256,
        compiler: {
          manifestSha256: selected.manifestSha256,
          pythonVersion: deployment.distribution.pythonVersion,
          pyodideVersion: deployment.distribution.pyodideVersion,
        },
        inputs,
      })
      await authorize()
      session = await analyzeStudioPythonSourceBatch({
        batch,
        compilerSelection: selected,
        owner: ownerSha256,
        requestId: randomUUID(),
        executionId: randomUUID(),
        issuedAt: Date.now(),
        runtimeUrl,
        runtimeToken,
        signal: callerSignal,
        authorize: (_batch, operationSignal) => authorize(operationSignal),
        async read(id, path, operationSignal) {
          operationSignal.throwIfAborted()
          const bytes = sources.get(id)?.get(path)
          if (!bytes) throw new StudioPythonProjectCheckUnavailableError()
          return bytes.slice()
        },
        fetchImpl,
        ...(cleanupFailed ? { cleanupFailed } : {}),
      })
      await authorize(callerSignal)
      if (session.report.inputs.some((item) => item.id !== 'learner' && item.status !== 'passed'))
        throw new StudioPythonProjectCheckUnavailableError()
      if (
        memberEvidence &&
        session.report.inputs.some((item) =>
          item.files.some(
            (file) => file.status === 'passed' && file.structure?.bindings.accesses?.version !== 1,
          ),
        )
      )
        throw new StudioPythonProjectCheckUnavailableError()
      return {
        batch,
        report: session.report,
        compilerFeatures: [...deployment.distribution.features],
        ...(session.receipt ? { receipt: session.receipt } : {}),
        assertCurrent: () => authorize(callerSignal),
        attest: session.attest,
        retire: session.retire,
      }
    } catch (error) {
      if (session) {
        try {
          await session.retire()
        } catch {
          throw new StudioPythonProjectCheckUnavailableError()
        }
      }
      if (error instanceof DomainError) throw error
      throw new StudioPythonProjectCheckUnavailableError()
    } finally {
      for (const files of sources.values()) files.clear()
      sources.clear()
    }
  }
}
