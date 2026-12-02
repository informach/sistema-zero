import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { GrantManualEntitlementService } from '../../../members/src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { normalizeIndependentEntitlementAccess } from '../../../members/src/domain/entitlement/independent-entitlement-access'
import { captureIndependentEntitlementGrant } from '../../../members/src/domain/entitlement/independent-entitlement-grant'
import { MURAL_GIFT_ACCESS } from '../../../members/src/domain/entitlement/mural-visitor'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAccessReader } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access.reader'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleIndependentEntitlementAccessStore } from '../../../members/src/infrastructure/persistence/drizzle/independent-entitlement-access.store'
import { DrizzleIndependentEntitlementGrantWriter } from '../../../members/src/infrastructure/persistence/drizzle/independent-entitlement-grant.transaction'
import { DrizzleProcessedWebhookRepository } from '../../../members/src/infrastructure/persistence/drizzle/processed-webhook.repository'
import { sql } from '../../../members/tests/drizzle-operators'
import {
  FakeCatalogGateway,
  InMemoryCourseRepository,
} from '../../../members/tests/fakes/in-memory'
import { buildApp, seedSampleCourse, signedWebhookHeaders } from '../../../members/tests/helpers'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  members: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    members = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, { max: 2 })
  } catch (error) {
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await members?.close()
  } finally {
    await rig?.dispose()
  }
})

function fixture(expired = false) {
  const userId = randomUUID(),
    productId = randomUUID(),
    origin = { kind: 'admin' as const, actorId: randomUUID() },
    item = EntitlementAggregate.grant({
      id: randomUUID(),
      userId,
      productId,
      offerId: null,
      productKind: 'course',
      accessType: 'course',
      courseRef: 'native-course',
      sourceKind: 'manual',
      sourceId: 'manual',
      grantedAt: new Date('2026-11-01T12:00:00.000Z'),
      expiresAt: new Date(expired ? '2026-11-02T12:00:00.000Z' : '2027-05-01T12:00:00.000Z'),
      idempotencyKey: `manual:${userId}:${productId}`,
      snapshot: {
        offerId: '',
        offerSlug: '',
        productId,
        sku: '',
        name: 'Curso manual 🧡',
        kind: 'course',
        accessType: 'course',
        courseRef: 'native-course',
        fulfillment: { accessType: 'course', courseRef: 'native-course' },
        resolvedAt: '2026-11-01T12:00:00.000Z',
      },
    })
  return {
    item,
    origin,
    writer: {
      saveMany: (items: EntitlementAggregate[], authenticatedOrigin = origin) =>
        new DrizzleIndependentEntitlementGrantWriter(
          members.db,
          () => new Date('2026-11-01T12:00:00.000Z'),
        )
          .commit({ accountId: userId, items, origin: authenticatedOrigin })
          .then((outcome) => outcome === 'committed'),
    },
  }
}

function httpFixture(
  webhookProcessed?: import('../../../members/src/domain/ports/processed-webhook-repository.port').ProcessedWebhookRepository,
) {
  const clock = () => new Date('2026-11-01T12:00:00.000Z'),
    catalog = new FakeCatalogGateway(),
    courses = new InMemoryCourseRepository(),
    slug = `native-http-${randomUUID()}`
  const grantCourse = seedSampleCourse(courses, slug, 'published', 'kids')
  const grantManual = new GrantManualEntitlementService({
      catalog,
      courses,
      entitlements: new DrizzleEntitlementRepository(members.db),
      grantWriter: new DrizzleIndependentEntitlementGrantWriter(members.db, clock),
      newId: randomUUID,
      clock,
    }),
    token = 'native-sql-gateway-token-32-chars',
    built = buildApp({
      grantManual,
      webhookProcessed: webhookProcessed ?? new DrizzleProcessedWebhookRepository(members.db),
      requireAdmin: true,
      internalToken: token,
    })
  return {
    ...built,
    slug,
    token,
    grantManual,
    grantCatalog: catalog,
    grantCourseId: grantCourse.courseId,
  }
}

test.each([
  { combo: false },
  { combo: true },
])('an unqualified existing course cannot acknowledge a native delivery or commit new combo items: %p', async ({
  combo,
}) => {
  const f = httpFixture(),
    ownerId = randomUUID(),
    sourceId = `scholarship:${randomUUID()}`
  const productId = f.grantCourseId,
    deliveryId = `legacy-ack:${randomUUID()}`
  const expiresAt = new Date('2026-11-16T12:00:00.000Z')
  const legacy = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: ownerId,
    productId,
    productKind: 'course',
    accessType: 'course',
    courseRef: f.slug,
    offerId: null,
    sourceKind: 'manual',
    sourceId,
    grantedAt: new Date('2026-11-01T12:00:00.000Z'),
    expiresAt,
    idempotencyKey: `manual:${ownerId}:${productId}:${sourceId}`,
    snapshot: {
      offerId: '',
      offerSlug: '',
      productId,
      sku: f.slug,
      name: 'Recibo legado sem original',
      kind: 'course',
      accessType: 'course',
      courseRef: f.slug,
      fulfillment: { accessType: 'course', courseRef: f.slug },
      resolvedAt: '2026-11-01T12:00:00.000Z',
    },
  })
  expect(await new DrizzleEntitlementRepository(members.db).save(legacy)).toBe(true)
  const offerSlug = `legacy-combo-${randomUUID()}`
  f.grantCatalog.set(offerSlug, {
    offerId: randomUUID(),
    offerSlug,
    accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
    items: [
      {
        productId,
        sku: f.slug,
        name: 'Curso',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'course', courseRef: f.slug },
      },
      {
        productId: randomUUID(),
        sku: 'mural',
        name: 'Mural',
        kind: 'community',
        isPrimary: false,
        fulfillment: { accessType: 'community', courseRef: MURAL_GIFT_ACCESS.kids.fullRef },
      },
    ],
  })
  const body = JSON.stringify(
    combo
      ? {
          mode: 'offer',
          userId: ownerId,
          offerRef: offerSlug,
          sourceId,
          useOfferAccessPolicy: true,
          anchorAt: '2026-11-01T12:00:00.000Z',
        }
      : {
          mode: 'course',
          userId: ownerId,
          courseRef: f.slug,
          sourceId,
          expiresAt: expiresAt.toISOString(),
        },
  )
  const path = '/members/webhooks/grant-manual'
  const response = await f.app.handle(
    new Request(`http://local${path}`, {
      method: 'POST',
      body,
      headers: signedWebhookHeaders(path, body, deliveryId),
    }),
  )
  expect(response.status).toBe(503)
  expect((await response.json()).error.code).toBe('ENTITLEMENT_ACCESS_UNAVAILABLE')
  const rows = await members.sql<
    { id: string; version: number }[]
  >`select id,version from members.entitlements where user_id = ${ownerId}`
  expect([...rows]).toEqual([{ id: legacy.id, version: 0 }])
  expect(
    await members.sql`select 1 from members.independent_entitlement_grants where account_id = ${ownerId}`,
  ).toHaveLength(0)
  expect(
    await members.sql`select 1 from members.processed_webhooks where delivery_id = ${deliveryId}`,
  ).toHaveLength(0)
  expect(f.hubCalls).toEqual([])
})

