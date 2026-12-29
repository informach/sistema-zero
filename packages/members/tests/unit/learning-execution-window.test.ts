import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'

const start = Date.parse('2026-12-02T12:00:00Z'),
  iso = (offset: number) => new Date(start + offset).toISOString()

test('execution window has at most two seconds and is immutable', () => {
  const context = {
    kind: 'adult_account',
    accountId: randomUUID(),
    executionWindow: { checkedAt: iso(0), validUntil: iso(100) },
  }
  const parsed = LearningStorageContextSchema.parse(context)
  expect(Object.isFrozen(parsed.executionWindow)).toBe(true)
  expect(
    LearningStorageContextSchema.safeParse({
      ...context,
      executionWindow: { checkedAt: iso(0), validUntil: iso(2001) },
    }).success,
  ).toBe(false)
  expect(
    LearningStorageContextSchema.safeParse({
      ...context,
      executionWindow: { checkedAt: iso(0), validUntil: iso(0) },
    }).success,
  ).toBe(false)
})

// A janela também observa o tempo monotônico real. Abrir com folga para o
// agendador do CI e avançar o relógio de teste até o instante exato de expiração.
test('adult commercial validity cannot be renewed by a later SQL operation or caller mutation', () => {
  let now = start + 90
  const context = {
      kind: 'adult_account' as const,
      accountId: randomUUID(),
      executionWindow: { checkedAt: iso(0), validUntil: iso(1000) },
    },
    current = captureLearningStorageWindow(context, () => new Date(now))
  context.executionWindow.validUntil = iso(2000)
  now = start + 1000
  expect(() => current.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  expect(() => captureLearningStorageWindow(current.context, () => new Date(now))).toThrow(
    LearningIdentityUnavailableError,
  )
})

test('learner original Auth deadline remains shorter than a newer commercial deadline', () => {
  const profileId = randomUUID(),
    userId = randomUUID(),
    sessionId = randomUUID(),
    context = LearningStorageContextSchema.parse({
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { profileId, userId, sessionId },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
        verifiedActor: {
          kind: 'learner',
          actorId: userId,
          sessionId,
          effectiveProfileId: profileId,
          familyId: null,
          authorizationVersion: 3,
          supportCaseId: null,
        },
        authorizationVersion: 3,
        checkedAt: iso(0),
        validUntil: iso(1000),
      },
      executionWindow: { checkedAt: iso(50), validUntil: iso(2000) },
    })
  let now = start + 90
  const current = captureLearningStorageWindow(context, () => new Date(now))
  expect(current.deadline).toBe(start + 1000)
  now = start + 1000
  expect(() => current.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('clock invalid, future and backward never authorize execution', () => {
  const context = LearningStorageContextSchema.parse({
    kind: 'adult_account',
    accountId: randomUUID(),
    executionWindow: { checkedAt: iso(0), validUntil: iso(1000) },
  })
  expect(() => captureLearningStorageWindow(context, () => new Date(NaN))).toThrow(
    LearningIdentityUnavailableError,
  )
  expect(() => captureLearningStorageWindow(context, () => new Date(start - 1))).toThrow(
    LearningIdentityUnavailableError,
  )
  let now = start + 50
  const current = captureLearningStorageWindow(context, () => new Date(now))
  now = start + 49
  expect(() => current.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('o relógio não pode voltar a um instante posterior ao início depois de avançar dentro da janela', () => {
  let now = start
  const current = captureLearningStorageWindow(
    {
      kind: 'adult_account',
      accountId: randomUUID(),
      executionWindow: { checkedAt: iso(0), validUntil: iso(1000) },
    },
    () => new Date(now),
  )
  now = start + 700
  expect(current.assertCurrent()).toBe(now)
  now = start + 600
  expect(() => current.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('uma janela encerrada não volta a autorizar se o relógio recuar antes do vencimento', () => {
  let now = start
  const current = captureLearningStorageWindow(
    {
      kind: 'adult_account',
      accountId: randomUUID(),
      executionWindow: { checkedAt: iso(0), validUntil: iso(1000) },
    },
    () => new Date(now),
  )
  now = start + 1000
  expect(() => current.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  now = start + 900
  expect(() => current.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})
