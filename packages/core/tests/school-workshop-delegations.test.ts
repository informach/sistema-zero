import { describe, expect, test } from 'bun:test'
import {
  type SchoolDelegationGrant,
  schoolDelegationAuthorizing,
  schoolDelegationHoldsSeat,
  schoolDelegationStatus,
  schoolEducatorDelegationIssue,
  schoolEducatorDelegationOf,
} from '../src/institutions'

const PESSOA = '0a1b2c3d-0000-4000-8000-000000000001'
const TURMA = '0a1b2c3d-0000-4000-8000-0000000000aa'
const OUTRA = '0a1b2c3d-0000-4000-8000-0000000000bb'
const bounds = {
  limits: {
    educatorsPerUnit: 4,
    simultaneousRooms: 1,
    formats: ['onsite' as const, 'classroom' as const],
    studentsPerEncounter: 40,
    endsOn: '2027-06-30',
  },
  contract: { startsOn: '2027-02-01', endsOn: '2027-12-31' },
  today: '2027-02-10',
}
const valida = {
  userId: PESSOA,
  label: 'monitor',
  actions: ['assist', 'conduct'],
  allClasses: false,
  classIds: [TURMA],
  formats: ['onsite'],
  startsOn: '2027-02-10',
  endsOn: null,
}

describe('delegação de educador das oficinas da escola', () => {
  test('a régua aceita a delegação que cabe no contrato e recusa o resto com a frase', () => {
    expect(schoolEducatorDelegationIssue(valida, bounds)).toBeNull()
    const recusas: [Record<string, unknown>, string][] = [
      [{ ...valida, userId: 'x' }, 'Escolha a pessoa da equipe.'],
      [{ ...valida, label: 'staff' }, 'Escolha se é professor(a), tutor(a) ou monitor(a).'],
      [{ ...valida, actions: [] }, 'Escolha ao menos uma ação.'],
      [{ ...valida, actions: ['publish_course'] }, 'Escolha ao menos uma ação.'],
      [{ ...valida, actions: ['assist', 'assist'] }, 'Escolha ao menos uma ação.'],
      [{ ...valida, classIds: [] }, 'Escolha pelo menos uma turma, ou marque todas as turmas.'],
      [{ ...valida, allClasses: true }, 'Escolha pelo menos uma turma, ou marque todas as turmas.'],
      [
        { ...valida, formats: ['guided_group'] },
        'O contrato não tem o formato grupo guiado online.',
      ],
      [{ ...valida, startsOn: '2027-02-30' }, 'Confira a data de início.'],
      [{ ...valida, startsOn: '2027-02-09' }, 'A delegação começa hoje ou depois.'],
      [{ ...valida, startsOn: '2027-03-01', endsOn: '2027-02-20' }, 'O fim vem depois do início.'],
      [{ ...valida, endsOn: '2027-07-01' }, 'A delegação termina dentro do período das oficinas.'],
      [{ ...valida, staff: true }, 'Informe só o que a delegação pede.'],
    ]
    for (const [input, frase] of recusas)
      expect(schoolEducatorDelegationIssue(input, bounds)).toBe(frase)
    // Antes do contrato começar, nem hoje vale.
    expect(schoolEducatorDelegationIssue(valida, { ...bounds, today: '2027-01-20' })).toBeNull()
    expect(
      schoolEducatorDelegationIssue(
        { ...valida, startsOn: '2027-01-25' },
        { ...bounds, today: '2027-01-20' },
      ),
    ).toBe('A delegação começa dentro do contrato.')
  })

  test('guardada na ordem da régua, sem fim vale até o fim das oficinas', () => {
    const guardada = schoolEducatorDelegationOf(
      {
        ...valida,
        label: 'monitor',
        actions: ['conduct', 'assist'],
        formats: ['classroom', 'onsite'],
        classIds: [OUTRA.toUpperCase(), TURMA],
      } as never,
      bounds,
    )
    expect(guardada).toMatchObject({
      actions: ['conduct', 'assist'],
      formats: ['onsite', 'classroom'],
      classIds: [TURMA, OUTRA],
      endsOn: '2027-06-30',
    })
  })

  test('situação no dia e a autoridade pela ação, turma e formato', () => {
    const delegacao: SchoolDelegationGrant = {
      id: 'd1',
      userId: PESSOA,
      actions: ['conduct', 'assist'],
      allClasses: false,
      classIds: [TURMA],
      formats: ['onsite'],
      startsOn: '2027-02-10',
      endsOn: '2027-06-30',
      revokedAt: null,
    }
    expect(schoolDelegationStatus(delegacao, '2027-02-09')).toBe('agendada')
    expect(schoolDelegationStatus(delegacao, '2027-02-10')).toBe('ativa')
    expect(schoolDelegationStatus(delegacao, '2027-07-01')).toBe('vencida')
    expect(
      schoolDelegationStatus({ ...delegacao, revokedAt: '2027-03-01T10:00:00Z' }, '2027-03-02'),
    ).toBe('revogada')
    expect(schoolDelegationHoldsSeat(delegacao, '2027-02-09')).toBe(true)
    expect(schoolDelegationHoldsSeat(delegacao, '2027-07-01')).toBe(false)
    const pedido = {
      userId: PESSOA,
      action: 'conduct' as const,
      classId: TURMA,
      format: 'onsite' as const,
    }
    expect(schoolDelegationAuthorizing([delegacao], pedido, '2027-03-01')?.id).toBe('d1')
    for (const recusa of [
      { ...pedido, action: 'schedule' as const },
      { ...pedido, classId: OUTRA },
      { ...pedido, format: 'classroom' as const },
      { ...pedido, userId: '0a1b2c3d-0000-4000-8000-000000000002' },
    ])
      expect(schoolDelegationAuthorizing([delegacao], recusa, '2027-03-01')).toBeNull()
    expect(schoolDelegationAuthorizing([delegacao], pedido, '2027-02-09')).toBeNull()
    expect(
      schoolDelegationAuthorizing(
        [{ ...delegacao, revokedAt: '2027-03-01T10:00:00Z' }],
        pedido,
        '2027-03-01',
      ),
    ).toBeNull()
  })
})