test('a proved existing native course can durably acknowledge a new delivery without replacing its original', async () => {
  const f = httpFixture(),
    ownerId = randomUUID(),
    sourceId = `scholarship:${randomUUID()}`
  await f.grantManual.execute(
    {
      mode: 'course',
      userId: ownerId,
      courseRef: f.slug,
      sourceId,
      expiresAt: new Date('2026-11-16T12:00:00.000Z'),
    },
    { kind: 'admin', actorId: randomUUID() },
  )
  const before =
    await members.sql`select record_hash,record from members.independent_entitlement_grants where account_id = ${ownerId}`
  const body = JSON.stringify({
    mode: 'course',
    userId: ownerId.toUpperCase(),
    courseRef: f.slug,
    sourceId,
    expiresAt: '2026-11-16T12:00:00.000Z',
  })
  const deliveryId = `native-existing:${randomUUID()}`,
    path = '/members/webhooks/grant-manual'
  for (let retry = 0; retry < 2; retry++) {
    const response = await f.app.handle(
      new Request(`http://local${path}`, {
        method: 'POST',
        body,
        headers: signedWebhookHeaders(path, body, deliveryId),
      }),
    )
    expect(response.status).toBe(200)
  }
  expect(
    await members.sql`select record_hash,record from members.independent_entitlement_grants where account_id = ${ownerId}`,
  ).toEqual(before)
  expect(
    await members.sql`select 1 from members.processed_webhooks where delivery_id = ${deliveryId} and event_name = 'grant-manual.independent'`,
  ).toHaveLength(1)
  expect(f.hubCalls).toEqual([{ userId: ownerId, event: 'grant' }])
})

test('UUID case aliases preserve the same native owner and never accept another account claim', async () => {
  const f = fixture()
  const writer = new DrizzleIndependentEntitlementGrantWriter(
    members.db,
    () => new Date('2026-11-01T12:00:00.000Z'),
  )
  expect(
    await writer.commit({
      accountId: f.item.userId.toUpperCase(),
      items: [f.item],
      origin: f.origin,
    }),
  ).toBe('committed')
  const deliveryId = `foreign-existing:${randomUUID()}`
  let caught: unknown
  try {
    await writer.commit({
      accountId: randomUUID(),
      items: [],
      requiredExisting: [{ id: f.item.id, version: f.item.version }],
      origin: { kind: 'internal-command', deliveryId },
    })
  } catch (error) {
    caught = error
  }
  expect(caught).toMatchObject({ code: 'ENTITLEMENT_ACCESS_UNAVAILABLE' })
  expect(
    await members.sql`select 1 from members.processed_webhooks where delivery_id = ${deliveryId}`,
  ).toHaveLength(0)
})

test('a real Admin cut after classification makes the stale existing CAS roll back every new native sibling', async () => {
  const f = fixture()
  expect(await f.writer.saveMany([f.item])).toBe(true)
  const expectedVersion = f.item.version
  await new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(members.db, () => new Date('2026-11-05T12:00:00.000Z')),
    new DrizzleEntitlementRepository(members.db),
  ).execute({ id: f.item.id, action: 'revoke', actorId: f.origin.actorId })
  const productId = randomUUID(),
    pendingId = randomUUID()
  const at = new Date('2026-11-06T12:00:00.000Z')
  const pending = EntitlementAggregate.grant({
    id: pendingId,
    userId: f.item.userId,
    productId,
    productKind: 'community',
    accessType: 'community',
    courseRef: MURAL_GIFT_ACCESS.kids.fullRef,
    offerId: null,
    sourceKind: 'manual',
    sourceId: 'new-sibling',
    grantedAt: at,
    expiresAt: new Date('2026-11-16T12:00:00.000Z'),
    idempotencyKey: `native-race:${pendingId}`,
    snapshot: {
      offerId: '',
      offerSlug: '',
      productId,
      sku: 'mural-race',
      name: 'Mural do novo lote',
      kind: 'community',
      accessType: 'community',
      courseRef: MURAL_GIFT_ACCESS.kids.fullRef,
      fulfillment: { accessType: 'community', courseRef: MURAL_GIFT_ACCESS.kids.fullRef },
      resolvedAt: at.toISOString(),
    },
  })
  const storage = () => members.sql`select
    (select count(*)::int from members.entitlement_access_definitions) as definitions,
    (select count(*)::int from members.entitlement_access_intervals) as intervals`
  const before = await storage()
  const deliveryId = `native-cas:${randomUUID()}`
  const outcome = await new DrizzleIndependentEntitlementGrantWriter(members.db, () => at).commit({
    accountId: f.item.userId,
    items: [pending],
    requiredExisting: [{ id: f.item.id, version: expectedVersion }],
    origin: { kind: 'internal-command', deliveryId },
  })
  expect(outcome).toBe('conflict')
  expect(
    await members.sql`select 1 from members.entitlements where id = ${pendingId}`,
  ).toHaveLength(0)
  expect(
    await members.sql`select 1 from members.independent_entitlement_grants where entitlement_id = ${pendingId}`,
  ).toHaveLength(0)
  expect(
    await members.sql`select 1 from members.independent_entitlement_access_heads where entitlement_id = ${pendingId}`,
  ).toHaveLength(0)
  expect(
    await members.sql`select 1 from members.processed_webhooks where delivery_id = ${deliveryId}`,
  ).toHaveLength(0)
  expect(await storage()).toEqual(before)
  expect((await new DrizzleEntitlementRepository(members.db).findById(f.item.id))?.status).toBe(
    'revoked',
  )
})

