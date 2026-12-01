import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { PurgeUserDataService } from '../../../members/src/application/admin/purge-user-data/purge-user-data.service'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleUserDataPurgeRepository } from '../../../members/src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { FakeCatalogGateway } from '../../../members/tests/fakes/in-memory'
import { grantProvedFinancialFixture } from '../../../members/tests/fixtures/proved-financial-purchase'
import {
  grantProvedIndependentCourse,
  grantProvedIndependentResource,
} from '../../../members/tests/fixtures/proved-independent-course'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>
const at = '2026-11-29T12:00:00.000Z'
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl)
  } catch (error) {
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

type Window = {
  classification: string
  status: string
  authority: string | null
  starts_at: string | null
  ends_at: string | null
  reason: string | null
}
async function inspect(
  accountId: string,
  id: string,
  proofAt: string | null,
  pointAt: string | null,
) {
  const rows = await connection.sql<Window[]>`select w.classification,w.status,w.authority,w.reason,
    to_char(w.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as starts_at,
    to_char(w.ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ends_at
    from members.projected_entitlement_access_at(${accountId}::uuid,${id}::uuid,${proofAt}::timestamptz,${pointAt}::timestamptz) w`
  expect(rows).toHaveLength(1)
  const row = rows[0]
  if (!row) throw new Error('Access point returned no decision')
  return row
}

type Resource = {
  type: string | null
  ref: string | null
  productId?: string | null
  masterType?: string | null
}
async function resource(
  accountId: string,
  scope: Resource,
  proofAt: string | null = at,
  pointAt: string | null = at,
) {
  const rows = await connection.sql<
    {
      status: string
      primary_entitlement_id: string | null
      starts_at: string | null
      ends_at: string | null
      reason: string | null
      complete_proof: boolean
    }[]
  >`
    select w.status,w.primary_entitlement_id,w.reason,w.complete_proof,
      to_char(w.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as starts_at,
      to_char(w.ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ends_at
      from members.resolve_projected_resource_access_at(${accountId}::uuid,${scope.type}::text,${scope.ref}::text,
        ${scope.productId ?? null}::uuid,${scope.masterType ?? null}::text,${proofAt}::timestamptz,${pointAt}::timestamptz) w`
  expect(rows).toHaveLength(1)
  const row = rows[0]
  if (!row) throw new Error('Resource point returned no decision')
  return row
}
async function native(
  options: { recordedAt?: string; grantedAt?: string; expiresAt?: string } = {},
) {
  const accountId = randomUUID()
  const item = await grantProvedIndependentCourse(connection.db, {
    userId: accountId,
    courseRef: `point-${randomUUID()}`,
    grantedAt: new Date(options.grantedAt ?? '2026-11-27T12:00:00.000Z'),
    expiresAt: new Date(options.expiresAt ?? '2026-11-28T12:00:00.000Z'),
    asOf: new Date(options.recordedAt ?? at),
  })
  return { accountId, item }
}

test('current original authority proves a past ended period without pretending the proof already existed then', async () => {
  const { accountId, item } = await native(),
    point = '2026-11-27T18:00:00.000Z'
  expect(await inspect(accountId, item.id, at, point)).toEqual({
    classification: 'independent',
    status: 'active',
    authority: 'independent',
    reason: null,
    starts_at: '2026-11-27T12:00:00.000Z',
    ends_at: '2026-11-28T12:00:00.000Z',
  })
  expect(await inspect(accountId, item.id, point, point)).toMatchObject({ status: 'review' })
  expect(await inspect(accountId, item.id, at, at)).toMatchObject({
    status: 'inactive',
    starts_at: null,
    ends_at: null,
  })
})

test('the current API stays equivalent when the proof clock and the window point are equal', async () => {
  const { accountId, item } = await native({ expiresAt: '2026-12-01T12:00:00.000Z' })
  for (const point of ['2026-11-27T18:00:00.000Z', at, '2026-12-01T12:00:00.000Z']) {
    const [current] = await connection.sql<
      Window[]
    >`select w.classification,w.status,w.authority,w.reason,
      to_char(w.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as starts_at,
      to_char(w.ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ends_at
      from members.projected_entitlement_access_window(${accountId}::uuid,${item.id}::uuid,${point}::timestamptz) w`
    if (!current) throw new Error('Current access API returned no decision')
    expect(await inspect(accountId, item.id, point, point)).toEqual(current)
  }
})

test('invalid clocks or points never return a period or active permission', async () => {
  const { accountId, item } = await native()
  for (const invalid of [
    null,
    'infinity',
    '-infinity',
    '0099-01-01T00:00:00Z',
    '10000-01-01T00:00:00Z',
  ]) {
    expect(await inspect(accountId, item.id, at, invalid)).toMatchObject({
      classification: 'invalid',
      status: 'review',
      starts_at: null,
      ends_at: null,
      reason: 'invalid-access-point',
    })
    expect(await inspect(accountId, item.id, invalid, at)).toMatchObject({
      classification: 'invalid',
      status: 'review',
      starts_at: null,
      ends_at: null,
      reason: 'invalid-access-clock',
    })
  }
})

test('current administrative cuts and restorations preserve past components and the gap between them', async () => {
  const { accountId, item } = await native({
    recordedAt: '2026-11-25T12:00:00.000Z',
    grantedAt: '2026-11-25T12:00:00.000Z',
    expiresAt: '2026-12-05T12:00:00.000Z',
  })
  let adminAt = new Date('2026-11-27T12:00:00.000Z')
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, () => adminAt),
    new DrizzleEntitlementRepository(connection.db),
  )
  await admin.execute({ id: item.id, actorId: randomUUID(), action: 'revoke' })
  adminAt = new Date('2026-11-28T12:00:00.000Z')
  await admin.execute({
    id: item.id,
    actorId: randomUUID(),
    action: 'extend',
    expiresAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  expect(await inspect(accountId, item.id, at, '2026-11-26T12:00:00.000Z')).toMatchObject({
    status: 'active',
    starts_at: '2026-11-25T12:00:00.000Z',
    ends_at: '2026-11-27T12:00:00.000Z',
  })
  expect(await inspect(accountId, item.id, at, '2026-11-27T18:00:00.000Z')).toMatchObject({
    status: 'inactive',
    starts_at: null,
    ends_at: null,
  })
  expect(await inspect(accountId, item.id, at, at)).toMatchObject({
    status: 'active',
    starts_at: '2026-11-28T12:00:00.000Z',
    ends_at: '2026-11-30T12:00:00.000Z',
  })
  expect(
    await inspect(accountId, item.id, '2026-11-26T12:00:00.000Z', '2026-11-26T12:00:00.000Z'),
  ).toMatchObject({ status: 'review' })
})

test('the current original financial contract proves its ended paid period', async () => {
  const accountId = randomUUID(),
    paymentId = randomUUID(),
    productId = randomUUID(),
    offerSlug = `point-paid-${randomUUID()}`,
    catalog = new FakeCatalogGateway(),
    paidAt = new Date(Date.now() - 400 * 86400000)
  catalog.set(offerSlug, {
    offerId: randomUUID(),
    offerSlug,
    items: [
      {
        productId,
        sku: 'point-paid',
        name: 'Curso de teste',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'all_kids_courses' },
      },
    ],
  })
  await grantProvedFinancialFixture(
    connection.db,
    {
      userId: accountId,
      paymentId,
      offerRef: offerSlug,
      grantedAt: paidAt,
      accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    },
    catalog,
  )
  const item = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
    `payment:${paymentId}:${productId}`,
  )
  if (!item) throw new Error('Actual original paid receipt is missing')
  const [clock] = await connection.sql<{ at: string }[]>`select clock_timestamp() as at`
  if (!clock) throw new Error('SQL clock unavailable')
  const proofAt = new Date(Math.max(new Date(clock.at).getTime(), Date.now())).toISOString()
  expect(
    await inspect(accountId, item.id, proofAt, addUtcCalendarMonths(paidAt, 1).toISOString()),
  ).toMatchObject({
    status: 'active',
    authority: 'licensed',
    starts_at: paidAt.toISOString(),
    ends_at: addUtcCalendarMonths(paidAt, 6).toISOString(),
  })
  expect(await inspect(accountId, item.id, proofAt, proofAt)).toMatchObject({ status: 'inactive' })
})

