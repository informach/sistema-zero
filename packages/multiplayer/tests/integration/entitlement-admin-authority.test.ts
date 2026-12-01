import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { normalizeAdministrativeHostingSource } from '../../../members/src/domain/entitlement/administrative-hosting-source'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { readEntitlementAdminAction } from '../../../members/src/domain/entitlement/entitlement-admin-action'
import {
  MAX_ENTITLEMENT_ADMIN_ACTIONS,
  normalizeEntitlementAdminTimeline,
} from '../../../members/src/domain/entitlement/entitlement-admin-timeline'
import { normalizeEntitlementFinancialCoverage } from '../../../members/src/domain/entitlement/financial-admin-coverage'
import { lockBillingAccount } from '../../../members/src/infrastructure/persistence/drizzle/billing-owner-lock'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { entitlementAdminActions } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin-schema'
import { eq } from '../../../members/tests/drizzle-operators'
import { buildApp } from '../../../members/tests/helpers'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>
const clock = () => new Date('2026-11-30T12:00:00.000Z')
const faultActor = '00000000-0000-4000-8000-000000000001'
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const url = assertDisposableEnvironment(process.env).databaseUrl
    connection = createDbConnection(url, { max: 3 })
    other = createDbConnection(url, { max: 2 })
    await rig.db.sql.unsafe(`create function members.test_admin_action_failure() returns trigger language plpgsql as $$
      begin
        if NEW.actor_id='00000000-0000-4000-8000-000000000001'::uuid then
          raise exception 'Controlled audit failure' using errcode='23514',constraint='test_admin_action_failure';
        end if;
        return NEW;
      end; $$;
      create trigger test_admin_action_failure before insert on members.entitlement_admin_actions
      for each row execute function members.test_admin_action_failure();`)
  } catch (error) {
    await Promise.all([connection?.close(), other?.close()])
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await Promise.all([connection?.close(), other?.close()])
  } finally {
    await rig?.dispose()
  }
})

async function fixture(expiresAt: Date | null = new Date('2027-05-01T00:00:00.000Z')) {
  const userId = randomUUID(),
    productId = randomUUID(),
    paymentId = randomUUID(),
    actorId = randomUUID(),
    offerId = randomUUID()
  const item = EntitlementAggregate.grant({
    id: randomUUID(),
    userId,
    productId,
    productKind: 'tool',
    accessType: 'course',
    courseRef: 'studio',
    offerId,
    sourceKind: 'payment',
    sourceId: paymentId,
    grantedAt: new Date('2026-11-01T00:00:00.000Z'),
    expiresAt,
    idempotencyKey: `payment:${paymentId}:${productId}`,
    snapshot: {
      offerId,
      offerSlug: 'actual-frozen-offer',
      productId,
      sku: 'studio',
      name: 'Estúdio',
      kind: 'tool',
      accessType: 'course',
      courseRef: 'studio',
      fulfillment: {
        accessType: 'course',
        courseRef: 'studio',
        studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
      },
      resolvedAt: '2026-11-01T00:00:00.000Z',
    },
  })
  const repository = new DrizzleEntitlementRepository(connection.db)
  await repository.save(item)
  const service = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  return { item, actorId, repository, service }
}
async function rejected(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    if (error instanceof Error) return error
    throw error
  }
  throw new Error('A aplicação aceitou uma alteração que deveria recusar.')
}

