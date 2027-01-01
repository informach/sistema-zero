import { getSandbox, Sandbox } from '@cloudflare/sandbox'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import {
  executionNeeds3dNavigation,
  executionObservationUnavailableReason,
  type ProjectCheckResponse,
} from '@sistemazero/core/learning'
import {
  buildProRuntimeBridgeScript,
  isStudioProBuilderEvidence,
  isStudioProValidationIdentity,
  isStudioPublicationHash,
  isStudioPublicationId,
  STUDIO_PRO_ARTIFACT_LIMITS,
  STUDIO_PRO_PUBLICATION_LIMITS,
  STUDIO_PRO_REMOTE_CAPABILITIES,
  type StudioProBuilderEvidence,
} from '@sistemazero/core/studio'
import {
  STUDIO_ROOM_LEASE_PATH,
  STUDIO_ROOM_SOURCE_PATH,
  type StudioArtifactContext,
  type StudioArtifactDecision,
} from '@sistemazero/core/studio/artifact-authorization'
import { studioPythonInspectionJobId } from '@sistemazero/core/studio/python-inspection-job'
import { PYTHON_MISSION_LIMITS } from '@sistemazero/core/studio/python-mission-execution'
import { STUDIO_PYTHON_VALIDATION_LIMITS } from '@sistemazero/core/studio/python-validation'
import {
  StudioPythonInspectionRequestSchema,
  StudioPythonMissionRequestSchema,
  StudioPythonValidationRequestSchema,
} from '@sistemazero/core/studio/python-validation-input'
import validationProfile from '../runtime/validation-profile.json' with { type: 'json' }
import { serveArtifact, storeArtifact, unavailableArtifact } from './artifacts'
import {
  CHECK_ENTRY_PATH,
  CHECK_LIMITS,
  isCheckExecutionId,
  isKitTemplate,
  judgeCheck,
  proCheckEntry,
  proCheckModules,
  readCheckRequest,
  withCheckEntry,
} from './check'
import {
  CHECK_SANDBOX_OPTIONS,
  CHECK_WARM_COMMAND,
  CHECK_WARM_TIMEOUT_MS,
  finishCheckSandbox,
  readCheckWarmRequest,
  reserveCheckSandbox,
} from './check-container'
import { type CheckSandboxPools, freshCheckSandboxLease } from './check-sandbox-pool-store'
import { serveClassicShell } from './classic-shell'
import {
  hasStudioProScene3DFiles,
  InvalidBuildRequestError,
  PRO_BUILD_LIMITS,
  type ProBuildFailure,
  type ProBuildResponse,
  readBuildRequest,
  SCENE3D_CANONICAL_COMMAND,
  trustedPackageJson,
  trustedViteConfig,
  undeclaredDependencyMessage,
  verifiedValidationPlatformFiles,
  verifyBuildBinaries,
} from './contracts'
import { prepareRuntimeDependencyLock } from './dependency-lock'
import {
  collectPublicationGarbage,
  createPublicationAuthorizer,
  currentPublishedPublication,
  currentPublishedSource,
  type PublicationBucket,
  PublicationError,
  publicationCommand,
  publishedStatus,
  purgePublication,
  retirePublicationReservation,
  servePublishedArtifact,
} from './publications'
import { createPythonRuntimeConfigurationLoader } from './python-configuration-storage'
import { type PythonDistributionServer, unavailablePythonRuntime } from './python-distributions'
import type { PythonInputGcBucket } from './python-input-gc'
import { collectStoredPythonInputGarbage } from './python-input-maintenance'
import { type PythonInputBucket, PythonInputError } from './python-inputs'
import type { PythonInspectionJobResponse } from './python-inspection-job'
import { collectStoredPythonPreviewGarbage } from './python-preview-maintenance'
import { servePythonPreview } from './python-previews'
import { createPythonR2InputStorage } from './python-r2-inputs'
import {
  handlePythonInputRemoval,
  handlePythonRequest,
  isPythonInternalPath,
} from './python-requests'
import {
  handlePythonSdkRequest,
  isPythonSdkPath,
  type PythonSdkJobNamespace,
} from './python-sdk-requests'
import {
  handlePythonSourceRequest,
  isPythonSourcePath,
  type PythonSourceJobNamespace,
} from './python-source-requests'
import { authorizeArtifact, pinRoomRevision, serveRoomLease, serveRoomSource } from './room-pins'
import { fetchWithRuntimeTokens, isRuntimeAuthorized, runtimeTokens } from './runtime-auth'
import {
  readWorld3dMapReport,
  readWorld3dMapRequest,
  sha256Hex,
  signWorld3dMap,
  WORLD3D_MAP_COMMAND,
  WORLD3D_MAP_LIMITS,
  WORLD3D_MAP_ROUTE,
  World3dMapRequestError,
  world3dMapFailed,
  world3dMapJson,
  world3dMapRefused,
  world3dMapRequestToken,
} from './world3d-map'

export class ProBuildSandbox extends Sandbox {
  enableInternet = false
}

/** Capacity reserved for real-time 3D navigation checks. */
export class ThreeDCheckSandbox extends Sandbox {
  enableInternet = false
}

interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>
}

/** Only authenticated admission/retirement operations are available to ingress. */
export interface PythonInspectionJobNamespace {
  getByName(name: string): {
    inspect(raw: unknown): Promise<PythonInspectionJobResponse>
    validate(raw: unknown): Promise<PythonInspectionJobResponse>
    check(raw: unknown): Promise<PythonInspectionJobResponse>
    previewAvailable(raw: unknown): Promise<boolean>
    discardPreview(raw: unknown): Promise<{ retired: boolean; cleanupConfirmed: boolean }>
    cancel(raw: unknown): Promise<{ retired: boolean; cleanupConfirmed: boolean }>
  }
}

export interface Env {
  CheckSandboxPools?: CheckSandboxPools
  /** Turning this off restores exclusive per-request execution without reverting a DO migration. */
  STUDIO_CHECK_WARMING_ENABLED?: string
  ProBuildSandbox: DurableObjectNamespace<ProBuildSandbox>
  ThreeDCheckSandbox?: DurableObjectNamespace<ThreeDCheckSandbox>
  BUILD_RATE_LIMITER: RateLimitBinding
  INTERNAL_TOKEN: string
  /** Temporary second key; remove after all callers retire their previous deployment. */
  INTERNAL_TOKEN_NEXT?: string
  PRO_ARTIFACTS: PublicationBucket
  PUBLICATION_AUTHORIZATION_URL?: string
  PUBLICATION_AUTHORIZATION_ADULT_URL?: string
  PUBLICATION_CLEANUP_URL?: string
  PUBLICATION_CLEANUP_ADULT_URL?: string
  /** Pinned immutable R2 catalog. Missing leaves Python unavailable and preserves JavaScript. */
  STUDIO_PYTHON_DISTRIBUTIONS_SHA256?: string
  /** Private temporary input bucket; absence keeps new S2S Python operations unavailable. */
  PYTHON_INPUTS?: PythonInputBucket & Pick<PythonInputGcBucket, 'list'>
  PYTHON_UPLOAD_RATE_LIMITER?: RateLimitBinding
  /** Separate coordinator; its persistent cancellation/alarm never overrides Sandbox lifecycle. */
  PythonInspectionJobs?: PythonInspectionJobNamespace
  PythonSourceAnalysisJobs?: PythonSourceJobNamespace
  PythonSdkCurationJobs?: PythonSdkJobNamespace
  /** Trusted fixed launcher is served from an origin distinct from every embedding application. */
  STUDIO_PYTHON_PREVIEW_ORIGIN?: string
  /** Origens do editor que podem embutir a casca da prévia do Clássico; vazio = rota desligada. */
  STUDIO_CLASSIC_SHELL_PARENT_ORIGINS?: string
  PYTHON_PREVIEWS?: PythonInputBucket & Pick<PythonInputGcBucket, 'list'>
  /**
   * Segredo PRÓPRIO da foto do Mundo 3D para a sala online (`MP_WORLD_MAP_SECRET` do serviço de
   * salas). Sem ele, `/v1/multiplayer/world-3d-map` responde 503 e nada roda.
   */
  MULTIPLAYER_WORLD_MAP_SECRET?: string
}