test('another account, an unknown original and deletion cannot acquire historical permission', async () => {
  const { accountId, item } = await native()
  const point = '2026-11-27T18:00:00.000Z'
  expect(await inspect(randomUUID(), item.id, at, point)).toMatchObject({
    status: 'inactive',
    classification: 'missing',
  })
  const unknown = randomUUID()
  await connection.sql`insert into members.entitlements
    (id,user_id,product_id,product_kind,access_type,source_kind,source_id,snapshot,status,granted_at,idempotency_key,created_at,updated_at)
    values (${unknown},${accountId},${randomUUID()},'course','all_kids_courses','manual','legacy-point','{}'::jsonb,'active',${point}::timestamptz,${randomUUID()},${point}::timestamptz,${point}::timestamptz)`
  expect(await inspect(accountId, unknown, at, point)).toMatchObject({
    status: 'review',
    reason: 'original-authority-required',
    starts_at: null,
    ends_at: null,
  })
  await new PurgeUserDataService(
    new DrizzleUserDataPurgeRepository(connection.db),
    () => new Date(at),
  ).execute({ userId: accountId, profileIds: [] })
  expect(await inspect(accountId, item.id, at, point)).toMatchObject({
    status: 'inactive',
    starts_at: null,
    ends_at: null,
  })
})

