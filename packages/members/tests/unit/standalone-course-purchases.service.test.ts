import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { StandaloneCoursePurchasesService } from '../../src/application/commerce/standalone-course-purchases.service'
import type { StandaloneCourseEntitlementRow } from '../../src/domain/ports/standalone-course-purchases.port'

const NOW = new Date('2026-12-04T12:00:00.000Z')

function service(rows: StandaloneCourseEntitlementRow[], seen: unknown[] = []) {
  return new StandaloneCoursePurchasesService({
    clock: () => NOW,
    reader: {
      async listActive(accountIds, now) {
        seen.push({ accountIds, now })
        return rows
      },
    },
  })
}

describe('proposta Família: cursos avulsos dos adultos (origem do crédito do curso)', () => {
  test('um item por pagamento, com o maior fim; vitalício deixa o prazo em aberto', async () => {
    const [a, b] = [randomUUID(), randomUUID()].sort() as [string, string]
    const row = (
      over: Partial<StandaloneCourseEntitlementRow>,
    ): StandaloneCourseEntitlementRow => ({
      paymentId: 'pay-1',
      accountId: a,
      offerId: null,
      offerSlug: 'curso',
      name: 'Curso',
      expiresAt: null,
      ...over,
    })
    const seen: unknown[] = []
    const result = await service(
      [
        row({ paymentId: 'pay-2', expiresAt: new Date('2027-01-01T00:00:00.000Z') }),
        row({ paymentId: 'pay-2', expiresAt: new Date('2027-06-01T00:00:00.000Z') }),
        row({ paymentId: 'pay-1', expiresAt: new Date('2027-02-01T00:00:00.000Z') }),
        row({ paymentId: 'pay-1', expiresAt: null }),
        row({ accountId: b, paymentId: 'pay-0' }),
      ],
      seen,
    ).list({ accountIds: [b, a] })
    expect(seen).toEqual([{ accountIds: [b, a], now: NOW }])
    expect(result.asOf).toBe(NOW.toISOString())
    expect(result.courses.map((c) => [c.accountId, c.paymentId, c.accessEndsAt])).toEqual([
      [a, 'pay-1', null],
      [a, 'pay-2', '2027-06-01T00:00:00.000Z'],
      [b, 'pay-0', null],
    ])
  })

  test('contas repetidas são lidas uma vez; corpo fora do contrato é recusado', async () => {
    const id = randomUUID()
    const seen: unknown[] = []
    await service([], seen).list({ accountIds: [id, id] })
    expect(seen).toEqual([{ accountIds: [id], now: NOW }])
    for (const body of [
      {},
      { accountIds: [] },
      { accountIds: ['nao-e-uuid'] },
      { accountIds: [randomUUID(), randomUUID(), randomUUID()] },
      { accountIds: [id], familyId: randomUUID() },
    ]) {
      const error = await service([])
        .list(body)
        .then(
          () => null,
          (e: unknown) => e,
        )
      expect(error instanceof Error).toBe(true)
    }
  })
})
