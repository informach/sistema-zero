import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { readEntitlementAccessAuditPage } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access-audit'
import { FakeCatalogGateway } from '../../../members/tests/fakes/in-memory'
import { grantProvedFinancialFixture } from '../../../members/tests/fixtures/proved-financial-purchase'
import { grantProvedIndependentResource } from '../../../members/tests/fixtures/proved-independent-course'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>
let connection: ReturnType<typeof createDbConnection>
const userId = randomUUID(),
  otherId = randomUUID(),
  legacyId = randomUUID(),
  oversizedId = randomUUID()
const privateValue = `PRIVATE-SNAPSHOT-${randomUUID()}`
let paidId: string, nativeId: string

beforeAll(async () => {
  rig = await createMultiplayerRig({ isolatedDatabase: true })
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(rig.db.databaseUrl)
    const paidAt = new Date(Date.now() - 86_400_000)
    const catalog = new FakeCatalogGateway(),
      productId = randomUUID(),
      paymentId = randomUUID()
    catalog.set('audit-original', {
      offerId: randomUUID(),
      offerSlug: 'audit-original',
      items: [
        {
          productId,
          sku: 'audit-paid',
          name: privateValue,
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: 'course', courseRef: 'audit-course' },
        },
      ],
    })
    await grantProvedFinancialFixture(
      connection.db,
      {
        userId,
        paymentId,
        offerRef: 'audit-original',
        grantedAt: paidAt,
        accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
      },
      catalog,
    )
    const [paid] = await connection.sql<
      { id: string }[]
    >`select id::text as id from members.entitlements
      where user_id = ${userId} and source_id = ${paymentId}`
    if (!paid) throw new Error('Missing original financial fixture')
    paidId = paid.id
    nativeId = (
      await grantProvedIndependentResource(connection.db, {
        userId,
        courseRef: 'audit-native',
        grantedAt: paidAt,
        asOf: new Date(),
        expiresAt: new Date(Date.now() + 86_400_000),
      })
    ).id
    for (const [id, owner, sourceKind, sourceId] of [
      [legacyId, userId, 'payment', randomUUID()],
      [oversizedId, otherId, 'manual', 'x'.repeat(8192)],
    ] as const) {
      await connection.sql`insert into members.entitlements
        (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,
          granted_at,idempotency_key,created_at,updated_at)
        values (${id},${owner},${randomUUID()},'course','course','audit-legacy',
          ${JSON.stringify({ privateValue })}::jsonb,'active',${sourceKind},${sourceId},
          ${paidAt.toISOString()},${randomUUID()},${paidAt.toISOString()},${paidAt.toISOString()})`
    }
  } catch (error) {
    await connection?.close()
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
})

test('audit separates current proof from claimed metadata and never transports snapshots', async () => {
  const before =
    await connection.sql`select id,version,status from members.entitlements order by id`
  const page = await readEntitlementAccessAuditPage(connection.db, { accountId: userId })
  expect(page.kind).toBe('entitlement-access-audit-page')
  expect(page.readOnly).toBe(true)
  expect(page.rows).toHaveLength(3)
  expect(page.counts).toEqual({ active: 2, inactive: 0, review: 1 })
  expect(page.hasMore).toBe(false)
  expect(page.nextAfterId).toBeNull()
  expect(page.rows.find((row) => row.id === paidId)).toMatchObject({
    classification: 'financial',
    currentStatus: 'active',
    claimedSourceKind: 'payment',
  })
  expect(page.rows.find((row) => row.id === nativeId)).toMatchObject({
    classification: 'independent',
    currentStatus: 'active',
    claimedSourceKind: 'manual',
  })
  expect(page.rows.find((row) => row.id === legacyId)).toMatchObject({
    physicalStatus: 'active',
    currentStatus: 'review',
    claimedSourceKind: 'payment',
  })
  expect(JSON.stringify(page)).not.toContain(privateValue)
  expect(
    await connection.sql`select id,version,status from members.entitlements order by id`,
  ).toEqual(before)
})