test('course continuity includes touching reservations and its audience master without taking rights from other combo items', async () => {
  const accountId = randomUUID(),
    ref = `continuity-${randomUUID()}`,
    proofAt = '2026-12-06T12:00:00.000Z',
    pointAt = '2026-11-26T12:00:00.000Z'
  for (const [start, end] of [
    ['2026-11-25T12:00:00.000Z', '2026-11-28T12:00:00.000Z'],
    ['2026-11-28T12:00:00.000Z', '2026-12-02T12:00:00.000Z'],
  ]) {
    if (!start || !end) throw new Error('Fixture interval is missing')
    await grantProvedIndependentResource(connection.db, {
      userId: accountId,
      accessType: 'course',
      courseRef: ref,
      grantedAt: new Date(start),
      expiresAt: new Date(end),
      asOf: new Date(proofAt),
    })
  }
  await grantProvedIndependentResource(connection.db, {
    userId: accountId,
    accessType: 'all_kids_courses',
    courseRef: null,
    grantedAt: new Date('2026-12-02T12:00:00.000Z'),
    expiresAt: new Date('2026-12-05T12:00:00.000Z'),
    asOf: new Date(proofAt),
  })
  for (const unrelated of [
    { accessType: 'community' as const, courseRef: 'mural-dos-criadores-visitante' },
    { accessType: 'all_courses' as const, courseRef: null },
    { accessType: 'course' as const, courseRef: 'another-course' },
  ]) {
    await grantProvedIndependentResource(connection.db, {
      ...unrelated,
      userId: accountId,
      grantedAt: new Date('2026-11-25T12:00:00.000Z'),
      asOf: new Date(proofAt),
    })
  }
  expect(
    await resource(
      accountId,
      { type: 'course', ref, masterType: 'all_kids_courses' },
      proofAt,
      pointAt,
    ),
  ).toMatchObject({
    status: 'active',
    starts_at: '2026-11-25T12:00:00.000Z',
    ends_at: '2026-12-05T12:00:00.000Z',
    complete_proof: true,
  })
  expect(await resource(accountId, { type: 'course', ref }, proofAt, pointAt)).toMatchObject({
    status: 'active',
    ends_at: '2026-12-02T12:00:00.000Z',
  })
  expect(await resource(randomUUID(), { type: 'course', ref }, proofAt, pointAt)).toMatchObject({
    status: 'inactive',
    complete_proof: true,
  })
  expect(
    await resource(
      accountId,
      { type: 'all_kids_courses', ref: null },
      proofAt,
      '2026-12-03T12:00:00.000Z',
    ),
  ).toMatchObject({
    status: 'active',
    starts_at: '2026-12-02T12:00:00.000Z',
    ends_at: '2026-12-05T12:00:00.000Z',
    complete_proof: true,
  })
})

test('a future resource reservation does not bridge an uncovered gap or hide the earlier ending', async () => {
  const accountId = randomUUID(),
    ref = `gap-${randomUUID()}`,
    proofAt = '2026-12-01T12:00:00.000Z'
  for (const period of [
    { start: '2026-11-25T12:00:00.000Z', end: '2026-11-27T12:00:00.000Z' },
    { start: '2026-11-28T12:00:00.000Z', end: '2026-11-30T12:00:00.000Z' },
  ]) {
    await grantProvedIndependentResource(connection.db, {
      userId: accountId,
      accessType: 'course',
      courseRef: ref,
      grantedAt: new Date(period.start),
      expiresAt: new Date(period.end),
      asOf: new Date(proofAt),
    })
  }
  expect(
    await resource(accountId, { type: 'course', ref }, proofAt, '2026-11-26T12:00:00.000Z'),
  ).toMatchObject({ status: 'active', ends_at: '2026-11-27T12:00:00.000Z', complete_proof: true })
  expect(
    await resource(accountId, { type: 'course', ref }, proofAt, '2026-11-27T18:00:00.000Z'),
  ).toMatchObject({ status: 'inactive', starts_at: null, ends_at: null, complete_proof: true })
  expect(
    await resource(accountId, { type: 'course', ref }, proofAt, '2026-11-29T12:00:00.000Z'),
  ).toMatchObject({
    status: 'active',
    starts_at: '2026-11-28T12:00:00.000Z',
    ends_at: '2026-11-30T12:00:00.000Z',
    complete_proof: true,
  })
})

