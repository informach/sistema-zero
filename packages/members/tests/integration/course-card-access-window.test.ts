import { expect, test } from 'bun:test'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import type { CourseEntitlementReadDecision } from '../../src/domain/ports/entitlement-access-read.port'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

const accountId = 'a0000000-0000-4000-8000-000000000001'
test('course cards use one batch of resource windows while preserving the original receipts', async () => {
  const f = buildApp()
  const courses = ['card-access-a', 'card-access-b'].map((slug) =>
    seedSampleCourse(f.courses, slug),
  )
  for (const course of courses)
    grantLifetime(f.entitlements, { userId: accountId, courseRef: course.slug })
  const originalList = f.entitlements.listActiveByUser.bind(f.entitlements)
  const active = (await originalList(accountId, f.clockRef.now)).map((model) =>
    EntitlementReadModel.capture(model.toSnapshot(), {
      status: 'active',
      authority: 'independent',
      evaluatedAt: f.clockRef.now.toISOString(),
      window: {
        startsAt: model.toSnapshot().grantedAt.toISOString(),
        endsAt: '2026-07-01T00:00:00.000Z',
      },
    }),
  )
  f.entitlements.listActiveByUser = async () => active
  const batches: string[][] = []
  Object.assign(f.entitlements, {
    resolveCourseAccessBatch: async (owner: string, refs: readonly string[], at: Date) => {
      expect(owner).toBe(accountId)
      expect(at).toEqual(f.clockRef.now)
      batches.push([...refs])
      return new Map(
        refs.map((ref) => {
          const entitlement = active.find((model) => model.courseRef === ref)
          if (entitlement?.resolution.status !== 'active') throw new Error('fixture course missing')
          return [
            ref,
            {
              status: 'active',
              entitlement,
              window: {
                startsAt: entitlement.resolution.window.startsAt,
                endsAt: '2027-01-01T00:00:00.000Z',
              },
            } satisfies CourseEntitlementReadDecision,
          ]
        }),
      )
    },
  })
  const response = await f.app.handle(
    new Request('http://local/members/courses', { headers: { 'x-auth-user-id': accountId } }),
  )
  expect(response.status).toBe(200)
  const { courses: body } = await response.json()
  expect(body).toHaveLength(2)
  expect(
    body.map((course: { access: { expiresAt: string | null } }) => course.access.expiresAt),
  ).toEqual(['2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'])
  expect(batches).toHaveLength(1)
  expect(batches[0]?.sort()).toEqual(courses.map((course) => course.slug).sort())
  expect(
    (await f.entitlements.listByUserId(accountId)).every((item) => item.expiresAt === null),
  ).toBe(true)
})

test('a missing or reviewed card decision never falls back to an active physical receipt', async () => {
  for (const review of [false, true]) {
    const f = buildApp()
    const course = seedSampleCourse(f.courses, 'card-access-unavailable')
    grantLifetime(f.entitlements, { userId: accountId, courseRef: course.slug })
    Object.assign(f.entitlements, {
      resolveCourseAccessBatch: async () =>
        new Map<string, CourseEntitlementReadDecision>(
          review ? [[course.slug, { status: 'review', reason: 'fixture-proof-unavailable' }]] : [],
        ),
    })
    const response = await f.app.handle(
      new Request('http://local/members/courses', { headers: { 'x-auth-user-id': accountId } }),
    )
    expect(response.status).toBe(503)
    expect((await response.json()).error.code).toBe('ENTITLEMENT_ACCESS_UNAVAILABLE')
  }
})
