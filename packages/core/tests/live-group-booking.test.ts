import { describe, expect, test } from 'bun:test'
import {
  LIVE_GROUP_TERMS_VERSION,
  liveCohortOccupiedSeats,
  liveCohortSaleIssue,
  liveCohortSaleOf,
  liveGroupCurrent,
  liveGroupHoldExpiry,
  liveGroupInvitationDeadline,
  liveGroupRecoveryReasonIssue,
  liveGroupSlotState,
  liveGroupTermsText,
} from '../src/live'

// Turma exclusiva (proposta Família, Etapa 4, decisão preservada 9): a compra toma a turma inteira,
// cada lugar é um slot e o comprador só vê o estado mínimo de cada um.
const NOW = Date.parse('2026-11-07T12:00:00.000Z')

describe('turma exclusiva: as regras', () => {
  test('o grupo toma a turma enquanto a reserva vale ou depois de pago', () => {
    const held = { status: 'held' as const, expiresAt: '2026-11-07T12:30:00.000Z' }
    expect(liveGroupCurrent(held, NOW)).toBe(true)
    expect(liveGroupCurrent(held, Date.parse('2026-11-07T12:30:00.000Z'))).toBe(false)
    expect(liveGroupCurrent({ ...held, status: 'confirmed' }, Date.parse('2027-01-01'))).toBe(true)
    expect(liveGroupCurrent({ ...held, status: 'released' }, NOW)).toBe(false)
    expect(liveGroupCurrent(null, NOW)).toBe(false)
    expect(liveCohortOccupiedSeats({ capacity: 6, group: held, occupied: 0 }, NOW)).toBe(6)
    expect(liveCohortOccupiedSeats({ capacity: 6, group: null, occupied: 2 }, NOW)).toBe(2)
    // O prazo da reserva fica entre 5 min e 24 h.
    expect(liveGroupHoldExpiry(NOW, 1)).toBe('2026-11-07T12:05:00.000Z')
  })

  test('o comprador vê vazio, convidado ou aceito, nunca a criança', () => {
    const slot = { id: 's1', invitation: null, enrollmentId: null }
    expect(liveGroupSlotState(slot, [], NOW)).toEqual({ slotId: 's1', state: 'empty' })
    const invitation = {
      id: 'i1',
      secretSha256: 'a'.repeat(64),
      createdAt: '2026-11-07T11:00:00.000Z',
      expiresAt: '2026-11-08T00:00:00.000Z',
    }
    expect(liveGroupSlotState({ ...slot, invitation }, [], NOW)).toEqual({
      slotId: 's1',
      state: 'invited',
      expiresAt: invitation.expiresAt,
    })
    // Convite vencido volta a vazio.
    expect(liveGroupSlotState({ ...slot, invitation }, [], Date.parse('2026-11-09'))).toEqual({
      slotId: 's1',
      state: 'empty',
    })
    const taken = { ...slot, enrollmentId: 'e1' }
    expect(liveGroupSlotState(taken, [{ id: 'e1', status: 'active' }], NOW).state).toBe('accepted')
    expect(liveGroupSlotState(taken, [{ id: 'e1', status: 'revoked' }], NOW).state).toBe('empty')
  })

  test('o preço do grupo é opcional, nos mesmos limites; o texto diz o que a compra entrega', () => {
    expect(
      liveCohortSaleIssue({ occurrencePriceCents: 8990, groupOccurrencePriceCents: 39900 }),
    ).toBe(null)
    expect(liveCohortSaleIssue({ occurrencePriceCents: 8990, groupOccurrencePriceCents: 5 })).toBe(
      'O preço da turma inteira por encontro vai de R$ 1,00 a R$ 10.000,00.',
    )
    expect(
      liveCohortSaleOf({ occurrencePriceCents: 8990, groupOccurrencePriceCents: null }),
    ).toEqual({ occurrencePriceCents: 8990 })
    const text = liveGroupTermsText({
      title: 'Turma do aniversário',
      occurrences: 2,
      capacity: 6,
      groupOccurrencePriceCents: 39900,
    })
    expect(text).toContain('para até 6 criança(s)')
    expect(text).toContain('Retirar um convidado não gera devolução do valor da turma.')
    expect(text).toContain('não passa a ser responsável')
    expect(text).toContain(LIVE_GROUP_TERMS_VERSION)
  })
})

describe('turma exclusiva: a troca excepcional da equipe depois do início', () => {
  const starts = ['2026-11-14T17:00:00.000Z', '2026-11-21T17:00:00.000Z']
  test('antes do início o convite vale até o primeiro encontro; depois, só no lugar reaberto', () => {
    expect(
      liveGroupInvitationDeadline({
        slot: {},
        sessionStarts: starts,
        now: Date.parse('2026-11-10T12:00:00.000Z'),
      }),
    ).toBe('2026-11-14T17:00:00.000Z')
    const afterStart = Date.parse('2026-11-15T12:00:00.000Z')
    expect(liveGroupInvitationDeadline({ slot: {}, sessionStarts: starts, now: afterStart })).toBe(
      null,
    )
    expect(
      liveGroupInvitationDeadline({
        slot: { reopenedUntil: '2026-11-21T17:00:00.000Z' },
        sessionStarts: starts,
        now: afterStart,
      }),
    ).toBe('2026-11-21T17:00:00.000Z')
    expect(
      liveGroupInvitationDeadline({
        slot: { reopenedUntil: '2026-11-21T17:00:00.000Z' },
        sessionStarts: starts,
        now: Date.parse('2026-11-21T17:00:00.000Z'),
      }),
    ).toBe(null)
  })
  test('o motivo tem de 10 a 500 caracteres', () => {
    expect(liveGroupRecoveryReasonIssue('A criança mudou de cidade.')).toBeNull()
    expect(liveGroupRecoveryReasonIssue('curto')).not.toBeNull()
    expect(liveGroupRecoveryReasonIssue('x'.repeat(501))).not.toBeNull()
    expect(liveGroupRecoveryReasonIssue(undefined)).toBe('Escreva o motivo da troca.')
  })
})
