import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { DrizzleAdultJourneyRepository } from '../../src/infrastructure/persistence/drizzle/adult-journey.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleStudioUnlockRepository } from '../../src/infrastructure/persistence/drizzle/studio-unlock.repository'
import { openAccessRightsDatabase } from './access-rights-database'

/**
 * O fim do acesso pelo SQL de verdade: a varredura `expireLapsed`, o `expired` e o `canceled` da
 * assinatura só mexem em `entitlements`. A jornada adulta (capacidades congeladas e piso), o
 * posto Kids (`kids_journey_earned`) e a paleta do Estúdio (`studio_block_grants`) ficam iguais.
 *
 * A suíte cria seu próprio banco, aplica a cadeia oficial e o remove ao terminar. A varredura
 * global nunca alcança os dados das outras suítes. O relógio histórico continua controlado.
 */
const url = process.env.TEST_DATABASE_URL
if (url !== undefined && !url.trim())
  throw new Error('TEST_DATABASE_URL foi definida, mas está vazia.')
describe.skipIf(!url)('jornada sobrevive ao fim do acesso (Postgres real)', () => {
  let conn: DbConnection
  let owned: Awaited<ReturnType<typeof openAccessRightsDatabase>> | undefined
  let entitlements: DrizzleEntitlementRepository
  const marca = '1985-journey-'
  const adult = randomUUID()
  const account = randomUUID()
  const child = randomUUID()
  const course = randomUUID()
  const now = new Date('1985-06-01T00:00:00Z')
  beforeAll(async () => {
    if (!url) throw new Error('URL de ensaio ausente.')
    owned = await openAccessRightsDatabase(url)
    conn = owned.connection
    entitlements = new DrizzleEntitlementRepository(conn.db)
  }, 120_000)

  afterAll(async () => {
    await owned?.close()
  })

  async function journeyRows() {
    return {
      grants: await conn.sql`select user_id, capability, policy_version, granted_at
        from members.adult_journey_grants where user_id = ${adult} order by capability`,
      reached: await conn.sql`select * from members.adult_journey_reached where user_id = ${adult}`,
      kids: await conn.sql`select * from members.kids_journey_earned where user_id = ${child}`,
      palette: await conn.sql`select user_id, audience, course_id, blocks::text, granted_at
        from members.studio_block_grants where user_id in (${adult}, ${child}) order by user_id`,
    }
  }

  test('expireLapsed, expired e canceled da assinatura não tocam em jornada nem paleta', async () => {
    const seed = async (
      userId: string,
      ref: string,
      subscriptionId: string,
      expiresAt: string,
      label: string,
    ) => {
      await conn.sql`insert into members.entitlements
        (id, user_id, product_id, access_type, product_kind, course_ref, status, source_kind, source_id,
         subscription_id, expires_at, idempotency_key, snapshot, granted_at, created_at, updated_at)
        values (${randomUUID()}, ${userId}, ${randomUUID()}, 'community', 'tool', ${ref}, 'active', 'payment',
          ${`${marca}${label}`}, ${subscriptionId}, ${expiresAt}, ${`${marca}${label}`},
          ${JSON.stringify({ sku: ref, accessType: 'community', courseRef: ref })}::jsonb,
          ${now.toISOString()}, ${now.toISOString()}, ${now.toISOString()})`
    }
    await seed(adult, 'adult-estudio-completo', `${marca}sub-adult`, '1985-05-01T00:00:00Z', 'a1')
    await seed(account, 'estudio-completo', `${marca}sub-kids`, '1985-07-01T00:00:00Z', 'k1')
    await seed(account, 'pinta', `${marca}sub-kids-2`, '1985-07-01T00:00:00Z', 'k2')

    // Estado conquistado: capacidades e piso adultos pelo repositório real, posto Kids e paleta.
    await conn.sql`insert into members.adult_journey_policy
      (id, version, policy, updated_at)
      values ('adult', 1, '{"schemaVersion":1,"stages":[]}'::jsonb, ${now.toISOString()})
      on conflict (id) do nothing`
    const [policy] = await conn.sql<{ version: number }[]>`
      select version from members.adult_journey_policy where id = 'adult'`
    const adultJourney = new DrizzleAdultJourneyRepository(conn.db)
    if (!policy) throw new Error('Política de ensaio ausente.')
    expect(
      await adultJourney.freezeGranted(adult, policy.version, ['studio', 'pinta'], now, 2),
    ).toBe(true)
    await conn.sql`insert into members.kids_journey_earned
      (user_id, account_id, level, capabilities, entry_tiers, policy_version, updated_at)
      values (${child}, ${account}, 'hacker', '["studio","pinta","molda"]'::jsonb,
        array['primeiros-passos-2d','iniciante-2d']::text[], 1, ${now.toISOString()})`
    const unlocks = new DrizzleStudioUnlockRepository(conn.db)
    await unlocks.saveGrants(adult, 'adult', [{ courseId: course, blocks: ['sz_a'] }])
    await unlocks.saveGrants(child, 'kids', [{ courseId: course, blocks: ['sz_k'] }])
    const before = await journeyRows()
    expect(before.grants).toHaveLength(2)
    expect(before.reached[0]?.position).toBe(2)
    expect(before.kids).toHaveLength(1)
    expect(before.palette).toHaveLength(2)

    const access = (userId: string, ref: string, at: Date) =>
      new AccessCheckService(entitlements, () => at).execute(userId, [ref])
    expect((await access(account, 'estudio-completo', now)).communities).toContain(
      'estudio-completo',
    )

    // 1) A varredura do ciclo de retenção vence a assinatura adulta (fim do período pago).
    await entitlements.expireLapsed(now, 1000)
    // 2) O provedor expira uma assinatura Kids; 3) cancela a outra.
    await entitlements.expireBySubscriptionId(`${marca}sub-kids`, now)
    await entitlements.revokeBySubscriptionId(`${marca}sub-kids-2`, now)
    const statuses = await conn.sql<{ source_id: string; status: string }[]>`
      select source_id, status from members.entitlements where source_id like ${`${marca}%`}
      order by source_id`
    expect(statuses.map((row) => row.status)).toEqual(['expired', 'expired', 'revoked'])

    // Ferramentas voltam a exigir licença...
    expect((await access(adult, 'adult-estudio-completo', now)).communities).toEqual([])
    expect((await access(account, 'estudio-completo', now)).communities).toEqual([])
    // ...e nada do que foi conquistado mudou.
    expect(await journeyRows()).toEqual(before)
    expect(await adultJourney.listGranted(adult)).toEqual(
      expect.arrayContaining(['studio', 'pinta']),
    )
    expect(await adultJourney.getReached(adult)).toBe(2)
    expect((await unlocks.listGrants(adult, 'adult'))[0]?.blocks).toEqual(['sz_a'])
  })
})