test('an empty fresh delivery cannot create a successful native marker', async () => {
  const deliveryId = `native-empty:${randomUUID()}`
  let caught: unknown
  try {
    await new DrizzleIndependentEntitlementGrantWriter(members.db).commit({
      accountId: randomUUID(),
      items: [],
      origin: { kind: 'internal-command', deliveryId },
    })
  } catch (error) {
    caught = error
  }
  expect(caught).toMatchObject({ code: 'ENTITLEMENT_ACCESS_UNAVAILABLE' })
  expect(
    await members.sql`select 1 from members.processed_webhooks where delivery_id = ${deliveryId}`,
  ).toHaveLength(0)
})

test('two actual HTTP executors serialize one original and never overwrite the winning authenticated provenance', async () => {
  const f = httpFixture(),
    ownerId = randomUUID(),
    actors = [randomUUID(), randomUUID()],
    body = JSON.stringify({ mode: 'course', userId: ownerId.toUpperCase(), courseRef: f.slug }),
    send = (actorId: string) =>
      f.app.handle(
        new Request('http://local/members/admin/entitlements', {
          method: 'POST',
          body,
          headers: {
            'content-type': 'application/json',
            'x-internal-token': f.token,
            'x-auth-user-role': 'admin',
            'x-auth-user-status': 'active',
            'x-auth-user-id': actorId,
          },
        }),
      )
  const attempts = await Promise.allSettled(actors.map(send))
  for (const attempt of attempts) {
    if (attempt.status === 'rejected') throw attempt.reason
    expect(attempt.value.status).toBe(201)
    const response = await attempt.value.json()
    expect(response.granted[0]).toMatchObject({
      userId: ownerId,
      status: 'active',
      activeNow: true,
      accessStatus: 'active',
      accessWindow: { startsAt: '2026-11-01T12:00:00.000Z', endsAt: null },
      accessEvaluatedAt: '2026-11-01T12:00:00.000Z',
    })
  }
  const before = await rig.db
    .sql`select record_hash,record from members.independent_entitlement_grants where account_id=${ownerId}`
  expect(before).toHaveLength(1)
  expect(actors).toContain(before[0]!.record.origin.actorId)
  expect((await send(randomUUID())).status).toBe(201)
  expect(
    await rig.db
      .sql`select record_hash,record from members.independent_entitlement_grants where account_id=${ownerId}`,
  ).toEqual(before)
})

test.each([
  7,
  null,
])('the gift preserves original announcement %s despite catalog drift, and its independent visitor', async (advertised) => {
  const f = httpFixture(),
    ownerId = randomUUID(),
    deliveryId = `native-gift:${randomUUID()}`,
    sourceId = `scholarship:${randomUUID()}`,
    offerId = randomUUID(),
    offerSlug = `native-gift-${randomUUID()}`
  f.grantCatalog.set(offerSlug, {
    offerId,
    offerSlug,
    accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
    advertisedAccessDays: 3,
    items: [
      {
        productId: randomUUID(),
        sku: f.slug,
        name: 'Curso do presente',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'course', courseRef: f.slug },
      },
      {
        productId: randomUUID(),
        sku: 'mural',
        name: 'Mural',
        kind: 'community',
        isPrimary: false,
        fulfillment: { accessType: 'community', courseRef: MURAL_GIFT_ACCESS.kids.fullRef },
      },
    ],
  })
  const path = '/members/webhooks/grant-manual',
    body = JSON.stringify({
      mode: 'offer',
      userId: ownerId,
      offerRef: offerSlug,
      sourceId,
      useOfferAccessPolicy: true,
      anchorAt: '2026-11-01T12:00:00.000Z',
      accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
      advertisedAccessDays: advertised,
      audience: 'kids',
    }),
    response = await f.app.handle(
      new Request(`http://local${path}`, {
        method: 'POST',
        body,
        headers: signedWebhookHeaders(path, body, deliveryId),
      }),
    )
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true, granted: 3 })
  const stored = await new DrizzleEntitlementRepository(members.db).listByUserId(ownerId),
    reader = new DrizzleEntitlementAccessReader(members.db, ownerId),
    current = await reader.readMany(
      stored.map((item) => item.id),
      new Date('2026-11-17T12:00:00.000Z'),
    )
  expect(stored).toHaveLength(3)
  for (const item of stored) {
    const model = current.get(item.id)
    if (item.courseRef === MURAL_GIFT_ACCESS.kids.visitorRef) {
      expect(model?.resolution).toMatchObject({
        status: 'active',
        authority: 'independent',
        window: { endsAt: null },
      })
    } else {
      expect(model?.resolution.status).toBe('inactive')
      expect(item.expiresAt?.toISOString()).toBe('2026-11-16T12:00:00.000Z')
      expect(item.snapshot.advertisedAccessDays).toBe(advertised ?? undefined)
      expect(item.snapshot.advertisedEndsAt).toBe(
        advertised === null ? undefined : '2026-11-08T12:00:00.000Z',
      )
    }
  }
  expect(
    await rig.db.sql`select 1 from members.studio_hosting_source_heads where account_id=${ownerId}`,
  ).toHaveLength(0)
  const originals = await rig.db
    .sql`select record_hash,record from members.independent_entitlement_grants where account_id=${ownerId} order by entitlement_id`
  expect(originals).toHaveLength(3)
  f.grantCatalog.set(offerSlug, {
    offerId,
    offerSlug,
    items: [],
    accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    advertisedAccessDays: 2,
  })
  const retry = await f.app.handle(
    new Request(`http://local${path}`, {
      method: 'POST',
      body,
      headers: signedWebhookHeaders(path, body, deliveryId),
    }),
  )
  // The same authenticated delivery is acknowledged by its retained native marker,
  // independently of subsequent catalog changes. A new delivery is a separate command.
  expect(retry.status).toBe(200)
  expect(await retry.json()).toEqual({ ok: true, deduped: true })
  expect(
    await rig.db
      .sql`select record_hash,record from members.independent_entitlement_grants where account_id=${ownerId} order by entitlement_id`,
  ).toEqual(originals)
})

