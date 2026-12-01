import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GrantManualEntitlementService } from '../../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import type { EntitlementAdminUnitOfWork } from '../../src/domain/ports/entitlement-admin-transaction.port'
import { FakeEntitlementAdminUnitOfWork } from '../fakes/entitlement-admin-unit-of-work'
import { buildApp, grantLifetime } from '../helpers'

const accountId = 'a0000000-0000-4000-8000-000000000001'

test('a grant acknowledgement reads proved access after commit with a fresh clock', async () => {
  const f = buildApp()
  let committed = false
  const read = f.entitlements.readAccessByIds.bind(f.entitlements)
  f.entitlements.readAccessByIds = async (owner, ids, at) => {
    expect(committed).toBe(true)
    expect(at.toISOString()).toBe('2026-06-02T12:01:00.000Z')
    const models = await read(owner, ids, at)
    return new Map(
      [...models].map(([id, model]) => [
        id,
        model &&
          EntitlementReadModel.capture(model.toSnapshot(), {
            status: 'review',
            evaluatedAt: at.toISOString(),
            reason: 'fixture-unqualified',
          }),
      ]),
    )
  }
  const service = new GrantManualEntitlementService({
    catalog: f.catalog,
    courses: f.courses,
    entitlements: f.entitlements,
    newId: randomUUID,
    clock: () => f.clockRef.now,
    grantWriter: {
      commit: async ({ items }) => {
        await f.entitlements.saveMany([...items])
        committed = true
        f.clockRef.now = new Date('2026-06-02T12:01:00.000Z')
        return 'committed'
      },
    },
  })
  const result = await service.execute(
    { mode: 'all_courses', userId: accountId },
    { kind: 'admin', actorId: randomUUID() },
  )
  expect(result.granted[0]).toMatchObject({
    status: 'active',
    activeNow: false,
    accessStatus: 'review',
    accessWindow: null,
    accessEvaluatedAt: f.clockRef.now.toISOString(),
  })
})

test('an Admin acknowledgement separates the finite proved window from the physical receipt', async () => {
  const f = buildApp()
  const item = grantLifetime(f.entitlements, { userId: accountId, courseRef: 'write-view' })
  const read = f.entitlements.readAccessByIds.bind(f.entitlements)
  const window = { startsAt: f.clockRef.now.toISOString(), endsAt: '2026-08-01T00:00:00.000Z' }
  f.entitlements.readAccessByIds = async (owner, ids, at) => {
    const models = await read(owner, ids, at)
    return new Map(
      [...models].map(([id, model]) => [
        id,
        model &&
          EntitlementReadModel.capture(model.toSnapshot(), {
            status: 'active',
            evaluatedAt: at.toISOString(),
            authority: 'independent',
            window,
          }),
      ]),
    )
  }
  const service = new ManageEntitlementService(
    new FakeEntitlementAdminUnitOfWork(f.entitlements, () => f.clockRef.now),
    f.entitlements,
  )
  const result = await service.execute({
    id: item.id,
    action: 'extend',
    expiresAt: new Date('2027-06-01T00:00:00.000Z'),
  })
  expect(result.expiresAt).toBeNull()
  expect(result).toMatchObject({ activeNow: true, accessStatus: 'active', accessWindow: window })
})

test('a failed read after an Admin revoke does not roll back the committed cut', async () => {
  const f = buildApp()
  const item = grantLifetime(f.entitlements, { userId: accountId, courseRef: 'write-view' })
  const inner = new FakeEntitlementAdminUnitOfWork(f.entitlements, () => f.clockRef.now)
  let committed = false
  const unit: EntitlementAdminUnitOfWork = {
    run: async (input, work) => {
      const result = await inner.run(input, work)
      committed = true
      return result
    },
  }
  const service = new ManageEntitlementService(unit, {
    readAccessByIds: async () => {
      expect(committed).toBe(true)
      throw new Error('fixture read unavailable')
    },
  })
  await expect(service.execute({ id: item.id, action: 'revoke' })).rejects.toThrow(
    'fixture read unavailable',
  )
  expect((await f.entitlements.findById(item.id))?.status).toBe('revoked')
})