test('actual SQL admin history yields bounded manual windows and preserves the revocation gap under the owner lock', async () => {
  const f = await fixture()
  let operationTime = clock()
  const service = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, () => operationTime),
    new DrizzleEntitlementRepository(connection.db),
  )
  await service.execute({
    id: f.item.id,
    actorId: f.actorId,
    action: 'extend',
    expiresAt: new Date('2027-02-01T00:00:00.000Z'),
  })
  // Existing financial coverage was larger than the explicit human request.
  expect((await f.repository.findById(f.item.id))?.expiresAt?.toISOString()).toBe(
    '2027-05-01T00:00:00.000Z',
  )
  operationTime = new Date('2026-12-01T12:00:00.000Z')
  await service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  operationTime = new Date('2026-12-02T12:00:00.000Z')
  await service.execute({
    id: f.item.id,
    actorId: f.actorId,
    action: 'extend',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  })
  const actual = f.item.toSnapshot()
  const { timeline, hosting, financial } = await connection.db.transaction(async (tx) => {
    await lockBillingAccount(tx, f.item.userId)
    const rows = await tx
      .select()
      .from(entitlementAdminActions)
      .where(eq(entitlementAdminActions.entitlementId, f.item.id))
      .orderBy(entitlementAdminActions.resultingVersion)
      .limit(MAX_ENTITLEMENT_ADMIN_ACTIONS + 1)
    const auditScope = {
      entitlementId: actual.id,
      ownerId: actual.userId,
      productId: actual.productId,
      sourceKind: actual.sourceKind,
      sourceId: actual.sourceId,
      snapshotHash: createHash('sha256').update(canonicalJson(actual.snapshot)).digest('hex'),
    }
    const timeline = normalizeEntitlementAdminTimeline(
      rows,
      auditScope,
      operationTime.toISOString(),
    )
    const current = await new DrizzleEntitlementRepository(tx).findById(actual.id)
    if (!current) throw new Error('Controlled current entitlement missing')
    const hosting = await normalizeAdministrativeHostingSource(
      current.toSnapshot(),
      rows,
      operationTime.toISOString(),
    )
    // Real SQL/Admin intent; the financial source is explicitly controlled, not a provider proof.
    const financial = normalizeEntitlementFinancialCoverage({
      snapshot: {
        version: 1,
        sourceVersion: 7,
        capturedAt: operationTime.toISOString(),
        facts: {
          source: { kind: 'payment', id: actual.sourceId },
          consumerId: 'controlled-financial-owner',
          status: 'PAID',
          billingIntervalMonths: null,
          renewalStoppedAt: null,
          purchaseContract: null,
          captures: [
            {
              paymentId: actual.sourceId,
              providerPaymentId: 'controlled-provider',
              state: 'PAID',
              amountInCents: '9700',
              currency: 'BRL',
              paidAt: actual.grantedAt.toISOString(),
              refundedAt: null,
              billingPeriod: null,
              ledgerConfirmed: true,
            },
          ],
        },
      },
      terms: {
        accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
        oneTimeStartsAt: actual.grantedAt.toISOString(),
      },
      scope: auditScope,
      actions: rows,
      asOf: operationTime.toISOString(),
    })
    return { timeline, hosting, financial }
  })
  expect(timeline).toMatchObject({ status: 'resolved' })
  if (timeline.status !== 'resolved') throw new Error('Actual SQL admin history did not resolve')
  expect(timeline.revision).toBe(3)
  expect(timeline.extensions.map(({ startsAt, endsAt }) => ({ startsAt, endsAt }))).toEqual([
    { startsAt: clock().toISOString(), endsAt: '2026-12-01T12:00:00.000Z' },
    { startsAt: operationTime.toISOString(), endsAt: '2027-01-01T00:00:00.000Z' },
  ])
  expect(timeline.suspensions.map(({ startsAt, endsAt }) => ({ startsAt, endsAt }))).toEqual([
    { startsAt: '2026-12-01T12:00:00.000Z', endsAt: operationTime.toISOString() },
  ])
  expect(timeline.actions.every((row) => row.actorId === f.actorId)).toBe(true)
  expect(timeline.actions.every((row) => row.sourceId === f.item.toSnapshot().sourceId)).toBe(true)
  expect(hosting.status).toBe('resolved')
  if (hosting.status !== 'resolved') throw new Error('Actual admin hosting did not normalize')
  const latestAction = timeline.actions.at(-1)
  if (!latestAction) throw new Error('Controlled actual audit history is empty')
  expect(hosting.source).toEqual({ kind: 'manual', id: `entitlement-admin:${actual.id}` })
  expect(hosting.authority.revision).toBe(3)
  expect(hosting.authority.eventId).toBe(latestAction.id)
  expect(hosting.intervals.map(({ startsAt, endsAt }) => ({ startsAt, endsAt }))).toEqual([
    { startsAt: clock().toISOString(), endsAt: '2026-12-01T12:00:00.000Z' },
    { startsAt: operationTime.toISOString(), endsAt: '2027-01-01T00:00:00.000Z' },
  ])
  expect(hosting.intervals.every((interval) => interval.benefits.multiplayer)).toBe(true)
  expect(financial.status).toBe('resolved')
  if (financial.status !== 'resolved')
    throw new Error('Actual Admin history did not scope the controlled payment')
  expect(financial.coverage.windows).toEqual([
    {
      startsAt: actual.grantedAt.toISOString(),
      endsAt: '2026-12-01T12:00:00.000Z',
      paymentIds: [actual.sourceId],
    },
  ])
  expect(financial.administrativeAuthority).toMatchObject({ kind: 'audit', revision: 3 })
})