test.each([
  { name: 'no policy', accessPolicy: undefined },
  { name: 'no anchor', anchorAt: undefined },
  { name: 'not an offer-policy gift', useOfferAccessPolicy: false },
  { name: 'advertisement equals real access', advertisedAccessDays: 15 },
  { name: 'advertisement exceeds real access', advertisedAccessDays: 16 },
  { name: 'zero advertisement', advertisedAccessDays: 0 },
  { name: 'fractional advertisement', advertisedAccessDays: 1.5 },
  {
    name: 'months cannot be announced as bonus days',
    accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
  },
  {
    name: 'lifetime cannot announce bonus days',
    accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
  },
])('an invalid original gift announcement cannot create rows or acknowledge delivery: $name', async (override) => {
  const f = httpFixture(),
    ownerId = randomUUID(),
    deliveryId = `bad-gift-promise:${randomUUID()}`
  f.grantCatalog.set('valid-gift-offer', {
    offerId: randomUUID(),
    offerSlug: 'valid-gift-offer',
    accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
    items: [
      {
        productId: randomUUID(),
        sku: f.slug,
        name: 'Curso',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'course', courseRef: f.slug },
      },
    ],
  })
  const { name: _name, ...fields } = override
  const body = JSON.stringify({
    mode: 'offer',
    userId: ownerId,
    offerRef: 'valid-gift-offer',
    sourceId: `scholarship:${randomUUID()}`,
    useOfferAccessPolicy: true,
    accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
    anchorAt: '2026-11-01T12:00:00.000Z',
    audience: 'kids',
    advertisedAccessDays: 7,
    ...fields,
  })
  const path = '/members/webhooks/grant-manual'
  const response = await f.app.handle(
    new Request(`http://local${path}`, {
      method: 'POST',
      body,
      headers: signedWebhookHeaders(path, body, deliveryId),
    }),
  )
  expect(response.status).toBe(
    override.name === 'zero advertisement' || override.name === 'fractional advertisement'
      ? 400
      : 502,
  )
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${ownerId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.independent_entitlement_grants where account_id=${ownerId}`,
  ).toHaveLength(0)
  expect(
    await rig.db.sql`select 1 from members.processed_webhooks where delivery_id=${deliveryId}`,
  ).toHaveLength(0)
})

test('a failure after the original and sealed definition rolls back the entire new native grant', async () => {
  const f = fixture(),
    state = structuredClone(f.item.toSnapshot()),
    created = new Date('2026-11-01T12:00:00.123Z'),
    at = new Date('2026-11-02T12:00:00.000Z')
  state.grantedAt = created
  state.createdAt = created
  state.updatedAt = created
  const item = EntitlementAggregate.restore(state),
    grant = captureIndependentEntitlementGrant(state, f.origin, at),
    normalized = normalizeIndependentEntitlementAccess({
      grant,
      entitlement: state,
      actions: [],
      asOf: at.toISOString(),
    })
  if (normalized.status !== 'resolved')
    throw new Error('Controlled original must have resolved periods')
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_definitions where definition_hash=${normalized.definitionHash}`,
  ).toHaveLength(0)
  await rig.db.sql.begin(async (tx) => {
    await tx`create table members.mp_native_fail_owner(account_id uuid primary key)`
    await tx`insert into members.mp_native_fail_owner(account_id) values(${state.userId})`
    await tx`create function members.mp_native_fail_access() returns trigger language plpgsql as $$ begin
      if exists(select 1 from members.mp_native_fail_owner where account_id=NEW.account_id) then raise exception 'Controlled native access failure' using errcode='23514',constraint='mp_native_injected_failure'; end if;
      return NEW; end $$`
    await tx`create trigger mp_native_fail_access before insert on members.independent_entitlement_access_heads for each row execute function members.mp_native_fail_access()`
  })
  try {
    expect(
      await sqlRejection(
        new DrizzleIndependentEntitlementGrantWriter(members.db, () => at).commit({
          accountId: state.userId,
          items: [item],
          origin: f.origin,
        }),
      ),
    ).toMatchObject({ code: '23514', constraint: 'mp_native_injected_failure' })
  } finally {
    await rig.db.sql.begin(async (tx) => {
      await tx`drop trigger mp_native_fail_access on members.independent_entitlement_access_heads`
      await tx`drop function members.mp_native_fail_access()`
      await tx`drop table members.mp_native_fail_owner`
    })
  }
  expect(await rig.db.sql`select 1 from members.entitlements where id=${item.id}`).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.independent_entitlement_grants where entitlement_id=${item.id}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_definitions where definition_hash=${normalized.definitionHash}`,
  ).toHaveLength(0)
})

test('terminal deletion removes native originals and read heads and no authenticated replay can recreate access', async () => {
  const f = fixture()
  expect(await f.writer.saveMany([f.item], f.origin)).toBe(true)
  expect(
    await sqlRejection(
      rig.db
        .sql`delete from members.independent_entitlement_grants where entitlement_id=${f.item.id}`,
    ),
  ).toMatchObject({ code: '23514', constraint: 'independent_original_retained' })
  expect(
    await sqlRejection(
      rig.db
        .sql`delete from members.independent_entitlement_access_heads where entitlement_id=${f.item.id}`,
    ),
  ).toMatchObject({ code: '23514', constraint: 'independent_access_retained' })
  await rig.db.sql.begin(async (tx) => {
    await tx`insert into members.account_deletion_fences(account_id,created_at) values(${f.item.userId},clock_timestamp())`
    await tx`delete from members.entitlements where id=${f.item.id}`
  })
  expect(
    await rig.db
      .sql`select 1 from members.independent_entitlement_grants where entitlement_id=${f.item.id}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.independent_entitlement_access_heads where entitlement_id=${f.item.id}`,
  ).toHaveLength(0)
  let denied = false
  try {
    await f.writer.saveMany([f.item], f.origin)
  } catch (error) {
    expect(error).toBeInstanceOf(ForbiddenError)
    denied = true
  }
  expect(denied).toBe(true)
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${f.item.userId}`,
  ).toHaveLength(0)
})

