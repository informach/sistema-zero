import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  toCourseDetailView,
  toCourseDetailViewWithAccess,
} from '../../src/application/mappers/views'
import type { Course } from '../../src/domain/course/course'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'

const now = new Date('2026-12-03T12:00:00.000Z')
const course: Course = {
  id: randomUUID(),
  version: 1,
  slug: 'curso-da-fixture',
  title: 'Curso',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  status: 'published',
  audience: 'kids',
  level: 'iniciante',
  track: '2d',
  careerSlot: null,
  journeyRole: 'extra',
  sequentialLock: true,
  videoBeforeActivity: false,
  workloadHours: 1,
  modality: 'recorded',
  learner: 'child',
  metadata: null,
  createdAt: now,
  updatedAt: now,
}
const progress = { completedLessons: 0, totalLessons: 0, percent: 0, lastCompletedAt: null }

test('detalhe legado conserva a janela de acesso já resolvida pelo chamador', () => {
  // Only view formatting is under test; this factory does not authenticate a staff session.
  const entitlement = EntitlementReadModel.staff(randomUUID(), now)
  const window = { startsAt: now.toISOString(), endsAt: '2027-06-03T12:00:00.000Z' }
  const view = toCourseDetailView(
    course,
    [],
    new Set(),
    entitlement,
    progress,
    null,
    null,
    new Set(),
    null,
    window,
  )
  expect(view.access.expiresAt).toBe(window.endsAt)
})

test('detalhe por sujeito conserva a projeção explícita sem ler matrícula de outra conta', () => {
  const access = { accessType: 'course', expiresAt: '2027-01-03T12:00:00.000Z' }
  const view = toCourseDetailViewWithAccess(course, [], new Set(), access, progress, null, null)
  expect(view.access).toEqual(access)
})