test('actual admin mutation and its explicit provenance commit together without inventing an account or subscription', async () => {
  const f = await fixture()
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  const [action] = await rig.db
    .sql`select * from members.entitlement_admin_actions where entitlement_id=${f.item.id}`
  expect(action?.actor_id).toBe(f.actorId)
  expect(action?.owner_id).toBe(f.item.userId)
  expect(action?.source_kind).toBe('payment')
  expect(action?.source_id).toBe(f.item.toSnapshot().sourceId)
  expect(action?.previous_version).toBe(0)
  expect(action?.resulting_version).toBe(1)
  expect(action?.previous_status).toBe('active')
  expect(action?.resulting_status).toBe('revoked')
  expect(new Date(action?.effective_at).toISOString()).toBe(clock().toISOString())
  expect((await f.repository.findById(f.item.id))?.status).toBe('revoked')
})

test('the persisted ORM record verifies against the actual frozen entitlement, not its own declared binding', async () => {
  const f = await fixture()
  await f.service.execute({
    id: f.item.id,
    actorId: f.actorId,
    action: 'extend',
    expiresAt: new Date('2027-06-01T00:00:00.000Z'),
  })
  const [stored] = await connection.db
    .select()
    .from(entitlementAdminActions)
    .where(eq(entitlementAdminActions.entitlementId, f.item.id))
  const actual = f.item.toSnapshot()
  const result = readEntitlementAdminAction(stored, {
    entitlementId: actual.id,
    ownerId: actual.userId,
    productId: actual.productId,
    sourceKind: actual.sourceKind,
    sourceId: actual.sourceId,
    snapshotHash: createHash('sha256').update(canonicalJson(actual.snapshot)).digest('hex'),
  })
  expect(result.status).toBe('verified')
  if (result.status !== 'verified') throw new Error('Actual persisted action failed verification')
  expect(result.intentKnown).toBe(true)
  expect(result.record.requestedExpiresAt).toBe('2027-06-01T00:00:00.000Z')
})

test('explicit no-op revoke is retained as admin intent while natural expiry creates no fake admin action', async () => {
  const f = await fixture()
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  const actions = await rig.db
    .sql`select previous_version,resulting_version,resulting_status from members.entitlement_admin_actions where entitlement_id=${f.item.id} order by resulting_version`
  expect(actions.map((action) => action.resulting_version)).toEqual([1, 2])
  // The SQL writer fence uses the database's real clock. Advancing only the application
  // clock into 2027 would also sweep unrelated, still-paid financial receipts from this rig.
  const sweepAt = new Date()
  const natural = await fixture(new Date(sweepAt.getTime() - 1000))
  expect(await natural.repository.expireLapsed(sweepAt, 100)).toBeGreaterThan(0)
  expect((await natural.repository.findById(natural.item.id))?.status).toBe('expired')
  expect(
    await rig.db
      .sql`select id from members.entitlement_admin_actions where entitlement_id=${natural.item.id}`,
  ).toHaveLength(0)
})