test('actual Admin HTTP authentication supplies the private original actor and absence of identity cannot create a grant', async () => {
  const f = httpFixture(),
    actorId = randomUUID(),
    ownerId = randomUUID(),
    body = JSON.stringify({ mode: 'course', userId: ownerId, courseRef: f.slug }),
    headers = {
      'content-type': 'application/json',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'x-internal-token': f.token,
    }
  const missing = await f.app.handle(
    new Request('http://local/members/admin/entitlements', { method: 'POST', headers, body }),
  )
  expect(missing.status).toBe(401)
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${ownerId}`,
  ).toHaveLength(0)
  const granted = await f.app.handle(
    new Request('http://local/members/admin/entitlements', {
      method: 'POST',
      headers: { ...headers, 'x-auth-user-id': actorId },
      body,
    }),
  )
  expect(granted.status).toBe(201)
  const [record] = await rig.db
    .sql`select record from members.independent_entitlement_grants where account_id=${ownerId}`
  expect(record!.record.origin).toEqual({ kind: 'admin', actorId })
  expect(
    (
      await new DrizzleEntitlementAccessReader(members.db, ownerId).resolveCourse(
        f.slug,
        new Date('2026-11-02T12:00:00.000Z'),
      )
    ).status,
  ).toBe('active')
})

test('actual HMAC delivery supplies independent gift provenance, keeps the original source and replays without another grant', async () => {
  const f = httpFixture(),
    ownerId = randomUUID(),
    deliveryId = `native-gift:${randomUUID()}`,
    sourceId = `scholarship:${randomUUID()}`,
    path = '/members/webhooks/grant-manual',
    body = JSON.stringify({
      mode: 'course',
      userId: ownerId,
      courseRef: f.slug,
      sourceId,
      audience: 'kids',
      expiresAt: '2027-05-01T12:00:00.000Z',
    })
  const unsigned = await f.app.handle(
    new Request(`http://local${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    }),
  )
  expect(unsigned.status).toBe(401)
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${ownerId}`,
  ).toHaveLength(0)
  const send = () =>
    f.app.handle(
      new Request(`http://local${path}`, {
        method: 'POST',
        headers: signedWebhookHeaders(path, body, deliveryId),
        body,
      }),
    )
  const first = await send()
  expect(first.status).toBe(200)
  expect(await first.json()).toEqual({ ok: true, granted: 1 })
  const repeat = await send()
  expect(await repeat.json()).toEqual({ ok: true, deduped: true })
  const records = await rig.db
    .sql`select g.record,e.source_id from members.independent_entitlement_grants g
    join members.entitlements e on e.id=g.entitlement_id where g.account_id=${ownerId}`
  expect(records).toHaveLength(1)
  expect(records[0]!.record.origin).toEqual({ kind: 'internal-command', deliveryId })
  expect(records[0]!.source_id).toBe(sourceId)
})

test('a new native original, sealed permission and physical row commit together without a financial or hosting source', async () => {
  const f = fixture()
  expect(await f.writer.saveMany([f.item], f.origin)).toBe(true)
  const [stored] = await rig.db
    .sql`select g.record,g.record_hash,h.admin_version,h.entitlement_version,d.status,d.interval_count,
    (select count(*)::int from members.financial_entitlement_source_heads where account_id=g.account_id) as financial_count,
    (select count(*)::int from members.studio_hosting_source_heads where account_id=g.account_id) as hosting_count
    from members.independent_entitlement_grants g join members.independent_entitlement_access_heads h using(entitlement_id)
    join members.entitlement_access_definitions d on d.definition_hash=h.definition_hash where g.entitlement_id=${f.item.id}`
  expect(stored).toMatchObject({
    admin_version: 0,
    entitlement_version: 0,
    status: 'resolved',
    interval_count: 1,
    financial_count: 0,
    hosting_count: 0,
  })
  expect(stored!.record.origin).toEqual(f.origin)
  expect(stored!.record_hash).toBe(
    captureIndependentEntitlementGrant(
      f.item.toSnapshot(),
      f.origin,
      new Date(stored!.record.recordedAt),
    ).recordHash,
  )
  const reader = new DrizzleEntitlementAccessReader(members.db, f.item.userId),
    at = new Date('2026-11-03T12:00:00.000Z'),
    model = (await reader.readMany([f.item.id], at)).get(f.item.id)
  expect(model?.resolution).toEqual({
    status: 'active',
    authority: 'independent',
    evaluatedAt: at.toISOString(),
    window: { startsAt: '2026-11-01T12:00:00.000Z', endsAt: '2027-05-01T12:00:00.000Z' },
  })
  expect(await reader.resolveCourse('another-course', at)).toEqual({
    status: 'inactive',
    reason: 'no-course-entitlement',
  })
  const course = await reader.resolveCourse('native-course', at)
  expect(course.status).toBe('active')
  if (course.status !== 'active')
    throw new Error('The actual independent original must resolve its own course')
  expect(course.entitlement.id).toBe(f.item.id)
  expect(await reader.resolveCourse('native-course', new Date('2027-05-01T12:00:00.000Z'))).toEqual(
    { status: 'inactive', reason: 'outside-current-window' },
  )
  expect(
    (
      await new DrizzleEntitlementAccessReader(members.db, randomUUID()).readMany([f.item.id], at)
    ).get(f.item.id),
  ).toBeNull()
})

