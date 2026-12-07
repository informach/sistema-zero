import { DurableObject } from 'cloudflare:workers'
import { getSandbox } from '@cloudflare/sandbox'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import { studioPythonInspectionSandboxId } from '@sistemazero/core/studio/python-inspection-job'
import { PYTHON_SOURCE_ANALYSIS_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import {
  type StudioPythonSourceBatchRequest,
  studioPythonAnalysisSources,
  verifyStudioPythonSourceBatchRequest,
} from '@sistemazero/core/studio/python-source-analysis'
import {
  assertStudioPythonSourceLifetime,
  createStudioPythonSourceReceipt,
  PYTHON_SOURCE_SERVICE_LIMITS as limits,
  type StudioPythonSourceJobState,
  type StudioPythonSourceReference,
  StudioPythonSourceReferenceSchema,
  type StudioPythonSourceScope,
  StudioPythonSourceScopeSchema,
  studioPythonSourceJobId,
  studioPythonSourceScope,
  verifyStudioPythonSourceOpen,
  verifyStudioPythonSourceReceipt,
  verifyStudioPythonSourceReference,
} from '@sistemazero/core/studio/python-source-service'
import { sha256 } from './artifacts'
import type { Env } from './index'
import { createPythonRuntimeConfigurationLoader } from './python-configuration-storage'
import { PythonInputError } from './python-inputs'
import type { PythonInspectionSandbox } from './python-inspection'
import { runIsolatedPythonSourceAnalysis } from './python-source-isolation'
import { createPythonSourceStore } from './python-source-store'

export type PythonSourceJobResponse = { status: number; bodyJson: string }
const reply = (status: number, body: unknown): PythonSourceJobResponse => ({
  status,
  bodyJson: JSON.stringify(body),
})
const failure = (error: unknown): PythonSourceJobResponse =>
  reply(error instanceof PythonInputError ? error.status : 503, {
    ok: false,
    code:
      error instanceof PythonInputError && error.status === 410
        ? 'REQUEST_RETIRED'
        : 'PYTHON_SOURCE_ANALYSIS_UNAVAILABLE',
  })

/** One immutable S2S source request owns one SQL namespace, alarm and SDK lifetime. */
export class PythonSourceAnalysisJob extends DurableObject<Env> {
  protected readonly sourceStore = createPythonSourceStore(this.ctx.storage)
  private readonly registryLoader = createPythonRuntimeConfigurationLoader()
  private controller?: AbortController
  private sdk?: PythonInspectionSandbox
  private destruction?: Promise<void>
  private batchCache?: {
    generation: string
    requestSha256: string
    batch: StudioPythonSourceBatchRequest
  }

  protected createOwnedSandbox(jobId: string): PythonInspectionSandbox {
    return getSandbox(this.env.ProBuildSandbox, studioPythonInspectionSandboxId(jobId), {
      enableDefaultSession: false,
      transport: 'rpc',
    })
  }
  protected async approveCompiler(
    request: StudioPythonSourceBatchRequest,
    scope: StudioPythonSourceScope,
    signal: AbortSignal,
    check: () => void,
  ) {
    const configuration = this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
    if (!configuration) throw new Error('Compilador privado indisponível.')
    const registry = await this.registryLoader(this.env.PRO_ARTIFACTS, configuration, {
      signal,
      assertCurrent: check,
    })
    check()
    const deployment = registry.resolve(scope.compilerSelection)
    if (
      !deployment?.distribution.features.includes(PYTHON_SOURCE_ANALYSIS_FEATURE) ||
      deployment.distribution.pythonVersion !== request.compiler.pythonVersion ||
      deployment.distribution.pyodideVersion !== request.compiler.pyodideVersion
    )
      throw new Error('O catálogo não admite o compilador privado solicitado.')
    return { deployment, registry }
  }
  private async address(scope: StudioPythonSourceScope) {
    const jobId = await studioPythonSourceJobId(scope)
    const namespace = this.env.PythonSourceAnalysisJobs
    if (!namespace || namespace.idFromName(jobId).toString() !== this.ctx.id.toString())
      throw new PythonInputError(409, 'Coordenador de análise privada incorreto.')
    return jobId
  }
  private sameScope(scope: StudioPythonSourceScope) {
    const state = this.sourceStore.read()
    if (state && canonicalJson(state.reference.scope) !== canonicalJson(scope))
      throw new PythonInputError(409, 'O nonce pertence a outro contexto de análise.')
    return state
  }
  private fence(configuration: string) {
    const artifacts = this.env.PRO_ARTIFACTS,
      token = this.env.INTERNAL_TOKEN,
      sandbox = this.env.ProBuildSandbox,
      jobs = this.env.PythonSourceAnalysisJobs
    return () => {
      if (
        this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration ||
        this.env.PRO_ARTIFACTS !== artifacts ||
        this.env.INTERNAL_TOKEN !== token ||
        this.env.ProBuildSandbox !== sandbox ||
        this.env.PythonSourceAnalysisJobs !== jobs
      )
        throw new Error('A configuração da análise privada mudou.')
    }
  }
  private async batch(reference: StudioPythonSourceReference) {
    this.sourceStore.requireState(reference, ['uploading', 'running'])
    if (
      this.batchCache?.generation === reference.generation &&
      this.batchCache.requestSha256 === reference.scope.requestSha256
    )
      return this.batchCache.batch
    const batch = await verifyStudioPythonSourceBatchRequest(this.sourceStore.metadata(reference))
    this.sourceStore.requireState(reference, ['uploading', 'running'])
    if (batch.requestSha256 !== reference.scope.requestSha256)
      throw new Error('Os metadados pertencem a outro lote privado.')
    this.batchCache = {
      generation: reference.generation,
      requestSha256: batch.requestSha256,
      batch,
    }
    return batch
  }
  private async schedule() {
    const state = this.sourceStore.read()
    if (!state) return
    const when =
      !state.cleanupConfirmed && (state.retired || !['uploading', 'running'].includes(state.status))
        ? Date.now() + 30_000
        : state.status === 'running' && !state.retired
          ? state.deadline!
          : state.status === 'uploading' && !state.retired
            ? state.reference.scope.expiresAt
            : state.reference.scope.expiresAt + limits.retentionMs
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 1, when))
  }
  private async destroyOwned() {
    const state = this.sourceStore.read()
    if (!state || state.cleanupConfirmed) return
    if (!this.destruction) {
      const pending: Promise<void> = (async () => {
        await verifyStudioPythonSourceReference(state.reference)
        await this.address(state.reference.scope)
        if (state.sandboxCreated)
          await (this.sdk ?? this.createOwnedSandbox(state.reference.jobId)).destroy()
        const current = this.sourceStore.read()
        if (!current || !this.sourceStore.update(current, { cleanupConfirmed: true }))
          throw new Error('A limpeza privada perdeu sua versão.')
      })().catch((error) => {
        if (this.destruction === pending) this.destruction = undefined
        throw error
      })
      this.destruction = pending
    }
    const attempt = this.destruction
    try {
      await awaitWithSignal(() => attempt, AbortSignal.timeout(limits.cleanupMs))
    } catch (error) {
      // A lost RPC response must not pin every later alarm to the same promise.
      if (this.destruction === attempt) this.destruction = undefined
      throw error
    }
  }

  async open(raw: unknown): Promise<PythonSourceJobResponse> {
    try {
      const open = await verifyStudioPythonSourceOpen(raw)
      const scope = studioPythonSourceScope(open)
      const jobId = await this.address(scope)
      const existing = this.sameScope(scope)
      if (existing) {
        this.sourceStore.requireState(existing.reference, ['uploading'])
        if (existing.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256)
          throw new Error('A configuração do compilador mudou.')
        await this.schedule()
        this.sourceStore.requireState(existing.reference, ['uploading'])
        return reply(200, { ok: true, input: existing.reference })
      }
      const configuration = this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      if (!configuration) throw new Error('Catálogo de compilação indisponível.')
      const fence = this.fence(configuration)
      const signal = AbortSignal.timeout(30_000)
      await this.approveCompiler(open.batch, scope, signal, fence)
      fence()
      assertStudioPythonSourceLifetime(scope)
      const latest = this.sameScope(scope)
      if (latest) {
        this.sourceStore.requireState(latest.reference, ['uploading'])
        return reply(200, { ok: true, input: latest.reference })
      }
      // Persist the alarm before storing private bytes; a failed initial alarm
      // cannot leave a new untracked payload. SQL claim/chunks are synchronous.
      await this.ctx.storage.setAlarm(scope.expiresAt)
      fence()
      assertStudioPythonSourceLifetime(scope)
      const reference = StudioPythonSourceReferenceSchema.parse({
        version: 1,
        kind: 'python-source-analysis',
        jobId,
        generation: crypto.randomUUID(),
        scope,
      })
      const state: StudioPythonSourceJobState = {
        version: 1,
        stateVersion: 1,
        reference,
        configuration,
        status: 'uploading',
        retired: false,
        sandboxCreated: false,
        cleanupConfirmed: false,
      }
      if (!this.sourceStore.claim(state, open.batch)) {
        const current = this.sameScope(scope)
        if (!current) throw new Error('Admissão privada indisponível.')
        this.sourceStore.requireState(current.reference, ['uploading'])
        return reply(200, { ok: true, input: current.reference })
      }
      return reply(200, { ok: true, input: reference })
    } catch (error) {
      return failure(error)
    }
  }
  async upload(
    raw: unknown,
    hash: string,
    bytesInput: Uint8Array,
  ): Promise<PythonSourceJobResponse> {
    try {
      if (!(bytesInput instanceof Uint8Array) || bytesInput.byteLength > 1024 * 1024)
        throw new PythonInputError(413, 'Fonte privada excessiva.')
      const bytes = new Uint8Array(bytesInput)
      const reference = await verifyStudioPythonSourceReference(raw)
      await this.address(reference.scope)
      const state = this.sourceStore.requireState(reference, ['uploading'])
      if (state.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256)
        throw new Error('Catálogo privado mudou.')
      const fence = this.fence(state.configuration!)
      const batch = await this.batch(reference)
      const file = batch.inputs
        .flatMap((input) => studioPythonAnalysisSources(input.snapshot))
        .find((file) => file.sha256 === hash)
      if (!file || bytes.byteLength !== file.byteLength || (await sha256(bytes)) !== hash)
        throw new PythonInputError(400, 'A fonte não pertence ao lote privado.')
      fence()
      // No await separates this final retirement fence from the immutable write.
      this.sourceStore.putFile(reference, hash, bytes)
      return reply(200, { ok: true, file: { sha256: hash, bytes: bytes.byteLength } })
    } catch (error) {
      return failure(error)
    }
  }
  async analyze(raw: unknown): Promise<PythonSourceJobResponse> {
    let reference: StudioPythonSourceReference
    try {
      reference = await verifyStudioPythonSourceReference(raw)
      await this.address(reference.scope)
      const state = this.sourceStore.requireState(reference, ['uploading'])
      const batch = await this.batch(reference)
      // Readiness must not retire an input while its final upload is still pending.
      for (const input of batch.inputs)
        for (const file of studioPythonAnalysisSources(input.snapshot))
          this.sourceStore.file(reference, file.sha256, file.byteLength)
      const configuration = this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      if (!configuration || state.configuration !== configuration)
        throw new Error('Catálogo privado mudou.')
      const fence = this.fence(configuration)
      const checkUploading = () => {
        fence()
        this.sourceStore.requireState(reference, ['uploading'])
      }
      await this.approveCompiler(
        batch,
        reference.scope,
        AbortSignal.timeout(30_000),
        checkUploading,
      )
      checkUploading()
      const deadline = Math.min(Date.now() + limits.jobMs, reference.scope.expiresAt)
      await this.ctx.storage.setAlarm(deadline)
      const current = this.sourceStore.requireState(reference, ['uploading'])
      if (!this.sourceStore.update(current, { status: 'running', deadline }))
        throw new Error('A análise já foi admitida.')
      const controller = new AbortController()
      this.controller = controller
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(Math.max(1, deadline - Date.now())),
      ])
      const work = this.perform(reference, batch, configuration, signal, fence).finally(() => {
        if (this.controller === controller) this.controller = undefined
      })
      this.ctx.waitUntil(
        work.then(
          () => {},
          () => {},
        ),
      )
      return work
    } catch (error) {
      return failure(error)
    }
  }
  private async perform(
    reference: StudioPythonSourceReference,
    batch: StudioPythonSourceBatchRequest,
    configuration: string,
    signal: AbortSignal,
    fence: () => void,
  ): Promise<PythonSourceJobResponse> {
    let result: PythonSourceJobResponse = reply(503, {
      ok: false,
      code: 'PYTHON_SOURCE_ANALYSIS_UNAVAILABLE',
    })
    const check = () => {
      signal.throwIfAborted()
      fence()
      this.sourceStore.requireState(reference, ['running'])
    }
    try {
      const approved = await this.approveCompiler(batch, reference.scope, signal, check)
      const report = await runIsolatedPythonSourceAnalysis({
        request: batch,
        approvedDeployment: {
          release: approved.deployment.release,
          distribution: approved.deployment.distribution,
        },
        signal,
        assertCurrent: check,
        createSandbox: () => {
          check()
          const state = this.sourceStore.requireState(reference, ['running'])
          if (!this.sourceStore.update(state, { sandboxCreated: true }))
            throw new Error('O sandbox privado perdeu a admissão.')
          const sdk = this.createOwnedSandbox(reference.jobId)
          this.sdk = sdk
          return {
            mkdir: (...args) => sdk.mkdir(...args),
            writeFile: (...args) => sdk.writeFile(...args),
            readFile: (...args) => sdk.readFile(...args),
            exec: (...args) => sdk.exec(...args),
            destroy: () => this.destroyOwned(),
          }
        },
        readRuntime: async (path, operationSignal) => {
          check()
          const response = await approved.registry.serve(
            new Request(
              `https://studio-python-runtime.invalid/v1/runtimes/${approved.deployment.release.manifestSha256}/${path}`,
              { signal: operationSignal },
            ),
            this.env.PRO_ARTIFACTS,
          )
          try {
            check()
            if (!response.ok || !response.body)
              throw new Error('Artefato privado do compilador indisponível.')
            return response.body
          } catch (error) {
            void response.body?.cancel(error).catch(() => {})
            throw error
          }
        },
        readSource: async (id, path) => {
          check()
          const file = batch.inputs
            .find((input) => input.id === id)
            ?.snapshot.files.find(
              (file) => file.kind === 'source' && file.path === path && /\.pyi?$/.test(path),
            )
          if (!file) throw new Error('Fonte fora do lote privado.')
          return new Blob([this.sourceStore.file(reference, file.sha256, file.byteLength)]).stream()
        },
      })
      check()
      const learner = batch.inputs[0]!.snapshot
      const receipt = report.inputs.every((input) => input.status === 'passed')
        ? await createStudioPythonSourceReceipt({
            version: 1,
            kind: 'python-source-compilation',
            reference,
            contextSha256: batch.contextSha256,
            compiler: batch.compiler,
            reportSha256: await sha256Hex(canonicalJson(report)),
            learner: {
              projectId: learner.projectId,
              revision: learner.revision,
              executionRuntimeManifestSha256: learner.configuration.runtime.manifestSha256,
              pythonVersion: learner.configuration.python.dependencyLock.pythonVersion,
            },
          })
        : undefined
      check()
      const current = this.sourceStore.requireState(reference, ['running'])
      if (
        !current.cleanupConfirmed ||
        !this.sourceStore.finish(current, { status: 'succeeded', ...(receipt ? { receipt } : {}) })
      )
        throw new Error('A análise privada não confirmou seu encerramento.')
      result = reply(200, { ok: true, report, ...(receipt ? { receipt } : {}) })
    } catch (error) {
      const current = this.sourceStore.read()
      if (current?.status === 'running')
        this.sourceStore.finish(current, {
          status: current.retired || signal.aborted ? 'cancelled' : 'failed',
        })
      result = failure(error)
    } finally {
      this.batchCache = undefined
      try {
        await this.destroyOwned()
      } catch {
        result = reply(503, { ok: false, code: 'PYTHON_CLEANUP_PENDING' })
      }
      try {
        await this.schedule()
      } catch {
        result = reply(503, { ok: false, code: 'PYTHON_CLEANUP_PENDING' })
      }
    }
    const current = this.sourceStore.read()
    return signal.aborted || current?.retired || current?.configuration !== configuration
      ? reply(408, { ok: false, code: 'REQUEST_RETIRED' })
      : result
  }
  async cancel(raw: unknown): Promise<PythonSourceJobResponse> {
    try {
      const scope = StudioPythonSourceScopeSchema.parse(raw)
      if (scope.issuedAt > Date.now() + 5000)
        throw new PythonInputError(400, 'Horário privado inválido.')
      const jobId = await this.address(scope)
      let state = this.sameScope(scope)
      if (!state) {
        if (scope.expiresAt <= Date.now())
          return reply(200, { ok: true, retired: true, cleanupConfirmed: true })
        await this.ctx.storage.setAlarm(scope.expiresAt + limits.retentionMs)
        this.sourceStore.claim({
          version: 1,
          stateVersion: 1,
          reference: {
            version: 1,
            kind: 'python-source-analysis',
            jobId,
            generation: crypto.randomUUID(),
            scope,
          },
          status: 'cancelled',
          retired: true,
          sandboxCreated: false,
          cleanupConfirmed: true,
        })
        state = this.sameScope(scope)
      }
      if (!state) throw new Error('Cancelamento privado indisponível.')
      if (!state.retired) this.sourceStore.retire(state)
      this.batchCache = undefined
      this.controller?.abort(new Error('Análise privada encerrada.'))
      await this.destroyOwned()
      await this.schedule()
      const current = this.sourceStore.read()
      return reply(current?.cleanupConfirmed ? 200 : 503, {
        ok: current?.cleanupConfirmed === true,
        retired: true,
        cleanupConfirmed: current?.cleanupConfirmed === true,
      })
    } catch (error) {
      await this.schedule().catch(() => {})
      return failure(error)
    }
  }
  async receipt(raw: unknown, digest: string): Promise<PythonSourceJobResponse> {
    try {
      const reference = await verifyStudioPythonSourceReference(raw)
      await this.address(reference.scope)
      const state = this.sourceStore.requireState(reference, ['succeeded'])
      if (
        !state.cleanupConfirmed ||
        !state.receipt ||
        state.receipt.receiptSha256 !== digest ||
        state.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      )
        throw new Error('Comprovante privado indisponível.')
      const receipt = await verifyStudioPythonSourceReceipt(state.receipt)
      const current = this.sourceStore.requireState(reference, ['succeeded'])
      if (
        current.stateVersion !== state.stateVersion ||
        current.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      )
        throw new Error('O comprovante foi encerrado durante a consulta.')
      return reply(200, { ok: true, receipt })
    } catch (error) {
      return failure(error)
    }
  }
  async alarm() {
    const state = this.sourceStore.read()
    if (!state) return
    const now = Date.now()
    if (
      !state.retired &&
      (now >= state.reference.scope.expiresAt ||
        (state.status === 'running' && now >= (state.deadline ?? 0)))
    ) {
      this.sourceStore.retire(state)
      this.batchCache = undefined
      this.controller?.abort(new Error('Prazo da análise privada encerrado.'))
    }
    try {
      const pending = this.sourceStore.read()
      if (
        pending &&
        !pending.cleanupConfirmed &&
        (pending.retired || !['uploading', 'running'].includes(pending.status))
      )
        await this.destroyOwned()
      const current = this.sourceStore.read()
      if (current && this.sourceStore.purge(current, now)) return
    } finally {
      await this.schedule()
    }
  }
}
