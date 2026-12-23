import { describe, expect, test } from 'bun:test'
import {
  AdminReportDecisionInputSchema,
  AdminRoomCloseInputSchema,
  AdminRoomsQuerySchema,
} from './admin-rooms'

describe('contratos do Admin de Multiplayer', () => {
  test('o motivo é obrigatório, sem espaços nas pontas, de 3 a 500 caracteres', () => {
    expect(AdminRoomCloseInputSchema.safeParse({}).success).toBe(false)
    expect(AdminRoomCloseInputSchema.safeParse({ reason: '   ' }).success).toBe(false)
    expect(AdminRoomCloseInputSchema.parse({ reason: '  Denúncia confirmada.  ' })).toEqual({
      reason: 'Denúncia confirmada.',
    })
    expect(AdminRoomCloseInputSchema.safeParse({ reason: 'x'.repeat(501) }).success).toBe(false)
  })

  test('a decisão da denúncia só aceita os dois verbos, com motivo', () => {
    expect(
      AdminReportDecisionInputSchema.safeParse({ decision: 'resolve', reason: 'Tudo certo.' })
        .success,
    ).toBe(true)
    expect(
      AdminReportDecisionInputSchema.safeParse({ decision: 'delete', reason: 'Tudo certo.' })
        .success,
    ).toBe(false)
    expect(AdminReportDecisionInputSchema.safeParse({ decision: 'close-room' }).success).toBe(false)
  })

  test('a lista tem teto e filtros fechados', () => {
    expect(AdminRoomsQuerySchema.parse({})).toEqual({ state: 'all', engine: 'all', limit: 50 })
    expect(AdminRoomsQuerySchema.safeParse({ limit: '1000' }).success).toBe(false)
    expect(AdminRoomsQuerySchema.safeParse({ engine: 'qualquer' }).success).toBe(false)
    expect(AdminRoomsQuerySchema.safeParse({ code: "5f1c'--" }).success).toBe(false)
    expect(AdminRoomsQuerySchema.parse({ code: '5f1c', state: 'playing' })).toMatchObject({
      code: '5f1c',
      state: 'playing',
    })
  })
})
