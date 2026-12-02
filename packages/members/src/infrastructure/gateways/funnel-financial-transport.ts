import { awaitWithSignal, readBoundedJsonResponse } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'

export interface FunnelFinancialTransportOptions {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  clock?: () => Date
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}
type Path =
  | '/funnel/internal/financial-source-refresh'
  | '/funnel/internal/financial-source-recovery'

/** Shared bounded transport. Each adapter must separately check its own semantic response. */
export class FunnelFinancialTransport {
  private readonly base: string
  private readonly timeoutMs: number

  constructor(private readonly options: FunnelFinancialTransportOptions) {
    this.options = { ...options }
    const url = new URL(options.gatewayUrl)
    this.timeoutMs = options.timeoutMs ?? 12_000
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/' ||
      options.hmacSecret.length < 16 ||
      !Number.isInteger(this.timeoutMs) ||
      this.timeoutMs < 1 ||
      this.timeoutMs > 12_000
    )
      throw new Error('Configuração interna da conferência financeira inválida.')
    this.base = url.origin
  }

  async request<T>(
    path: Path,
    input: unknown,
    maxResponseBytes: number,
    read: (raw: unknown) => T | Promise<T>,
    parentSignal?: AbortSignal,
  ): Promise<T> {
    if (parentSignal?.aborted) throw new FinancialSourceUnavailableError()
    const body = JSON.stringify(input)
    if (new TextEncoder().encode(body).byteLength > 4096)
      throw new FinancialSourceUnavailableError()
    const timestamp = Math.floor(Date.now() / 1000),
      signature = signHmac(
        this.options.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path, body }),
        timestamp,
      )
    const controller = new AbortController(),
      signal = parentSignal ? AbortSignal.any([parentSignal, controller.signal]) : controller.signal
    const timer = setTimeout(
      () => controller.abort(new DOMException('financial request timeout', 'TimeoutError')),
      this.timeoutMs,
    )
    try {
      const response = await awaitWithSignal(
        () =>
          (this.options.fetchImpl ?? fetch)(this.base + path, {
            method: 'POST',
            body,
            headers: {
              'content-type': 'application/json',
              'x-consumer-id': 'members',
              'x-signature': `t=${timestamp},v1=${signature}`,
            },
            redirect: 'error',
            cache: 'no-store',
            signal,
          }),
        signal,
        (lateResponse) => {
          void lateResponse.body?.cancel().catch(() => {})
        },
      )
      if (response.status !== 200) {
        void response.body?.cancel().catch(() => {})
        throw new FinancialSourceUnavailableError()
      }
      const raw = await readBoundedJsonResponse(response, maxResponseBytes, signal)
      const result = await awaitWithSignal(() => Promise.resolve(read(raw)), signal)
      signal.throwIfAborted()
      return result
    } catch {
      throw new FinancialSourceUnavailableError()
    } finally {
      clearTimeout(timer)
    }
  }
}
