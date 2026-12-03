import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { EntitlementAccessUnavailableError } from '../../src/domain/entitlement/entitlement-access-definition'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import { courseEnrollments } from '../../src/domain/learning/course-enrollment'

const at = '2026-12-01T12:00:00.000Z',
  later = '2026-12-04T12:00:00.000Z'
function fixture() {
  const productId = randomUUID(),
    offerId = randomUUID(),
    aggregate = EntitlementAggregate.grant({
      id: randomUUID(),
      userId: randomUUID(),
      productId,
      offerId,
      productKind: 'course',
      accessType: 'course',
      courseRef: 'original-course',
      sourceKind: 'payment',
      sourceId: randomUUID(),
      idempotencyKey: randomUUID(),
      grantedAt: new Date('2026-11-01T12:00:00.000Z'),
      expiresAt: new Date('2026-11-30T12:00:00.000Z'),
      snapshot: {
        productId,
        offerId,
        offerSlug: 'original',
        sku: 'original-course',
        name: 'Curso original',
        kind: 'course',
        accessType: 'course',
        courseRef: 'original-course',
        fulfillment: {
          accessType: 'course',
          courseRef: 'original-course',
          studioHosting: { version: 1, singlePlayer: false, multiplayer: false },
        },
        resolvedAt: '2026-11-01T12:00:00.000Z',
        accessPolicy: { mode: 'fixed', durationValue: 1, durationUnit: 'months' },
      },
    })
  aggregate.expire(new Date(at))
  const original = aggregate.toSnapshot(),
    resolution = {
      status: 'active',
      evaluatedAt: at,
      authority: 'manual',
      window: { startsAt: at, endsAt: later },
    }
  return {
    aggregate,
    original,
    resolution,
    view: EntitlementReadModel.capture(original, resolution),
  }
}

test('effective access keeps the persisted status, purchased deadline and original contract unchanged', () => {
  const f = fixture()
  expect(f.view.status).toBe('expired')
  expect(f.view.expiresAt?.toISOString()).toBe('2026-11-30T12:00:00.000Z')
  expect(f.view.resolution).toMatchObject({
    status: 'active',
    authority: 'manual',
    window: { startsAt: at, endsAt: later },
  })
  expect(f.view.isActiveAt(new Date(at))).toBe(true)
  expect(f.aggregate.isActiveAt(new Date(at))).toBe(false)
  expect(f.view.toSnapshot()).toEqual(f.original)
  expect(f.view.snapshot.accessPolicy).toEqual({
    mode: 'fixed',
    durationValue: 1,
    durationUnit: 'months',
  })
})

test('the read model cannot be passed to an aggregate writer and exposes no mutation methods', () => {
  const f = fixture(),
    assignableToAggregate: EntitlementReadModel extends EntitlementAggregate ? true : false = false
  expect(assignableToAggregate).toBe(false)
  for (const method of ['revoke', 'extendTo', 'reactivate', 'expire'])
    expect(method in f.view).toBe(false)
  expect(Reflect.set(f.view, 'resolution', { status: 'active' })).toBe(false)
  expect(Reflect.set(f.view.resolution, 'status', 'inactive')).toBe(false)
  if (f.view.resolution.status !== 'active')
    throw new Error('Expected current independent manual window')
  expect(Reflect.set(f.view.resolution.window, 'endsAt', null)).toBe(false)
})

test('caller mutations to input, snapshots, nested benefits and dates cannot alter the model', () => {
  const f = fixture(),
    original = f.view.toSnapshot()
  f.original.expiresAt?.setTime(0)
  f.original.grantedAt.setTime(0)
  f.original.snapshot.name = 'changed input'
  f.resolution.window.endsAt = '2027-01-01T12:00:00.000Z'
  f.view.expiresAt?.setTime(0)
  const copy = f.view.toSnapshot()
  copy.updatedAt.setTime(0)
  copy.snapshot.name = 'changed output'
  const snapshot = f.view.snapshot
  if (!snapshot.fulfillment?.studioHosting) throw new Error('Expected original explicit benefits')
  expect(Reflect.set(snapshot.fulfillment.studioHosting, 'multiplayer', true)).toBe(true)
  expect(f.view.toSnapshot()).toEqual(original)
  expect(f.view.snapshot.name).toBe('Curso original')
  expect(f.view.snapshot.fulfillment?.studioHosting?.multiplayer).toBe(false)
  expect(f.view.isActiveAt(new Date(later))).toBe(false)
})

test('the current episode uses inclusive start and exclusive end and never extrapolates across a future gap', () => {
  const f = fixture()
  expect(f.view.isActiveAt(new Date(Date.parse(at) - 1))).toBe(false)
  expect(f.view.isActiveAt(new Date(at))).toBe(true)
  expect(f.view.isActiveAt(new Date(Date.parse(later) - 1))).toBe(true)
  expect(f.view.isActiveAt(new Date(later))).toBe(false)
  expect(f.view.isActiveAt(new Date('2027-01-01T12:00:00.000Z'))).toBe(false)
  expect(f.view.isActiveAt(new Date(NaN))).toBe(false)
})

