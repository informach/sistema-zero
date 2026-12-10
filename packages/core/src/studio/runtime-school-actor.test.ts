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

test('C2b: a vista do tablet leva só a sessão do crachá, nunca o perfil nem a escola', () => {
  const sessionId = randomUUID(),
    view = {
      userId: sessionId,
      accountId: null,
      school: { purpose: 'school_tablet_session_v1', sessionId },
    }
  expect(StudioLessonRuntimeActorSchema.safeParse(view).success).toBe(true)
  // Outra sessão no lugar, o perfil ou a escola junto, ou uma conta: nada disso é a vista.
  for (const forged of [
    { ...view, userId: randomUUID() },
    { ...view, school: { ...view.school, profileId: randomUUID() } },
    { ...view, school: { ...view.school, institutionId: randomUUID() } },
    { ...view, accountId: randomUUID() },
    {
      userId: sessionId,
      accountId: null,
      school: { purpose: 'school_learning_scope_v1', sessionId },
    },
  ])
    expect(StudioLessonRuntimeActorSchema.safeParse(forged).success).toBe(false)
})
