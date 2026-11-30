import {
  FINANCIAL_SOURCE_MAX_BYTES,
  type FinancialSourceRefreshRequest,
  FinancialSourceRefreshRequestSchema,
  verifyFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import { awaitWithSignal, readBoundedJsonResponse } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import type { FinancialSourceRefreshPort } from '../../domain/ports/financial-source-refresh.port'

interface Options {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  clock?: () => Date
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}

const path = '/funnel/internal/financial-source-refresh'

/** Uses Members' own HMAC; Funnel checks the real buyer before using its Payments credential. */
export class FinancialSourceRefreshGateway implements FinancialSourceRefreshPort {
  private readonly base: string
  private readonly timeoutMs: number

  constructor(private readonly options: Options) {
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

  async refresh(
    input: FinancialSourceRefreshRequest,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ) {
    const parsed = FinancialSourceRefreshRequestSchema.safeParse(input)
    const expectedConsumerId = context.expectedConsumerId
    if (
      !parsed.success ||
      !expectedConsumerId ||
      parsed.data.reference.consumerId !== expectedConsumerId
    )
      throw new FinancialSourceUnavailableError()
    const request = parsed.data
    const body = JSON.stringify(request)
    if (new TextEncoder().encode(body).byteLength > 4096)
      throw new FinancialSourceUnavailableError()
    const timestamp = Math.floor(Date.now() / 1000)
    const signature = signHmac(
      this.options.hmacSecret,
      canonicalHmacMessage({ method: 'POST', path, body }),
      timestamp,
    )
    const controller = new AbortController()
    const signal = context.signal
      ? AbortSignal.any([context.signal, controller.signal])
      : controller.signal
    const timer = setTimeout(
      () => controller.abort(new DOMException('financial refresh timeout', 'TimeoutError')),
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
      const observation = await readBoundedJsonResponse(
        response,
        FINANCIAL_SOURCE_MAX_BYTES + 4096,
        signal,
      )
      const verified = await verifyFinancialSourceObservation(observation, {
        requested: request.reference,
        expectedConsumerId,
        clock: this.options.clock ?? (() => new Date()),
      })
      signal.throwIfAborted()
      if (verified.snapshot.facts.purchaseContract?.id !== request.contractId)
        throw new FinancialSourceUnavailableError()
      return verified
    } catch {
      throw new FinancialSourceUnavailableError()
    } finally {
      clearTimeout(timer)
    }
  }
}
