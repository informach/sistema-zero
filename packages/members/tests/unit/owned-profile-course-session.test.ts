import { expect, test } from 'bun:test'
import { courseServesSession } from '../../src/domain/course/course-distribution'
import { resolveDeliveryCourseSession } from '../../src/interfaces/http/auth'

test('o perfil próprio usa catálogo adulto e preserva o sujeito físico no download', () => {
  const session = resolveDeliveryCourseSession('owned_learner_profile', {
    app: 'familia',
    institutions: [],
  })
  if (!session) throw new Error('Sessão sintética ausente.')
  expect(session).toMatchObject({ subjectKind: 'learner_profile', presentationAudience: 'adult' })
  expect(courseServesSession({ origin: 'shared_journey', audience: 'kids' }, session)).toBe(true)
  expect(
    courseServesSession(
      { origin: 'app_specific', destination: 'familia', audience: 'adult' },
      session,
    ),
  ).toBe(true)
  expect(
    courseServesSession({ origin: 'app_specific', destination: 'kids', audience: 'kids' }, session),
  ).toBe(false)
})

test('a sessão do titular não aceita o app Kids e o estudo infantil não aceita Família', () => {
  expect(() =>
    resolveDeliveryCourseSession('owned_learner_profile', { app: 'kids', institutions: [] }),
  ).toThrow()
  expect(() =>
    resolveDeliveryCourseSession('learner_profile', { app: 'familia', institutions: [] }),
  ).toThrow()
})
