import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { courseCreditAuthorizations, schema } from '../../src/db/schema'
import { CurrentFamilyAccountAuthority } from '../../src/server/family-order/account-authority'
import { createCourseCreditAuthorizationStore } from '../../src/server/family-order/course-credit-authorization-store'

const base = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
async function current(action: string, owner: string, paymentId?: string, ttl = 350) {
  const at = new Date()
  // Fonte Auth sintética rotulada, prazo REAL curto; SQL/espera/rollback são Postgres reais.
  return CurrentFamilyAccountAuthority.capture({
    actor: {
      userId: owner,
      sessionId: randomUUID(),
      sessionExpiresAt: new Date(+at + 3600000).toISOString(),
    },
    action,
    body: paymentId ? { sourcePaymentId: paymentId } : {},
    clock: () => new Date(),
    read: async (request) => ({
      state: 'resolved',
      request,
      accountId: owner,
      role: 'customer',
      userVersion: 1,
      checkedAt: at.toISOString(),
      validUntil: new Date(+at + ttl).toISOString(),
    }),
  })
}

describe.skipIf(!base)('FAM49: original OwnRegular até SQL/commit do crédito', () => {
  let admin: ReturnType<typeof postgres>, client: ReturnType<typeof postgres>, name: string
  let db: ReturnType<typeof drizzle<typeof schema>>
  beforeAll(async () => {
    if (!base) throw new Error('URL ausente')
    const url = new URL(base)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Somente banco descartável local')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    name = `fam49_credit_${randomUUID().replaceAll('-', '')}`
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    client = postgres(url.toString(), { max: 5, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  }, 30000)
  afterAll(async () => {
    await client?.end({ timeout: 2 })
    if (admin) {
      if (name) await admin.unsafe(`drop database if exists "${name}"`)
      await admin.end({ timeout: 2 })
    }
  }, 10000)

  test('sessão atual concede/rejoga/lê e revoga com os mesmos predicados de titular', async () => {
    const store = createCourseCreditAuthorizationStore(db),
      owner = randomUUID(),
      paymentId = randomUUID()
    const input = {
      familyId: randomUUID(),
      sourcePaymentId: paymentId,
      ownerAccountId: owner,
      granteeAccountId: randomUUID(),
      now: new Date(),
    }
    const grant = await current('course-credit-authorize', owner, paymentId, 2000)
    const first = await store.grant(input, grant)
    expect(first.created).toBe(true)
    expect(await store.grant(input, grant)).toEqual({
      authorization: first.authorization,
      created: false,
    })
    expect(
      (await store.ofOwner(owner, await current('course-credits', owner, undefined, 2000))).map(
        (row) => row.id,
      ),
    ).toEqual([first.authorization.id])
    expect(
      await store.revoke(
        input,
        await current('course-credit-authorization-revoke', owner, paymentId, 2000),
      ),
    ).toBe(true)
    expect(
      await store.ofOwner(owner, await current('course-credits', owner, undefined, 2000)),
    ).toEqual([])
  })

  for (const operation of ['grant', 'revoke'] as const) {
    test(`${operation}: constraint diferida além da janela reverte todo o consentimento`, async () => {
      const store = createCourseCreditAuthorizationStore(db),
        owner = randomUUID(),
        familyId = randomUUID(),
        paymentId = randomUUID()
      const input = {
        familyId,
        sourcePaymentId: paymentId,
        ownerAccountId: owner,
        granteeAccountId: randomUUID(),
        now: new Date(),
      }
      const prior = await store.grant(input)
      await client.unsafe(
        `create function funil.fam49_slow_consent() returns trigger language plpgsql as $$ begin if NEW.family_id::text=TG_ARGV[0] then perform pg_sleep(0.65); end if; return NEW; end $$`,
      )
      await client.unsafe(
        `create constraint trigger fam49_slow_consent after insert or update on funil.course_credit_authorizations deferrable initially deferred for each row execute function funil.fam49_slow_consent('${familyId}')`,
      )
      try {
        const authority = await current(
          operation === 'grant' ? 'course-credit-authorize' : 'course-credit-authorization-revoke',
          owner,
          paymentId,
        )
        const error = await rejection(
          operation === 'grant'
            ? store.grant({ ...input, granteeAccountId: randomUUID() }, authority)
            : store.revoke({ ...input, now: new Date() }, authority),
        )
        expect(error).toMatchObject({ code: 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE' })
        expect(error).not.toHaveProperty('cause')
        const rows = await db
          .select()
          .from(courseCreditAuthorizations)
          .where(eq(courseCreditAuthorizations.familyId, familyId))
        expect(rows).toHaveLength(1)
        expect(rows[0]?.id).toBe(prior.authorization.id)
        expect(rows[0]?.revokedAt).toBeNull()
      } finally {
        await client.unsafe(
          'drop trigger fam49_slow_consent on funil.course_credit_authorizations; drop function funil.fam49_slow_consent()',
        )
      }
    }, 5000)
  }

  test('leitura presa no lock respeita prazo OwnRegular e não publica resultado tardio', async () => {
    const owner = randomUUID(),
      store = createCourseCreditAuthorizationStore(db)
    let release = () => {},
      arrived = () => {}
    const held = new Promise<void>((resolve) => {
        release = resolve
      }),
      ready = new Promise<void>((resolve) => {
        arrived = resolve
      })
    const blocker = client.begin(async (tx) => {
      await tx`lock table funil.course_credit_authorizations in access exclusive mode`
      arrived()
      await held
    })
    await ready
    // Backstop de limpeza, não autoridade: o SELECT só pode concluir depois de a janela expirar.
    const timer = setTimeout(release, 650)
    try {
      const authority = await current('course-credits', owner)
      const error = await rejection(store.ofOwner(owner, authority))
      expect(error).toMatchObject({ code: 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE' })
      expect(error).not.toHaveProperty('cause')
    } finally {
      clearTimeout(timer)
      release()
      await blocker
    }
  }, 5000)
})
