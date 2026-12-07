import { describe, expect, test } from 'bun:test'
import type { LiveCohort } from '@sistemazero/core/live'
import { groupSlotRows } from '../src/app/admin/oficinas/group-slots'

// A troca excepcional de um lugar da turma exclusiva (decisão de 07/12/2026): o que a equipe vê.
describe('lugares da turma exclusiva no Admin', () => {
  const now = Date.parse('2026-11-15T12:00:00.000Z')
  const group = (slots: NonNullable<LiveCohort['group']>['slots']) =>
    ({
      timeZone: 'America/Sao_Paulo',
      group: {
        id: 'g',
        accountId: 'a',
        operationId: 'o',
        status: 'confirmed',
        expiresAt: '2026-11-07T13:00:00.000Z',
        createdAt: '2026-11-07T12:00:00.000Z',
        slots,
      },
    }) as Pick<LiveCohort, 'group' | 'timeZone'>
  test('com criança, convite aberto, reaberto pela equipe e vazio', () => {
    const rows = groupSlotRows(
      group([
        { id: 's1', invitation: null, enrollmentId: 'e1' },
        {
          id: 's2',
          invitation: {
            id: 'i',
            secretSha256: 'x',
            createdAt: '2026-11-15T10:00:00.000Z',
            expiresAt: '2026-11-21T17:00:00.000Z',
          },
          enrollmentId: null,
        },
        {
          id: 's3',
          invitation: null,
          enrollmentId: null,
          reopenedUntil: '2026-11-21T17:00:00.000Z',
        },
        { id: 's4', invitation: null, enrollmentId: null },
      ]),
      now,
    )
    expect(rows).toEqual([
      { slotId: 's1', label: 'com uma criança', occupied: true },
      { slotId: 's2', label: 'convite aberto', occupied: false },
      {
        slotId: 's3',
        label: 'liberado pela equipe; quem comprou convida até 21/11/2026, 14:00',
        occupied: false,
      },
      { slotId: 's4', label: 'vazio', occupied: false },
    ])
  })
  test('turma que não foi comprada inteira não mostra lugares', () => {
    expect(groupSlotRows({ timeZone: 'America/Sao_Paulo', group: null }, now)).toBeNull()
  })
})
