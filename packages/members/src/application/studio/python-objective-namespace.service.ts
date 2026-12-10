import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { awaitWithSignal, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { StudioPythonMissionProbe } from '@sistemazero/core/studio/python-mission-observation'
import { prepareStudioPythonNamespace } from '@sistemazero/core/studio/python-namespace'
import { StudioPythonSdkNamespaceRequiredError } from '@sistemazero/core/studio/python-namespace-demand'
import {
  prepareStudioPythonNamespaceProbes,
  type StudioPythonNamespaceProbeRecipe,
  StudioPythonNamespaceProbeRecipeSchema,
} from '@sistemazero/core/studio/python-namespace-probe'
import {
  studioPythonDeploymentRoute,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import {
  PYTHON_PROJECT_MODULE_PROBES_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import { curateStudioPythonSdk } from '@sistemazero/core/studio/python-sdk-client'
import { StudioPythonSdkImportsSchema } from '@sistemazero/core/studio/python-sdk-curation'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from '@sistemazero/core/studio/python-sdk-curation-source'
import { createStudioPythonSdkRequest } from '@sistemazero/core/studio/python-sdk-service'
import {
  type StudioPythonSourceInputId,
  verifyStudioPythonSourceBatchReport,
} from '@sistemazero/core/studio/python-source-analysis'
import {
  prepareStudioPythonRoleResolution,
  type StudioPythonRoleRequest,
  type StudioPythonRoleTarget,
} from '@sistemazero/core/studio/python-symbol-roles'
import { z } from 'zod'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'
import type { PythonObjectiveSourceAnalysisService } from './python-objective-source-analysis.service'

const resultReceipt = z.strictObject({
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
})

type SourceService = Pick<PythonObjectiveSourceAnalysisService, 'analyze'>
type SdkLease = Awaited<ReturnType<typeof curateStudioPythonSdk>>
type Lookup = { module: string; path: readonly string[]; probe?: StudioPythonNamespaceProbeRecipe }
type RoleBinding = {
  lookupIndex: number
  reference: StudioPythonRoleRequest
  target: Extract<StudioPythonRoleTarget, { status: 'mapped' }>
}

type NamespaceResult = {
  version: 1
  inputId: StudioPythonSourceInputId
  contextSha256: string
  sdkReceiptSha256: string
  resultSha256: string
  modules: ReturnType<ReturnType<typeof prepareStudioPythonNamespace>['modules']>
  lookups: ReturnType<ReturnType<typeof prepareStudioPythonNamespace>['lookup']>[]
  probes?: { lookupIndex: number; probe: StudioPythonMissionProbe }[]
  roles?: RoleBinding[]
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
    const cancellation = new AbortController()
    const signal = AbortSignal.any([input.signal, cancellation.signal])
    const owner = createHash('sha256')
      .update(canonicalJson([input.accountId, input.userId]))
      .digest('hex')
    const source = await this.options.sourceAnalysis.analyze({
      ...input,
      signal,
      publicNamespace: true,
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
    let symbolResolver: ReturnType<typeof prepareStudioPythonRoleResolution> | undefined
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
        symbolResolver = undefined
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
      const curate = async (id: StudioPythonSourceInputId, names: string[]) => {
        const target = batch.inputs.find((item) => item.id === id)?.snapshot
        if (!target) throw new StudioPythonProjectCheckUnavailableError()
        const request = await createStudioPythonSdkRequest({
          version: 1,
          contextSha256,
          curatorSha256,
          target,
          imports: StudioPythonSdkImportsSchema.parse(names),
        })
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
        imports.set(id, [...names])
        await check()
        return lease
      }
      const resolveNamespace = async (
        id: StudioPythonSourceInputId,
        requested: readonly Lookup[],
        roles?: RoleBinding[],
      ) => {
        if (pending || closed) throw new StudioPythonProjectCheckUnavailableError()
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
          const deployment = recipeRequests.length ? await originalDeployment(id) : undefined
          if (
            deployment &&
            !deployment.distribution.features.includes(PYTHON_PROJECT_MODULE_PROBES_FEATURE)
          )
            throw new StudioPythonProjectCheckUnavailableError()
          const facts = new Map(analysis.files.map((file) => [file.path, file.structure?.bindings]))
          let lease = sdkLeases.get(id) ?? (await curate(id, []))
          for (;;) {
            await check()
            await lease.attest()
            try {
              const namespace = prepareStudioPythonNamespace({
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
              const content = {
                version: 1 as const,
                inputId: id,
                contextSha256,
                sdkReceiptSha256: lease.receipt.receiptSha256,
                modules: namespace.modules(),
                lookups: lookups.map((item) => namespace.lookup(item)),
                ...(probes.length ? { probes } : {}),
                ...(roles?.length ? { roles: structuredClone(roles) } : {}),
              }
              const resultSha256 = await sha256Hex(canonicalJson(content))
              await check()
              await lease.attest()
              await source.attest()
              await check()
              if (!issuedResults.has(resultSha256) && issuedResults.size >= 1024)
                throw new StudioPythonProjectCheckUnavailableError()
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
      return {
        contextSha256,
        resolve: (id: StudioPythonSourceInputId, requested: readonly Lookup[]) =>
          resolveNamespace(id, requested),
        async resolveSymbols(
          requests: readonly {
            symbol: StudioPythonRoleRequest
            probe?: StudioPythonNamespaceProbeRecipe
          }[],
        ) {
          if (pending || closed || requests.length < 1 || requests.length > 1024)
            throw new StudioPythonProjectCheckUnavailableError()
          if (!symbolResolver) {
            const roleFiles = (id: StudioPythonSourceInputId) => {
              const analysis = report.inputs.find((item) => item.id === id)
              if (analysis?.status !== 'passed')
                throw new StudioPythonProjectCheckUnavailableError()
              return analysis.files.map((file) => {
                if (!file.structure) throw new StudioPythonProjectCheckUnavailableError()
                return { path: file.path, bindings: file.structure.bindings }
              })
            }
            symbolResolver = prepareStudioPythonRoleResolution({
              current: roleFiles('learner'),
              references: report.inputs
                .filter((item) => item.id !== 'learner')
                .map((item) => roleFiles(item.id)),
            })
          }
          const selections = requests.map(({ symbol, probe }, lookupIndex) => {
            const reference = { file: symbol.file, name: symbol.name, kind: symbol.kind }
            const recipe =
              probe === undefined
                ? undefined
                : StudioPythonNamespaceProbeRecipeSchema.parse(copyStudioProjectJson(probe))
            const target = symbolResolver?.(reference)
            // Imported bindings and absent roles need the full program resolver.
            // Never guess their identity from a model spelling or load a module.
            if (reference.kind === 'import' || target?.status !== 'mapped')
              throw new StudioPythonProjectCheckUnavailableError()
            return { reference, target, recipe, lookupIndex }
          })
          // One import projection plus one batched result/probe preparation for
          // all criteria, rather than two full traversals per objective.
          const inspected = await resolveNamespace('learner', [])
          const modulesByFile = new Map<string, typeof inspected.modules>()
          for (const module of inspected.modules) {
            if (module.source !== 'project' || module.file === null) continue
            const group = modulesByFile.get(module.file) ?? []
            group.push(module)
            modulesByFile.set(module.file, group)
          }
          const lookups = selections.map(({ target, recipe }) => {
            const modules = modulesByFile.get(target.file)
            if (modules?.length !== 1) throw new StudioPythonProjectCheckUnavailableError()
            const module = modules[0]
            if (!module) throw new StudioPythonProjectCheckUnavailableError()
            return {
              module: module.module,
              path: [target.name],
              ...(recipe ? { probe: recipe } : {}),
            }
          })
          const result = await resolveNamespace(
            'learner',
            lookups,
            selections.map(({ reference, target, lookupIndex }) => ({
              reference,
              target,
              lookupIndex,
            })),
          )
          if (
            selections.some(({ target, lookupIndex }) => {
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
            await source.attest()
            for (const lease of sdkLeases.values()) await lease.attest()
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
    } catch (error) {
      await retire()
      throw error
    }
  }
}