test('a matching unknown receipt is visible to notifications while a known independent grant remains usable', async () => {
  const { accountId, item } = await native({ expiresAt: '2026-12-01T12:00:00.000Z' }),
    ref = item.toSnapshot().courseRef
  expect(await resource(accountId, { type: 'course', ref })).toMatchObject({
    status: 'active',
    complete_proof: true,
  })
  await connection.sql`insert into members.entitlements
    (id,user_id,product_id,product_kind,access_type,course_ref,source_kind,source_id,snapshot,status,granted_at,idempotency_key,created_at,updated_at)
    values (${randomUUID()},${accountId},${randomUUID()},'course','course',${ref},'manual','legacy-continuation','{}'::jsonb,'active',${at}::timestamptz,${randomUUID()},${at}::timestamptz,${at}::timestamptz)`
  expect(await resource(accountId, { type: 'course', ref })).toMatchObject({
    status: 'active',
    ends_at: '2026-12-01T12:00:00.000Z',
    complete_proof: false,
  })
  expect(
    await resource(
      accountId,
      { type: 'course', ref },
      '2026-12-02T12:00:00.000Z',
      '2026-12-02T12:00:00.000Z',
    ),
  ).toMatchObject({ status: 'review', starts_at: null, ends_at: null, complete_proof: false })
})

test('community access is scoped by its exact ref and downloads by the original product', async () => {
  const accountId = randomUUID(),
    productId = randomUUID(),
    start = new Date('2026-11-27T12:00:00.000Z'),
    end = new Date('2026-11-30T12:00:00.000Z')
  for (const ref of ['mural-dos-criadores', 'mural-dos-criadores-visitante']) {
    await grantProvedIndependentResource(connection.db, {
      userId: accountId,
      accessType: 'community',
      courseRef: ref,
      grantedAt: start,
      expiresAt: ref.endsWith('visitante') ? null : end,
      asOf: new Date(at),
    })
  }
  await grantProvedIndependentResource(connection.db, {
    userId: accountId,
    accessType: 'download',
    productId,
    courseRef: null,
    grantedAt: start,
    expiresAt: end,
    asOf: new Date(at),
  })
  await grantProvedIndependentResource(connection.db, {
    userId: accountId,
    accessType: 'download',
    courseRef: null,
    grantedAt: start,
    asOf: new Date(at),
  })
  expect(
    await resource(accountId, { type: 'community', ref: 'mural-dos-criadores' }),
  ).toMatchObject({ status: 'active', ends_at: end.toISOString(), complete_proof: true })
  expect(await resource(accountId, { type: 'download', ref: null, productId })).toMatchObject({
    status: 'active',
    ends_at: end.toISOString(),
    complete_proof: true,
  })
  expect(
    await resource(accountId, { type: 'download', ref: null, productId: randomUUID() }),
  ).toMatchObject({ status: 'inactive', complete_proof: true })
})

test('resource scope is explicit and invalid clocks, types or mixed resource identifiers do not grant permission', async () => {
  const accountId = randomUUID(),
    productId = randomUUID()
  const scopes: Resource[] = [
    { type: null, ref: null },
    { type: 'unknown', ref: 'course' },
    { type: 'course', ref: null },
    { type: 'community', ref: 'mural', productId },
    { type: 'download', ref: null },
    { type: 'download', ref: 'mural', productId },
    { type: 'all_kids_courses', ref: 'mural' },
    { type: 'all_courses', ref: null, productId },
    { type: 'community', ref: 'mural', masterType: 'all_kids_courses' },
    { type: 'course', ref: 'course', masterType: 'unknown' },
  ]
  for (const scope of scopes)
    expect(await resource(accountId, scope)).toMatchObject({
      status: 'review',
      reason: 'invalid-resource-access-scope',
      starts_at: null,
      ends_at: null,
      complete_proof: false,
    })
  expect(await resource(accountId, { type: 'course', ref: 'course' }, null, at)).toMatchObject({
    status: 'review',
    reason: 'invalid-access-clock',
    complete_proof: false,
  })
  expect(await resource(accountId, { type: 'course', ref: 'course' }, at, null)).toMatchObject({
    status: 'review',
    reason: 'invalid-access-point',
    complete_proof: false,
  })
  const [noCourse] =
    await connection.sql`select * from members.resolve_projected_course_access(${accountId}::uuid,'absent',NULL,${at}::timestamptz)`
  expect(noCourse).toMatchObject({ status: 'inactive', reason: 'no-course-entitlement' })
  const [invalidCourse] =
    await connection.sql`select * from members.resolve_projected_course_access(${accountId}::uuid,NULL,NULL,${at}::timestamptz)`
  expect(invalidCourse).toMatchObject({ status: 'review', reason: 'invalid-course-access-scope' })
})