const BUILD_ROOT = '/workspace/builds'
const BUILD_TIMEOUT_MS = 45_000

export function createStudioRuntimeHandler(
  sandboxFactory: typeof getSandbox = getSandbox,
  pythonDistributions?: PythonDistributionServer,
): ExportedHandler<Env> {
  const pythonRegistry = createPythonRuntimeConfigurationLoader()
  let authorization:
    | {
        endpointsKey: string
        token: string
        nextToken?: string
        check: (
          context: StudioArtifactContext,
          signal?: AbortSignal,
        ) => Promise<StudioArtifactDecision>
      }
    | undefined
  return {
    async scheduled(_event, env, ctx) {
      if (env.PYTHON_PREVIEWS)
        ctx.waitUntil(
          collectStoredPythonPreviewGarbage(env.PYTHON_PREVIEWS).then((result) => {
            console.info('[studio-python] preview collection', result)
          }),
        )
      if (env.PYTHON_INPUTS)
        ctx.waitUntil(
          collectStoredPythonInputGarbage(env.PYTHON_INPUTS).then((result) => {
            console.info('[studio-python] input collection', result)
          }),
        )
      for (const cleanupURL of [env.PUBLICATION_CLEANUP_URL, env.PUBLICATION_CLEANUP_ADULT_URL]) {
        if (!cleanupURL || !env.INTERNAL_TOKEN) continue
        ctx.waitUntil(
          fetchWithRuntimeTokens(
            cleanupURL,
            {
              method: 'POST',
              // Never follow a redirect carrying the service credential; Workers supports manual.
              redirect: 'manual',
              headers: { Authorization: `Bearer ${env.INTERNAL_TOKEN}` },
              signal: AbortSignal.timeout(60_000),
            },
            runtimeTokens(env.INTERNAL_TOKEN, env.INTERNAL_TOKEN_NEXT),
          ).then(async (response) => {
            await response.body?.cancel()
            if (!response.ok)
              throw new Error(`Publication cleanup pending (${response.status}): ${cleanupURL}`)
          }),
        )
      }
      ctx.waitUntil(
        collectPublicationGarbage(env.PRO_ARTIFACTS).then((result) => {
          console.info('[studio-publication] collection', result)
        }),
      )
    },
    async fetch(request: Request, env: Env, context?: ExecutionContext): Promise<Response> {
      const url = new URL(request.url)
      const classicShell = serveClassicShell(request, env.STUDIO_CLASSIC_SHELL_PARENT_ORIGINS)
      if (classicShell) return classicShell
      if (url.pathname.startsWith('/v1/python-previews/')) {
        const configuration = env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
        const bucket = env.PYTHON_PREVIEWS
        const origin = env.STUDIO_PYTHON_PREVIEW_ORIGIN
        const runtimeBucket = env.PRO_ARTIFACTS
        const jobs = env.PythonInspectionJobs
        if (!configuration || !bucket || !origin || !jobs || url.origin !== origin)
          return unavailableArtifact()
        const assertCurrent = () => {
          request.signal.throwIfAborted()
          if (
            env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration ||
            env.PYTHON_PREVIEWS !== bucket ||
            env.STUDIO_PYTHON_PREVIEW_ORIGIN !== origin ||
            env.PRO_ARTIFACTS !== runtimeBucket ||
            env.PythonInspectionJobs !== jobs
          )
            throw new Error('A configuração do preview Python mudou.')
        }
        try {
          const registry = await pythonRegistry(runtimeBucket, configuration, {
            signal: request.signal,
            assertCurrent,
          })
          assertCurrent()
          return await servePythonPreview(request, {
            bucket,
            runtimeBucket,
            registry,
            serviceOrigin: origin,
            assertCurrent,
            async authorize(manifest) {
              assertCurrent()
              const stub = jobs.getByName(manifest.jobId)
              const allowed = await stub.previewAvailable({
                jobId: manifest.jobId,
                projectId: manifest.projectId,
                revision: manifest.revision,
                parentOrigin: manifest.parentOrigin,
                expiresAt: manifest.expiresAt,
              })
              assertCurrent()
              return allowed
            },
          })
        } catch {
          return unavailableArtifact()
        }
      }
      if (
        url.pathname.startsWith('/v1/runtimes/') ||
        url.pathname.startsWith('/v1/runtime-deployments/')
      ) {
        if (pythonDistributions) return pythonDistributions(request, env.PRO_ARTIFACTS)
        const configuration = env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
        const runtimeBucket = env.PRO_ARTIFACTS
        if (!configuration) return unavailablePythonRuntime()
        const assertCurrent = () => {
          request.signal.throwIfAborted()
          if (
            env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration ||
            env.PRO_ARTIFACTS !== runtimeBucket
          )
            throw new Error('A configuração da distribuição Python mudou.')
        }
        try {
          const { serve: server } = await pythonRegistry(runtimeBucket, configuration, {
            signal: request.signal,
            assertCurrent,
          })
          assertCurrent()
          const response = await server(request, runtimeBucket)
          try {
            assertCurrent()
          } catch {
            await response.body?.cancel()
            return unavailablePythonRuntime()
          }
          return response
        } catch {
          return unavailablePythonRuntime()
        }
      }
      if (isPythonInternalPath(url.pathname)) {
        // Authentication precedes reading either JSON metadata or learner binary streams.
        if (!isRuntimeAuthorized(request, env.INTERNAL_TOKEN, env.INTERNAL_TOKEN_NEXT))
          return json({ ok: false, code: 'INVALID_REQUEST', message: 'Não autorizado.' }, 401)
        if (isPythonSdkPath(url.pathname)) {
          const jobs = env.PythonSdkCurationJobs,
            upload = env.PYTHON_UPLOAD_RATE_LIMITER,
            limit = env.BUILD_RATE_LIMITER,
            token = env.INTERNAL_TOKEN,
            configuration = env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256,
            bucket = env.PRO_ARTIFACTS
          if (!jobs || !upload || !context)
            return Response.json(
              { ok: false, code: 'PYTHON_SDK_CURATION_UNAVAILABLE' },
              {
                status: 503,
                headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
              },
            )
          return handlePythonSdkRequest(request, {
            jobs,
            assertCurrent() {
              if (
                env.PythonSdkCurationJobs !== jobs ||
                env.PYTHON_UPLOAD_RATE_LIMITER !== upload ||
                env.BUILD_RATE_LIMITER !== limit ||
                env.INTERNAL_TOKEN !== token ||
                env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration ||
                env.PRO_ARTIFACTS !== bucket
              )
                throw new Error('Configuração da curadoria mudou.')
            },
            async limit(owner, kind) {
              return (
                await (kind === 'job' ? limit : upload).limit({
                  key: `python-sdk-${kind}-${owner}`,
                })
              ).success
            },
            waitUntil: (work) => context.waitUntil(work),
          })
        }
        if (isPythonSourcePath(url.pathname)) {
          const sourceJobs = env.PythonSourceAnalysisJobs,
            uploadLimiter = env.PYTHON_UPLOAD_RATE_LIMITER,
            jobLimiter = env.BUILD_RATE_LIMITER,
            token = env.INTERNAL_TOKEN
          if (!sourceJobs || !uploadLimiter || !context)
            return Response.json(
              { ok: false, code: 'PYTHON_SOURCE_ANALYSIS_UNAVAILABLE' },
              {
                status: 503,
                headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
              },
            )
          return handlePythonSourceRequest(request, {
            jobs: sourceJobs,
            assertCurrent() {
              if (
                env.INTERNAL_TOKEN !== token ||
                env.PythonSourceAnalysisJobs !== sourceJobs ||
                env.PYTHON_UPLOAD_RATE_LIMITER !== uploadLimiter ||
                env.BUILD_RATE_LIMITER !== jobLimiter
              )
                throw new Error('O proprietário da análise mudou.')
            },
            async limit(owner, kind) {
              return (
                await (kind === 'job' ? jobLimiter : uploadLimiter).limit({
                  key: `python-source-${kind}-${owner}`,
                })
              ).success
            },
            waitUntil: (pending) => context.waitUntil(pending),
          })
        }
        const configuration = env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256
        const bucket = env.PYTHON_INPUTS
        const uploadLimiter = env.PYTHON_UPLOAD_RATE_LIMITER
        const jobs = env.PythonInspectionJobs
        if (
          ['/v1/python/inputs/remove', '/v1/python/previews/remove'].includes(url.pathname) &&
          uploadLimiter &&
          jobs
        ) {
          const previewOnly = url.pathname === '/v1/python/previews/remove'
          const token = env.INTERNAL_TOKEN
          const assertCurrent = () => {
            if (
              env.INTERNAL_TOKEN !== token ||
              env.PYTHON_INPUTS !== bucket ||
              env.PYTHON_UPLOAD_RATE_LIMITER !== uploadLimiter ||
              env.PythonInspectionJobs !== jobs
            )
              throw new PythonInputError(409, 'O proprietário da limpeza Python mudou.')
          }
          return handlePythonInputRemoval(request, {
            ...(previewOnly ? { kind: 'preview' as const } : {}),
            bucket: bucket ? createPythonR2InputStorage(bucket) : undefined,
            assertCurrent,
            async limit(owner) {
              return (await uploadLimiter.limit({ key: `python-transfer-${owner}` })).success
            },
            async cancel(reference) {
              const jobId = await studioPythonInspectionJobId(reference)
              assertCurrent()
              const stub = jobs.getByName(jobId)
              if (!previewOnly) return stub.cancel(reference)
              return stub.discardPreview(reference)
            },
          })
        }
        if (!configuration || !bucket || !uploadLimiter || !jobs)
          return Response.json(
            { ok: false, code: 'PYTHON_UNAVAILABLE' },
            { status: 503, headers: { 'Cache-Control': 'no-store' } },
          )
        const token = env.INTERNAL_TOKEN
        const runtimeBucket = env.PRO_ARTIFACTS
        const jobLimiter = env.BUILD_RATE_LIMITER
        const namespace = env.ProBuildSandbox
        const previewBucket = env.PYTHON_PREVIEWS
        const previewOrigin = env.STUDIO_PYTHON_PREVIEW_ORIGIN
        const assertCurrent = () => {
          request.signal.throwIfAborted()
          if (
            env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 !== configuration ||
            env.INTERNAL_TOKEN !== token ||
            env.PYTHON_INPUTS !== bucket ||
            env.PRO_ARTIFACTS !== runtimeBucket ||
            env.PYTHON_UPLOAD_RATE_LIMITER !== uploadLimiter ||
            env.BUILD_RATE_LIMITER !== jobLimiter ||
            env.ProBuildSandbox !== namespace ||
            env.PythonInspectionJobs !== jobs ||
            env.PYTHON_PREVIEWS !== previewBucket ||
            env.STUDIO_PYTHON_PREVIEW_ORIGIN !== previewOrigin
          )
            throw new PythonInputError(409, 'A configuração Python mudou. Tente novamente.')
        }
        try {
          const registry = await pythonRegistry(runtimeBucket, configuration, {
            signal: request.signal,
            assertCurrent,
          })
          assertCurrent()
          const invokeJob = async (raw: unknown, mode: 'inspect' | 'validate' | 'check') => {
            const input =
              mode === 'check'
                ? StudioPythonMissionRequestSchema.parse(raw).input
                : mode === 'validate'
                  ? StudioPythonValidationRequestSchema.parse(raw).input
                  : StudioPythonInspectionRequestSchema.parse(raw).input
            const jobId = await studioPythonInspectionJobId(input)
            assertCurrent()
            const stub = jobs.getByName(jobId)
            const result =
              mode === 'check'
                ? await stub.check(raw)
                : mode === 'validate'
                  ? await stub.validate(raw)
                  : await stub.inspect(raw)
            assertCurrent()
            const maximum =
              mode === 'check'
                ? PYTHON_MISSION_LIMITS.responseBytes
                : mode === 'validate'
                  ? STUDIO_PYTHON_VALIDATION_LIMITS.responseBytes
                  : 2 * 1024 * 1024
            if (new TextEncoder().encode(result.bodyJson).byteLength > maximum)
              throw new Error('O relatório do job Python excede o limite.')
            const body: unknown = JSON.parse(result.bodyJson)
            return { status: result.status, body }
          }
          return await handlePythonRequest(request, {
            bucket: createPythonR2InputStorage(bucket),
            runtimeBucket,
            registry,
            assertCurrent,
            ...(previewBucket && previewOrigin
              ? {
                  preview: {
                    bucket: createPythonR2InputStorage(previewBucket),
                    serviceOrigin: previewOrigin,
                    validation: {
                      profileVersion: 1 as const,
                      runtimeFingerprint: validationProfile.runtimeFingerprint,
                    },
                  },
                }
              : {}),
            async limit(owner, operation) {
              const binding = operation === 'job' ? jobLimiter : uploadLimiter
              return (await binding.limit({ key: `python-${operation}-${owner}` })).success
            },
            jobs: {
              async check(raw) {
                return invokeJob(raw, 'check')
              },
              async inspect(raw) {
                return invokeJob(raw, 'inspect')
              },
              async validate(raw) {
                return invokeJob(raw, 'validate')
              },
              async discardPreview(input) {
                const jobId = await studioPythonInspectionJobId(input)
                if (env.INTERNAL_TOKEN !== token || env.PythonInspectionJobs !== jobs)
                  throw new Error('O proprietário do descarte Python mudou.')
                const stub = jobs.getByName(jobId)
                return stub.discardPreview(input)
              },
              async cancel(input) {
                const jobId = await studioPythonInspectionJobId(input)
                assertCurrent()
                return jobs.getByName(jobId).cancel(input)
              },
            },
            createSandbox: () =>
              sandboxFactory(
                namespace,
                `python-inspect-${crypto.randomUUID().replaceAll('-', '')}`,
                {
                  enableDefaultSession: false,
                  transport: 'rpc',
                },
              ),
          })
        } catch {
          if (request.body && !request.bodyUsed) void request.body.cancel().catch(() => {})
          return Response.json(
            { ok: false, code: 'PYTHON_UNAVAILABLE' },
            { status: 503, headers: { 'Cache-Control': 'no-store' } },
          )
        }
      }
      // MP-27: as capacidades da sala (assinadas por este Worker; sem token de quem chama).
      if (
        url.pathname.startsWith(STUDIO_ROOM_SOURCE_PATH) ||
        url.pathname.startsWith(STUDIO_ROOM_LEASE_PATH)
      ) {
        const secrets = runtimeTokens(env.INTERNAL_TOKEN, env.INTERNAL_TOKEN_NEXT)
        try {
          return url.pathname.startsWith(STUDIO_ROOM_SOURCE_PATH)
            ? await serveRoomSource(request, env.PRO_ARTIFACTS, { secrets, now: Date.now() })
            : await serveRoomLease(request, env.PRO_ARTIFACTS, { secrets, now: Date.now() })
        } catch {
          return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } })
        }
      }
      if (url.pathname.startsWith('/v1/published/')) {
        const authorizationEndpoints = [
          env.PUBLICATION_AUTHORIZATION_URL,
          env.PUBLICATION_AUTHORIZATION_ADULT_URL,
        ].filter((endpoint): endpoint is string => Boolean(endpoint))
        const endpointsKey = JSON.stringify(authorizationEndpoints)
        if (
          !authorization ||
          authorization.endpointsKey !== endpointsKey ||
          authorization.token !== env.INTERNAL_TOKEN ||
          authorization.nextToken !== env.INTERNAL_TOKEN_NEXT
        ) {
          authorization = {
            endpointsKey,
            token: env.INTERNAL_TOKEN,
            nextToken: env.INTERNAL_TOKEN_NEXT,
            check: createPublicationAuthorizer(
              authorizationEndpoints,
              env.INTERNAL_TOKEN,
              fetch,
              env.INTERNAL_TOKEN_NEXT,
            ),
          }
        }
        const check = authorization.check
        try {
          return await servePublishedArtifact(request, env.PRO_ARTIFACTS, (context, signal) =>
            authorizeArtifact(env.PRO_ARTIFACTS, context, {
              now: Date.now(),
              authorizePublic: (publicContext) => check(publicContext, signal),
            }),
          )
        } catch {
          return unavailableArtifact()
        }
      }
      if (url.pathname.startsWith('/v1/artifacts/'))
        return serveArtifact(request, env.PRO_ARTIFACTS)
      if (request.method === 'GET' && url.pathname === '/healthz') {
        return Response.json({ ok: true })
      }
      if (url.pathname === WORLD3D_MAP_ROUTE)
        return await runWorld3dMap(request, env, sandboxFactory)
      if (
        request.method !== 'POST' ||
        ![
          '/v1/build',
          '/v1/check',
          '/v1/check/warm',
          '/v1/dependencies',
          '/v1/preflight',
          '/v1/publications',
        ].includes(url.pathname)
      ) {
        return json({ ok: false, code: 'INVALID_REQUEST', message: 'Rota não encontrada.' }, 404)
      }
      if (!isRuntimeAuthorized(request, env.INTERNAL_TOKEN, env.INTERNAL_TOKEN_NEXT)) {
        return json({ ok: false, code: 'INVALID_REQUEST', message: 'Não autorizado.' }, 401)
      }

      try {
        if (url.pathname === '/v1/check') return await runProjectCheck(request, env, sandboxFactory)
        if (url.pathname === '/v1/check/warm')
          return await warmProjectCheck(request, env, sandboxFactory)
        if (url.pathname === '/v1/publications') {
          const body = await readJsonBodyWithLimit(
            request,
            STUDIO_PRO_PUBLICATION_LIMITS.maxRequestBytes,
          )
          if (
            body &&
            typeof body === 'object' &&
            'operation' in body &&
            body.operation === 'retire-reservation'
          ) {
            if (
              !('playId' in body) ||
              !isStudioPublicationId(body.playId) ||
              !('owner' in body) ||
              !isStudioPublicationHash(body.owner) ||
              !('snapshotHash' in body) ||
              !isStudioPublicationHash(body.snapshotHash) ||
              !('retirementHash' in body) ||
              !isStudioPublicationHash(body.retirementHash)
            )
              throw new PublicationError(400, 'Reserva inválida.')
            return Response.json(
              await retirePublicationReservation(env.PRO_ARTIFACTS, {
                playId: body.playId,
                owner: body.owner,
                snapshotHash: body.snapshotHash,
                retirementHash: body.retirementHash,
              }),
            )
          }
          // MP-27: prender a revisão ativa a uma sala nova (o BFF, depois de conferir o autor).
          if (
            body &&
            typeof body === 'object' &&
            'operation' in body &&
            body.operation === 'room-pin'
          )
            return Response.json(
              await pinRoomRevision(env.PRO_ARTIFACTS, body, {
                secret: env.INTERNAL_TOKEN,
                origin: url.origin,
                now: Date.now(),
              }),
              { headers: { 'Cache-Control': 'no-store' } },
            )
          if (
            body &&
            typeof body === 'object' &&
            'operation' in body &&
            body.operation === 'purge' &&
            'playId' in body &&
            isStudioPublicationId(body.playId)
          )
            return Response.json(await purgePublication(env.PRO_ARTIFACTS, body.playId))
          if (
            body &&
            typeof body === 'object' &&
            'operation' in body &&
            ['promote', 'promote-python', 'promote-classic', 'activate'].includes(
              String(body.operation),
            ) &&
            'owner' in body &&
            isStudioPublicationHash(body.owner)
          ) {
            if (!(await env.BUILD_RATE_LIMITER.limit({ key: `publication-${body.owner}` })).success)
              return json(
                {
                  ok: false,
                  code: 'RATE_LIMITED',
                  message: 'Aguarde antes de alterar outra publicação.',
                },
                429,
              )
          }
          if (
            body &&
            typeof body === 'object' &&
            'operation' in body &&
            body.operation === 'resolve-status' &&
            'playId' in body &&
            isStudioPublicationId(body.playId)
          )
            return Response.json(await publishedStatus(env.PRO_ARTIFACTS, body.playId), {
              headers: { 'Cache-Control': 'no-store' },
            })
          if (
            body &&
            typeof body === 'object' &&
            'operation' in body &&
            ['resolve', 'resolve-metadata'].includes(String(body.operation)) &&
            'playId' in body &&
            isStudioPublicationId(body.playId)
          ) {
            return Response.json(
              await (body.operation === 'resolve'
                ? currentPublishedSource(env.PRO_ARTIFACTS, body.playId)
                : currentPublishedPublication(env.PRO_ARTIFACTS, body.playId)),
              {
                headers: { 'Cache-Control': 'no-store' },
              },
            )
          }
          return Response.json(await publicationCommand(env.PRO_ARTIFACTS, body), {
            headers: { 'Cache-Control': 'no-store' },
          })
        }
        if (url.pathname === '/v1/dependencies') {
          const body = (await readJsonBodyWithLimit(request, 32_768)) as {
            executionId?: unknown
            packageJson?: unknown
          } | null
          if (
            !body ||
            typeof body.executionId !== 'string' ||
            !/^[a-z0-9][a-z0-9-]{15,95}$/.test(body.executionId) ||
            typeof body.packageJson !== 'string' ||
            body.packageJson.length > 16_000
          )
            throw new InvalidBuildRequestError('Solicitação de dependências inválida.')
          if (!(await env.BUILD_RATE_LIMITER.limit({ key: body.executionId })).success)
            return json(
              {
                ok: false,
                code: 'RATE_LIMITED',
                message: 'Aguarde antes de preparar outras dependências.',
              },
              429,
            )
          try {
            return Response.json(
              { packageLock: prepareRuntimeDependencyLock(body.packageJson) },
              { headers: { 'Cache-Control': 'no-store' } },
            )
          } catch (error) {
            throw new InvalidBuildRequestError(
              error instanceof Error ? error.message : 'Dependências inválidas.',
            )
          }
        }
        const raw = await readJsonBodyWithLimit(request, PRO_BUILD_LIMITS.maxRequestBytes)
        const input = await readBuildRequest(raw)
        const platformFiles = await verifiedValidationPlatformFiles(input)
        const rate = await env.BUILD_RATE_LIMITER.limit({ key: input.executionId })
        if (!rate.success) {
          return json(
            {
              ok: false,
              code: 'RATE_LIMITED',
              message: 'Muitas execuções em pouco tempo. Espere alguns segundos e tente novamente.',
            },
            429,
          )
        }

        if (url.pathname === '/v1/preflight')
          return json({ ok: true, capabilities: STUDIO_PRO_REMOTE_CAPABILITIES }, 200)

        const startedAt = Date.now()
        const buildId = crypto.randomUUID().replace(/-/g, '')
        // A browser validation owns its container; teardown cannot kill another project's build.
        const sandbox = sandboxFactory(
          env.ProBuildSandbox,
          input.validate ? `check-${buildId}` : input.executionId,
          {
            enableDefaultSession: false,
            transport: 'rpc',
          },
        )
        const cwd = `${BUILD_ROOT}/${buildId}`
        const evidence: StudioProBuilderEvidence[] = []
        let screenshot: Uint8Array<ArrayBuffer> | undefined

        try {
          await sandbox.mkdir(cwd, { recursive: true })
          await Promise.all(
            Object.entries(input.files).map(async ([path, content]) => {
              const slash = path.lastIndexOf('/')
              if (slash > 0)
                await sandbox.mkdir(`${cwd}/${path.slice(0, slash)}`, { recursive: true })
              await sandbox.writeFile(`${cwd}/${path}`, content)
            }),
          )
          await Promise.all([
            sandbox.writeFile(
              `${cwd}/package.json`,
              trustedPackageJson(input.templateId, input.dependencies),
            ),
            sandbox.writeFile(
              `${cwd}/vite.config.mjs`,
              trustedViteConfig(input.templateId, input.dependencies),
            ),
            sandbox.writeFile(
              `${cwd}/artifact-options.json`,
              JSON.stringify({ consoleBridge: buildProRuntimeBridgeScript(input.parentOrigin) }),
            ),
          ])
          for (const [path, entry] of Object.entries(input.binaries ?? {})) {
            await sandbox.mkdir(`${cwd}/${path.slice(0, path.lastIndexOf('/'))}`, {
              recursive: true,
            })
            await sandbox.writeFile(`${cwd}/${path}`, entry.base64, { encoding: 'base64' })
          }
          // R3: os arquivos derivados dos cenários saem da imagem, nunca do pedido.
          if (hasStudioProScene3DFiles(input.binaries)) {
            const canonical = await sandbox.exec(SCENE3D_CANONICAL_COMMAND, {
              cwd,
              timeout: 15_000,
            })
            if (!canonical.success)
              throw new InvalidBuildRequestError(
                'Os cenários do projeto não conferem com o Estúdio. Abra o projeto de novo e tente outra vez.',
              )
          }

          if (input.validate) {
            await sandbox.writeFile(
              `${cwd}/validation-options.json`,
              JSON.stringify({ templateId: input.templateId, platformFiles }),
            )
            const checked = await sandbox.exec(
              'ln -s /opt/sz-runtime/node_modules ./node_modules && node /opt/sz-runtime/check-project.mjs',
              { cwd, timeout: 30_000 },
            )
            if (!checked.success)
              return json(
                {
                  ok: false,
                  code: 'TYPECHECK_FAILED',
                  message: 'A revisão tem erros de tipos ou dependências.',
                  output: capOutput(`${checked.stdout}\n${checked.stderr}`),
                },
                422,
              )
            const typeReport = JSON.parse(
              (await sandbox.readFile(`${cwd}/typecheck-result.json`, { encoding: 'utf-8' }))
                .content,
            ) as {
              status?: unknown
              files?: unknown
              typescript?: unknown
              checkJs?: unknown
              validation?: unknown
            }
            if (
              typeReport.status !== 'passed' ||
              !Number.isInteger(typeReport.files) ||
              Number(typeReport.files) < 0 ||
              Number(typeReport.files) > 80 ||
              typeReport.typescript !== '5.9.3' ||
              typeof typeReport.checkJs !== 'boolean' ||
              !isStudioProValidationIdentity(typeReport.validation) ||
              typeReport.validation.runtimeFingerprint !== validationProfile.runtimeFingerprint
            )
              throw new Error('Relatório de tipos inválido.')
            evidence.push({
              kind: 'types',
              status: 'passed',
              detail:
                typeReport.files === 0
                  ? 'Esta revisão contém apenas HTML/CSS; não há arquivos TypeScript/JavaScript para verificar.'
                  : `TypeScript 5.9.3 verificou ${typeReport.files} arquivos de entrada com as declarações instaladas. Verificação semântica de JavaScript: ${typeReport.checkJs ? 'ativada' : 'desativada pela configuração do projeto'}.`,
            })
          }

          const build = await sandbox.exec(
            `${input.validate ? '' : 'ln -s /opt/sz-runtime/node_modules ./node_modules && '}node /opt/sz-runtime/node_modules/vite/bin/vite.js build --config ./vite.config.mjs --configLoader native && node /opt/sz-runtime/pack-artifact.mjs ${STUDIO_PRO_ARTIFACT_LIMITS.maxBytes} ${STUDIO_PRO_ARTIFACT_LIMITS.maxFiles}`,
            { cwd, timeout: BUILD_TIMEOUT_MS },
          )
          const output = capOutput(`${build.stdout}\n${build.stderr}`.trim())
          if (!build.success) {
            // O import de uma biblioteca que o projeto não declarou (o plugin do catálogo na
            // configuração confiável do Vite): o recado é o da criança, não o erro genérico.
            const undeclared = undeclaredDependencyMessage(output)
            return json(
              {
                ok: false,
                code: output.includes('STUDIO_OUTPUT_TOO_LARGE')
                  ? 'OUTPUT_TOO_LARGE'
                  : undeclared
                    ? 'DEPENDENCY_NOT_DECLARED'
                    : 'BUILD_FAILED',
                message: output.includes('STUDIO_OUTPUT_TOO_LARGE')
                  ? 'O resultado compilado ultrapassa o limite de tamanho.'
                  : (undeclared ?? 'O projeto tem um erro de compilação.'),
                output,
              },
              output.includes('STUDIO_OUTPUT_TOO_LARGE') ? 413 : 422,
            )
          }

          if (input.validate) {
            evidence.push({
              kind: 'build',
              status: 'passed',
              detail:
                'Vite compilou a revisão e o empacotador verificou caminhos, hashes e tamanho.',
            })
            const remaining = 140_000 - (Date.now() - startedAt)
            if (remaining < 10_000)
              throw new Error('O prazo da validação terminou antes do playtest.')
            const played = await sandbox.exec('node /opt/sz-runtime/playtest.mjs', {
              cwd,
              timeout: Math.min(120_000, remaining),
            })
            if (!played.success)
              return json(
                {
                  ok: false,
                  code: 'PLAYTEST_FAILED',
                  message: 'A revisão não passou pelo teste no navegador.',
                  output: capOutput(`${played.stdout}\n${played.stderr}`),
                },
                422,
              )
            const report = JSON.parse(
              (await sandbox.readFile(`${cwd}/playtest-result.json`, { encoding: 'utf-8' }))
                .content,
            ) as { evidence?: unknown; screenshot?: unknown }
            if (
              report.screenshot !== '__studio-proof.png' ||
              !Array.isArray(report.evidence) ||
              report.evidence.length !== 2 ||
              !report.evidence.every(isStudioProBuilderEvidence) ||
              report.evidence.some(
                (item) =>
                  !['playtest', 'capture'].includes(item.kind) ||
                  item.status !== 'passed' ||
                  item.artifactUrl !== undefined,
              ) ||
              new Set(report.evidence.map((item) => item.kind)).size !== 2
            )
              throw new Error('Relatório de validação inválido.')
            evidence.push(...report.evidence)
            const capture = await sandbox.readFile(`${cwd}/dist/__studio-proof.png`, {
              encoding: 'base64',
            })
            screenshot = Uint8Array.from(atob(capture.content), (character) =>
              character.charCodeAt(0),
            )
          }

          const packed = await sandbox.readFile(`${cwd}/artifact-manifest.json`, {
            encoding: 'utf-8',
          })
          if (packed.content.length > 100_000) throw new Error('Manifesto compilado grande demais.')
          const manifest = JSON.parse(packed.content)
          if (screenshot) {
            if (manifest.files.some((file: { path: string }) => file.path === '__studio-proof.png'))
              throw new Error('O projeto usa um caminho reservado à verificação.')
            const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(screenshot))
            manifest.files.push({
              path: '__studio-proof.png',
              bytes: screenshot.length,
              sha256: Array.from(new Uint8Array(hash), (byte) =>
                byte.toString(16).padStart(2, '0'),
              ).join(''),
              contentType: 'image/png',
            })
            if (
              manifest.files.length > STUDIO_PRO_ARTIFACT_LIMITS.maxFiles ||
              manifest.files.reduce((sum: number, file: { bytes: number }) => sum + file.bytes, 0) >
                STUDIO_PRO_ARTIFACT_LIMITS.maxBytes
            )
              return json(
                {
                  ok: false,
                  code: 'OUTPUT_TOO_LARGE',
                  message: 'O artefato com a captura ultrapassou o limite.',
                },
                413,
              )
          }
          const artifact = await storeArtifact({
            bucket: env.PRO_ARTIFACTS,
            origin: url.origin,
            parentOrigin: input.parentOrigin,
            ...(input.validate
              ? {
                  validation: {
                    profileVersion: 1 as const,
                    runtimeFingerprint: validationProfile.runtimeFingerprint,
                  },
                }
              : {}),
            manifest,
            async read(path) {
              if (path === '__studio-proof.png' && screenshot) return screenshot
              const file = await sandbox.readFile(`${cwd}/dist/${path}`, { encoding: 'base64' })
              return Uint8Array.from(atob(file.content), (character) => character.charCodeAt(0))
            },
          })
          return json({
            ok: true,
            artifact,
            output,
            durationMs: Date.now() - startedAt,
            ...(input.validate
              ? {
                  validation: {
                    profileVersion: 1,
                    runtimeFingerprint: validationProfile.runtimeFingerprint,
                  },
                  evidence: evidence.map((item) =>
                    item.kind === 'capture'
                      ? { ...item, artifactUrl: new URL('__studio-proof.png', artifact.url).href }
                      : item,
                  ),
                }
              : {}),
          })
        } finally {
          if (input.validate) await sandbox.destroy().catch(() => undefined)
          else await sandbox.exec(`rm -rf '${cwd}'`, { timeout: 5_000 }).catch(() => undefined)
        }
      } catch (error) {
        if (error instanceof PublicationError)
          return Response.json(
            { error: { message: error.message } },
            { status: error.status, headers: { 'Cache-Control': 'no-store' } },
          )
        if (error instanceof RequestBodyTooLargeError) {
          return json(
            {
              ok: false,
              code: 'INVALID_REQUEST',
              message: 'O projeto ultrapassou o tamanho permitido.',
            },
            413,
          )
        }
        if (error instanceof InvalidJsonBodyError) {
          return json(
            {
              ok: false,
              code: 'INVALID_REQUEST',
              message: 'O corpo da requisição precisa ser um JSON válido.',
            },
            400,
          )
        }
        if (error instanceof InvalidBuildRequestError) {
          return json({ ok: false, code: 'INVALID_REQUEST', message: error.message }, 400)
        }
        console.error('studio-runtime build failed', error)
        return json(
          {
            ok: false,
            code: 'BUILD_FAILED',
            message: 'Não foi possível compilar o projeto agora.',
          },
          500,
        )
      }
    },
  } satisfies ExportedHandler<Env>
}

