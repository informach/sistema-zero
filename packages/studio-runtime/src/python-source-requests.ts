import {
  awaitWithSignal,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS } from '@sistemazero/core/studio/python-source-analysis'
import {
  PYTHON_SOURCE_SERVICE_LIMITS,
  type StudioPythonSourceScope,
  StudioPythonSourceScopeSchema,
  studioPythonSourceJobId,
  studioPythonSourceScope,
  verifyStudioPythonSourceOpen,
  verifyStudioPythonSourceReference,
} from '@sistemazero/core/studio/python-source-service'
import { z } from 'zod'
import { PythonInputError } from './python-inputs'
import type { PythonSourceJobResponse } from './python-source-job'

export interface PythonSourceJobNamespace {
  idFromName(name: string): { toString(): string }
  getByName(name: string): {
    open(raw: unknown): Promise<PythonSourceJobResponse>
    upload(raw: unknown, hash: string, bytes: Uint8Array): Promise<PythonSourceJobResponse>
    analyze(raw: unknown): Promise<PythonSourceJobResponse>
    cancel(raw: unknown): Promise<PythonSourceJobResponse>
    receipt(raw: unknown, digest: string): Promise<PythonSourceJobResponse>
  }
}
export const PYTHON_SOURCE_REFERENCE_HEADER = 'X-Studio-Python-Source'
const base = '/v1/python/source-inputs'
export const isPythonSourcePath = (path: string) => path === base || path.startsWith(`${base}/`)
const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
/** Only called AFTER the Worker's S2S token check. Never shares project/preview storage. */
export async function handlePythonSourceRequest(
  request: Request,
  options: {
    jobs: PythonSourceJobNamespace
    assertCurrent(): void
    limit(owner: string, kind: 'job' | 'transfer'): Promise<boolean>
    waitUntil(pending: Promise<unknown>): void
  },
) {
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(180_000)])
  let scope: StudioPythonSourceScope | undefined
  let stub: ReturnType<PythonSourceJobNamespace['getByName']> | undefined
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
    const upload = new RegExp(`^${base}/upload/([a-f0-9]{64})$`).exec(url.pathname)
    if (
      request.method !== 'POST' ||
      url.search ||
      (!upload &&
        ![base, `${base}/analyze`, `${base}/remove`, `${base}/receipt`].includes(url.pathname))
    )
      return json(404, { ok: false, code: 'INVALID_REQUEST' })
    check()
    const raw = upload
      ? (() => {
          const header = request.headers.get(PYTHON_SOURCE_REFERENCE_HEADER)
          if (!header || header.length > 4096)
            throw new PythonInputError(400, 'Referência privada inválida.')
          return JSON.parse(header) as unknown
        })()
      : await readJsonBodyWithLimit(
          request,
          url.pathname === base ? PYTHON_SOURCE_SERVICE_LIMITS.openBytes : 8192,
          signal,
        )
    check()
    const open = url.pathname === base ? await verifyStudioPythonSourceOpen(raw) : undefined
    const reference =
      upload || url.pathname === `${base}/analyze`
        ? await verifyStudioPythonSourceReference(raw)
        : undefined
    const receipt =
      url.pathname === `${base}/receipt` &&
      raw &&
      typeof raw === 'object' &&
      'reference' in raw &&
      'receiptSha256' in raw
        ? raw
        : undefined
    const receiptRef = receipt
      ? await verifyStudioPythonSourceReference(receipt.reference)
      : undefined
    scope = open
      ? studioPythonSourceScope(open)
      : (reference?.scope ?? receiptRef?.scope ?? StudioPythonSourceScopeSchema.parse(raw))
    retiring = url.pathname === `${base}/remove`
    if (
      !(await awaitWithSignal(
        () =>
          options.limit(
            scope!.owner,
            open || url.pathname === `${base}/analyze` ? 'job' : 'transfer',
          ),
        signal,
      ))
    )
      return json(429, { ok: false, code: 'RATE_LIMITED' })
    check()
    stub = options.jobs.getByName(await studioPythonSourceJobId(scope))
    check()
    signal.addEventListener('abort', abort, { once: true })
    let response: PythonSourceJobResponse
    if (open) response = await awaitWithSignal(() => stub!.open(open), signal)
    else if (reference && upload) {
      if (!request.body) throw new PythonInputError(400, 'Fonte privada ausente.')
      const reader = request.body.getReader()
      let length = 0
      const bytes = new Uint8Array(STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.sourceBytes)
      try {
        for (;;) {
          const next = await awaitWithSignal(() => reader.read(), signal)
          check()
          if (next.done) break
          if (length + next.value.byteLength > bytes.byteLength)
            throw new PythonInputError(413, 'Fonte privada excessiva.')
          bytes.set(next.value, length)
          length += next.value.byteLength
        }
      } finally {
        void reader.cancel().catch(() => {})
        reader.releaseLock()
      }
      check()
      response = await awaitWithSignal(
        () => stub!.upload(reference, upload[1]!, bytes.slice(0, length)),
        signal,
      )
    } else if (reference) response = await awaitWithSignal(() => stub!.analyze(reference), signal)
    else if (
      receipt &&
      receiptRef &&
      typeof receipt.receiptSha256 === 'string' &&
      /^[a-f0-9]{64}$/.test(receipt.receiptSha256)
    )
      response = await awaitWithSignal(
        () => stub!.receipt(receiptRef, receipt.receiptSha256 as string),
        signal,
      )
    else if (retiring) response = await awaitWithSignal(() => stub!.cancel(scope!), signal)
    else return json(400, { ok: false, code: 'INVALID_REQUEST' })
    check()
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
    const status =
      error instanceof PythonInputError
        ? error.status
        : signal.aborted
          ? 408
          : error instanceof RequestBodyTooLargeError
            ? 413
            : error instanceof z.ZodError ||
                error instanceof InvalidJsonBodyError ||
                error instanceof SyntaxError
              ? 400
              : 503
    return json(status, {
      ok: false,
      code: signal.aborted ? 'REQUEST_RETIRED' : 'PYTHON_SOURCE_ANALYSIS_UNAVAILABLE',
    })
  } finally {
    signal.removeEventListener('abort', abort)
    if (request.body && !request.bodyUsed) void request.body.cancel().catch(() => {})
  }
}
