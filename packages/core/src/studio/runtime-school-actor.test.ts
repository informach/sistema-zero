import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { StudioLessonRuntimeActorSchema } from './runtime-authorization'

test('o runtime distingue a sessão escolar sem conta da sessão autenticada por conta', () => {
  const userId = randomUUID(),
    school = {
      purpose: 'school_learning_scope_v1',
      profileId: userId,
      institutionId: randomUUID(),
      sessionId: randomUUID(),
    }
  expect(
    StudioLessonRuntimeActorSchema.safeParse({ userId, accountId: randomUUID() }).success,
  ).toBe(true)
  expect(
    StudioLessonRuntimeActorSchema.safeParse({ userId, accountId: null, school }).success,
  ).toBe(true)
  expect(StudioLessonRuntimeActorSchema.safeParse({ userId, accountId: null }).success).toBe(false)
  expect(
    StudioLessonRuntimeActorSchema.safeParse({
      userId,
      accountId: null,
      school: { ...school, profileId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(
    StudioLessonRuntimeActorSchema.safeParse({ userId, accountId: randomUUID(), school }).success,
  ).toBe(false)
})