test('admin extend reactivates deliberately and keeps the original source plus exact before/after states', async () => {
  const f = await fixture()
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  const expiresAt = new Date('2027-12-01T00:00:00.000Z')
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'extend', expiresAt })
  const [action] = await rig.db
    .sql`select * from members.entitlement_admin_actions where entitlement_id=${f.item.id} and action='extend'`
  expect(action?.previous_status).toBe('revoked')
  expect(action?.resulting_status).toBe('active')
  expect(action?.resulting_revoked_at).toBeNull()
  expect(new Date(action?.resulting_expires_at).toISOString()).toBe(expiresAt.toISOString())
  expect(action?.source_kind).toBe('payment')
  expect(action?.source_id).toBe(f.item.toSnapshot().sourceId)
})

test('an active extension preserves the exact requested date separately from a larger existing expiry', async () => {
  const f = await fixture(),
    requested = new Date('2027-04-01T00:00:00.000Z')
  await f.service.execute({
    id: f.item.id,
    actorId: f.actorId,
    action: 'extend',
    expiresAt: requested,
  })
  const [action] = await rig.db
    .sql`select record_version,requested_expires_at,resulting_expires_at from members.entitlement_admin_actions where entitlement_id=${f.item.id}`
  expect(action?.record_version).toBe(2)
  expect(new Date(action?.requested_expires_at).toISOString()).toBe(requested.toISOString())
  expect(new Date(action?.resulting_expires_at).toISOString()).toBe('2027-05-01T00:00:00.000Z')
})

test('extending an active unlimited entitlement records intent without replacing lifetime access with a deadline', async () => {
  const f = await fixture(null),
    expiresAt = new Date('2027-06-01T00:00:00.000Z')
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'extend', expiresAt })
  expect((await f.repository.findById(f.item.id))?.expiresAt).toBeNull()
  const [action] = await rig.db
    .sql`select requested_expires_at,resulting_expires_at from members.entitlement_admin_actions where entitlement_id=${f.item.id}`
  expect(new Date(action?.requested_expires_at).toISOString()).toBe(expiresAt.toISOString())
  expect(action?.resulting_expires_at).toBeNull()
})

test('the requested deadline and actor are frozen before waiting for the transaction', async () => {
  const f = await fixture(),
    expiresAt = new Date('2027-06-01T00:00:00.000Z')
  const command = { id: f.item.id, actorId: f.actorId, action: 'extend' as const, expiresAt }
  const pending = f.service.execute(command)
  expiresAt.setUTCFullYear(2035)
  command.actorId = randomUUID()
  await pending
  const [action] = await rig.db
    .sql`select requested_expires_at,actor_id from members.entitlement_admin_actions where entitlement_id=${f.item.id}`
  expect(new Date(action?.requested_expires_at).toISOString()).toBe('2027-06-01T00:00:00.000Z')
  expect(action?.actor_id).toBe(f.actorId)
  expect((await f.repository.findById(f.item.id))?.expiresAt?.toISOString()).toBe(
    '2027-06-01T00:00:00.000Z',
  )
})

