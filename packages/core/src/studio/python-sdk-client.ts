import { z } from 'zod'
import { canonicalJson } from '../creations/content-fingerprint'
import { awaitWithSignal, readJsonBodyWithLimit } from '../http'
import { StudioPythonNamespaceSdkSchema } from './python-namespace-sdk'
import { StudioPythonRuntimeError } from './python-runtime-client'
import {
  PYTHON_SDK_SERVICE_LIMITS as limits,
  type StudioPythonSdkRequest,
  StudioPythonSdkScopeSchema,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReceipt,
  verifyStudioPythonSdkReference,
  verifyStudioPythonSdkRequest,
} from './python-sdk-service'

/** Private server lease only. No browser reports, model bytes or grants are inputs. */
export async function curateStudioPythonSdk(options: {
  request: unknown
  owner: string
  requestId: string
  executionId: string
  issuedAt: number
  runtimeUrl: string
  runtimeToken: string
  signal: AbortSignal
  authorize(request: StudioPythonSdkRequest, signal: AbortSignal): Promise<void>
  fetchImpl?: (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>
  cleanupFailed?(): void
}) {
  const {
    owner,
    requestId,
    executionId,
    issuedAt,
    runtimeUrl,
    runtimeToken,
    signal: callerSignal,
    authorize,
    cleanupFailed,
  } = options
  const configuredFetch = options.fetchImpl ?? fetch
  const request = await verifyStudioPythonSdkRequest(options.request)
  const scope = StudioPythonSdkScopeSchema.parse({
    owner,
    requestId,
    executionId,
    issuedAt,
    expiresAt: issuedAt + limits.lifetimeMs,
    requestSha256: request.requestSha256,
    runtimeSelection: request.target.configuration.runtime,
  })
  const open = await verifyStudioPythonSdkOpen({ version: 1, scope, request })
  const url = new URL(runtimeUrl)
  if (
    !runtimeToken ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/' ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
  )
    throw new StudioPythonRuntimeError(503, 'Serviço privado SDK não configurado.')
  const base = `${url.origin}/v1/python/sdk-curations`
  const operationSignal = AbortSignal.any([
    callerSignal,
    AbortSignal.timeout(180_000),
    AbortSignal.timeout(Math.max(1, scope.expiresAt - Date.now())),
  ])
  let retirement: Promise<void> | undefined,
    retired = false
  async function check(signal = operationSignal) {
    signal.throwIfAborted()
    if (retired) throw new StudioPythonRuntimeError(410, 'A curadoria privada foi retirada.')
    await awaitWithSignal(() => authorize(structuredClone(request), signal), signal)
    signal.throwIfAborted()
    if (retired) throw new StudioPythonRuntimeError(410, 'A curadoria privada foi retirada.')
  }
  async function exchange(
    path: '' | '/curate' | '/receipt' | '/remove',
    body: unknown,
    signal: AbortSignal,
    maximum: number,
  ) {
    const response = await awaitWithSignal(
      () =>
        configuredFetch(`${base}${path}`, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          signal,
          headers: { Authorization: `Bearer ${runtimeToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      signal,
      (late) => {
        void late.body?.cancel(signal.reason).catch(() => {})
      },
    )
    const raw: unknown = await readJsonBodyWithLimit(response, maximum, signal)
    if (!response.ok)
      throw new StudioPythonRuntimeError(
        response.status,
        'A curadoria privada não concluiu esta revisão.',
      )
    return raw
  }
  const retire = () => {
    if (retirement) return retirement
    const pending = (async () => {
      // Cleanup outlives caller cancellation and permission withdrawal.
      const raw = await exchange('/remove', scope, AbortSignal.timeout(10_000), 4096)
      z.strictObject({
        ok: z.literal(true),
        retired: z.literal(true),
        cleanupConfirmed: z.literal(true),
      }).parse(raw)
      retired = true
    })().catch(() => {
      if (retirement === pending) retirement = undefined
      cleanupFailed?.()
      throw new StudioPythonRuntimeError(
        503,
        'Não consegui confirmar o encerramento da curadoria privada.',
        'PYTHON_CLEANUP_PENDING',
      )
    })
    retirement = pending
    return pending
  }
  async function send(
    path: '' | '/curate' | '/receipt',
    body: unknown,
    maximum: number,
    signal = operationSignal,
  ) {
    await check(signal)
    const raw = await exchange(path, body, signal, maximum)
    await check(signal)
    return raw
  }
  let attempted = false,
    accepted = false
  try {
    await check()
    attempted = true
    const admitted = z
      .strictObject({ ok: z.literal(true), input: z.unknown() })
      .parse(await send('', open, 8192))
    const reference = await verifyStudioPythonSdkReference(admitted.input)
    if (canonicalJson(reference.scope) !== canonicalJson(scope))
      throw new StudioPythonRuntimeError(502, 'A curadoria pertence a outro contexto.')
    const result = z
      .strictObject({ ok: z.literal(true), sdk: z.unknown(), receipt: z.unknown() })
      .parse(await send('/curate', reference, limits.responseBytes))
    const sdk = StudioPythonNamespaceSdkSchema.parse(result.sdk)
    const receipt = await verifyStudioPythonSdkReceipt(result.receipt, request, sdk)
    if (canonicalJson(receipt.reference) !== canonicalJson(reference))
      throw new StudioPythonRuntimeError(502, 'O comprovante pertence a outra geração.')
    const expected = canonicalJson(receipt)
    const attest = async () => {
      const signal = AbortSignal.any([
        callerSignal,
        AbortSignal.timeout(30_000),
        AbortSignal.timeout(Math.max(1, scope.expiresAt - Date.now())),
      ])
      const raw = z
        .strictObject({ ok: z.literal(true), receipt: z.unknown() })
        .parse(
          await send('/receipt', { reference, receiptSha256: receipt.receiptSha256 }, 8192, signal),
        )
      const current = await verifyStudioPythonSdkReceipt(raw.receipt, request, sdk)
      if (canonicalJson(current) !== expected)
        throw new StudioPythonRuntimeError(502, 'O comprovante atestado foi alterado.')
      await check(signal)
      return current
    }
    await attest()
    await check()
    accepted = true
    return { sdk, receipt: structuredClone(receipt), attest, retire }
  } finally {
    if (attempted && !accepted) await retire()
  }
}
