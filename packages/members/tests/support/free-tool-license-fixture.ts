import { randomUUID } from 'node:crypto'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { entitlements } from '../../src/infrastructure/persistence/drizzle/schema'

/** Matrícula V1 persistida, só em banco descartável. Não simula decisão de acesso. */
export async function insertFreeToolLicenseFixture(
  db: Database,
  input: { payer: string; ref: string; at: Date },
) {
  const id = randomUUID(),
    productId = randomUUID()
  await db.insert(entitlements).values({
    id,
    userId: input.payer,
    productId,
    productKind: 'content',
    accessType: 'community',
    courseRef: input.ref,
    sourceKind: 'manual',
    sourceId: `fixture:${id}`,
    idempotencyKey: id,
    snapshot: {
      offerId: id,
      offerSlug: 'fixture-ferramenta',
      productId,
      sku: input.ref,
      name: 'Produto QA',
      kind: 'content',
      accessType: 'community',
      courseRef: input.ref,
      fulfillment: null,
      resolvedAt: input.at.toISOString(),
    },
    grantedAt: input.at,
    expiresAt: null,
    createdAt: input.at,
    updatedAt: input.at,
  })
  return id
}
