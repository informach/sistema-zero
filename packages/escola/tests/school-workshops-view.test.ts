import { describe, expect, test } from 'bun:test'
import {
  buildEncounters,
  delegationSummary,
  encounterInstant,
  excludedText,
  materializationChip,
} from '../src/lib/school-workshops-view'

describe('as oficinas da escola no app Escola (regras da tela)', () => {
  test('a turma da agenda em texto', () => {
    expect(materializationChip(null, 'agendada')).toEqual({
      tone: 'wait',
      text: 'Montando a turma',
    })
    const at = '2027-03-01T12:00:00.000Z'
    expect(
      materializationChip(
        { state: 'refused', cohortId: null, reason: 'x', excludedProfileIds: [], at },
        'agendada',
      ).text,
    ).toBe('Não montou')
    expect(
      materializationChip(
        { state: 'done', cohortId: 'c', reason: null, excludedProfileIds: [], at },
        'cancelada',
      ).text,
    ).toBe('Cancelada')
    expect(
      excludedText({
        state: 'done',
        cohortId: 'c',
        reason: null,
        excludedProfileIds: ['a', 'b'],
        at,
      }),
    ).toBe('2 alunos ficaram de fora: falta a vaga da escola para eles.')
    expect(
      excludedText({ state: 'done', cohortId: 'c', reason: null, excludedProfileIds: [], at }),
    ).toBeNull()
  })

  test('o resumo da delegação', () => {
    expect(
      delegationSummary({
        id: 'd',
        userId: 'u',
        name: 'Paula',
        label: 'monitor',
        actions: ['conduct', 'assist'],
        allClasses: true,
        classIds: [],
        formats: ['onsite', 'classroom'],
        startsOn: '2027-03-01',
        endsOn: null,
        status: 'ativa',
        createdAt: '2027-03-01T12:00:00.000Z',
        revokedAt: null,
      }),
    ).toBe('Monitor(a) · Conduzir, Auxiliar · Presencial, Sala de aula online')
  })

  test('os encontros: um dia por aula, o horário de São Paulo e a duração', () => {
    expect(encounterInstant('2027-03-10', '14:00')).toBe('2027-03-10T14:00:00-03:00')
    expect(encounterInstant('10/03/2027', '14:00')).toBeNull()
    expect(buildEncounters(['a1', 'a2'], ['2027-03-10', '2027-03-17'], '14:00', 50)).toEqual([
      { lessonId: 'a1', startsAt: '2027-03-10T14:00:00-03:00', endsAt: '2027-03-10T17:50:00.000Z' },
      { lessonId: 'a2', startsAt: '2027-03-17T14:00:00-03:00', endsAt: '2027-03-17T17:50:00.000Z' },
    ])
    expect(buildEncounters(['a1', 'a2'], ['2027-03-10'], '14:00', 50)).toBeNull()
    expect(buildEncounters(['a1'], ['2027-03-10'], '14:00', 0)).toBeNull()
  })
})
