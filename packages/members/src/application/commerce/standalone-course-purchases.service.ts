import {
  type StandaloneCoursePurchase,
  StandaloneCoursePurchasesRequestSchema,
  type StandaloneCoursePurchasesResponse,
  StandaloneCoursePurchasesResponseSchema,
} from '@sistemazero/core/family-commerce'
import type { StandaloneCoursePurchaseReader } from '../../domain/ports/standalone-course-purchases.port'

/**
 * Cursos avulsos dos adultos da família, um por pagamento (a origem do crédito do curso). Quem
 * pede é o funil, que já conferiu no Auth que as contas são os adultos confirmados da família.
 * O prazo de um pagamento com vários cursos é o maior fim; um vitalício deixa o prazo em aberto.
 */
export class StandaloneCoursePurchasesService {
  constructor(
    private readonly deps: { reader: StandaloneCoursePurchaseReader; clock: () => Date },
  ) {}

  async list(input: unknown): Promise<StandaloneCoursePurchasesResponse> {
    const { accountIds } = StandaloneCoursePurchasesRequestSchema.parse(input)
    const asOf = this.deps.clock()
    const rows = await this.deps.reader.listActive([...new Set(accountIds)], asOf)
    const byPayment = new Map<string, StandaloneCoursePurchase>()
    for (const row of rows) {
      const key = `${row.accountId}:${row.paymentId}`
      const end = row.expiresAt === null ? null : row.expiresAt.toISOString()
      const current = byPayment.get(key)
      if (!current) {
        byPayment.set(key, {
          paymentId: row.paymentId,
          accountId: row.accountId,
          offerId: row.offerId,
          offerSlug: row.offerSlug,
          name: row.name,
          accessEndsAt: end,
        })
        continue
      }
      const accessEndsAt =
        current.accessEndsAt === null || end === null
          ? null
          : end > current.accessEndsAt
            ? end
            : current.accessEndsAt
      byPayment.set(key, { ...current, accessEndsAt })
    }
    return StandaloneCoursePurchasesResponseSchema.parse({
      asOf: asOf.toISOString(),
      courses: [...byPayment.values()].sort(
        (a, b) => a.accountId.localeCompare(b.accountId) || a.paymentId.localeCompare(b.paymentId),
      ),
    })
  }
}