export default createStudioRuntimeHandler()

/**
 * `POST /v1/check`: o contêiner de quem pediu (`check-container.ts`: reaproveitado, destruído só
 * quando algo falha), o jogo montado como no build, e o `check-objectives.mjs` da imagem abrindo
 * uma página nova por objetivo.
 */
async function runProjectCheck(
  request: Request,
  env: Env,
  sandboxFactory: typeof getSandbox,
): Promise<Response> {
  // O prazo é contado do começo do PEDIDO: quem chama (o Members) desiste em 150 s, e o tempo do
  // contêiner subir e do Vite compilar sai do mesmo orçamento (review da etapa 3).
  const started = Date.now()
  const input = await readCheckRequest(
    await readJsonBodyWithLimit(request, CHECK_LIMITS.maxRequestBytes),
  )
  if (input.mode === 'pro') await verifyBuildBinaries(input.build.binaries)
  if (!(await env.BUILD_RATE_LIMITER.limit({ key: `check-${input.executionId}` })).success)
    return checkJson(
      {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Muitos testes em pouco tempo. Espere alguns segundos e tente de novo.',
      },
      429,
    )
  const buildId = crypto.randomUUID().replace(/-/g, '')
  const threeD = executionNeeds3dNavigation(input.objectives)
  const namespace = threeD ? env.ThreeDCheckSandbox : env.ProBuildSandbox
  if (!namespace) return checkFailed()
  const reservation =
    env.STUDIO_CHECK_WARMING_ENABLED === '1'
      ? await reserveCheckSandbox(env.CheckSandboxPools, input.executionId, threeD, 'check')
      : { lease: freshCheckSandboxLease(false) }
  if (!reservation) return checkFailed()
  const sandbox = sandboxFactory(namespace, reservation.lease.sandboxId, CHECK_SANDBOX_OPTIONS)
  const cwd = `${BUILD_ROOT}/${buildId}`
  // Só o teste que terminou com resposta deixa o contêiner para o próximo.
  let reusable = false
  // Os tempos de cada fase vão ao log (`wrangler tail`), para medir a subida do contêiner.
  const timing = { mode: input.mode, threeD, readyMs: 0, buildMs: 0, runMs: 0 }
  const logTiming = () =>
    console.log('studio-runtime check timing', { ...timing, totalMs: Date.now() - started })
  try {
    const readyStarted = Date.now()
    await sandbox.mkdir(cwd, { recursive: true })
    timing.readyMs = Date.now() - readyStarted
    let kit = false
    if (input.mode === 'classic') {
      await sandbox.writeFile(`${cwd}/game.html`, input.document)
    } else {
      const build = input.build
      kit = isKitTemplate(build.templateId)
      const modules = proCheckModules(input.objectives)
      const files = modules.length
        ? {
            ...build.files,
            'index.html': withCheckEntry(build.files['index.html'] ?? ''),
            [CHECK_ENTRY_PATH]: proCheckEntry(input.scope, modules),
          }
        : build.files
      await Promise.all(
        Object.entries(files).map(async ([path, content]) => {
          const slash = path.lastIndexOf('/')
          if (slash > 0) await sandbox.mkdir(`${cwd}/${path.slice(0, slash)}`, { recursive: true })
          await sandbox.writeFile(`${cwd}/${path}`, content)
        }),
      )
      await Promise.all([
        sandbox.writeFile(
          `${cwd}/package.json`,
          trustedPackageJson(build.templateId, build.dependencies),
        ),
        sandbox.writeFile(
          `${cwd}/vite.config.mjs`,
          trustedViteConfig(build.templateId, build.dependencies),
        ),
      ])
      for (const [path, entry] of Object.entries(build.binaries ?? {})) {
        await sandbox.mkdir(`${cwd}/${path.slice(0, path.lastIndexOf('/'))}`, { recursive: true })
        await sandbox.writeFile(`${cwd}/${path}`, entry.base64, { encoding: 'base64' })
      }
      // R3: os arquivos derivados dos cenários saem da imagem, nunca do pedido.
      if (hasStudioProScene3DFiles(build.binaries)) {
        const canonical = await sandbox.exec(SCENE3D_CANONICAL_COMMAND, { cwd, timeout: 15_000 })
        if (!canonical.success) return checkFailed()
      }
      const buildStarted = Date.now()
      const compiled = await sandbox.exec(
        'ln -s /opt/sz-runtime/node_modules ./node_modules && node /opt/sz-runtime/node_modules/vite/bin/vite.js build --config ./vite.config.mjs --configLoader native',
        { cwd, timeout: BUILD_TIMEOUT_MS },
      )
      timing.buildMs = Date.now() - buildStarted
      // Jogo que não compila não cumpre nada: é resposta do teste, não falha do executor. Sem
      // mensagem de erro do Vite (tempo esgotado, contêiner caiu), é falha do executor: nunca
      // vira resposta guardada para a criança.
      const compileOutput = `${compiled.stdout}\n${compiled.stderr}`.trim()
      if (!compiled.success && !/error/i.test(compileOutput)) {
        console.error('studio-runtime check build failed', capOutput(compileOutput))
        return checkFailed()
      }
      if (!compiled.success) {
        reusable = true
        logTiming()
        return checkJson({
          ok: true,
          results: input.objectives.map((objective) => ({
            id: objective.id,
            passed: false,
            detail: `O projeto não compilou: ${capOutput(compileOutput).slice(-600)}`,
          })),
        })
      }
    }
    const runTimeout = Math.min(
      CHECK_LIMITS.runTimeoutMs,
      CHECK_LIMITS.totalBudgetMs - (Date.now() - started),
    )
    if (runTimeout < CHECK_LIMITS.minRunMs) return checkFailed()
    await sandbox.writeFile(
      `${cwd}/check-options.json`,
      JSON.stringify({
        mode: input.mode,
        scope: input.scope,
        kit,
        screenshots: input.screenshots,
        objectives: input.objectives,
        deadlineMs: runTimeout - 5_000,
      }),
    )
    const runStarted = Date.now()
    const ran = await sandbox.exec('node /opt/sz-runtime/check-objectives.mjs', {
      cwd,
      timeout: runTimeout,
    })
    timing.runMs = Date.now() - runStarted
    if (!ran.success) {
      console.error('studio-runtime check failed', capOutput(`${ran.stdout}\n${ran.stderr}`))
      return checkFailed()
    }
    const report = JSON.parse(
      (await sandbox.readFile(`${cwd}/check-result.json`, { encoding: 'utf-8' })).content,
    ) as { observations?: unknown }
    const observations = Array.isArray(report.observations) ? report.observations : []
    // Objetivo que o navegador não conseguiu testar (página não abriu, contêiner lento) é falha do
    // EXECUTOR: devolver "não passou" deixaria a criança presa num resultado guardado que não é
    // dela. Falha nunca aprova e nunca é guardada.
    const broken = input.objectives
      .map((objective) =>
        executionObservationUnavailableReason(
          objective.rule,
          observations.find((item) => item?.id === objective.id),
        ),
      )
      .find((reason) => reason !== undefined)
    if (broken) {
      console.error('studio-runtime check objective failed', broken)
      return checkFailed()
    }
    const screenshots: Record<string, string> = {}
    for (const [index, objective] of input.objectives.entries()) {
      const observation = observations.find(
        (item: unknown) =>
          typeof item === 'object' &&
          item !== null &&
          (item as { id?: unknown }).id === objective.id,
      ) as { screenshot?: unknown } | undefined
      if (observation?.screenshot !== `check-shot-${index}.jpg`) continue
      const shot = await sandbox
        .readFile(`${cwd}/check-shot-${index}.jpg`, { encoding: 'base64' })
        .catch(() => null)
      if (shot && shot.content.length <= CHECK_LIMITS.maxScreenshotBase64)
        screenshots[objective.id] = shot.content
    }
    reusable = true
    logTiming()
    return checkJson({
      ok: true,
      results: judgeCheck(input.objectives, observations),
      ...(Object.keys(screenshots).length ? { screenshots } : {}),
    })
  } finally {
    await finishCheckSandbox(sandbox, cwd, reusable, reservation)
  }
}

