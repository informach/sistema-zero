import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningOwnReadReceipt } from '@sistemazero/core/learning-identity'
import { LearnerContentDownloadService } from '../../src/application/learning/learner-content-download.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

test('confirmação de material não começa nova autorização ou escrita com recibo vencido, SID ou namespace divergentes', async () => {
  const base = Date.parse('2026-12-02T12:00:00Z'),
    accountId = randomUUID(),
    sessionId = randomUUID(),
    expires = new Date(base + 3600000).toISOString()
  let now = base,
    authorizations = 0,
    writes = 0
  const receipt: LearningOwnReadReceipt = {
      authority: {
        actor: { userId: accountId, sessionId },
        subject: { kind: 'adult_account', accountId },
        sessionKind: 'regular',
        jwtExpiresAt: expires,
      },
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 1500).toISOString(),
    },
    request: LearningCourseRequest = {
      actor: {
        userId: accountId,
        accountId,
        regularSessionId: sessionId,
        sessionExpiresAt: expires,
        privileged: false,
      },
      storage: {
        resolve: async () => ({
          kind: 'adult_account',
          accountId,
          executionWindow: {
            checkedAt: new Date(base).toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          },
        }),
      },
    },
    service = new LearnerContentDownloadService({
      clock: () => new Date(now),
      authorization: {
        course: async () => {
          authorizations++
          throw Error('A autorização não pode começar nesta recusa.')
        },
      },
      courses: { findLessonWithContent: async () => null },
      progress: {
        read: async () => {
          throw Error('Leitura indevida.')
        },
      },
      sections: {
        assertBlock: async () => {
          throw Error('Leitura indevida.')
        },
      },
      activities: {
        download: async () => {
          writes++
          throw Error('Escrita indevida.')
        },
      },
    }),
    command = {
      courseSlug: 'curso',
      lessonId: randomUUID(),
      attachmentId: randomUUID(),
      blockId: randomUUID(),
      itemId: randomUUID(),
      expectedRevision: 'a'.repeat(32),
      expectedStorageRefHash: 'b'.repeat(64),
      readReceipt: receipt,
    }
  now = base + 1500
  expect(await service.material(request, command).catch((error: unknown) => error)).toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  now = base
  expect(
    await service
      .material(request, {
        ...command,
        readReceipt: {
          ...receipt,
          authority: {
            ...receipt.authority,
            actor: { userId: accountId, sessionId: randomUUID() },
          },
        },
      })
      .catch((error: unknown) => error),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
  expect(
    await service
      .material(request, {
        ...command,
        readReceipt: {
          ...receipt,
          authority: {
            ...receipt.authority,
            subject: { kind: 'learner_profile', profileId: accountId },
            sessionKind: 'study',
          },
        },
      })
      .catch((error: unknown) => error),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
  expect(authorizations).toBe(0)
  expect(writes).toBe(0)
})
