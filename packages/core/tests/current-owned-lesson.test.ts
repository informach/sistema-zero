import { describe, expect, test } from 'bun:test'
import {
  CurrentOwnedLessonRequestSchemas,
  currentOwnedLessonReplySchema,
} from '../src/creations/current-owned-lesson'

const accountId = '11111111-1111-4111-8111-111111111111',
  sessionId = '22222222-2222-4222-8222-222222222222'
const actor = {
  kind: 'adult_account',
  accountId,
  sessionId,
  sessionExpiresAt: '2026-12-05T12:00:30.000Z',
}
const request = { requestId: accountId, actor, input: { tool: 'lesson-studio', limit: 20 } }
const reply = {
  operation: 'list',
  request,
  receipt: {
    authority: {
      actor: { userId: accountId, sessionId },
      subject: { kind: 'adult_account', accountId },
      sessionKind: 'regular',
      jwtExpiresAt: actor.sessionExpiresAt,
    },
    checkedAt: '2026-12-05T12:00:00.000Z',
    validUntil: '2026-12-05T12:00:02.000Z',
  },
  generationCreatedAt: '2026-01-01T00:00:00.123456Z',
  result: { audience: 'adult', items: [], nextCursor: null },
  resultHash: 'a'.repeat(64),
}
describe('private current-owned adult lesson contract', () => {
  test('preserves the legacy code-point name limit rather than cutting emoji in UTF-16', () => {
    const input = {
      tool: 'lesson-molda',
      itemId: accountId,
      name: '🧩'.repeat(120),
      kind: 'model',
      itemUpdatedAt: actor.sessionExpiresAt,
      bytes: 12,
    }
    expect(CurrentOwnedLessonRequestSchemas.reserve.safeParse({ ...request, input }).success).toBe(
      true,
    )
    expect(
      CurrentOwnedLessonRequestSchemas.reserve.safeParse({
        ...request,
        input: { ...input, name: '🧩'.repeat(121) },
      }).success,
    ).toBe(false)
  })
  test('list needs no fictional block; rejects browser/source aliases and child actors', () => {
    expect(CurrentOwnedLessonRequestSchemas.list.safeParse(request).success).toBe(true)
    expect(
      CurrentOwnedLessonRequestSchemas.list.safeParse({ ...request, authority: {} }).success,
    ).toBe(false)
    expect(
      CurrentOwnedLessonRequestSchemas.list.safeParse({
        ...request,
        actor: {
          kind: 'learner_profile',
          actor: { userId: accountId, profileId: accountId, sessionId },
          sessionExpiresAt: actor.sessionExpiresAt,
        },
      }).success,
    ).toBe(false)
  })
  test('receipt must echo original regular session and never extends its two seconds', () => {
    const schema = currentOwnedLessonReplySchema('list')
    expect(schema.safeParse(reply).success).toBe(true)
    expect(
      schema.safeParse({
        ...reply,
        receipt: {
          ...reply.receipt,
          authority: {
            ...reply.receipt.authority,
            actor: { userId: accountId, sessionId: accountId },
          },
        },
      }).success,
    ).toBe(false)
    expect(
      schema.safeParse({
        ...reply,
        receipt: { ...reply.receipt, validUntil: '2026-12-05T12:00:02.001Z' },
      }).success,
    ).toBe(false)
    expect(schema.safeParse({ ...reply, operation: 'reserve' }).success).toBe(false)
  })
})
