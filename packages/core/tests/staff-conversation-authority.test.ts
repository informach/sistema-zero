import { describe, expect, test } from 'bun:test'
import {
  StaffConversationAuthorizationSchema,
  StaffConversationRequestSchema,
} from '../src/staff/conversation-authority'

const userId = 'ABCDEF01-1234-1234-1234-123456789ABC',
  sessionId = 'ABCDEF02-1234-1234-1234-123456789ABC'

describe('autoridade de equipe para conversas', () => {
  test('pedido tem sessão própria, UUID canônico e finalidade explícita', () => {
    const request = StaffConversationRequestSchema.parse({
      actor: { userId, sessionId },
      action: 'reply',
    })
    expect(request.actor).toEqual({
      userId: userId.toLowerCase(),
      sessionId: sessionId.toLowerCase(),
    })
    expect(Object.isFrozen(request.actor)).toBe(true)
    expect(StaffConversationRequestSchema.safeParse({ ...request, privileged: true }).success).toBe(
      false,
    )
    expect(StaffConversationRequestSchema.safeParse({ ...request, action: 'study' }).success).toBe(
      false,
    )
  })

  test('decisão positiva exige papel atual e janela limitada; negativa não contém autoridade', () => {
    const request = StaffConversationRequestSchema.parse({
        actor: { userId, sessionId },
        action: 'read',
      }),
      resolved = {
        state: 'resolved',
        request,
        role: 'staff',
        userVersion: 0,
        checkedAt: '2026-12-01T00:00:00.000Z',
        validUntil: '2026-12-01T00:00:02.000Z',
      }
    expect(StaffConversationAuthorizationSchema.safeParse(resolved).success).toBe(true)
    for (const changes of [
      { role: 'customer' },
      { userVersion: -1 },
      { validUntil: '2026-12-01T00:00:02.001Z' },
      { validUntil: resolved.checkedAt },
      { checkedAt: '2026-12-01T00:00:03.000Z' },
    ])
      expect(
        StaffConversationAuthorizationSchema.safeParse({ ...resolved, ...changes }).success,
      ).toBe(false)
    expect(
      StaffConversationAuthorizationSchema.safeParse({ state: 'denied', request }).success,
    ).toBe(true)
    expect(
      StaffConversationAuthorizationSchema.safeParse({ state: 'denied', request, role: 'staff' })
        .success,
    ).toBe(false)
  })
})