test('new SQL records cannot omit explicit extension intent or use the legacy format', async () => {
  const template = await fixture()
  await template.service.execute({
    id: template.item.id,
    actorId: template.actorId,
    action: 'revoke',
  })
  for (const recordVersion of [1, 2]) {
    const target = await fixture()
    const failure = await sqlRejection(
      rig.db.sql.begin(async (tx) => {
        await tx`update members.entitlements set status='revoked',revoked_at=${clock().toISOString()},version=1 where id=${target.item.id}`
        // Deliberately malformed request, with the resulting row otherwise matching the actual mutation.
        await tx`insert into members.entitlement_admin_actions(id,record_version,entitlement_id,owner_id,actor_id,product_id,
        source_kind,source_id,previous_version,resulting_version,action,effective_at,requested_expires_at,
        previous_status,previous_expires_at,previous_revoked_at,resulting_status,resulting_expires_at,resulting_revoked_at,
        snapshot_hash,payload_hash,created_at)
        select ${randomUUID()},${recordVersion},${target.item.id},${target.item.userId},actor_id,${target.item.toSnapshot().productId},
          source_kind,${target.item.toSnapshot().sourceId},previous_version,resulting_version,'extend',effective_at,null,
          previous_status,previous_expires_at,previous_revoked_at,resulting_status,resulting_expires_at,resulting_revoked_at,
          snapshot_hash,payload_hash,created_at from members.entitlement_admin_actions where entitlement_id=${template.item.id}`
      }),
    )
    expect(failure.constraint).toBe(
      recordVersion === 1
        ? 'entitlement_admin_intent_version'
        : 'entitlement_admin_intent_required',
    )
    expect((await target.repository.findById(target.item.id))?.status).toBe('active')
  }
})

test('a real audit insertion failure rolls back the entitlement mutation and permits a complete retry', async () => {
  const f = await fixture()
  const failure = await sqlRejection(
    f.service.execute({ id: f.item.id, actorId: faultActor, action: 'revoke' }),
  )
  expect(failure.constraint).toBe('test_admin_action_failure')
  const unchanged = await f.repository.findById(f.item.id)
  expect(unchanged?.status).toBe('active')
  expect(unchanged?.toSnapshot().version).toBe(0)
  expect(
    await rig.db
      .sql`select id from members.entitlement_admin_actions where entitlement_id=${f.item.id}`,
  ).toHaveLength(0)
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  expect((await f.repository.findById(f.item.id))?.status).toBe('revoked')
})

test('concurrent admin changes serialize in two SQL connections and retain both actual intents', async () => {
  const f = await fixture()
  const second = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(other.db, clock),
    new DrizzleEntitlementRepository(other.db),
  )
  await Promise.all([
    f.service.execute({
      id: f.item.id,
      actorId: f.actorId,
      action: 'extend',
      expiresAt: new Date('2027-11-01T00:00:00.000Z'),
    }),
    second.execute({
      id: f.item.id,
      actorId: randomUUID(),
      action: 'extend',
      expiresAt: new Date('2027-12-01T00:00:00.000Z'),
    }),
  ])
  expect((await f.repository.findById(f.item.id))?.expiresAt?.toISOString()).toBe(
    '2027-12-01T00:00:00.000Z',
  )
  const actions = await rig.db
    .sql`select resulting_version from members.entitlement_admin_actions where entitlement_id=${f.item.id} order by resulting_version`
  expect(actions.map((action) => action.resulting_version)).toEqual([1, 2])
})