test('real native Admin revocation and restoration preserve a gap and only the requested new finite window', async () => {
  const f = fixture(),
    reader = new DrizzleEntitlementAccessReader(members.db, f.item.userId)
  await f.writer.saveMany([f.item], f.origin)
  let at = new Date('2026-11-05T12:00:00.000Z')
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(members.db, () => new Date(at)),
    new DrizzleEntitlementRepository(members.db),
  )
  const revokedView = await admin.execute({
    id: f.item.id,
    actorId: f.origin.actorId,
    action: 'revoke',
  })
  expect(revokedView).toMatchObject({
    activeNow: false,
    accessStatus: 'inactive',
    accessWindow: null,
  })
  expect(await reader.resolveCourse('native-course', at)).toEqual({
    status: 'inactive',
    reason: 'outside-current-window',
  })
  at = new Date('2026-11-10T12:00:00.000Z')
  await admin.execute({
    id: f.item.id,
    actorId: f.origin.actorId,
    action: 'extend',
    expiresAt: new Date('2026-11-15T12:00:00.000Z'),
  })
  const course = await reader.resolveCourse('native-course', at)
  expect(course.status).toBe('active')
  if (course.status !== 'active')
    throw new Error('The audited native restoration must be available')
  expect(course.window).toEqual({
    startsAt: '2026-11-10T12:00:00.000Z',
    endsAt: '2026-11-15T12:00:00.000Z',
  })
  expect(await reader.resolveCourse('native-course', new Date('2026-11-15T12:00:00.000Z'))).toEqual(
    { status: 'inactive', reason: 'outside-current-window' },
  )
  const periods = await rig.db
    .sql`select i.starts_at,i.ends_at from members.independent_entitlement_access_heads h
    join members.entitlement_access_intervals i on i.definition_hash=h.definition_hash where h.entitlement_id=${f.item.id} order by i.starts_at`
  expect(
    periods.map((p) => [
      new Date(String(p.starts_at)).toISOString(),
      new Date(String(p.ends_at)).toISOString(),
    ]),
  ).toEqual([
    ['2026-11-01T12:00:00.000Z', '2026-11-05T12:00:00.000Z'],
    ['2026-11-10T12:00:00.000Z', '2026-11-15T12:00:00.000Z'],
  ])
})

test('an authenticated context cannot relabel an already stored legacy row as a new original', async () => {
  const f = fixture()
  expect(await new DrizzleEntitlementRepository(members.db).save(f.item)).toBe(true)
  const receipt = captureIndependentEntitlementGrant(f.item.toSnapshot(), f.origin, new Date())
  expect(
    await sqlRejection(
      members.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('members.independent_entitlement_origin',${JSON.stringify(f.origin)},true)`,
        )
        await new DrizzleIndependentEntitlementAccessStore(tx, f.item.userId).recordNew([receipt])
      }),
    ),
  ).toMatchObject({ code: '23514', constraint: 'independent_original_new_insert' })
  expect(
    await rig.db
      .sql`select 1 from members.independent_entitlement_grants where entitlement_id=${f.item.id}`,
  ).toHaveLength(0)
})

test('a native writer cannot acknowledge the new physical row while omitting its original and current permission', async () => {
  const f = fixture()
  expect(
    await sqlRejection(
      members.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('members.independent_entitlement_origin',${JSON.stringify(f.origin)},true)`,
        )
        await new DrizzleEntitlementRepository(tx).save(f.item)
      }),
    ),
  ).toMatchObject({ code: '23514', constraint: 'independent_access_required' })
  expect(await rig.db.sql`select 1 from members.entitlements where id=${f.item.id}`).toHaveLength(0)
})

test('an old mutation without native reconciliation cannot leave a different physical CAS behind', async () => {
  const f = fixture()
  expect(await f.writer.saveMany([f.item], f.origin)).toBe(true)
  expect(
    await sqlRejection(
      rig.db.sql.begin(async (tx) => {
        const changed =
          await tx`update members.entitlements set version=version+1,status='revoked',revoked_at=clock_timestamp() where id=${f.item.id} returning id,status,version`
        expect(changed).toHaveLength(1)
      }),
    ),
  ).toMatchObject({ code: '23514', constraint: 'independent_access_required' })
  const actual = await new DrizzleEntitlementRepository(members.db).findById(f.item.id)
  expect(actual?.status).toBe('active')
  expect(actual?.version).toBe(0)
})

test('a known natural expiration may advance the physical CAS without inventing an Admin action', async () => {
  const f = fixture(true)
  await f.writer.saveMany([f.item], f.origin)
  const repository = new DrizzleEntitlementRepository(members.db),
    actual = await repository.findById(f.item.id)
  if (!actual) throw new Error('The actual native grant is missing')
  actual.expire(new Date())
  expect(await repository.update(actual)).toBe(true)
  const [counts] = await rig.db.sql`select e.status,e.version,h.entitlement_version,
    (select count(*)::int from members.entitlement_admin_actions where entitlement_id=e.id) as audits
    from members.entitlements e join members.independent_entitlement_access_heads h on h.entitlement_id=e.id where e.id=${f.item.id}`
  expect(counts).toEqual({ status: 'expired', version: 1, entitlement_version: 0, audits: 0 })
})

