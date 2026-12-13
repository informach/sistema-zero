import { DurableObject } from 'cloudflare:workers'
import { getSandbox } from '@cloudflare/sandbox'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import { studioPythonInspectionSandboxId } from '@sistemazero/core/studio/python-inspection-job'
import { PYTHON_PROJECT_MISSION_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import {
  assertStudioPythonSdkLifetime,
  createStudioPythonSdkReceipt,
  PYTHON_SDK_SERVICE_LIMITS as limits,
  type StudioPythonSdkReference,
  StudioPythonSdkReferenceSchema,
  type StudioPythonSdkRequest,
  type StudioPythonSdkScope,
  StudioPythonSdkScopeSchema,
  studioPythonSdkJobId,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReceipt,
  verifyStudioPythonSdkReference,
  verifyStudioPythonSdkRequest,
} from '@sistemazero/core/studio/python-sdk-service'
import type { Env } from './index'
import { createPythonRuntimeConfigurationLoader } from './python-configuration-storage'
import { PythonInputError } from './python-inputs'
import type { PythonInspectionSandbox } from './python-inspection'
import { runIsolatedPythonSdkCuration } from './python-sdk-isolation'
import { createPythonSdkStore } from './python-sdk-store'

export type PythonSdkJobResponse = { status: number; bodyJson: string }
const reply = (status: number, body: unknown): PythonSdkJobResponse => ({
  status,
  bodyJson: JSON.stringify(body),
})
const failure = (error: unknown) =>
  reply(error instanceof PythonInputError ? error.status : 503, {
    ok: false,
    code:
      error instanceof PythonInputError && error.status === 410
        ? 'REQUEST_RETIRED'
        : 'PYTHON_SDK_CURATION_UNAVAILABLE',
  })

/** One SDK-only purpose/nonce owns its admission, SQL, deadline and isolated SDK. */
export class PythonSdkCurationJob extends DurableObject<Env> {
  protected readonly sdkStore = createPythonSdkStore(this.ctx.storage)
  private readonly registryLoader = createPythonRuntimeConfigurationLoader()
  private controller?: AbortController
  private sdk?: PythonInspectionSandbox
  private destruction?: Promise<void>

  protected createOwnedSandbox(jobId: string): PythonInspectionSandbox {
    return getSandbox(this.env.ProBuildSandbox, studioPythonInspectionSandboxId(jobId), {
      enableDefaultSession: false,
      transport: 'rpc',
    })
  }
  protected async approveRuntime(
    request: StudioPythonSdkRequest,
    signal: AbortSignal,
    check: () => void,
  ) {
    const configuration = this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
    if (!configuration) throw new Error('Catálogo SDK indisponível.')
    const registry = await this.registryLoader(this.env.PRO_ARTIFACTS, configuration, {
      signal,
      assertCurrent: check,
    })
    check()
    const deployment = registry.resolve(request.target.configuration.runtime)
    if (
      !deployment?.distribution.features.includes(PYTHON_PROJECT_MISSION_FEATURE) ||
      deployment.distribution.pythonVersion !==
        request.target.configuration.python.dependencyLock.pythonVersion
    )
      throw new Error('SDK original não admitido.')
    return { deployment, registry }
  }
  private async address(scope: StudioPythonSdkScope) {
    const id = await studioPythonSdkJobId(scope)
    if (
      !this.env.PythonSdkCurationJobs ||
      this.env.PythonSdkCurationJobs.idFromName(id).toString() !== this.ctx.id.toString()
    )
      throw new PythonInputError(409, 'Coordenador SDK incorreto.')
    return id
  }
  private sameScope(scope: StudioPythonSdkScope) {
    const current = this.sdkStore.read()
    if (current && canonicalJson(current.reference.scope) !== canonicalJson(scope))
      throw new PythonInputError(409, 'Nonce SDK de outro contexto.')
    return current
  }
  private fence(configuration: string) {
    const token = this.env.INTERNAL_TOKEN,
      bucket = this.env.PRO_ARTIFACTS,
      jobs = this.env.PythonSdkCurationJobs,
      sdk = this.env.ProBuildSandbox
    return () => {
      if (
        this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration ||
        this.env.INTERNAL_TOKEN !== token ||
        this.env.PRO_ARTIFACTS !== bucket ||
        this.env.PythonSdkCurationJobs !== jobs ||
        this.env.ProBuildSandbox !== sdk
      )
        throw new Error('Configuração da curadoria alterada.')
    }
  }
  private async schedule() {
    // A competing transition may change the only alarm while setAlarm awaits.
    // Reconcile with the latest persisted version, rather than restoring stale deadlines.
    for (;;) {
      const state = this.sdkStore.read()
      if (!state) return
      const when =
        !state.cleanupConfirmed &&
        (state.retired || !['prepared', 'running'].includes(state.status))
          ? Date.now() + 30_000
          : state.status === 'running' && !state.retired
            ? (state.deadline ?? state.reference.scope.expiresAt)
            : state.reference.scope.expiresAt +
              (state.status === 'prepared' && !state.retired ? 0 : limits.retentionMs)
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 1, when))
      const latest = this.sdkStore.read()
      if (!latest || latest.stateVersion === state.stateVersion) return
    }
  }
  private async destroyOwned() {
    const state = this.sdkStore.read()
    if (!state || state.cleanupConfirmed) return
    if (!this.destruction) {
      const pending = (async () => {
        await verifyStudioPythonSdkReference(state.reference)
        await this.address(state.reference.scope)
        if (state.sandboxCreated)
          await (this.sdk ?? this.createOwnedSandbox(state.reference.jobId)).destroy()
        const latest = this.sdkStore.read()
        if (
          !latest ||
          canonicalJson(latest.reference) !== canonicalJson(state.reference) ||
          !this.sdkStore.update(latest, { cleanupConfirmed: true })
        )
          throw new Error('A limpeza SDK perdeu sua geração.')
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
      if (this.destruction === attempt) this.destruction = undefined
      throw error
    }
  }
  async open(raw: unknown): Promise<PythonSdkJobResponse> {
    try {
      const open = await verifyStudioPythonSdkOpen(raw),
        scope = open.scope
      const jobId = await this.address(scope)
      const existing = this.sameScope(scope)
      if (existing) {
        this.sdkStore.requireState(existing.reference, ['prepared'])
        if (existing.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256)
          throw new Error('O catálogo SDK mudou.')
        await this.schedule()
        this.sdkStore.requireState(existing.reference, ['prepared'])
        return reply(200, { ok: true, input: existing.reference })
      }
      const configuration = this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      if (!configuration) throw new Error('SDK não configurado.')
      const check = this.fence(configuration)
      await this.approveRuntime(open.request, AbortSignal.timeout(30_000), check)
      check()
      assertStudioPythonSdkLifetime(scope)
      await this.ctx.storage.setAlarm(scope.expiresAt)
      check()
      assertStudioPythonSdkLifetime(scope)
      const latest = this.sameScope(scope)
      if (latest) {
        this.sdkStore.requireState(latest.reference, ['prepared'])
        return reply(200, { ok: true, input: latest.reference })
      }
      const reference = StudioPythonSdkReferenceSchema.parse({
        version: 1,
        kind: 'python-sdk-curation',
        jobId,
        generation: crypto.randomUUID(),
        scope,
      })
      if (
        !this.sdkStore.claim(
          {
            version: 1,
            stateVersion: 1,
            reference,
            configuration,
            status: 'prepared',
            retired: false,
            sandboxCreated: false,
            cleanupConfirmed: false,
          },
          open.request,
        )
      )
        throw new Error('A curadoria já foi admitida.')
      return reply(200, { ok: true, input: reference })
    } catch (error) {
      return failure(error)
    } finally {
      await this.schedule()
    }
  }
  async curate(raw: unknown): Promise<PythonSdkJobResponse> {
    try {
      const reference = await verifyStudioPythonSdkReference(raw)
      await this.address(reference.scope)
      const request = await verifyStudioPythonSdkRequest(this.sdkStore.request(reference))
      const state = this.sdkStore.requireState(reference, ['prepared'])
      const configuration = this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      if (
        !configuration ||
        configuration !== state.configuration ||
        request.requestSha256 !== reference.scope.requestSha256
      )
        throw new Error('O pedido/catálogo SDK mudou.')
      const fence = this.fence(configuration)
      const uploading = () => {
        fence()
        this.sdkStore.requireState(reference, ['prepared'])
      }
      await this.approveRuntime(request, AbortSignal.timeout(30_000), uploading)
      uploading()
      const deadline = Math.min(Date.now() + limits.jobMs, reference.scope.expiresAt)
      await this.ctx.storage.setAlarm(deadline)
      const current = this.sdkStore.requireState(reference, ['prepared'])
      if (!this.sdkStore.update(current, { status: 'running', deadline }))
        throw new Error('A curadoria já começou.')
      const controller = new AbortController()
      this.controller = controller
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(Math.max(1, deadline - Date.now())),
      ])
      const work = this.perform(reference, request, configuration, signal, fence).finally(() => {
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
    } finally {
      await this.schedule()
    }
  }
  private async perform(
    reference: StudioPythonSdkReference,
    request: StudioPythonSdkRequest,
    configuration: string,
    signal: AbortSignal,
    fence: () => void,
  ): Promise<PythonSdkJobResponse> {
    let result = failure(undefined)
    const check = () => {
      signal.throwIfAborted()
      fence()
      this.sdkStore.requireState(reference, ['running'])
    }
    try {
      const approved = await this.approveRuntime(request, signal, check)
      const sdk = await runIsolatedPythonSdkCuration({
        request,
        approvedDeployment: {
          release: approved.deployment.release,
          distribution: approved.deployment.distribution,
        },
        bootstrapProjectId: `sdk_${reference.generation.replaceAll('-', '')}`,
        signal,
        assertCurrent: check,
        createSandbox: () => {
          check()
          const current = this.sdkStore.requireState(reference, ['running'])
          if (!this.sdkStore.update(current, { sandboxCreated: true }))
            throw new Error('O sandbox SDK perdeu a admissão.')
          const sandbox = this.createOwnedSandbox(reference.jobId)
          this.sdk = sandbox
          return {
            mkdir: (...args) => sandbox.mkdir(...args),
            writeFile: (...args) => sandbox.writeFile(...args),
            readFile: (...args) => sandbox.readFile(...args),
            exec: (...args) => sandbox.exec(...args),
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
            if (!response.ok || !response.body) throw new Error('Artefato SDK indisponível.')
            return response.body
          } catch (error) {
            void response.body?.cancel(error).catch(() => {})
            throw error
          }
        },
      })
      check()
      const receipt = await createStudioPythonSdkReceipt({
        version: 1,
        kind: 'python-sdk-namespace',
        reference,
        configuration,
        contextSha256: request.contextSha256,
        curatorSha256: request.curatorSha256,
        target: {
          projectId: request.target.projectId,
          revision: request.target.revision,
          runtimeManifestSha256: request.target.configuration.runtime.manifestSha256,
        },
        sdkSha256: await sha256Hex(canonicalJson(sdk)),
      })
      check()
      const current = this.sdkStore.requireState(reference, ['running'])
      if (
        !current.cleanupConfirmed ||
        !this.sdkStore.finish(current, { status: 'succeeded', receipt })
      )
        throw new Error('Curadoria sem limpeza confirmada.')
      result = reply(200, { ok: true, sdk, receipt })
      if (new TextEncoder().encode(result.bodyJson).byteLength > limits.responseBytes)
        throw new Error('Resposta SDK excessiva.')
    } catch (error) {
      const current = this.sdkStore.read()
      if (current?.status === 'running')
        this.sdkStore.finish(current, {
          status: current.retired || signal.aborted ? 'cancelled' : 'failed',
        })
      result = failure(error)
    } finally {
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
    const latest = this.sdkStore.read()
    return signal.aborted ||
      latest?.retired ||
      this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration
      ? reply(408, { ok: false, code: 'REQUEST_RETIRED' })
      : result
  }
  async cancel(raw: unknown): Promise<PythonSdkJobResponse> {
    try {
      const scope = StudioPythonSdkScopeSchema.parse(raw)
      if (scope.issuedAt > Date.now() + 5000)
        throw new PythonInputError(400, 'Horário SDK inválido.')
      const jobId = await this.address(scope)
      let state = this.sameScope(scope)
      if (!state) {
        if (scope.expiresAt <= Date.now())
          return reply(200, { ok: true, retired: true, cleanupConfirmed: true })
        await this.ctx.storage.setAlarm(scope.expiresAt + limits.retentionMs)
        this.sdkStore.claim({
          version: 1,
          stateVersion: 1,
          reference: {
            version: 1,
            kind: 'python-sdk-curation',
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
      if (!state) throw new Error('Cancelamento SDK indisponível.')
      if (!state.retired) this.sdkStore.retire(state)
      this.controller?.abort(new Error('Curadoria privada encerrada.'))
      await this.destroyOwned()
      await this.schedule()
      const latest = this.sdkStore.read()
      return reply(latest?.cleanupConfirmed ? 200 : 503, {
        ok: latest?.cleanupConfirmed === true,
        retired: true,
        cleanupConfirmed: latest?.cleanupConfirmed === true,
      })
    } catch (error) {
      await this.schedule().catch(() => {})
      return failure(error)
    }
  }
  async receipt(raw: unknown, digest: string): Promise<PythonSdkJobResponse> {
    try {
      const reference = await verifyStudioPythonSdkReference(raw)
      await this.address(reference.scope)
      const state = this.sdkStore.requireState(reference, ['succeeded'])
      if (
        !state.cleanupConfirmed ||
        !state.receipt ||
        state.receipt.receiptSha256 !== digest ||
        state.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      )
        throw new Error('Comprovante SDK indisponível.')
      const receipt = await verifyStudioPythonSdkReceipt(state.receipt)
      const current = this.sdkStore.requireState(reference, ['succeeded'])
      if (
        current.stateVersion !== state.stateVersion ||
        current.configuration !== this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
      )
        throw new Error('Comprovante SDK retirado durante a consulta.')
      return reply(200, { ok: true, receipt })
    } catch (error) {
      return failure(error)
    }
  }
  async alarm() {
    const state = this.sdkStore.read()
    if (!state) return
    const now = Date.now()
    if (
      !state.retired &&
      (now >= state.reference.scope.expiresAt ||
        (state.status === 'running' && now >= (state.deadline ?? 0)))
    ) {
      this.sdkStore.retire(state)
      this.controller?.abort(new Error('Prazo de curadoria encerrado.'))
    }
    try {
      const current = this.sdkStore.read()
      if (
        current &&
        !current.cleanupConfirmed &&
        (current.retired || !['prepared', 'running'].includes(current.status))
      )
        await this.destroyOwned()
      const latest = this.sdkStore.read()
      if (latest && this.sdkStore.purge(latest, now)) return
    } finally {
      await this.schedule()
    }
  }
}