/**
 * `POST /v1/check/warm`: liga o contêiner de quem vai verificar (o mesmo do `/v1/check`) e abre o
 * Chromium uma vez. O Members chama quando a criança abre uma parte com objetivos que rodam o
 * jogo; ninguém espera a resposta para mostrar nada.
 */
async function warmProjectCheck(
  request: Request,
  env: Env,
  sandboxFactory: typeof getSandbox,
): Promise<Response> {
  const started = Date.now()
  const input = readCheckWarmRequest(
    await readJsonBodyWithLimit(request, 1_024),
    isCheckExecutionId,
  )
  if (!input)
    return checkJson({ ok: false, code: 'INVALID_REQUEST', message: 'Pedido inválido.' }, 400)
  if (env.STUDIO_CHECK_WARMING_ENABLED !== '1')
    return Response.json(
      { ok: true, skipped: true, disabled: true },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  if (!(await env.BUILD_RATE_LIMITER.limit({ key: `warm-${input.executionId}` })).success)
    return checkJson(
      { ok: false, code: 'RATE_LIMITED', message: 'Muitos pedidos em pouco tempo.' },
      429,
    )
  const namespace = input.threeD ? env.ThreeDCheckSandbox : env.ProBuildSandbox
  if (!namespace) return checkFailed()
  const reservation = await reserveCheckSandbox(
    env.CheckSandboxPools,
    input.executionId,
    input.threeD,
    'warm',
  )
  if (!reservation)
    return Response.json(
      { ok: true, skipped: true, ms: Date.now() - started },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  const sandbox = sandboxFactory(namespace, reservation.lease.sandboxId, CHECK_SANDBOX_OPTIONS)
  let reusable = false
  try {
    const warmed = await sandbox.exec(CHECK_WARM_COMMAND, { timeout: CHECK_WARM_TIMEOUT_MS })
    if (!warmed.success) throw new Error('o Chromium não abriu')
    reusable = true
    const ms = Date.now() - started
    console.log('studio-runtime check warm', { threeD: input.threeD, ms })
    return Response.json({ ok: true, ms }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('studio-runtime check warm failed', String(error))
    return checkFailed()
  } finally {
    await finishCheckSandbox(sandbox, undefined, reusable, reservation)
  }
}

/**
 * `POST /v1/multiplayer/world-3d-map` (`world3d-map.ts`): a foto do mundo do Mundo 3D no contêiner
 * 3D do `/v1/check`, sem internet, assinada com a chave própria. O token do pedido é conferido
 * antes de ler o corpo; o `INTERNAL_TOKEN` do Members não abre esta rota.
 *
 * MP-44 (31/12/2026): a árvore do Pro da foto (`proBuild`) é compilada aqui pelo Vite, como no
 * `/v1/check` do Pro (a configuração confiável, os materiais conferidos pelo sha256 e os cenários
 * trocados pelos da imagem), e o driver fotografa o que o Vite gerou (`dist/`).
 */
async function runWorld3dMap(
  request: Request,
  env: Env,
  sandboxFactory: typeof getSandbox,
): Promise<Response> {
  const started = Date.now()
  const secret = env.MULTIPLAYER_WORLD_MAP_SECRET ?? ''
  if (secret.length < 32)
    return world3dMapJson(
      { ok: false, code: 'UNAVAILABLE', message: 'A foto do mundo não está ligada.' },
      503,
    )
  if (request.method !== 'POST')
    return world3dMapJson({ ok: false, code: 'INVALID_REQUEST', message: 'Método inválido.' }, 405)
  if (!isRuntimeAuthorized(request, await world3dMapRequestToken(secret)))
    return world3dMapJson({ ok: false, code: 'INVALID_REQUEST', message: 'Não autorizado.' }, 401)
  let input: Awaited<ReturnType<typeof readWorld3dMapRequest>>
  try {
    input = await readWorld3dMapRequest(
      await readJsonBodyWithLimit(request, WORLD3D_MAP_LIMITS.maxRequestBytes),
    )
    if (input.kind === 'pro') await verifyBuildBinaries(input.build.binaries)
  } catch (error) {
    const message =
      error instanceof World3dMapRequestError || error instanceof InvalidBuildRequestError
        ? error.message
        : 'Pedido da foto do mundo inválido.'
    return world3dMapJson({ ok: false, code: 'INVALID_REQUEST', message }, 400)
  }
  const totalBudgetMs =
    input.kind === 'pro' ? WORLD3D_MAP_LIMITS.proTotalBudgetMs : WORLD3D_MAP_LIMITS.totalBudgetMs
  if (!(await env.BUILD_RATE_LIMITER.limit({ key: `mundo3d-${input.projectHash}` })).success)
    return world3dMapJson(
      { ok: false, code: 'RATE_LIMITED', message: 'Muitos pedidos em pouco tempo.' },
      429,
    )
  const namespace = env.ThreeDCheckSandbox
  if (!namespace) return world3dMapFailed()
  const reservation =
    env.STUDIO_CHECK_WARMING_ENABLED === '1'
      ? await reserveCheckSandbox(env.CheckSandboxPools, input.requestId, true, 'check')
      : { lease: freshCheckSandboxLease(false) }
  if (!reservation) return world3dMapFailed()
  const sandbox = sandboxFactory(namespace, reservation.lease.sandboxId, CHECK_SANDBOX_OPTIONS)
  const cwd = `${BUILD_ROOT}/${crypto.randomUUID().replace(/-/g, '')}`
  let reusable = false
  try {
    await sandbox.mkdir(cwd, { recursive: true })
    if (input.kind === 'pro') {
      const compiled = await compileWorld3dProBuild(sandbox, cwd, input.build, started)
      if (compiled === 'refused') {
        reusable = true
        return world3dMapRefused('WORLD_BUILD')
      }
      if (compiled === 'failed') return world3dMapFailed()
    }
    const runTimeout = Math.min(
      WORLD3D_MAP_LIMITS.runTimeoutMs,
      totalBudgetMs - (Date.now() - started),
    )
    if (runTimeout < WORLD3D_MAP_LIMITS.minRunMs) return world3dMapFailed()
    if (input.kind === 'document') await sandbox.writeFile(`${cwd}/world.html`, input.document)
    await sandbox.writeFile(
      `${cwd}/world3d-options.json`,
      JSON.stringify({
        mode: input.kind,
        nonce: input.nonce,
        worldReadyMs: Math.min(WORLD3D_MAP_LIMITS.worldReadyMs, runTimeout - 10_000),
        deadlineMs: runTimeout - 5_000,
      }),
    )
    const ran = await sandbox.exec(WORLD3D_MAP_COMMAND, { cwd, timeout: runTimeout })
    if (!ran.success) {
      console.error('studio-runtime world3d map failed', capOutput(`${ran.stdout}\n${ran.stderr}`))
      return world3dMapFailed()
    }
    const report = readWorld3dMapReport(
      (await sandbox.readFile(`${cwd}/world3d-result.json`, { encoding: 'utf-8' })).content,
    )
    if (!report) return world3dMapFailed()
    reusable = true
    console.log('studio-runtime world3d map', { ok: report.ok, ms: Date.now() - started })
    if (!report.ok) return world3dMapRefused(report.code)
    return world3dMapJson(
      await signWorld3dMap(secret, {
        projectHash: input.projectHash,
        documentSha256: await sha256Hex(input.kind === 'pro' ? input.proBuild : input.document),
        nonce: input.nonce,
        map: report.map,
        now: new Date(),
      }),
    )
  } catch (error) {
    console.error('studio-runtime world3d map failed', String(error))
    return world3dMapFailed()
  } finally {
    await finishCheckSandbox(sandbox, cwd, reusable, reservation)
  }
}

/**
 * A árvore do Pro da foto compilada no contêiner (MP-44, 31/12/2026), pelo MESMO caminho do
 * `/v1/check` do Pro: os arquivos da árvore, o `package.json` e o `vite.config` confiáveis, os
 * materiais (já conferidos pelo sha256) e os cenários trocados pelos da imagem; o Vite gera `dist/`.
 * `refused` é o projeto que não compila (o erro do Vite é da criança); `failed`, o executor.
 */
async function compileWorld3dProBuild(
  sandbox: World3dBuildSandbox,
  cwd: string,
  build: import('./contracts').ProBuildRequest,
  started: number,
): Promise<'compiled' | 'refused' | 'failed'> {
  await Promise.all(
    Object.entries(build.files).map(async ([path, content]) => {
      const slash = path.lastIndexOf('/')
      if (slash > 0) await sandbox.mkdir(`${cwd}/${path.slice(0, slash)}`, { recursive: true })
      await sandbox.writeFile(`${cwd}/${path}`, content)
    }),
  )
  await Promise.all([
    sandbox.writeFile(
      `${cwd}/package.json`,
      trustedPackageJson(build.templateId, build.dependencies),
    ),
    sandbox.writeFile(
      `${cwd}/vite.config.mjs`,
      trustedViteConfig(build.templateId, build.dependencies),
    ),
  ])
  for (const [path, entry] of Object.entries(build.binaries ?? {})) {
    await sandbox.mkdir(`${cwd}/${path.slice(0, path.lastIndexOf('/'))}`, { recursive: true })
    await sandbox.writeFile(`${cwd}/${path}`, entry.base64, { encoding: 'base64' })
  }
  // R3: os arquivos derivados dos cenários saem da imagem, nunca do pedido.
  if (hasStudioProScene3DFiles(build.binaries)) {
    const canonical = await sandbox.exec(SCENE3D_CANONICAL_COMMAND, { cwd, timeout: 15_000 })
    if (!canonical.success) return 'refused'
  }
  const timeout = Math.min(
    WORLD3D_MAP_LIMITS.proBuildTimeoutMs,
    WORLD3D_MAP_LIMITS.proTotalBudgetMs - WORLD3D_MAP_LIMITS.minRunMs - (Date.now() - started),
  )
  if (timeout < 5_000) return 'failed'
  const compiled = await sandbox.exec(WORLD3D_PRO_BUILD_COMMAND, { cwd, timeout })
  if (compiled.success) return 'compiled'
  const output = `${compiled.stdout}\n${compiled.stderr}`.trim()
  // Sem a mensagem de erro do Vite (tempo esgotado, contêiner caiu), é falha do executor.
  console.error('studio-runtime world3d map build failed', capOutput(output))
  return /error/i.test(output) ? 'refused' : 'failed'
}

/** O que a compilação da foto usa do contêiner. */
interface World3dBuildSandbox {
  mkdir(path: string, options?: { recursive?: boolean }): Promise<unknown>
  writeFile(path: string, content: string, options?: { encoding?: string }): Promise<unknown>
  exec(
    command: string,
    options?: { cwd?: string; timeout?: number },
  ): Promise<{ success: boolean; stdout: string; stderr: string }>
}

/** O Vite da imagem, o mesmo do `/v1/check` do Pro. */
const WORLD3D_PRO_BUILD_COMMAND =
  'ln -s /opt/sz-runtime/node_modules ./node_modules && node /opt/sz-runtime/node_modules/vite/bin/vite.js build --config ./vite.config.mjs --configLoader native'

function checkFailed(): Response {
  return checkJson(
    { ok: false, code: 'CHECK_FAILED', message: 'Não foi possível testar o jogo agora.' },
    500,
  )
}

function checkJson(body: ProjectCheckResponse, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

function capOutput(output: string): string {
  const limit = 20_000
  return output.length <= limit ? output : `${output.slice(0, limit)}\n… saída reduzida`
}

function json(
  body:
    | ProBuildResponse
    | ProBuildFailure
    | { ok: true; capabilities: typeof STUDIO_PRO_REMOTE_CAPABILITIES },
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
