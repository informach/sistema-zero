import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { EXTRA_PROFILE_OFFER_SLUG } from '@sistemazero/core/family-plan'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import { memberProductClaims, schema } from '../../src/db/schema'
import { extraProfileClaimKey } from '../../src/server/member-commerce-plan-group'
import { createMemberCommerceStore } from '../../src/server/member-commerce-store'

const url = process.env.MEMBER_COMMERCE_TEST_DATABASE_URL
if (url) {
  const parsed = new URL(url)
  if (
    !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
    !parsed.pathname.startsWith('/funnel_extra_review')
  )
    throw new Error('A revisão de slots exige banco local descartável funnel_extra_review*.')
}

describe.skipIf(!url)('review003: fontes de slots no PostgreSQL real', () => {
  const client = postgres(url ?? '', { max: 2 })
  const db = drizzle(client, { schema, casing: 'snake_case' })
  const repo = createFunnelRepo(db)
  const store = createMemberCommerceStore(db)

  beforeAll(async () => {
    await migrate(db, {
      migrationsFolder: resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  })
  afterAll(async () => client.end())

  test('filtra conta e oferta extra, incluindo a fonte cujo checkout já foi rotacionado', async () => {
    const account = randomUUID()
    const otherAccount = randomUUID()
    const legacyProduct = randomUUID()

    async function claim(input: {
      accountId: string
      productId: string
      buyerId: string
      offer: string
    }) {
      const lead = await repo.createLead('kids/member-commerce')
      await repo.updateLead(lead.id, { buyerUserId: input.buyerId, offerRef: input.offer })
      // Deliberadamente sem linha em member_checkouts: a fonte financeira antiga persiste
      // quando a intenção mutável da oferta passa para outro checkout.
      const row = {
        accountId: input.accountId,
        productId: input.productId,
        leadId: lead.id,
        checkoutId: randomUUID(),
      }
      await db.insert(memberProductClaims).values(row)
      return row
    }

    const numbered = await claim({
      accountId: account,
      productId: extraProfileClaimKey(1),
      buyerId: account,
      offer: EXTRA_PROFILE_OFFER_SLUG,
    })
    const legacy = await claim({
      accountId: account,
      productId: legacyProduct,
      buyerId: account,
      offer: EXTRA_PROFILE_OFFER_SLUG,
    })
    await claim({
      accountId: account,
      productId: randomUUID(),
      buyerId: account,
      offer: 'curso-alheio-ao-extra',
    })
    await claim({
      accountId: otherAccount,
      productId: extraProfileClaimKey(2),
      buyerId: otherAccount,
      offer: EXTRA_PROFILE_OFFER_SLUG,
    })
    await claim({
      accountId: account,
      productId: randomUUID(),
      buyerId: otherAccount,
      offer: EXTRA_PROFILE_OFFER_SLUG,
    })

    const result = await store.extraProfileClaims(account)
    expect(result.map((row) => row.productId).sort()).toEqual(
      [numbered.productId, legacy.productId].sort(),
    )
    expect(result.every((row) => row.accountId === account)).toBe(true)
    expect(result.find((row) => row.leadId === legacy.leadId)?.checkoutId).toBe(legacy.checkoutId)
    expect((await store.extraProfileClaims(otherAccount)).map((row) => row.productId)).toEqual([
      extraProfileClaimKey(2),
    ])
  })
})
