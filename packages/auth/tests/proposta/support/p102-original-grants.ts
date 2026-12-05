import { randomUUID } from 'node:crypto'
import { ManageEntitlementService } from '../../../../members/src/application/manage-entitlement/manage-entitlement.service'
import type { EntitlementSnapshot } from '../../../../members/src/domain/entitlement/entitlement-snapshot'
import type { Database } from '../../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { grantProvedFinancialFixture } from '../../../../members/tests/fixtures/proved-financial-purchase'

/** Original test purchase, not an existing receipt reconstructed as authority. Catalog and money
 * are controlled upstream boundaries here; the writer, contracts, audit, source and projection
 * are real. Auth/Study/Members HTTP remain real. This is not an Efí/Payments integration proof.
 */
export async function grantP102FinancialResource(
  db: Database,
  input: {
    accountId: string
    snapshot: EntitlementSnapshot
    purchasedAt: Date
  },
) {
  const original = input.snapshot
  const paymentId = randomUUID()
  const result = await grantProvedFinancialFixture(
    db,
    {
      userId: input.accountId,
      offerRef: original.offerSlug,
      paymentId,
      grantedAt: input.purchasedAt,
      purchaseTermsVersion: 'p102-controlled-original-purchase-v1',
      accessPolicy: original.accessPolicy ?? {
        mode: 'lifetime',
        durationValue: null,
        durationUnit: null,
      },
    },
    {
      async resolveOfferEntitlements(ref) {
        if (ref !== original.offerSlug) throw new Error('A fixture pediu outra oferta original.')
        return {
          offerId: original.offerId,
          offerSlug: original.offerSlug,
          accessPolicy: original.accessPolicy ?? {
            mode: 'lifetime',
            durationValue: null,
            durationUnit: null,
          },
          items: [
            {
              productId: original.productId,
              sku: original.sku,
              name: original.name,
              kind: original.kind,
              isPrimary: true,
              fulfillment: original.fulfillment ?? {
                accessType: original.accessType,
                ...(original.courseRef ? { courseRef: original.courseRef } : {}),
              },
            },
          ],
        }
      },
    },
  )
  if (!result.offerFound || result.granted !== 1)
    throw new Error('A compra original da fixture não foi concedida.')
  const candidates = (
    await new DrizzleEntitlementRepository(db).listByUserId(input.accountId)
  ).filter((item) => {
    const row = item.toSnapshot()
    return (
      row.sourceKind === 'payment' &&
      row.sourceId === paymentId &&
      row.productId === original.productId
    )
  })
  if (candidates.length !== 1)
    throw new Error('A compra da fixture não produziu uma única matrícula.')
  const item = candidates[0]
  if (!item) throw new Error('A matrícula original da fixture está ausente.')
  const row = item.toSnapshot()
  if (row.accessType !== original.accessType || row.courseRef !== original.courseRef)
    throw new Error('A compra da fixture concedeu outro recurso.')
  return item
}

/** The authenticated Admin actor is synthetic; the actual production action/audit/UoW is used. */
export function revokeP102Resource(db: Database, id: string, at: Date) {
  return new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(db, () => new Date(at)),
    new DrizzleEntitlementRepository(db),
  ).execute({ id, action: 'revoke', actorId: randomUUID() })
}
