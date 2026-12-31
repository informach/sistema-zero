import { randomUUID } from 'node:crypto'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal, readJsonBodyWithLimit } from '@sistemazero/core/http'
import {
  type PythonProjectExecutionPlan,
  SectionPythonProjectCheckDraftSchema,
} from '@sistemazero/core/learning'
import { StudioPortablePathSchema } from '@sistemazero/core/studio/project-environment'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { prepareStudioPythonAccessIdentities } from '@sistemazero/core/studio/python-access-roles'
import { prepareStudioPythonConcepts } from '@sistemazero/core/studio/python-concepts'
import {
  prepareStudioPythonFileRoles,
  StudioPythonFileNamespaceRequiredError,
} from '@sistemazero/core/studio/python-file-roles'
import { prepareStudioPythonImportIdentities } from '@sistemazero/core/studio/python-import-roles'
import { prepareStudioPythonMemberRoles } from '@sistemazero/core/studio/python-member-roles'
import {
  prepareStudioPythonImportCandidates,
  prepareStudioPythonNamespace,
  type StudioPythonNamespaceLookup,
} from '@sistemazero/core/studio/python-namespace'
import { StudioPythonSdkNamespaceRequiredError } from '@sistemazero/core/studio/python-namespace-demand'
import {
  prepareStudioPythonNamespaceProbes,
  type StudioPythonNamespaceProbeRecipe,
  StudioPythonNamespaceProbeRecipeSchema,
} from '@sistemazero/core/studio/python-namespace-probe'
import { StudioPythonPublicNameSchema } from '@sistemazero/core/studio/python-namespace-sdk'
import {
  prepareStudioPythonObjectAnalysis,
  type StudioPythonObjectMethodCandidate,
} from '@sistemazero/core/studio/python-object-methods'
import {
  studioPythonDeploymentRoute,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import {
  PYTHON_PROJECT_MODULE_PROBES_FEATURE,
  PYTHON_PROJECT_SPRITE_FRAME_FEATURE,
  PYTHON_PROJECT_SPRITE_PROBES_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  supportsPythonSpriteDrawEvidence,
} from '@sistemazero/core/studio/python-runtime-features'
import { curateStudioPythonSdk } from '@sistemazero/core/studio/python-sdk-client'
import { StudioPythonSdkImportsSchema } from '@sistemazero/core/studio/python-sdk-curation'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from '@sistemazero/core/studio/python-sdk-curation-source'
import { createStudioPythonSdkRequest } from '@sistemazero/core/studio/python-sdk-service'
import {
  type StudioPythonSourceInputId,
  verifyStudioPythonSourceBatchReport,
} from '@sistemazero/core/studio/python-source-analysis'
import { STUDIO_PYTHON_STRUCTURE_LIMITS } from '@sistemazero/core/studio/python-structure-limits'
import {
  prepareStudioPythonRoleResolution,
  StudioPythonAccessIdentityRequiredError,
  StudioPythonImportIdentityRequiredError,
  type StudioPythonRoleRequest,
  type StudioPythonRoleTarget,
} from '@sistemazero/core/studio/python-symbol-roles'
import { z } from 'zod'
import { pythonCheckOwnerSha256 } from '../../domain/studio/python-check-owner'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'
import {
  type PreparedPythonObjectiveMission,
  preparePythonObjectiveMission,
} from './python-objective-mission'
import type { PythonObjectiveSourceAnalysisService } from './python-objective-source-analysis.service'

const sdkDependency = z.strictObject({
  inputId: z.enum(['initial', 'solution']),
  sdkReceiptSha256: z.string().regex(/^[a-f0-9]{64}$/),
})
type SdkDependency = z.infer<typeof sdkDependency>
const resultReceipt = z
  .strictObject({
    version: z.literal(1),
    inputId: z.enum(['learner', 'initial', 'solution']),
    contextSha256: z.string().regex(/^[a-f0-9]{64}$/),
    sdkReceiptSha256: z.string().regex(/^[a-f0-9]{64}$/),
    resultSha256: z.string().regex(/^[a-f0-9]{64}$/),
    // Full mappings are bounded JSON, then compared to their host-issued digest.
    // This reader never uses unverified mappings as namespace/compiler evidence.
    modules: z.array(z.unknown()),
    lookups: z.array(z.unknown()),
    probes: z.array(z.unknown()).optional(),
    roles: z.array(z.unknown()).optional(),
    memberRoles: z.array(z.unknown()).optional(),
    sdkDependencies: z.array(sdkDependency).max(2).optional(),
    declarationImports: z.literal(true).optional(),
    objectMethods: z.array(z.unknown()).max(1024).optional(),
    objectIdentities: z.array(z.unknown()).max(1024).optional(),
  })
  .refine((result) =>
    result.declarationImports
      ? result.lookups.length === 0 &&
        result.probes === undefined &&
        result.roles === undefined &&
        result.memberRoles === undefined &&
        result.sdkDependencies === undefined &&
        (result.objectMethods !== undefined) !== (result.objectIdentities !== undefined)
      : result.objectMethods === undefined && result.objectIdentities === undefined,
  )

type SourceService = Pick<PythonObjectiveSourceAnalysisService, 'analyze'>
type SdkLease = Awaited<ReturnType<typeof curateStudioPythonSdk>>
type Lookup = { module: string; path: readonly string[]; probe?: StudioPythonNamespaceProbeRecipe }
type ObjectMethodRequest = { file: string; callIndex: number }
type ObjectIdentityRequest = { file: string } & (
  | { kind: 'access'; access: string }
  | { kind: 'binding'; binding: string }
)
type RoleBinding = {
  lookupIndex: number
  reference: StudioPythonRoleRequest
  target: Extract<StudioPythonRoleTarget, { status: 'mapped' }>
}

type MemberRoleBinding = {
  lookupIndex: number
  reference: { file: string; path: string[] }
  target: { module: string; path: string[] }
}

type NamespaceResult = {
  version: 1
  inputId: StudioPythonSourceInputId
  contextSha256: string
  sdkReceiptSha256: string
  resultSha256: string
  modules: ReturnType<ReturnType<typeof prepareStudioPythonNamespace>['modules']>
  lookups: ReturnType<ReturnType<typeof prepareStudioPythonNamespace>['lookup']>[]
  probes?: {
    lookupIndex: number
    probe: Awaited<ReturnType<typeof prepareStudioPythonNamespaceProbes>>[number]
  }[]
  roles?: RoleBinding[]
  memberRoles?: MemberRoleBinding[]
  sdkDependencies?: SdkDependency[]
  /** Private static candidates only; never module initialization or probe proof. */
  declarationImports?: true
  objectMethods?: (ObjectMethodRequest & { candidate: StudioPythonObjectMethodCandidate })[]
  objectIdentities?: (ObjectIdentityRequest & {
    candidate: StudioPythonObjectMethodCandidate
    namespace?: StudioPythonNamespaceLookup
  })[]
}

export type { NamespaceResult as PythonObjectiveNamespaceResult }
export interface PreparedPythonObjectiveConcepts {
  /** Static concept presence, never an execution verdict or client grant. */
  present(checkId: string): boolean
  assertCurrent(): Promise<void>
}

/** Server-only declaration coordinator. This is NOT an objective grader or an
 * execution proof. No reference source bytes or expected values enter SDK jobs.
 * The consumer must finally retire and attest before accepting mapped evidence.
 */
export class PythonObjectiveNamespaceService {
  constructor(
    private readonly options: {
      sourceAnalysis: SourceService
      runtimeUrl: string
      runtimeToken: string
      fetchImpl?: (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>
      cleanupFailed?(): void
    },
  ) {}

  async analyze(input: Parameters<SourceService['analyze']>[0]) {
    const checks = SectionPythonProjectCheckDraftSchema.array().parse(
      copyStudioProjectJson(input.checks),
    )
    const cancellation = new AbortController()
    const signal = AbortSignal.any([input.signal, cancellation.signal])
    const owner = pythonCheckOwnerSha256({ userId: input.userId, accountId: input.accountId })
    const source = await this.options.sourceAnalysis.analyze({
      ...input,
      checks,
      signal,
      publicNamespace: true,
      memberEvidence: true,
    })
    const sdkLeases = new Map<StudioPythonSourceInputId, SdkLease>()
    const imports = new Map<StudioPythonSourceInputId, string[]>()
    const capturePool = new Map<
      string,
      { lease: SdkLease; consumers: Set<StudioPythonSourceInputId> }
    >()
    const captureForInput = new Map<StudioPythonSourceInputId, string>()
    const issuedResults = new Map<
      string,
      { inputId: StudioPythonSourceInputId; sdkReceiptSha256: string }
    >()
    const originalDeployments = new Map<
      string,
      Awaited<ReturnType<typeof verifyStudioPythonDeployment>>
    >()
    const namespaceProjections = new Map<
      StudioPythonSourceInputId,
      {
        namespace: ReturnType<typeof prepareStudioPythonNamespace>
        receiptSha256: string
      }
    >()
    const declarationProjections = new Map<
      StudioPythonSourceInputId,
      {
        namespace: ReturnType<typeof prepareStudioPythonNamespace>
        objects: ReturnType<typeof prepareStudioPythonObjectAnalysis>
        receiptSha256: string
      }
    >()
    let closed = false
    let retirement: Promise<void> | undefined
    let pending: Promise<unknown> | undefined
    async function retire() {
      if (retirement) return retirement
      closed = true
      cancellation.abort()
      const operation = pending
      const next = (async () => {
        // A late SDK admission must finish its cancellation/cleanup before the
        // final set of owned sessions is captured. Never renew authorization here.
        if (operation) await Promise.allSettled([operation])
        const results = await Promise.allSettled([
          ...[...capturePool.values()].map(({ lease }) => lease.retire()),
          source.retire(),
        ])
        if (results.some((result) => result.status === 'rejected'))
          throw new StudioPythonProjectCheckUnavailableError()
        sdkLeases.clear()
        capturePool.clear()
        captureForInput.clear()
        imports.clear()
        issuedResults.clear()
        originalDeployments.clear()
        namespaceProjections.clear()
        declarationProjections.clear()
      })()
      retirement = next
      try {
        await next
      } catch (error) {
        if (retirement === next) retirement = undefined
        throw error
      }
    }
    async function check() {
      signal.throwIfAborted()
      if (closed) throw new StudioPythonProjectCheckUnavailableError()
      await awaitWithSignal(() => source.assertCurrent(), signal)
      signal.throwIfAborted()
      if (closed) throw new StudioPythonProjectCheckUnavailableError()
    }
    try {
      const features = [...source.compilerFeatures]
      if (!features.includes(PYTHON_PUBLIC_NAMESPACE_FEATURE))
        throw new StudioPythonProjectCheckUnavailableError()
      // Detach and bind the public mutable service DTO to its live private receipt.
      const batch = structuredClone(source.batch)
      const report = await verifyStudioPythonSourceBatchReport(source.report, batch)
      if (report.inputs.find((item) => item.id === 'learner')?.status === 'failed') {
        // Diagnostics are authenticated compiler output, not an execution verdict.
        // Do not relabel them as evidence from the learner's original execution SDK.
        await source.assertCurrent()
        throw new ValidationError(
          'Um arquivo Python não compila. Corrija o código antes de verificar o projeto.',
        )
      }
      const receipt = await source.attest()
      if (receipt.reportSha256 !== (await sha256Hex(canonicalJson(report))))
        throw new StudioPythonProjectCheckUnavailableError()
      const curatorSha256 = await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE)
      const contextSha256 = await sha256Hex(
        canonicalJson({
          version: 1,
          sourceRequestSha256: batch.requestSha256,
          sourceReceiptSha256: receipt.receiptSha256,
        }),
      )
      await check()
      const options = this.options
      const originalDeployment = async (id: StudioPythonSourceInputId) => {
        const selection = batch.inputs.find((item) => item.id === id)?.snapshot.configuration
          .runtime
        if (!selection) throw new StudioPythonProjectCheckUnavailableError()
        await check()
        const cached = originalDeployments.get(selection.manifestSha256)
        if (cached) return cached
        const url = new URL(
          studioPythonDeploymentRoute(selection.manifestSha256),
          options.runtimeUrl,
        )
        const operationSignal = AbortSignal.any([signal, AbortSignal.timeout(10_000)])
        const response = await awaitWithSignal(
          () =>
            (options.fetchImpl ?? fetch)(url, {
              method: 'GET',
              redirect: 'error',
              cache: 'no-store',
              credentials: 'omit',
              signal: operationSignal,
            }),
          operationSignal,
          (late) => {
            void late.body?.cancel(operationSignal.reason).catch(() => {})
          },
        )
        if (!response.ok) {
          void response.body?.cancel().catch(() => {})
          throw new StudioPythonProjectCheckUnavailableError()
        }
        const deployment = await verifyStudioPythonDeployment(
          await readJsonBodyWithLimit(response, 2 * 1024 * 1024, operationSignal),
        )
        await check()
        if (
          deployment.release.profileId !== selection.profileId ||
          deployment.release.releaseId !== selection.releaseId ||
          deployment.release.manifestSha256 !== selection.manifestSha256
        )
          throw new StudioPythonProjectCheckUnavailableError()
        originalDeployments.set(selection.manifestSha256, deployment)
        return deployment
      }
      const probeDeployment = async (
        id: StudioPythonSourceInputId,
        recipes: readonly StudioPythonNamespaceProbeRecipe[],
      ) => {
        if (!recipes.length) return undefined
        const deployment = await originalDeployment(id)
        const target = batch.inputs.find((item) => item.id === id)?.snapshot
        if (!target) throw new StudioPythonProjectCheckUnavailableError()
        if (
          !deployment.distribution.features.includes(PYTHON_PROJECT_MODULE_PROBES_FEATURE) ||
          (recipes.some((recipe) => recipe.type === 'projectSprite') &&
            (!deployment.distribution.features.includes(PYTHON_PROJECT_SPRITE_PROBES_FEATURE) ||
              !deployment.distribution.features.includes(PYTHON_PROJECT_SPRITE_FRAME_FEATURE) ||
              !supportsPythonSpriteDrawEvidence(
                deployment.distribution.features,
                target.configuration.extensions,
              )))
        )
          throw new StudioPythonProjectCheckUnavailableError()
        return deployment
      }
      const sdkRequest = (id: StudioPythonSourceInputId, names: string[]) => {
        const target = batch.inputs.find((item) => item.id === id)?.snapshot
        if (!target) throw new StudioPythonProjectCheckUnavailableError()
        return createStudioPythonSdkRequest({
          version: 1,
          contextSha256,
          curatorSha256,
          target,
          imports: StudioPythonSdkImportsSchema.parse(names),
        })
      }
      const attachSdk = async (
        id: StudioPythonSourceInputId,
        request: Awaited<ReturnType<typeof sdkRequest>>,
      ) => {
        await check()
        // The verified canonical request includes the complete target, ordered
        // imports, curator and private compilation context. Never share by pin or
        // revision alone; the pool is private to this single authorized batch.
        const key = request.requestSha256
        const previousKey = captureForInput.get(id)
        if (previousKey !== undefined) {
          for (const [digest, result] of issuedResults)
            if (result.inputId === id) issuedResults.delete(digest)
          capturePool.get(previousKey)?.consumers.delete(id)
          captureForInput.delete(id)
          namespaceProjections.delete(id)
          declarationProjections.delete(id)
          sdkLeases.delete(id)
        }
        let captured = capturePool.get(key)
        if (captured) {
          // A cached digest is not authority. Reattest the same immutable lease
          // before attaching another input; a revoked/expired capture fails shut.
          await captured.lease.attest()
          await check()
        } else {
          // Keep the existing maximum of one capture per admitted input (<=3),
          // including idle entries. Only an unreferenced entry can be evicted;
          // cleanup must be confirmed before a new producer receives its slot.
          if (capturePool.size >= batch.inputs.length) {
            const idle = [...capturePool].find(([, item]) => item.consumers.size === 0)
            if (!idle) throw new StudioPythonProjectCheckUnavailableError()
            await idle[1].lease.retire()
            capturePool.delete(idle[0])
            await check()
          }
          const lease = await curateStudioPythonSdk({
            request,
            owner,
            requestId: randomUUID(),
            executionId: randomUUID(),
            issuedAt: Date.now(),
            runtimeUrl: options.runtimeUrl,
            runtimeToken: options.runtimeToken,
            signal,
            authorize: async () => {
              await check()
            },
            ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
            ...(options.cleanupFailed ? { cleanupFailed: options.cleanupFailed } : {}),
          })
          captured = { lease, consumers: new Set<StudioPythonSourceInputId>() }
          capturePool.set(key, captured)
        }
        captured.consumers.add(id)
        captureForInput.set(id, key)
        const lease = captured.lease
        sdkLeases.set(id, lease)
        imports.set(id, [...request.imports])
        await check()
        return lease
      }
      const curate = async (id: StudioPythonSourceInputId, names: string[]) =>
        attachSdk(id, await sdkRequest(id, names))

      // Member paths need every input. Only overlap the first two distinct producers in
      // an empty pool. Later import discovery and eviction must stay serialized.
      const prepareMemberSdks = async () => {
        if (closed || pending) throw new StudioPythonProjectCheckUnavailableError()
        const [first, second] = report.inputs
        if (capturePool.size || !first || !second) return
        const operation = (async () => {
          const [a, b] = await Promise.all([sdkRequest(first.id, []), sdkRequest(second.id, [])])
          if (a.requestSha256 === b.requestSha256) return
          await check()
          await source.attest()
          // The operation lock also makes retirement wait for both owners, even if one fails.
          const results = await Promise.allSettled([
            attachSdk(first.id, a),
            attachSdk(second.id, b),
          ])
          for (const result of results) if (result.status === 'rejected') throw result.reason
          await check()
        })()
        pending = operation
        try {
          await operation
        } finally {
          if (pending === operation) pending = undefined
        }
      }
      const resolveNamespace = async (
        id: StudioPythonSourceInputId,
        requested: readonly Lookup[],
        roles?: RoleBinding[],
        dependencies: readonly SdkDependency[] = [],
        memberRoles: readonly MemberRoleBinding[] = [],
        requestedObjects?: readonly ObjectMethodRequest[],
        requestedIdentities?: readonly ObjectIdentityRequest[],
      ) => {
        if (pending || closed) throw new StudioPythonProjectCheckUnavailableError()
        // This mode can issue only static candidates, never selections/probes.
        if (
          (requestedObjects !== undefined || requestedIdentities !== undefined) &&
          (requested.length || roles?.length || dependencies.length || memberRoles.length)
        )
          throw new StudioPythonProjectCheckUnavailableError()
        if (requestedObjects !== undefined && requestedIdentities !== undefined)
          throw new StudioPythonProjectCheckUnavailableError()
        const identityRequests =
          requestedIdentities === undefined
            ? undefined
            : z
                .array(
                  z.discriminatedUnion('kind', [
                    z.strictObject({
                      file: StudioPortablePathSchema,
                      kind: z.literal('access'),
                      access: z.string().regex(/^a(?:0|[1-9]\d{0,4})$/),
                    }),
                    z.strictObject({
                      file: StudioPortablePathSchema,
                      kind: z.literal('binding'),
                      binding: z.string().regex(/^b(?:0|[1-9]\d{0,4})$/),
                    }),
                  ]),
                )
                .min(1)
                .max(1024)
                .parse(
                  copyStudioProjectJson(requestedIdentities, {
                    nodes: 10_000,
                    textChars: 256 * 1024,
                    depth: 8,
                  }),
                )
        const objectRequests =
          requestedObjects === undefined
            ? undefined
            : z
                .array(
                  z.strictObject({
                    file: StudioPortablePathSchema,
                    callIndex: z
                      .number()
                      .int()
                      .min(0)
                      .max(STUDIO_PYTHON_STRUCTURE_LIMITS.bindingCalls - 1),
                  }),
                )
                .min(1)
                .max(1024)
                .parse(
                  copyStudioProjectJson(requestedObjects, {
                    nodes: 10_000,
                    textChars: 256 * 1024,
                    depth: 8,
                  }),
                )
        // Detach all requested paths before the first await. Fixed upper bounds
        // prevent an unbounded host request even before namespace validation.
        if (requested.length > 1024 || requested.some((item) => item.path.length > 64))
          throw new StudioPythonProjectCheckUnavailableError()
        const lookups = requested.map((item) => ({
          module: item.module,
          path: [...item.path],
          ...(item.probe !== undefined
            ? {
                probe: StudioPythonNamespaceProbeRecipeSchema.parse(
                  copyStudioProjectJson(item.probe),
                ),
              }
            : {}),
        }))
        const memberMappings = memberRoles.map((item) => structuredClone(item))
        const run = async () => {
          await check()
          await source.attest()
          const target = batch.inputs.find((item) => item.id === id)?.snapshot
          const analysis = report.inputs.find((item) => item.id === id)
          if (!target || analysis?.status !== 'passed')
            throw new StudioPythonProjectCheckUnavailableError()
          const recipeRequests = lookups.flatMap((item, lookupIndex) =>
            item.probe === undefined
              ? []
              : [
                  {
                    lookupIndex,
                    selector: { module: item.module, path: item.path },
                    recipe: item.probe,
                  },
                ],
          )
          const deployment = await probeDeployment(
            id,
            recipeRequests.map((item) => item.recipe),
          )
          const facts = new Map(analysis.files.map((file) => [file.path, file.structure?.bindings]))
          let lease = sdkLeases.get(id) ?? (await curate(id, []))
          for (;;) {
            await check()
            await lease.attest()
            try {
              const declarations = objectRequests !== undefined || identityRequests !== undefined
              const cached = declarations ? declarationProjections.get(id) : undefined
              if (cached && cached.receiptSha256 !== lease.receipt.receiptSha256)
                throw new StudioPythonProjectCheckUnavailableError()
              const prepareNamespace = declarations
                ? prepareStudioPythonImportCandidates
                : prepareStudioPythonNamespace
              const namespace =
                cached?.namespace ??
                prepareNamespace({
                  revision: target.revision,
                  runtimeManifestSha256: target.configuration.runtime.manifestSha256,
                  compilerFeatures: features,
                  entrypoint: target.configuration.python.entrypoint,
                  directories: target.directories,
                  files: target.files.map((file) => ({
                    path: file.path,
                    ...(facts.get(file.path) ? { bindings: facts.get(file.path) } : {}),
                  })),
                  sdk: lease.sdk,
                  discoverSdk: true,
                })
              const objectAnalysis =
                cached?.objects ??
                (declarations
                  ? prepareStudioPythonObjectAnalysis({
                      files: analysis.files.map((file) => {
                        const bindings = file.structure?.bindings
                        if (!bindings) throw new StudioPythonProjectCheckUnavailableError()
                        return { path: file.path, bindings }
                      }),
                      namespace,
                      sdk: lease.sdk,
                    })
                  : undefined)
              const objectMethods =
                objectAnalysis && objectRequests
                  ? objectRequests.map((request) => ({
                      ...request,
                      candidate: objectAnalysis.call(request.file, request.callIndex),
                    }))
                  : undefined
              const objectIdentities =
                objectAnalysis && identityRequests
                  ? identityRequests.map((request) => {
                      if (request.kind === 'binding')
                        return {
                          ...request,
                          candidate: objectAnalysis.binding(request.file, request.binding),
                        }
                      const projected = objectAnalysis.namespaceAccess(request.file, request.access)
                      return {
                        ...request,
                        candidate: objectAnalysis.access(request.file, request.access),
                        ...(projected ? { namespace: projected } : {}),
                      }
                    })
                  : undefined
              const prepared = deployment
                ? await prepareStudioPythonNamespaceProbes({
                    snapshot: target,
                    originalDeployment: {
                      release: deployment.release,
                      distribution: deployment.distribution,
                    },
                    namespace,
                    requests: recipeRequests.map(({ selector, recipe }) => ({
                      selector,
                      recipe,
                    })),
                  })
                : []
              const probes = prepared.map((probe, index) => {
                const selected = recipeRequests[index]
                if (!selected) throw new StudioPythonProjectCheckUnavailableError()
                return { lookupIndex: selected.lookupIndex, probe }
              })
              for (const dependency of dependencies) {
                const witness = sdkLeases.get(dependency.inputId)
                if (witness?.receipt.receiptSha256 !== dependency.sdkReceiptSha256)
                  throw new StudioPythonProjectCheckUnavailableError()
                await witness.attest()
              }
              const content = {
                version: 1 as const,
                inputId: id,
                contextSha256,
                sdkReceiptSha256: lease.receipt.receiptSha256,
                modules: namespace.modules(),
                lookups: lookups.map((item) => namespace.lookup(item)),
                ...(objectMethods ? { declarationImports: true as const, objectMethods } : {}),
                ...(objectIdentities
                  ? { declarationImports: true as const, objectIdentities }
                  : {}),
                ...(probes.length ? { probes } : {}),
                ...(roles?.length ? { roles: structuredClone(roles) } : {}),
                ...(memberMappings.length ? { memberRoles: memberMappings } : {}),
                ...(dependencies.length
                  ? { sdkDependencies: dependencies.map((dependency) => ({ ...dependency })) }
                  : {}),
              }
              const resultSha256 = await sha256Hex(canonicalJson(content))
              await check()
              await lease.attest()
              await source.attest()
              await check()
              if (!issuedResults.has(resultSha256) && issuedResults.size >= 1024)
                throw new StudioPythonProjectCheckUnavailableError()
              if (!declarations)
                namespaceProjections.set(id, {
                  namespace,
                  receiptSha256: lease.receipt.receiptSha256,
                })
              else if (objectAnalysis)
                declarationProjections.set(id, {
                  namespace,
                  objects: objectAnalysis,
                  receiptSha256: lease.receipt.receiptSha256,
                })
              issuedResults.set(resultSha256, {
                inputId: id,
                sdkReceiptSha256: lease.receipt.receiptSha256,
              })
              return { ...content, resultSha256 }
            } catch (error) {
              if (!(error instanceof StudioPythonSdkNamespaceRequiredError)) throw error
              const previous = imports.get(id) ?? []
              if (previous.includes(error.module))
                throw new StudioPythonProjectCheckUnavailableError()
              // Each retry adds a distinct, reached namespace. The canonical
              // SDK request budget bounds convergence; unavailable inventory
              // remains technical failure, never a child's incorrect objective.
              const next = StudioPythonSdkImportsSchema.parse([...previous, error.module].sort())
              lease = await curate(id, next)
            }
          }
        }
        const operation = run()
        pending = operation
        try {
          return await operation
        } catch (error) {
          if (pending === operation) pending = undefined
          if (!closed) await retire()
          throw error
        } finally {
          if (pending === operation) pending = undefined
        }
      }
      type RoleFile = {
        path: string
        bindings: NonNullable<
          (typeof report.inputs)[number]['files'][number]['structure']
        >['bindings']
      }
      const cachedFiles = new Map<StudioPythonSourceInputId, RoleFile[]>()
      const roleFiles = (id: StudioPythonSourceInputId) => {
        const cached = cachedFiles.get(id)
        if (cached) return cached
        const analysis = report.inputs.find((item) => item.id === id)
        if (analysis?.status !== 'passed') throw new StudioPythonProjectCheckUnavailableError()
        const files = analysis.files.map((file) => {
          if (!file.structure) throw new StudioPythonProjectCheckUnavailableError()
          return { path: file.path, bindings: file.structure.bindings }
        })
        cachedFiles.set(id, files)
        return files
      }
      const consumer = {
        contextSha256,
        async prepareConcepts(): Promise<PreparedPythonObjectiveConcepts> {
          if (pending || closed) throw new StudioPythonProjectCheckUnavailableError()
          const requested = checks.filter(
            (check) => check.rule.type !== 'behavior' && check.rule.type !== 'functionReturns',
          )
          const proofs: NamespaceResult[] = []
          // Pure loop/conditional concepts without a file role use only the
          // attested native facts; they do not need an SDK producer.
          const needsNamespaces = requested.some(
            ({ rule }) => 'name' in rule || ('file' in rule && rule.file !== undefined),
          )
          try {
            await check()
            const projects: {
              id: StudioPythonSourceInputId
              revision: string
              runtimeManifestSha256: string
              entrypoint: string
              files: RoleFile[]
              namespace?: ReturnType<typeof prepareStudioPythonNamespace>
              objects?: ReturnType<typeof prepareStudioPythonObjectAnalysis>
            }[] = []
            for (const item of report.inputs) {
              const target = batch.inputs.find((input) => input.id === item.id)?.snapshot
              if (!target) throw new StudioPythonProjectCheckUnavailableError()
              const firstCall = needsNamespaces
                ? roleFiles(item.id).find((file) => file.bindings.calls.length)
                : undefined
              if (firstCall)
                proofs.push(
                  await resolveNamespace(
                    item.id,
                    [],
                    undefined,
                    [],
                    [],
                    [{ file: firstCall.path, callIndex: 0 }],
                  ),
                )
              else if (needsNamespaces) proofs.push(await resolveNamespace(item.id, []))
              const declaration = firstCall ? declarationProjections.get(item.id) : undefined
              const prepared = needsNamespaces
                ? firstCall
                  ? declaration
                  : namespaceProjections.get(item.id)
                : undefined
              if (
                needsNamespaces &&
                (!prepared ||
                  prepared.receiptSha256 !== sdkLeases.get(item.id)?.receipt.receiptSha256)
              )
                throw new StudioPythonProjectCheckUnavailableError()
              projects.push({
                id: item.id,
                revision: target.revision,
                runtimeManifestSha256: target.configuration.runtime.manifestSha256,
                entrypoint: target.configuration.python.entrypoint,
                files: roleFiles(item.id),
                ...(prepared ? { namespace: prepared.namespace } : {}),
                ...(declaration ? { objects: declaration.objects } : {}),
              })
            }
            const current = projects.find((project) => project.id === 'learner')
            const references = projects.filter((project) => project.id !== 'learner')
            if (!current) throw new StudioPythonProjectCheckUnavailableError()
            const fileRoles = needsNamespaces
              ? prepareStudioPythonFileRoles({ current, references })
              : undefined
            const sourceProject = (project: (typeof projects)[number]) => ({
              revision: project.revision,
              runtimeManifestSha256: project.runtimeManifestSha256,
              ...(project.objects ? { objects: project.objects } : {}),
              files:
                report.inputs
                  .find((item) => item.id === project.id)
                  ?.files.map((file) => ({
                    path: file.path,
                    structure: file.structure,
                  })) ?? [],
            })
            const concepts = prepareStudioPythonConcepts({
              current: sourceProject(current),
              references: references.map(sourceProject),
              checks: requested.map((item) => ({ id: item.id, rule: item.rule })),
              fileRole: (owner, file) => fileRoles?.target(owner, file),
            })
            const requests = new Map<string, StudioPythonRoleRequest>()
            const roleKey = (request: StudioPythonRoleRequest) => canonicalJson(request)
            for (const { file, name, kind } of concepts.roles()) {
              const request = { file, name, kind }
              requests.set(roleKey(request), request)
            }
            const targets = new Map<string, RoleBinding['target']>()
            const selections = [...requests.values()]
            for (let offset = 0; offset < selections.length; offset += 1024) {
              const selected = selections.slice(offset, offset + 1024)
              const result = await consumer.resolveSymbols(selected.map((symbol) => ({ symbol })))
              proofs.push(result)
              for (const role of result.roles ?? [])
                targets.set(roleKey(role.reference), role.target)
            }
            await consumer.attest(proofs)
            const results = new Map(
              concepts
                .evaluate(
                  ({ file, name, kind }) =>
                    targets.get(roleKey({ file, name, kind })) ??
                    (() => {
                      throw new StudioPythonProjectCheckUnavailableError()
                    })(),
                )
                .map(({ id, present }) => [id, present]),
            )
            const assertCurrent = async () => {
              await consumer.attest(proofs)
              await check()
            }
            await assertCurrent()
            return Object.freeze({
              present(checkId: string) {
                const value = results.get(checkId)
                if (value === undefined) throw new StudioPythonProjectCheckUnavailableError()
                return value
              },
              assertCurrent,
            })
          } catch (error) {
            await retire()
            throw error
          }
        },
        async prepareMission(
          plan: PythonProjectExecutionPlan,
        ): Promise<PreparedPythonObjectiveMission> {
          const learner = batch.inputs.find((item) => item.id === 'learner')
          const model =
            batch.inputs.find((item) => item.id === 'solution') ??
            batch.inputs.find((item) => item.id === 'initial')
          if (!learner) throw new StudioPythonProjectCheckUnavailableError()
          return preparePythonObjectiveMission({
            plan,
            checks,
            learnerSnapshot: learner.snapshot,
            ...(model ? { modelEntrypoint: model.snapshot.configuration.python.entrypoint } : {}),
            contextSha256,
            namespace: consumer,
            assertCurrent: check,
          })
        },
        resolve: (id: StudioPythonSourceInputId, requested: readonly Lookup[]) =>
          resolveNamespace(id, requested),
        // Host-only native IDs from this source lease. No source rewrite, model
        // execution, probe preparation or learner verdict is performed here.
        resolveObjectMethods: (
          id: StudioPythonSourceInputId,
          requested: readonly ObjectMethodRequest[],
        ) => resolveNamespace(id, [], undefined, [], [], requested),
        resolveObjectIdentities: (
          id: StudioPythonSourceInputId,
          requested: readonly ObjectIdentityRequest[],
        ) => resolveNamespace(id, [], undefined, [], [], undefined, requested),
        async resolveSymbols(
          requests: readonly {
            symbol: StudioPythonRoleRequest
            probe?: StudioPythonNamespaceProbeRecipe
          }[],
        ): Promise<NamespaceResult> {
          if (pending || closed || requests.length < 1 || requests.length > 1024)
            throw new StudioPythonProjectCheckUnavailableError()
          const selections: {
            reference: StudioPythonRoleRequest
            target: RoleBinding['target'] | undefined
            recipe: StudioPythonNamespaceProbeRecipe | undefined
            lookupIndex: number
            storageFile: string | undefined
          }[] = requests.map(({ symbol, probe }, lookupIndex) => {
            const reference = {
              file: StudioPortablePathSchema.parse(symbol.file),
              name: StudioPythonPublicNameSchema.parse(symbol.name),
              kind: z.enum(['variable', 'function', 'class', 'import']).parse(symbol.kind),
            }
            const recipe =
              probe === undefined
                ? undefined
                : StudioPythonNamespaceProbeRecipeSchema.parse(copyStudioProjectJson(probe))
            return { reference, target: undefined, recipe, lookupIndex, storageFile: undefined }
          })
          await probeDeployment(
            'learner',
            selections.flatMap((item) => (item.recipe ? [item.recipe] : [])),
          )
          const references = report.inputs.flatMap((item) =>
            item.id === 'learner' ? [] : [{ id: item.id }],
          )
          const referenceIndices = new Map<StudioPythonSourceInputId, number>(
            references.map((item, index) => [item.id, index]),
          )
          const projections = new Map<StudioPythonSourceInputId, NamespaceResult>()
          const declarations = new Map<StudioPythonSourceInputId, NamespaceResult>()
          // Explicit, attested native origins enable scoped/object identities.
          // A report without that evidence cannot gain SDK object types by name.
          const scoped = report.inputs.every((input) =>
            input.files.every((file) => file.structure?.bindings.origins !== undefined),
          )
          const project = (id: StudioPythonSourceInputId) => {
            const snapshot = batch.inputs.find((item) => item.id === id)?.snapshot
            if (!snapshot) throw new StudioPythonProjectCheckUnavailableError()
            const declared = declarations.get(id)
            const result = declared ?? projections.get(id)
            const prepared = declared ? declarationProjections.get(id) : undefined
            const projected = declared
              ? prepared
              : result
                ? namespaceProjections.get(id)
                : undefined
            if (
              result &&
              (!projected ||
                projected.receiptSha256 !== result.sdkReceiptSha256 ||
                sdkLeases.get(id)?.receipt.receiptSha256 !== result.sdkReceiptSha256)
            )
              throw new StudioPythonProjectCheckUnavailableError()
            return {
              entrypoint: snapshot.configuration.python.entrypoint,
              files: roleFiles(id),
              ...(projected ? { namespace: projected.namespace } : {}),
              ...(prepared ? { objectAnalysis: prepared.objects } : {}),
            }
          }
          const prepareFiles = () =>
            prepareStudioPythonFileRoles({
              current: project('learner'),
              references: references.map((item) => project(item.id)),
            })
          let fileRoles = prepareFiles()
          const resolvers = new Map<string, ReturnType<typeof prepareStudioPythonRoleResolution>>()
          const accessIdentities = new Map<
            StudioPythonSourceInputId,
            ReturnType<typeof prepareStudioPythonAccessIdentities>
          >()
          const importIdentities = new Map<
            StudioPythonSourceInputId,
            ReturnType<typeof prepareStudioPythonImportIdentities>
          >()
          const projection = async (id: StudioPythonSourceInputId) => {
            let result = projections.get(id)
            if (!result) {
              result = await resolveNamespace(id, [])
              projections.set(id, result)
            }
            return result
          }
          const ensureNamespaces = async () => {
            for (const input of report.inputs) {
              if (scoped && !declarations.has(input.id)) {
                const queries: ObjectIdentityRequest[] = roleFiles(input.id).flatMap((file) => [
                  ...(file.bindings.accesses?.items ?? []).map((access) => ({
                    file: file.path,
                    kind: 'access' as const,
                    access: access.id,
                  })),
                  ...[
                    ...new Set(
                      file.bindings.imports.flatMap((item) =>
                        item.kind === 'star' ? [] : [item.binding],
                      ),
                    ),
                  ].map((binding) => ({ file: file.path, kind: 'binding' as const, binding })),
                ])
                for (let offset = 0; offset < queries.length; offset += 1024) {
                  const result = await resolveNamespace(
                    input.id,
                    [],
                    undefined,
                    [],
                    [],
                    undefined,
                    queries.slice(offset, offset + 1024),
                  )
                  declarations.set(input.id, result)
                }
              }
              await projection(input.id)
            }
            fileRoles = prepareFiles()
            resolvers.clear()
            importIdentities.clear()
            accessIdentities.clear()
          }
          const storageFile = (path: string) => {
            const candidates = new Set<string>()
            for (const [index] of references.entries()) {
              if (!fileRoles.reached(index, path)) continue
              const target = fileRoles.target(index, path)
              if (!target) throw new StudioPythonProjectCheckUnavailableError()
              candidates.add(target)
            }
            const [target] = candidates
            if (candidates.size !== 1 || !target)
              throw new StudioPythonProjectCheckUnavailableError()
            return target
          }
          const identifyAccess = ({
            owner,
            file,
            access,
          }: {
            owner: number | null
            file: string
            access: string
          }): string | undefined => {
            const input = owner === null ? { id: 'learner' as const } : references[owner]
            if (!input) throw new StudioPythonProjectCheckUnavailableError()
            const original = owner === null ? file : fileRoles.modelFile(owner, file)
            if (!original) throw new StudioPythonProjectCheckUnavailableError()
            let identify = accessIdentities.get(input.id)
            if (!identify) {
              const data = project(input.id)
              identify = prepareStudioPythonAccessIdentities({
                files: data.files,
                namespace: data.namespace,
                ...(data.objectAnalysis ? { objectAnalysis: data.objectAnalysis } : {}),
                fileRole: (path) => (owner === null ? path : fileRoles.target(owner, path)),
                declarationRole: (request) => {
                  if (owner === null) return { file: request.file, binding: request.binding }
                  const role = fileRoles.target(owner, request.file)
                  if (!role) throw new StudioPythonProjectCheckUnavailableError()
                  const target = resolver({ ...request, file: role })
                  if (target.status !== 'mapped')
                    throw new StudioPythonProjectCheckUnavailableError()
                  return target
                },
              })
              accessIdentities.set(input.id, identify)
            }
            return identify(original, access)
          }
          const resolver = (request: StudioPythonRoleRequest): StudioPythonRoleTarget => {
            let resolve = resolvers.get(request.file)
            if (!resolve) {
              const current = roleFiles('learner').find((file) => file.path === request.file)
              resolve = prepareStudioPythonRoleResolution({
                current: current ? [current] : [],
                importIdentity: ({ owner, file, binding }) => {
                  const input = owner === null ? { id: 'learner' as const } : references[owner]
                  if (!input) throw new StudioPythonProjectCheckUnavailableError()
                  const original = owner === null ? file : fileRoles.modelFile(owner, file)
                  if (!original) throw new StudioPythonProjectCheckUnavailableError()
                  let identify = importIdentities.get(input.id)
                  if (!identify) {
                    const data = project(input.id)
                    identify = prepareStudioPythonImportIdentities({
                      files: data.files,
                      namespace: data.namespace,
                      ...(data.objectAnalysis ? { objectAnalysis: data.objectAnalysis } : {}),
                      fileRole: (path) => (owner === null ? path : fileRoles.target(owner, path)),
                      declarationRole: (request) => {
                        if (owner === null) return { file: request.file, binding: request.binding }
                        const role = fileRoles.target(owner, request.file)
                        if (!role) throw new StudioPythonProjectCheckUnavailableError()
                        const target = resolver({ ...request, file: role })
                        if (target.status !== 'mapped')
                          throw new StudioPythonProjectCheckUnavailableError()
                        return target
                      },
                    })
                    importIdentities.set(input.id, identify)
                  }
                  return identify(original, binding)
                },
                accessIdentity: identifyAccess,
                ...(scoped ? { scopedAccessIdentity: identifyAccess } : {}),
                references: references.map((input, index) => {
                  const path = fileRoles.modelFile(index, request.file)
                  if (!path) return []
                  const source = roleFiles(input.id).find((file) => file.path === path)
                  if (!source) throw new StudioPythonProjectCheckUnavailableError()
                  return [{ path: request.file, bindings: source.bindings }]
                }),
              })
              resolvers.set(request.file, resolve)
            }
            return resolve(request)
          }
          if (
            scoped &&
            report.inputs.some((input) =>
              roleFiles(input.id).some(
                (file) => file.bindings.imports.length || file.bindings.accesses?.items.length,
              ),
            )
          )
            await ensureNamespaces()
          for (const item of selections) {
            const select = () => {
              item.storageFile = storageFile(item.reference.file)
              if (item.reference.kind !== 'import') {
                const target = resolver({ ...item.reference, file: item.storageFile })
                if (target.status !== 'mapped') throw new StudioPythonProjectCheckUnavailableError()
                item.target = target
              }
            }
            try {
              select()
            } catch (error) {
              if (
                !(error instanceof StudioPythonFileNamespaceRequiredError) &&
                !(error instanceof StudioPythonImportIdentityRequiredError) &&
                !(error instanceof StudioPythonAccessIdentityRequiredError)
              )
                throw error
              await ensureNamespaces()
              select()
            }
          }
          const imports = selections.filter((item) => item.reference.kind === 'import')
          if (imports.length) await ensureNamespaces()
          const inspected = await projection('learner')
          const dependencies: SdkDependency[] = references.flatMap((input) => {
            const result = projections.get(input.id)
            return result ? [{ inputId: input.id, sdkReceiptSha256: result.sdkReceiptSha256 }] : []
          })
          const moduleIndices = new WeakMap<NamespaceResult, Map<string, string | undefined>>()
          const moduleForFile = (result: NamespaceResult, file: string) => {
            let index = moduleIndices.get(result)
            if (!index) {
              index = new Map()
              for (const module of result.modules) {
                if (module.source !== 'project' || module.file === null) continue
                index.set(module.file, index.has(module.file) ? undefined : module.module)
              }
              moduleIndices.set(result, index)
            }
            const module = index.get(file)
            if (!module) throw new StudioPythonProjectCheckUnavailableError()
            return module
          }
          if (imports.length) {
            // Index all reached candidates once. Do not compare every objective
            // against every binding or use matching names to break an API tie.
            const files = new Set(imports.map((item) => item.storageFile))
            const candidates = roleFiles('learner').flatMap((file) =>
              files.has(file.path)
                ? file.bindings.symbols
                    .filter((symbol) => symbol.scope === 's0')
                    .map((symbol) => ({ file: file.path, symbol }))
                : [],
            )
            if (!candidates.length || candidates.length > 1024)
              throw new StudioPythonProjectCheckUnavailableError()
            const current = await resolveNamespace(
              'learner',
              candidates.map(({ file, symbol }) => ({
                module: moduleForFile(inspected, file),
                path: [symbol.name],
              })),
            )
            type Symbol = RoleFile['bindings']['symbols'][number]
            const referenceRoots = new Map<
              StudioPythonSourceInputId,
              Map<string, { symbol: Symbol; file: string }>
            >()
            const referenceDeclarations = new Map<StudioPythonSourceInputId, Map<string, Symbol>>()
            for (const input of report.inputs) {
              if (input.id === 'learner') continue
              const roots = new Map<string, { symbol: Symbol; file: string }>()
              const declarations = new Map<string, Symbol>()
              for (const file of roleFiles(input.id))
                for (const symbol of file.bindings.symbols) {
                  declarations.set(canonicalJson([file.path, symbol.id, symbol.name]), symbol)
                  if (symbol.scope === 's0') {
                    const index = referenceIndices.get(input.id)
                    if (index === undefined) throw new StudioPythonProjectCheckUnavailableError()
                    const role = fileRoles.target(index, file.path)
                    if (role)
                      roots.set(canonicalJson([role, symbol.name]), { symbol, file: file.path })
                  }
                }
              referenceRoots.set(input.id, roots)
              referenceDeclarations.set(input.id, declarations)
            }
            const key = (
              lookup: NamespaceResult['lookups'][number],
              reference?: StudioPythonSourceInputId,
            ) => {
              if (lookup.status !== 'candidate') return undefined
              const value = lookup.value
              if (value.kind === 'external') return canonicalJson(['sdk', value.module, value.name])
              if (value.kind !== 'declaration') return undefined
              if (!reference) return canonicalJson(['project', value.file, value.binding])
              // Resolve declaration identity, not its current storage. The final
              // probe still reads the imported copy stored by the learner.
              const declaration = referenceDeclarations
                .get(reference)
                ?.get(canonicalJson([value.file, value.binding, value.name]))
              const kind = declaration?.kinds.includes('function')
                ? 'function'
                : declaration?.kinds.includes('class')
                  ? 'class'
                  : declaration?.kinds.includes('variable')
                    ? 'variable'
                    : undefined
              if (!kind) throw new StudioPythonProjectCheckUnavailableError()
              const index = referenceIndices.get(reference)
              const role = index === undefined ? undefined : fileRoles.target(index, value.file)
              if (!role) throw new StudioPythonProjectCheckUnavailableError()
              const mapped = resolver({ file: role, name: value.name, kind })
              if (mapped.status !== 'mapped') throw new StudioPythonProjectCheckUnavailableError()
              return canonicalJson(['project', mapped.file, mapped.binding])
            }
            const indexed = new Map<string, RoleBinding['target'][]>()
            for (const [index, candidate] of candidates.entries()) {
              const lookup = current.lookups[index]
              if (
                lookup?.status !== 'candidate' ||
                lookup.storage.file !== candidate.file ||
                lookup.storage.name !== candidate.symbol.name ||
                lookup.storage.binding !== candidate.symbol.id
              )
                continue
              const identity = key(lookup)
              if (!identity) continue
              const id = canonicalJson([candidate.file, identity])
              const group = indexed.get(id) ?? []
              group.push({
                status: 'mapped',
                file: candidate.file,
                name: candidate.symbol.name,
                binding: candidate.symbol.id,
              })
              indexed.set(id, group)
            }
            const identities = new Map<number, Set<string>>()
            const validImports = new Set<number>()
            for (const input of report.inputs) {
              if (input.id === 'learner') continue
              const selected = imports.flatMap((item) => {
                const witness = referenceRoots
                  .get(input.id)
                  ?.get(canonicalJson([item.storageFile, item.reference.name]))
                if (!witness) return []
                if (witness.symbol.kinds.includes('import')) validImports.add(item.lookupIndex)
                return [{ item, ...witness }]
              })
              if (!selected.length) continue
              const projected = await projection(input.id)
              const evidence = await resolveNamespace(
                input.id,
                selected.map(({ item, file }) => ({
                  module: moduleForFile(projected, file),
                  path: [item.reference.name],
                })),
              )
              if (evidence.sdkReceiptSha256 !== projected.sdkReceiptSha256)
                throw new StudioPythonProjectCheckUnavailableError()
              for (const [index, { item, symbol, file }] of selected.entries()) {
                const lookup = evidence.lookups[index]
                if (
                  lookup?.status !== 'candidate' ||
                  lookup.storage.file !== file ||
                  lookup.storage.name !== symbol.name ||
                  lookup.storage.binding !== symbol.id
                )
                  throw new StudioPythonProjectCheckUnavailableError()
                const identity = key(lookup, input.id)
                if (!identity) throw new StudioPythonProjectCheckUnavailableError()
                const group = identities.get(item.lookupIndex) ?? new Set<string>()
                group.add(identity)
                identities.set(item.lookupIndex, group)
              }
            }
            for (const item of imports) {
              const identitiesForRole = identities.get(item.lookupIndex)
              if (!validImports.has(item.lookupIndex) || identitiesForRole?.size !== 1)
                throw new StudioPythonProjectCheckUnavailableError()
              const [identity] = identitiesForRole
              const candidates = indexed.get(canonicalJson([item.storageFile, identity]))
              if (candidates?.length !== 1 || !candidates[0])
                throw new StudioPythonProjectCheckUnavailableError()
              item.target = candidates[0]
            }
          }
          const roles = selections.map(({ reference, target, lookupIndex }) => {
            if (!target) throw new StudioPythonProjectCheckUnavailableError()
            return { reference, target, lookupIndex }
          })
          const result = await resolveNamespace(
            'learner',
            selections.map(({ target, recipe }) => {
              if (!target) throw new StudioPythonProjectCheckUnavailableError()
              return {
                module: moduleForFile(inspected, target.file),
                path: [target.name],
                ...(recipe ? { probe: recipe } : {}),
              }
            }),
            roles,
            dependencies,
          )
          if (
            result.sdkReceiptSha256 !== inspected.sdkReceiptSha256 ||
            roles.some(({ target, lookupIndex }) => {
              const lookup = result.lookups[lookupIndex]
              return (
                lookup?.status !== 'candidate' ||
                lookup.storage.file !== target.file ||
                lookup.storage.name !== target.name ||
                lookup.storage.binding !== target.binding
              )
            })
          ) {
            await retire()
            throw new StudioPythonProjectCheckUnavailableError()
          }
          return result
        },
        async resolveMemberPaths(
          requested: readonly {
            file: string
            path: readonly string[]
            probe?: StudioPythonNamespaceProbeRecipe
          }[],
        ): Promise<NamespaceResult> {
          if (pending || closed) throw new StudioPythonProjectCheckUnavailableError()
          // Capture paths and recipes before the first await, including probe args.
          const requests = z
            .array(
              z.strictObject({
                file: StudioPortablePathSchema,
                path: z.array(StudioPythonPublicNameSchema).min(1).max(32),
                probe: StudioPythonNamespaceProbeRecipeSchema.optional(),
              }),
            )
            .min(1)
            .max(1024)
            .parse(
              copyStudioProjectJson(requested, {
                nodes: 200_000,
                textChars: 1024 * 1024,
                depth: 32,
              }),
            )
          try {
            // Refuse unsupported probes before capturing any private SDK namespace.
            await probeDeployment(
              'learner',
              requests.flatMap((item) => (item.probe ? [item.probe] : [])),
            )
            await prepareMemberSdks()
            for (const item of report.inputs) await resolveNamespace(item.id, [])
            const projects = () =>
              report.inputs.map((item) => {
                const target = batch.inputs.find((input) => input.id === item.id)?.snapshot
                const projected = namespaceProjections.get(item.id)
                if (
                  !target ||
                  !projected ||
                  sdkLeases.get(item.id)?.receipt.receiptSha256 !== projected.receiptSha256
                )
                  throw new StudioPythonProjectCheckUnavailableError()
                return {
                  id: item.id,
                  files: roleFiles(item.id),
                  namespace: projected.namespace,
                  entrypoint: target.configuration.python.entrypoint,
                  receipt: projected.receiptSha256,
                }
              })
            const inputs = projects()
            const references = inputs.filter((item) => item.id !== 'learner')
            const rootIndex = new Map<StudioPythonSourceInputId, Map<string, string | undefined>>()
            const symbolIndex = new Map<
              StudioPythonSourceInputId,
              Map<string, RoleFile['bindings']['symbols'][number]>
            >()
            for (const input of references) {
              const roots = new Map<string, string | undefined>()
              for (const module of input.namespace.modules()) {
                if (module.source !== 'project' || module.file === null) continue
                roots.set(module.file, roots.has(module.file) ? undefined : module.module)
              }
              rootIndex.set(input.id, roots)
              symbolIndex.set(
                input.id,
                new Map(
                  input.files.flatMap((file) =>
                    file.bindings.symbols
                      .filter((symbol) => symbol.scope === 's0')
                      .map((symbol) => [canonicalJson([file.path, symbol.id]), symbol] as const),
                  ),
                ),
              )
            }
            const roots: StudioPythonRoleRequest[] = []
            const queries = new Map<string, number>()
            const bindingQueries = new Map<string, number>()
            for (const input of references)
              for (const request of requests) {
                const modules = rootIndex.get(input.id)
                if (!modules?.has(request.file)) continue
                const module = modules.get(request.file)
                if (!module) throw new StudioPythonProjectCheckUnavailableError()
                const lookup = input.namespace.lookup({ module, path: request.path })
                if (lookup.status !== 'candidate') continue
                const storage = lookup.storage
                if (storage.file === null || storage.binding === null)
                  throw new StudioPythonProjectCheckUnavailableError()
                const symbol = symbolIndex
                  .get(input.id)
                  ?.get(canonicalJson([storage.file, storage.binding]))
                if (!symbol || symbol.name !== storage.name)
                  throw new StudioPythonProjectCheckUnavailableError()
                const kind = symbol.kinds.includes('function')
                  ? 'function'
                  : symbol.kinds.includes('class')
                    ? 'class'
                    : symbol.kinds.includes('import')
                      ? 'import'
                      : symbol.kinds.includes('variable')
                        ? 'variable'
                        : undefined
                if (!kind) throw new StudioPythonProjectCheckUnavailableError()
                const root: StudioPythonRoleRequest = {
                  file: storage.file,
                  name: symbol.name,
                  kind,
                }
                const key = canonicalJson(root)
                let index = queries.get(key)
                if (index === undefined) {
                  index = roots.length
                  queries.set(key, index)
                  roots.push(root)
                }
                bindingQueries.set(canonicalJson([input.id, storage.file, symbol.id]), index)
              }
            if (!roots.length || roots.length > 2048)
              throw new StudioPythonProjectCheckUnavailableError()
            const evidence: NamespaceResult[] = []
            const targets = new Map<number, RoleBinding['target']>()
            for (let offset = 0; offset < roots.length; offset += 1024) {
              const result = await consumer.resolveSymbols(
                roots.slice(offset, offset + 1024).map((symbol) => ({ symbol })),
              )
              evidence.push(result)
              for (const role of result.roles ?? [])
                targets.set(offset + role.lookupIndex, role.target)
            }
            await consumer.attest(evidence)
            // Resolve against the CURRENT leases after any SDK discovery required
            // by root roles. A capture replaced during discovery is not reused.
            const currentInputs = projects()
            const learner = currentInputs.find((item) => item.id === 'learner')
            const models = currentInputs.filter((item) => item.id !== 'learner')
            if (!learner) throw new StudioPythonProjectCheckUnavailableError()
            const files = prepareStudioPythonFileRoles({ current: learner, references: models })
            const resolve = prepareStudioPythonMemberRoles({
              current: learner,
              references: models,
              fileRole: (owner, file) => files.target(owner, file),
              declarationRole: (owner, request) => {
                const model = models[owner]
                const index = model
                  ? bindingQueries.get(canonicalJson([model.id, request.file, request.binding]))
                  : undefined
                const target = index === undefined ? undefined : targets.get(index)
                if (!target) throw new StudioPythonProjectCheckUnavailableError()
                return target
              },
            })
            const members = requests.map((reference, lookupIndex) => ({
              lookupIndex,
              reference: { file: reference.file, path: [...reference.path] },
              target: resolve({ file: reference.file, path: reference.path }),
            }))
            const dependencies = models.map((item) => ({
              inputId: z.enum(['initial', 'solution']).parse(item.id),
              sdkReceiptSha256: item.receipt,
            }))
            const result = await resolveNamespace(
              'learner',
              members.map((member, index) => ({
                ...member.target,
                ...(requests[index]?.probe ? { probe: requests[index].probe } : {}),
              })),
              undefined,
              dependencies,
              members,
            )
            if (
              result.sdkReceiptSha256 !== learner.receipt ||
              result.lookups.some((lookup, index) => {
                const member = members[index]
                return (
                  lookup.status !== 'candidate' ||
                  !member ||
                  lookup.access.module !== member.target.module ||
                  canonicalJson(lookup.access.path) !== canonicalJson(member.target.path)
                )
              })
            )
              throw new StudioPythonProjectCheckUnavailableError()
            await consumer.attest([...evidence, result])
            return result
          } catch (error) {
            await retire()
            throw error
          }
        },
        async attest(results: readonly NamespaceResult[]) {
          if (pending || closed || results.length > 1024)
            throw new StudioPythonProjectCheckUnavailableError()
          // Capture bounded JSON before any await. The same operation lock used
          // by resolve prevents replacement between checking a mapping and its
          // final live receipt. Retirement may cancel either operation.
          const copies = z
            .array(resultReceipt)
            .max(1024)
            .parse(
              copyStudioProjectJson(results, {
                nodes: 200_000,
                textChars: 4 * 1024 * 1024,
                depth: 64,
              }),
            )
          const operation = (async () => {
            for (const result of copies) {
              const { resultSha256, ...content } = result
              const issued = issuedResults.get(resultSha256)
              if (
                (result.sdkDependencies ?? []).some(
                  (dependency) =>
                    sdkLeases.get(dependency.inputId)?.receipt.receiptSha256 !==
                    dependency.sdkReceiptSha256,
                ) ||
                !issued ||
                issued.inputId !== result.inputId ||
                issued.sdkReceiptSha256 !== result.sdkReceiptSha256 ||
                sdkLeases.get(result.inputId)?.receipt.receiptSha256 !== result.sdkReceiptSha256 ||
                result.contextSha256 !== contextSha256 ||
                resultSha256 !== (await sha256Hex(canonicalJson(content)))
              )
                throw new StudioPythonProjectCheckUnavailableError()
            }
            await check()
            // A model can supply both initial and solution. Check each live owner once
            // in this fence only, with no receipt reuse across operations or requests.
            const receipts = await Promise.allSettled([
              source.attest(),
              ...Array.from(new Set(sdkLeases.values()), (lease) => lease.attest()),
            ])
            for (const result of receipts) if (result.status === 'rejected') throw result.reason
            await check()
            return { contextSha256 }
          })()
          pending = operation
          try {
            return await operation
          } finally {
            if (pending === operation) pending = undefined
          }
        },
        retire,
      }
      return consumer
    } catch (error) {
      await retire()
      throw error
    }
  }
}