test('keyset and account filter keep every metadata row once, including an oversized claimed origin', async () => {
  const ids: string[] = []
  let afterId: string | undefined
  for (let index = 0; index < 4; index++) {
    const page = await readEntitlementAccessAuditPage(connection.db, {
      limit: 1,
      ...(afterId ? { afterId } : {}),
    })
    expect(page.rows).toHaveLength(1)
    const row = page.rows[0]
    if (!row) throw new Error('Missing audit row')
    ids.push(row.id)
    if (row.id === oversizedId)
      expect(row).toMatchObject({
        claimedSourceId: null,
        sourceIdOmitted: true,
        currentStatus: 'review',
      })
    expect(page.hasMore).toBe(index < 3)
    if (index < 3) {
      if (!page.nextAfterId) throw new Error('Missing cursor before end')
      afterId = page.nextAfterId
    } else expect(page.nextAfterId).toBeNull()
  }
  expect(ids).toEqual([paidId, nativeId, legacyId, oversizedId].sort())
  const foreign = await readEntitlementAccessAuditPage(connection.db, { accountId: randomUUID() })
  expect(foreign.rows).toEqual([])
  expect(foreign.hasMore).toBe(false)
})

test('invalid audit requests fail without granting authority or accepting an unbounded batch', async () => {
  for (const request of [
    { limit: 0 },
    { limit: 501 },
    { limit: 1.1 },
    { afterId: 'not-a-uuid' },
    { accountId: 'bad' },
    { apply: true },
  ]) {
    let caught: unknown
    try {
      await readEntitlementAccessAuditPage(connection.db, request)
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(Error)
    if (!(caught instanceof Error)) throw new Error('Missing input validation error')
    expect(caught.name).toBe('ZodError')
  }
})

test('a proved natural expiry is inactive even before the physical status sweep', async () => {
  const owner = randomUUID()
  await grantProvedIndependentResource(connection.db, {
    userId: owner,
    courseRef: 'audit-expired',
    grantedAt: new Date(Date.now() - 3 * 86_400_000),
    expiresAt: new Date(Date.now() - 86_400_000),
    asOf: new Date(),
  })
  const page = await readEntitlementAccessAuditPage(connection.db, { accountId: owner })
  expect(page.rows).toHaveLength(1)
  expect(page.rows[0]).toMatchObject({
    classification: 'independent',
    physicalStatus: 'active',
    currentStatus: 'inactive',
  })
  expect(page.counts).toEqual({ active: 0, inactive: 1, review: 0 })
})

test('real CLI emits one complete read-only page and rejects write flags or missing explicit DSN', async () => {
  const script = resolve(import.meta.dir, '../../../members/scripts/audit-entitlement-access.ts')
  async function run(args: string[], databaseUrl: string) {
    const child = Bun.spawn([process.execPath, '--no-env-file', script, ...args], {
      env: { ...process.env, MEMBERS_ACCESS_AUDIT_DATABASE_URL: databaseUrl },
      stdout: 'pipe',
      stderr: 'pipe',
    })
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    return { stdout, stderr, exitCode }
  }
  const result = await run(['--account', userId], rig.db.databaseUrl)
  expect(result.exitCode).toBe(0)
  const page = JSON.parse(result.stdout)
  expect(page).toMatchObject({
    kind: 'entitlement-access-audit-page',
    readOnly: true,
    counts: { active: 2, inactive: 0, review: 1 },
  })
  expect(page.rows).toHaveLength(3)
  expect(result.stdout).not.toContain(privateValue)
  expect(result.stderr).toBe('')
  for (const [args, url] of [
    [['--apply'], rig.db.databaseUrl],
    [[], ''],
  ] as const) {
    const failed = await run([...args], url)
    expect(failed.exitCode).toBe(1)
    expect(failed.stdout).toBe('')
    expect(failed.stderr).toMatch(/^ACCESS_AUDIT_[A-Z_]+\s*$/)
    expect(failed.stderr).not.toContain(rig.db.databaseUrl)
  }
})

test('expanded JSON cannot exceed the output budget or return a partial inventory', async () => {
  const owner = randomUUID()
  try {
    await connection.sql`insert into members.entitlements
      (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,
        granted_at,idempotency_key,created_at,updated_at)
      select gen_random_uuid(),${owner},gen_random_uuid(),'course','course','audit-budget','{}'::jsonb,
        'active','manual',${'\u0001'.repeat(4096)},now(),gen_random_uuid()::text,now(),now()
      from generate_series(1,200)`
    let caught: unknown
    try {
      await readEntitlementAccessAuditPage(connection.db, { accountId: owner, limit: 200 })
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(Error)
    if (!(caught instanceof Error)) throw new Error('Missing output budget error')
    expect(caught.message).toBe('ACCESS_AUDIT_OUTPUT_BUDGET')
  } finally {
    // These are deliberately unqualified raw metadata rows; no original was fabricated.
    await connection.sql`delete from members.entitlements where user_id = ${owner}`
  }
})