test('the durable signed delivery commits with its grants and survives an acknowledgement failure and retention', async () => {
  const repository = new DrizzleProcessedWebhookRepository(members.db),
    f = httpFixture({
      isProcessed: (id) => repository.isProcessed(id),
      markProcessed: async () => {
        throw new Error('Controlled lost acknowledgement')
      },
    }),
    ownerId = randomUUID(),
    deliveryId = `native-durable:${randomUUID()}`,
    offerSlug = `native-durable-offer:${randomUUID()}`,
    productId = randomUUID(),
    path = '/members/webhooks/grant-manual'
  f.grantCatalog.set(offerSlug, {
    offerId: randomUUID(),
    offerSlug,
    accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    items: [
      {
        productId,
        sku: f.slug,
        name: 'Original six months',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'course', courseRef: f.slug },
      },
    ],
  })
  const body = JSON.stringify({
      mode: 'offer',
      userId: ownerId,
      offerRef: offerSlug,
      sourceId: `scholarship:${randomUUID()}`,
      useOfferAccessPolicy: true,
      anchorAt: '2026-11-01T12:00:00.000Z',
    }),
    send = () =>
      f.app.handle(
        new Request(`http://local${path}`, {
          method: 'POST',
          body,
          headers: signedWebhookHeaders(path, body, deliveryId),
        }),
      )
  expect((await send()).status).toBe(500)
  const originals = await rig.db
    .sql`select id,expires_at from members.entitlements where user_id=${ownerId}`
  expect(originals).toHaveLength(1)
  expect(new Date(String(originals[0]!.expires_at)).toISOString()).toBe('2027-05-01T12:00:00.000Z')
  const markers = await rig.db
    .sql`select event_name from members.processed_webhooks where delivery_id=${deliveryId}`
  expect(markers.map((row) => row.event_name)).toEqual(['grant-manual.independent'])
  f.grantCatalog.offers.delete(offerSlug)
  // Prune expires ordinary dedupe data but must keep accepted native command composition.
  const ordinary = `ordinary-prunable:${randomUUID()}`
  await repository.markProcessed(ordinary, 'showcase')
  await repository.pruneProcessedBefore(new Date('2099-01-01T00:00:00.000Z'))
  expect(await repository.isProcessed(ordinary)).toBe(false)
  expect(await repository.isProcessed(deliveryId)).toBe(true)
  const replay = await send()
  expect(replay.status).toBe(200)
  expect(await replay.json()).toEqual({ ok: true, deduped: true })
  expect(
    await rig.db.sql`select id,expires_at from members.entitlements where user_id=${ownerId}`,
  ).toEqual(originals)
})

test('concurrent signed delivery commits for only one owner and rolls back the complete losing batch', async () => {
  const first = fixture(),
    second = fixture(),
    deliveryId = `native-owner-race:${randomUUID()}`,
    origin = { kind: 'internal-command' as const, deliveryId },
    writer = new DrizzleIndependentEntitlementGrantWriter(
      members.db,
      () => new Date('2026-11-01T12:00:00.000Z'),
    ),
    outcomes = await Promise.all(
      [first, second].map((f) =>
        writer.commit({
          accountId: f.item.toSnapshot().userId,
          items: [f.item],
          origin,
        }),
      ),
    )
  expect(outcomes.filter((outcome) => outcome === 'committed')).toHaveLength(1)
  expect(outcomes.filter((outcome) => outcome === 'duplicate-delivery')).toHaveLength(1)
  const ids = [first.item.id, second.item.id]
  expect(
    await rig.db.sql`select id from members.entitlements where id=any(${ids}::uuid[])`,
  ).toHaveLength(1)
  expect(
    await rig.db
      .sql`select entitlement_id from members.independent_entitlement_grants where entitlement_id=any(${ids}::uuid[])`,
  ).toHaveLength(1)
  expect(
    await rig.db
      .sql`select entitlement_id from members.independent_entitlement_access_heads where entitlement_id=any(${ids}::uuid[])`,
  ).toHaveLength(1)
  expect(
    await rig.db.sql`select 1 from members.processed_webhooks where delivery_id=${deliveryId}`,
  ).toHaveLength(1)
})

function courseReadHttp(ownerId: string, at: string) {
  const repository = new DrizzleEntitlementRepository(members.db),
    token = 'native-course-read-gateway-32chars',
    built = buildApp({
      now: new Date(at),
      courseAccessEntitlements: repository,
      memberDetailEntitlements: repository,
      requireAdmin: true,
      internalToken: token,
    })
  seedSampleCourse(built.courses, 'native-course', 'published', 'kids')
  const course = built.courses.courses.find((item) => item.slug === 'native-course')
  if (!course) throw new Error('Expected the recorded parent course fixture')
  course.learner = 'parents'
  const get = () =>
    built.app.handle(
      new Request('http://local/members/courses/native-course?audience=kids', {
        headers: { 'x-auth-user-id': ownerId, 'x-internal-token': token },
      }),
    )
  const adminGet = () =>
    built.app.handle(
      new Request(`http://local/members/admin/members/${ownerId}`, {
        headers: {
          'x-internal-token': token,
          'x-auth-user-id': ownerId,
          'x-auth-user-role': 'admin',
          'x-auth-user-status': 'active',
        },
      }),
    )
  return { ...built, repository, get, adminGet }
}

test('real course HTTP consumes native read proofs, keeps writer aggregates separate and reflects revoke and finite restoration', async () => {
  const f = fixture(),
    ownerId = f.item.userId
  await f.writer.saveMany([f.item], f.origin)
  const http = courseReadHttp(ownerId, '2026-11-03T12:00:00.000Z'),
    response = await http.get()
  expect(response.status).toBe(200)
  expect((await response.json()).access).toEqual({
    accessType: 'course',
    expiresAt: '2027-05-01T12:00:00.000Z',
  })
  const active = await http.repository.listActiveByUser(
    ownerId,
    new Date('2026-11-03T12:00:00.000Z'),
  )
  expect(active).toHaveLength(1)
  expect('revoke' in active[0]!).toBe(false)
  expect('revoke' in (await http.repository.findById(f.item.id))!).toBe(true)
  let at = new Date('2026-11-05T12:00:00.000Z')
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(members.db, () => at),
    new DrizzleEntitlementRepository(members.db),
  )
  await admin.execute({ id: f.item.id, actorId: f.origin.actorId, action: 'revoke' })
  http.clockRef.now = new Date('2026-11-07T12:00:00.000Z')
  expect((await http.get()).status).toBe(403)
  at = new Date('2026-11-10T12:00:00.000Z')
  await admin.execute({
    id: f.item.id,
    actorId: f.origin.actorId,
    action: 'extend',
    expiresAt: new Date('2026-11-15T12:00:00.000Z'),
  })
  http.clockRef.now = new Date('2026-11-11T12:00:00.000Z')
  const restored = await http.get()
  expect(restored.status).toBe(200)
  expect((await restored.json()).access.expiresAt).toBe('2026-11-15T12:00:00.000Z')
  const restoredAdmin = await http.adminGet()
  expect(restoredAdmin.status).toBe(200)
  expect((await restoredAdmin.json()).entitlements[0]).toMatchObject({
    status: 'active',
    activeNow: true,
    accessStatus: 'active',
    expiresAt: '2026-11-15T12:00:00.000Z',
    accessWindow: { startsAt: '2026-11-10T12:00:00.000Z', endsAt: '2026-11-15T12:00:00.000Z' },
  })
  http.clockRef.now = new Date('2026-11-16T12:00:00.000Z')
  expect((await http.get()).status).toBe(403)
  expect((await http.repository.findById(f.item.id))?.status).toBe('active')
  const [original] = await rig.db
    .sql`select record from members.independent_entitlement_grants where entitlement_id=${f.item.id}`
  expect(original!.record.original.expiresAt).toBe('2027-05-01T12:00:00.000Z')
})

