/**
 * Decisão 5 (24/12/2026): o estorno total revoga só o que aquele pagamento concedeu. A conta pura
 * que o repositório da entrega aplica sob a trava da fonte.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessGrant } from '@sistemazero/core/access-rights'
import { familyGraceAccessEnd } from '@sistemazero/core/family-commerce'
import { purchaseRefundRevision } from '../../src/domain/commerce/purchase-refund'

const familyId = randomUUID()
const source = { id: randomUUID(), version: 3 }

function grant(startsAt: string, endsAt: string | null, kind = 'journey'): AccessGrant {
  return {
    id: randomUUID(),
    beneficiary: { kind: 'family', familyId },
    source: { kind: 'purchase', ...source },
    resource:
      kind === 'journey'
        ? { kind: 'journey', audience: 'kids' }
        : { kind: 'arquipelago', worldRef: 'vagalume' },
    actions: ['start', 'continue'],
    startsAt,
    endsAt,
    policyVersion: 'family-purchase-fulfillment-v1',
    status: 'active',
  }
}

const jan = { startsAt: '2027-01-01T00:00:00.000Z', endsAt: '2027-02-01T00:00:00.000Z' }
const feb = { startsAt: '2027-02-01T00:00:00.000Z', endsAt: '2027-03-01T00:00:00.000Z' }
const mar = { startsAt: '2027-03-01T00:00:00.000Z', endsAt: '2027-04-01T00:00:00.000Z' }

describe('estorno total de uma entrega da compra', () => {
  test('ciclo com outro ciclo pago DEPOIS dele: não revoga nada, vai para conferência', () => {
    // Janeiro a março numa concessão só (ciclos emendados); estornar fevereiro abriria um buraco.
    const grants = [grant(jan.startsAt, familyGraceAccessEnd(mar.endsAt))]
    const result = purchaseRefundRevision(source, grants, feb, new Date('2027-02-10T00:00:00Z'))
    expect(result.kind).toBe('review')
  })

  test('compra vitalícia dentro de outra fonte sem fim também não é cortada às cegas', () => {
    const grants = [grant(jan.startsAt, null)]
    const result = purchaseRefundRevision(source, grants, jan, new Date('2027-01-03T00:00:00Z'))
    expect(result.kind).toBe('review')
  })

  test('avulsa (único período) estornada no meio: nada sobra, a fonte é revogada', () => {
    const grants = [grant(jan.startsAt, jan.endsAt), grant(jan.startsAt, jan.endsAt, 'arquipelago')]
    const result = purchaseRefundRevision(source, grants, jan, new Date('2027-01-05T00:00:00Z'))
    // O que já passou (1 a 5 de janeiro) não volta: a revogação é o corte na hora, e a fonte
    // revogada vale até a revogação.
    expect(result.kind).toBe('revoke')
  })

  test('compra sem fim estornada: revogada', () => {
    const result = purchaseRefundRevision(
      source,
      [grant(jan.startsAt, null)],
      { startsAt: jan.startsAt, endsAt: null },
      new Date('2027-01-05T00:00:00Z'),
    )
    expect(result.kind).toBe('revoke')
  })

  test('último ciclo estornado: os anteriores ficam, o corte é agora', () => {
    // Janeiro e fevereiro pagos (emendados, com a carência depois de fevereiro); estorno de
    // fevereiro no dia 10: fica até agora; nada do período de fevereiro sobra adiante.
    const grants = [grant(jan.startsAt, familyGraceAccessEnd(feb.endsAt))]
    const now = new Date('2027-02-10T00:00:00.000Z')
    const result = purchaseRefundRevision(source, grants, feb, now)
    if (result.kind !== 'cut') throw new Error(`esperava corte, veio ${result.kind}`)
    expect(result.grants).toHaveLength(1)
    expect(result.grants[0]?.startsAt).toBe(jan.startsAt)
    expect(result.grants[0]?.endsAt).toBe(now.toISOString())
    expect(result.grants[0]?.source).toEqual({ kind: 'purchase', id: source.id, version: 4 })
    expect(result.grants[0]?.status).toBe('active')
    expect(result.grants[0]?.id).not.toBe(grants[0]?.id)
  })

  test('ciclo pago adiantado (ainda não começou): os anteriores ficam inteiros até o começo dele', () => {
    const grants = [grant(jan.startsAt, familyGraceAccessEnd(feb.endsAt))]
    const result = purchaseRefundRevision(source, grants, feb, new Date('2027-01-20T00:00:00Z'))
    if (result.kind !== 'cut') throw new Error(`esperava corte, veio ${result.kind}`)
    expect(result.grants[0]?.endsAt).toBe(feb.startsAt)
  })

  test('concessão que só começaria depois do corte sai', () => {
    const grants = [
      grant(jan.startsAt, jan.endsAt),
      grant(feb.startsAt, familyGraceAccessEnd(feb.endsAt), 'arquipelago'),
    ]
    const result = purchaseRefundRevision(source, grants, feb, new Date('2027-01-20T00:00:00Z'))
    if (result.kind !== 'cut') throw new Error(`esperava corte, veio ${result.kind}`)
    expect(result.grants.map((item) => item.resource.kind)).toEqual(['journey'])
  })

  test('período que já terminou: nada a cortar', () => {
    const grants = [grant(jan.startsAt, jan.endsAt)]
    const result = purchaseRefundRevision(source, grants, jan, new Date('2027-06-01T00:00:00Z'))
    expect(result.kind).toBe('unchanged')
  })

  test('fonte já sem concessão vigente (revogada antes): nada a cortar', () => {
    const result = purchaseRefundRevision(source, [], jan, new Date('2027-01-05T00:00:00Z'))
    expect(result.kind).toBe('unchanged')
  })

  test('repetir o mesmo estorno sobre o resultado do corte não muda mais nada', () => {
    const grants = [grant(jan.startsAt, familyGraceAccessEnd(feb.endsAt))]
    const now = new Date('2027-02-10T00:00:00.000Z')
    const first = purchaseRefundRevision(source, grants, feb, now)
    if (first.kind !== 'cut') throw new Error('esperava corte')
    const again = purchaseRefundRevision({ id: source.id, version: 4 }, first.grants, feb, now)
    expect(again.kind).toBe('unchanged')
  })
})
