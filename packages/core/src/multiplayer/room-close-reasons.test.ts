import { describe, expect, test } from 'bun:test'
import {
  isRoomCloseReason,
  isRoomOutcome,
  ROOM_CLOSE_REASONS,
  type RoomCloseReason,
  roomOutcomeOf,
} from './room-close-reasons'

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

  test('o desfecho que a tela pode dizer: quem encerrou, sem dizer quem é a outra família', () => {
    const family = { sameFamilyAsAuthor: true }
    const outsider = { sameFamilyAsAuthor: false }
    expect(roomOutcomeOf('admin-closed', outsider)).toBe('staff')
    expect(roomOutcomeOf('guardian-closed', family)).toBe('your-guardian')
    expect(roomOutcomeOf('guardian-closed', outsider)).toBe('closed')
    expect(roomOutcomeOf('account-purged', family)).toBe('closed')
    // MP-45: o jogo saiu do Mural; a tela diz o motivo para todo mundo da sala.
    expect(roomOutcomeOf('publication-withdrawn', family)).toBe('withdrawn')
    expect(roomOutcomeOf('publication-withdrawn', outsider)).toBe('withdrawn')
    for (const reason of [
      'kernel-failed',
      'durability-lost',
      'recovery-expired',
      'recovery-failed',
      'recovery-key-unknown',
    ] satisfies RoomCloseReason[])
      expect(roomOutcomeOf(reason, outsider)).toBe('failed')
    for (const reason of ['host-closed', 'empty', 'access-ended', 'school-closed'] as const)
      expect(roomOutcomeOf(reason, family)).toBe('other')
    // Todo motivo tem desfecho, e o desfecho é da lista.
    for (const reason of ROOM_CLOSE_REASONS)
      expect(isRoomOutcome(roomOutcomeOf(reason, outsider))).toBe(true)
    expect(isRoomOutcome('guardian-closed')).toBe(false)
  })
})
