import {
  awaitWithSignal,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import {
  PYTHON_SDK_SERVICE_LIMITS as limits,
  type StudioPythonSdkScope,
  StudioPythonSdkScopeSchema,
  studioPythonSdkJobId,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReference,
} from '@sistemazero/core/studio/python-sdk-service'
import { z } from 'zod'
import type { PythonSdkJobResponse } from './python-sdk-job'

export interface PythonSdkJobNamespace {
  idFromName(name: string): { toString(): string }
  getByName(name: string): {
    open(raw: unknown): Promise<PythonSdkJobResponse>
    curate(raw: unknown): Promise<PythonSdkJobResponse>
    cancel(raw: unknown): Promise<PythonSdkJobResponse>
    receipt(raw: unknown, digest: string): Promise<PythonSdkJobResponse>
  }
}
const base = '/v1/python/sdk-curations'
export const isPythonSdkPath = (path: string) => path === base || path.startsWith(`${base}/`)
const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
/** Worker verifies the S2S token BEFORE this handler reads any metadata. */
export async function handlePythonSdkRequest(
  request: Request,
  options: {
    jobs: PythonSdkJobNamespace
    assertCurrent(): void
    limit(owner: string, kind: 'job' | 'transfer'): Promise<boolean>
    waitUntil(work: Promise<unknown>): void
  },
) {
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(180_000)])
  let scope: StudioPythonSdkScope | undefined,
    stub: ReturnType<PythonSdkJobNamespace['getByName']> | undefined
  let retiring = false
  const abort = () => {
    if (scope && stub && !retiring) options.waitUntil(stub.cancel(scope).catch(() => {}))
  }
  const check = () => {
    signal.throwIfAborted()
    options.assertCurrent()
  }
  try {
    const url = new URL(request.url)
    if (
      request.method !== 'POST' ||
      url.search ||
      ![base, `${base}/curate`, `${base}/remove`, `${base}/receipt`].includes(url.pathname)
    )
      return json(404, { ok: false, code: 'INVALID_REQUEST' })
    check()
    const raw = await readJsonBodyWithLimit(
      request,
      url.pathname === base ? limits.requestBytes + 4096 : 8192,
      signal,
    )
    check()
    const open = url.pathname === base ? await verifyStudioPythonSdkOpen(raw) : undefined
    const query =
      url.pathname === `${base}/receipt`
        ? z
            .strictObject({
              reference: z.unknown(),
              receiptSha256: z.string().regex(/^[a-f0-9]{64}$/),
            })
            .parse(raw)
        : undefined
    const reference =
      url.pathname === `${base}/curate`
        ? await verifyStudioPythonSdkReference(raw)
        : query
          ? await verifyStudioPythonSdkReference(query.reference)
          : undefined
    scope = open?.scope ?? reference?.scope ?? StudioPythonSdkScopeSchema.parse(raw)
    retiring = url.pathname === `${base}/remove`
    const owner = scope.owner
    if (
      !(await awaitWithSignal(
        () => options.limit(owner, open || url.pathname === `${base}/curate` ? 'job' : 'transfer'),
        signal,
      ))
    )
      return json(429, { ok: false, code: 'RATE_LIMITED' })
    check()
    stub = options.jobs.getByName(await studioPythonSdkJobId(scope))
    check()
    signal.addEventListener('abort', abort, { once: true })
    const selected = stub,
      capturedScope = scope
    const response = await awaitWithSignal(
      () =>
        open
          ? selected.open(open)
          : query && reference
            ? selected.receipt(reference, query.receiptSha256)
            : reference
              ? selected.curate(reference)
              : selected.cancel(capturedScope),
      signal,
    )
    check()
    if (new TextEncoder().encode(response.bodyJson).byteLength > limits.responseBytes)
      throw new Error('Resposta SDK excessiva.')
    return new Response(response.bodyJson, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    abort()
    const status = signal.aborted
      ? 408
      : error instanceof RequestBodyTooLargeError
        ? 413
        : error instanceof z.ZodError ||
            error instanceof SyntaxError ||
            error instanceof InvalidJsonBodyError
          ? 400
          : 503
    return json(status, {
      ok: false,
      code: signal.aborted ? 'REQUEST_RETIRED' : 'PYTHON_SDK_CURATION_UNAVAILABLE',
    })
  } finally {
    signal.removeEventListener('abort', abort)
    if (request.body && !request.bodyUsed) void request.body.cancel().catch(() => {})
  }
}
