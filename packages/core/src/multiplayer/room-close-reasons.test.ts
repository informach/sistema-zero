import { describe, expect, test } from 'bun:test'
import { isRoomCloseReason, ROOM_CLOSE_REASONS } from './room-close-reasons'

describe('MP-63: motivos de encerramento da sala', () => {
  test('cada motivo cabe na guarda de rooms.close_reason e aparece uma vez', () => {
    // A mesma régua do `rooms_closed_shape` (migration do serviço de salas).
    for (const reason of ROOM_CLOSE_REASONS) expect(reason).toMatch(/^[a-z][a-z0-9.-]{0,95}$/)
    expect(new Set(ROOM_CLOSE_REASONS).size).toBe(ROOM_CLOSE_REASONS.length)
  })

  test('só a lista vale como motivo', () => {
    expect(isRoomCloseReason('admin-closed')).toBe(true)
    expect(isRoomCloseReason('Admin-Closed')).toBe(false)
    expect(isRoomCloseReason('fechou')).toBe(false)
    expect(isRoomCloseReason(4104)).toBe(false)
  })
})