test.each([
  'inactive',
  'review',
] as const)('a %s resolution cannot use the physical active status or unlimited deadline as fallback', (status) => {
  const f = fixture(),
    original = { ...f.original, status: 'active' as const, expiresAt: null },
    view = EntitlementReadModel.capture(original, {
      status,
      evaluatedAt: at,
      reason: 'source-unavailable',
    })
  expect(view.status).toBe('active')
  expect(view.expiresAt).toBeNull()
  expect(view.isActiveAt(new Date(at))).toBe(false)
  expect(view.toSnapshot()).toEqual(original)
})

test('an explicitly verified unlimited window is represented independently from a finite purchase deadline', () => {
  const f = fixture(),
    view = EntitlementReadModel.capture(f.original, {
      ...f.resolution,
      authority: 'licensed-and-manual',
      window: { startsAt: at, endsAt: null },
    })
  expect(view.isActiveAt(new Date(later))).toBe(true)
  const outside = new Date(Date.UTC(10000, 0, 1))
  expect(Number.isFinite(outside.getTime())).toBe(true)
  expect(view.isActiveAt(outside)).toBe(false)
  expect(view.expiresAt).not.toBeNull()
  expect(view.toSnapshot().snapshot.accessPolicy?.mode).toBe('fixed')
})

test('malformed, future-starting, ended or ambiguous active resolutions are refused', () => {
  const f = fixture()
  for (const resolution of [
    null,
    {},
    { ...f.resolution, extra: true },
    { ...f.resolution, authority: 'hosting' },
    { ...f.resolution, evaluatedAt: 'bad-time' },
    { ...f.resolution, window: { startsAt: later, endsAt: null } },
    { ...f.resolution, window: { startsAt: at, endsAt: at } },
    { ...f.resolution, window: { startsAt: later, endsAt: at } },
    {
      status: 'review',
      evaluatedAt: at,
      reason: 'source-unavailable',
      window: f.resolution.window,
    },
    { status: 'inactive', evaluatedAt: at, reason: 'bad reason' },
  ])
    expect(() => EntitlementReadModel.capture(f.original, resolution)).toThrow(
      EntitlementAccessUnavailableError,
    )
})

test('a mismatched or oversized original snapshot and invalid physical dates are refused', () => {
  const f = fixture()
  for (const original of [
    { ...f.original, productId: randomUUID() },
    { ...f.original, snapshot: { ...f.original.snapshot, name: 'x'.repeat(128 * 1024) } },
    { ...f.original, expiresAt: new Date(NaN) },
    { ...f.original, version: 2147483648 },
  ])
    expect(() => EntitlementReadModel.capture(original, f.resolution)).toThrow(
      EntitlementAccessUnavailableError,
    )
})

test('staff and live seat views remain explicit virtual authorities and cannot relabel a physical paid receipt', () => {
  const f = fixture(),
    staff = EntitlementAggregate.virtualAllCourses(f.original.userId, new Date(at)),
    live = EntitlementAggregate.virtualLiveSeat(
      f.original.userId,
      'live-course',
      new Date(at),
      new Date(later),
    )
  const staffView = EntitlementReadModel.capture(staff.toSnapshot(), {
      ...f.resolution,
      authority: 'staff',
      window: { startsAt: at, endsAt: null },
    }),
    liveView = EntitlementReadModel.capture(live.toSnapshot(), {
      ...f.resolution,
      authority: 'live',
    })
  expect(staffView.isActiveAt(new Date(later))).toBe(true)
  expect(liveView.isActiveAt(new Date(later))).toBe(false)
  expect(staffView.toSnapshot().sourceId).toBe('internal-staff')
  expect(liveView.toSnapshot().sourceId).toBe('live-seat')
  for (const authority of ['staff', 'live'])
    expect(() => EntitlementReadModel.capture(f.original, { ...f.resolution, authority })).toThrow(
      EntitlementAccessUnavailableError,
    )
  expect(() =>
    EntitlementReadModel.capture(staff.toSnapshot(), { ...f.resolution, authority: 'licensed' }),
  ).toThrow(EntitlementAccessUnavailableError)
})

test('qualified access lease follows the proved window, preserving the historical purchase deadline', async () => {
  const f = fixture()
  const service = new AccessCheckService(
    { listActiveByUser: async () => [f.view] },
    () => new Date(at),
  )
  const result = await service.executeQualified(f.original.userId, ['original-course'])
  expect(result.access.grants).toEqual(['original-course'])
  expect(result.nextChangeAt?.toISOString()).toBe(later)
  expect(f.view.toSnapshot().expiresAt?.toISOString()).toBe('2026-11-30T12:00:00.000Z')
})

test('course selection compares the proved window rather than a historical unlimited receipt', () => {
  const f = fixture(),
    shorter = EntitlementReadModel.capture(
      { ...f.original, id: randomUUID(), expiresAt: null },
      {
        status: 'active',
        authority: 'manual',
        evaluatedAt: at,
        window: { startsAt: at, endsAt: '2026-12-02T12:00:00.000Z' },
      },
    )
  expect(courseEnrollments([f.view, shorter], 'kids').forCourse('original-course')).toBe(f.view)
})
