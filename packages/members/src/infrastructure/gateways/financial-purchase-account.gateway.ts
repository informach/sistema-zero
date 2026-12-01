import { awaitWithSignal, readBoundedJsonResponse } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import type { FinancialPurchaseAccountPort } from '../../domain/ports/financial-purchase-account.port'

const responseSchema = z.object({
  users: z
    .array(
      z.object({
        id: IdentityUuidSchema,
        status: z.enum(['active', 'pending', 'suspended', 'blocked']),
      }),
    )
    .max(1),
})

/** Reuses Auth's existing token-protected batch lookup; never creates an account or infers status. */
export class FinancialPurchaseAccountGateway implements FinancialPurchaseAccountPort {
  private readonly base: string
  private readonly token: string
  private readonly timeoutMs: number
  private readonly doFetch: (input: string | URL, init?: RequestInit) => Promise<Response>

  constructor(input: {
    baseUrl: string
    internalToken: string
    timeoutMs?: number
    fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
  }) {
    const base = new URL(input.baseUrl)
    this.timeoutMs = input.timeoutMs ?? 5000
    if (
      !['http:', 'https:'].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      base.pathname !== '/' ||
      input.internalToken.length < 16 ||
      !Number.isInteger(this.timeoutMs) ||
      this.timeoutMs < 1 ||
      this.timeoutMs > 8000
    )
      throw new FinancialSourceUnavailableError()
    this.base = base.origin
    this.token = input.internalToken
    this.doFetch = input.fetchImpl ?? fetch
  }

  async isActive(accountId: string, options?: { signal?: AbortSignal }): Promise<boolean> {
    const id = IdentityUuidSchema.safeParse(accountId)
    if (!id.success) throw new FinancialSourceUnavailableError()
    const controller = new AbortController(),
      signal = options?.signal
        ? AbortSignal.any([options.signal, controller.signal])
        : controller.signal,
      timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const response = await awaitWithSignal(
        () =>
          this.doFetch(`${this.base}/auth/internal/users/emails`, {
            method: 'POST',
            body: JSON.stringify({ ids: [id.data] }),
            headers: {
              'content-type': 'application/json',
              'x-internal-token': this.token,
              'cache-control': 'no-store',
            },
            redirect: 'error',
            cache: 'no-store',
            signal,
          }),
        signal,
        (late) => {
          void late.body?.cancel().catch(() => {})
        },
      )
      if (response.status !== 200) {
        void response.body?.cancel().catch(() => {})
        throw new FinancialSourceUnavailableError()
      }
      const parsed = responseSchema.safeParse(await readBoundedJsonResponse(response, 4096, signal))
      signal.throwIfAborted()
      if (!parsed.success) throw new FinancialSourceUnavailableError()
      const account = parsed.data.users[0]
      if (account && account.id !== id.data) throw new FinancialSourceUnavailableError()
      return account?.status === 'active'
    } catch {
      throw new FinancialSourceUnavailableError()
    } finally {
      clearTimeout(timer)
    }
  }
}
