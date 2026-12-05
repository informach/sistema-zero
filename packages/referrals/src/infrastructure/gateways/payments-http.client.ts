import type { PaymentSnapshot, PaymentsClient } from '../../domain/ports/clients.port'

/**
 * Cliente da rota interna S2S do payments (`GET /payments/internal/payments/:id`,
 * auth = x-internal-token; private networking, sem gateway) — porte fiel do
 * client do fiscal. Parse defensivo: campo faltando → erro alto (drift de
 * contrato não vira conversão errada).
 */
export class PaymentsHttpClient implements PaymentsClient {
  constructor(
    private readonly opts: { baseUrl: string; internalToken?: string; timeoutMs: number },
  ) {}

  async getSubscriptionCreatedAt(subscriptionId: string): Promise<Date | null> {
    const res = await fetch(
      `${this.opts.baseUrl}/payments/internal/subscriptions/${encodeURIComponent(subscriptionId)}`,
      {
        headers: this.opts.internalToken ? { 'x-internal-token': this.opts.internalToken } : {},
        signal: AbortSignal.timeout(this.opts.timeoutMs),
      },
    )
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`payments respondeu ${res.status}`)
    const body = (await res.json()) as Record<string, unknown>
    const createdAt = new Date(expectString(body, 'createdAt'))
    if (!Number.isFinite(createdAt.getTime()))
      throw new Error('payments: data da assinatura inválida')
    return createdAt
  }

  async readPaidHistory(input: {
    email: string
    before: Date
    excludePaymentId: string
  }): Promise<{ offerIds: string[]; hasFamilyBase: boolean }> {
    const query = new URLSearchParams({
      email: input.email,
      before: input.before.toISOString(),
      exclude: input.excludePaymentId,
    })
    const res = await fetch(
      `${this.opts.baseUrl}/payments/internal/customers/paid-offers?${query}`,
      {
        headers: this.opts.internalToken ? { 'x-internal-token': this.opts.internalToken } : {},
        signal: AbortSignal.timeout(this.opts.timeoutMs),
      },
    )
    // Sem a rota (payments antigo) ou fora do ar: falha alta, a entrega volta. Nunca "sem
    // histórico", que pagaria bônus a quem já assinou antes.
    if (!res.ok) throw new Error(`payments respondeu ${res.status}`)
    const body = (await res.json()) as Record<string, unknown>
    if (!Array.isArray(body.offerIds) || body.offerIds.some((id) => typeof id !== 'string'))
      throw new Error('payments: offerIds ausente/inválido na resposta')
    if (typeof body.hasFamilyBase !== 'boolean')
      throw new Error('payments: histórico da base familiar ausente/inválido')
    return { offerIds: body.offerIds as string[], hasFamilyBase: body.hasFamilyBase }
  }

  async getPayment(paymentId: string): Promise<PaymentSnapshot | null> {
    const res = await fetch(
      `${this.opts.baseUrl}/payments/internal/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: this.opts.internalToken ? { 'x-internal-token': this.opts.internalToken } : {},
        signal: AbortSignal.timeout(this.opts.timeoutMs),
      },
    )
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`payments respondeu ${res.status}`)

    const body = (await res.json()) as Record<string, unknown>
    const id = expectString(body, 'id')
    const status = expectString(body, 'status')
    // bigint não é JSON: aceitar number aqui arredondaria valores altos.
    const amountInCents = parseCents(body.amountInCents)
    // Ausente = Payments anterior à devolução parcial (nenhuma existe lá); torto não vira zero.
    const partialRefundedInCents =
      body.partialRefundedAmountInCents === undefined
        ? 0n
        : parseCents(body.partialRefundedAmountInCents, 'partialRefundedAmountInCents')

    const customer = (body.customer ?? null) as PaymentSnapshot['customer']
    const metadata = (body.metadata ?? {}) as Record<string, unknown>
    const paidAt = typeof body.paidAt === 'string' ? new Date(body.paidAt) : null
    const subscriptionId = typeof body.subscriptionId === 'string' ? body.subscriptionId : null

    return {
      id,
      status,
      amountInCents,
      partialRefundedInCents,
      paidAt,
      customer,
      metadata,
      subscriptionId,
    }
  }
}

function expectString(body: Record<string, unknown>, field: string): string {
  const value = body[field]
  if (typeof value !== 'string')
    throw new Error(`payments: campo ${field} ausente/inválido na view`)
  return value
}

function parseCents(value: unknown, field = 'amountInCents'): bigint {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new Error(`payments: ${field} deve ser uma string inteira na view`)
  }
  return BigInt(value)
}