test('missing actor, invalid time and account deletion fail before any action or mutation commits', async () => {
  const f = await fixture()
  for (const command of [
    { id: f.item.id, action: 'revoke' as const },
    { id: f.item.id, action: 'revoke' as const, actorId: 'invalid-actor' },
    { id: f.item.id, action: 'extend' as const, actorId: f.actorId, expiresAt: new Date(NaN) },
  ])
    expect(await rejected(f.service.execute(command))).toBeInstanceOf(Error)
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values(${f.item.userId},now())`
  expect(
    await rejected(f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })),
  ).toBeInstanceOf(Error)
  expect((await f.repository.findById(f.item.id))?.status).toBe('active')
  expect(
    await rig.db
      .sql`select id from members.entitlement_admin_actions where entitlement_id=${f.item.id}`,
  ).toHaveLength(0)
})

test('SQL cannot rewrite or delete the recorded admin authority', async () => {
  const f = await fixture()
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.entitlement_admin_actions set actor_id=${randomUUID()} where entitlement_id=${f.item.id}`,
      )
    ).constraint,
  ).toBe('entitlement_admin_action_immutable')
  expect(
    (
      await sqlRejection(
        rig.db.sql`delete from members.entitlement_admin_actions where entitlement_id=${f.item.id}`,
      )
    ).constraint,
  ).toBe('entitlement_admin_action_immutable')
  const fabricated = await sqlRejection(rig.db.sql`
    insert into members.entitlement_admin_actions(id,entitlement_id,owner_id,actor_id,product_id,source_kind,source_id,
      previous_version,resulting_version,action,effective_at,previous_status,previous_expires_at,previous_revoked_at,
      resulting_status,resulting_expires_at,resulting_revoked_at,snapshot_hash,payload_hash,created_at)
    select ${randomUUID()},entitlement_id,owner_id,actor_id,product_id,source_kind,source_id,
      resulting_version,resulting_version+1,action,effective_at,resulting_status,resulting_expires_at,resulting_revoked_at,
      resulting_status,resulting_expires_at,resulting_revoked_at,snapshot_hash,payload_hash,created_at
    from members.entitlement_admin_actions where entitlement_id=${f.item.id}`)
  expect(fabricated.constraint).toBe('entitlement_admin_action_state')
})

test('a backwards server clock cannot backdate new administrative authority', async () => {
  const f = await fixture()
  await f.service.execute({ id: f.item.id, actorId: f.actorId, action: 'revoke' })
  const oldClock = () => new Date('2026-11-29T12:00:00.000Z')
  const oldService = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, oldClock),
    new DrizzleEntitlementRepository(connection.db),
  )
  const error = await rejected(
    oldService.execute({
      id: f.item.id,
      actorId: f.actorId,
      action: 'extend',
      expiresAt: new Date('2027-12-01T00:00:00.000Z'),
    }),
  )
  expect('code' in error ? error.code : null).toBe('VALIDATION_ERROR')
  expect((await f.repository.findById(f.item.id))?.status).toBe('revoked')
  expect(
    await rig.db
      .sql`select id from members.entitlement_admin_actions where entitlement_id=${f.item.id}`,
  ).toHaveLength(1)
})

test('the real private Admin route carries the trusted actor to SQL and rejects missing identity without changing access', async () => {
  const f = await fixture(),
    token = 'controlled-admin-internal-token'
  const { app } = buildApp({
    manageEntitlement: f.service,
    requireAdmin: true,
    internalToken: token,
    now: clock(),
  })
  app.listen({ hostname: '127.0.0.1', port: 0 })
  if (!app.server) throw new Error('Controlled Members listener missing')
  const url = `http://127.0.0.1:${app.server.port}/members/admin/entitlements/${f.item.id}`
  const send = (headers: Record<string, string>) =>
    fetch(url, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': token,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
        ...headers,
      },
      body: JSON.stringify({ action: 'revoke' }),
    })
  try {
    const missing = await send({})
    expect(missing.status).toBe(400)
    await missing.arrayBuffer()
    expect((await f.repository.findById(f.item.id))?.status).toBe('active')
    const denied = await send({ 'x-auth-user-id': f.actorId, 'x-auth-user-role': 'user' })
    expect(denied.status).toBe(403)
    await denied.arrayBuffer()
    const accepted = await send({ 'x-auth-user-id': f.actorId })
    expect(accepted.status).toBe(200)
    await accepted.arrayBuffer()
    const [action] = await rig.db
      .sql`select actor_id from members.entitlement_admin_actions where entitlement_id=${f.item.id}`
    expect(action?.actor_id).toBe(f.actorId)
  } finally {
    await app.stop()
  }
})