test('real course HTTP distinguishes unqualified legacy authority from known absence without allowing an active physical row', async () => {
  const f = fixture(),
    http = courseReadHttp(f.item.userId, '2026-11-03T12:00:00.000Z')
  expect((await http.get()).status).toBe(403)
  await http.repository.save(f.item)
  const unavailable = await http.get()
  expect(unavailable.status).toBe(503)
  expect((await unavailable.json()).error.code).toBe('ENTITLEMENT_ACCESS_UNAVAILABLE')
  const detail = await http.adminGet()
  expect(detail.status).toBe(200)
  const storedDetail = await detail.json()
  expect(storedDetail.entitlements).toHaveLength(1)
  expect(storedDetail.entitlements[0]).toMatchObject({
    status: 'active',
    activeNow: false,
    accessStatus: 'review',
    accessWindow: null,
    expiresAt: '2027-05-01T12:00:00.000Z',
    accessEvaluatedAt: '2026-11-03T12:00:00.000Z',
  })
  expect(
    await http.repository.listActiveByUser(f.item.userId, new Date('2026-11-03T12:00:00.000Z')),
  ).toHaveLength(0)
  expect((await http.repository.findById(f.item.id))?.status).toBe('active')
  const original = f.item.toSnapshot(),
    productId = randomUUID(),
    independent = EntitlementAggregate.restore({
      ...original,
      id: randomUUID(),
      productId,
      snapshot: { ...original.snapshot, productId },
      idempotencyKey: `manual:${original.userId}:${productId}`,
    })
  expect(
    await new DrizzleIndependentEntitlementGrantWriter(
      members.db,
      () => new Date('2026-11-01T12:00:00.000Z'),
    ).commit({ accountId: original.userId, items: [independent], origin: f.origin }),
  ).toBe('committed')
  const separatelyProved = await http.get()
  expect(separatelyProved.status).toBe(200)
  expect((await separatelyProved.json()).access.expiresAt).toBe('2027-05-01T12:00:00.000Z')
})

test('a bounded batch resolves 128 real native course windows and preserves account isolation', async () => {
  const f = fixture(),
    original = f.item.toSnapshot()
  const items = Array.from({ length: 128 }, (_, index) => {
    const productId = randomUUID(),
      courseRef = `card-batch-${index}`
    return EntitlementAggregate.grant({
      ...original,
      id: randomUUID(),
      productId,
      courseRef,
      idempotencyKey: `card-batch:${f.item.userId}:${productId}`,
      snapshot: {
        ...original.snapshot,
        productId,
        courseRef,
        fulfillment: { accessType: 'course', courseRef },
      },
    })
  })
  expect(await f.writer.saveMany(items, f.origin)).toBe(true)
  const refs = items.map((item) => item.courseRef!)
  const at = new Date('2026-11-02T12:00:00.000Z')
  const started = performance.now()
  const batch = await new DrizzleEntitlementAccessReader(members.db, f.item.userId).resolveCourses(
    refs,
    at,
  )
  console.info(
    `course-windows: 128 native courses resolved in ${Math.round(performance.now() - started)}ms`,
  )
  expect(batch.size).toBe(128)
  expect(
    items.every((item) => {
      const decision = batch.get(item.courseRef!)
      return (
        decision?.status === 'active' &&
        decision.entitlement.id === item.id &&
        decision.window.startsAt === original.grantedAt.toISOString() &&
        decision.window.endsAt === original.expiresAt?.toISOString()
      )
    }),
  ).toBe(true)
  const foreign = await new DrizzleEntitlementAccessReader(members.db, randomUUID()).resolveCourses(
    refs,
    at,
  )
  expect(foreign.size).toBe(128)
  expect([...foreign.values()].every((decision) => decision.status === 'inactive')).toBe(true)
})

test('real signed Mural trial cannot turn an unqualified legacy course receipt into a new grant', async () => {
  const f = httpFixture(),
    original = fixture().item.toSnapshot()
  const sourceId = `scholarship:${randomUUID()}`
  const expiresAt = new Date('2026-11-04T12:00:00.000Z')
  const parent = EntitlementAggregate.grant({
    ...original,
    productId: f.grantCourseId,
    courseRef: f.slug,
    sourceId,
    expiresAt,
    idempotencyKey: `manual:${original.userId}:${f.grantCourseId}:${sourceId}`,
    snapshot: {
      ...original.snapshot,
      productId: f.grantCourseId,
      courseRef: f.slug,
      giftAudience: 'kids',
      fulfillment: { accessType: 'course', courseRef: f.slug },
    },
  })
  const repository = new DrizzleEntitlementRepository(members.db)
  expect(await repository.save(parent)).toBe(true)
  const path = '/members/webhooks/grant-manual',
    deliveryId = `unqualified-mural:${randomUUID()}`
  const body = JSON.stringify({
    mode: 'mural_trial',
    userId: original.userId,
    courseRef: f.slug,
    sourceId,
    expiresAt: expiresAt.toISOString(),
    audience: 'kids',
  })
  const response = await f.app.handle(
    new Request(`http://local${path}`, {
      method: 'POST',
      body,
      headers: signedWebhookHeaders(path, body, deliveryId),
    }),
  )
  expect(response.status).toBe(503)
  expect((await response.json()).error.code).toBe('ENTITLEMENT_ACCESS_UNAVAILABLE')
  expect(await repository.listByUserId(original.userId)).toHaveLength(1)
  expect(
    await rig.db.sql`select 1 from members.processed_webhooks where delivery_id=${deliveryId}`,
  ).toHaveLength(0)
})
