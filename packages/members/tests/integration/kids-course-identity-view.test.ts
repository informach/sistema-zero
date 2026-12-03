import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

function setup() {
  const ctx = buildApp(),
    userId = randomUUID(),
    accountId = randomUUID()
  const course = seedSampleCourse(ctx.courses, 'identity-view', 'published', 'kids')
  ctx.kidsJourneySnapshots.owners.set(userId, accountId)
  grantLifetime(ctx.entitlements, { userId: accountId, courseRef: 'identity-view' })
  return {
    ...ctx,
    course,
    headers: {
      'x-auth-user-id': userId,
      'x-auth-account-id': accountId,
      'x-auth-kids-context': 'student',
    },
  }
}

test('canonical course identity: published catalog exposes the immutable course ID alongside its label', async () => {
  const ctx = setup()
  const response = await ctx.app.handle(
    new Request('http://localhost/members/catalog?audience=kids', { headers: ctx.headers }),
  )
  expect(response.status).toBe(200)
  const { courses } = await response.json()
  expect(courses[0]).toMatchObject({
    courseId: ctx.course.courseId,
    courseSlug: 'identity-view',
    title: 'Curso Demo',
  })
})

test('canonical course identity: owned course exposes the same ID for requirement/milestone correspondence', async () => {
  const ctx = setup()
  const response = await ctx.app.handle(
    new Request('http://localhost/members/courses?audience=kids', { headers: ctx.headers }),
  )
  expect(response.status).toBe(200)
  const { courses } = await response.json()
  expect(courses[0]).toMatchObject({
    courseId: ctx.course.courseId,
    courseSlug: 'identity-view',
    title: 'Curso Demo',
  })
})

// Replaced on 03/12/2026 (G3, native own gamification): `/gamification/me` no longer carries a
// team `kidsPreview`. A regular team session on the Kids showcase keeps its factual ADULT
// gamification, and the role written in the JWT header grants neither a preview nor a virtual
// balance (only the current Auth role does; see kids-journey-gamification.test.ts). The published
// tierAccess rules without rank are served by the dedicated team route, covered in
// tests/unit/kids-journey-staff-preview.test.ts.
test('canonical course grouping: a team role header alone gets the factual adult gamification, never a Kids preview, rank or virtual balance', async () => {
  const ctx = buildApp(),
    userId = randomUUID()
  const response = await ctx.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids', {
      headers: {
        'x-auth-user-id': userId,
        'x-auth-user-role': 'staff',
        'x-auth-user-status': 'active',
      },
    }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body).not.toHaveProperty('kidsPreview')
  expect(body).not.toHaveProperty('kidsJourney')
  expect(body).not.toHaveProperty('ranking')
  expect(body.xp).toBe(0)
  expect(body.coins).toEqual({ balance: 0 })
  expect(JSON.stringify(body)).not.toContain('tierAccess')
})
