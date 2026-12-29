import { describe, expect, test } from 'bun:test'
import {
  schoolWorkshopDayOf,
  schoolWorkshopRescheduleIssue,
  schoolWorkshopScheduleClash,
  schoolWorkshopScheduleIssue,
} from '../src/institutions'

const P1 = '0a1b2c3d-0000-4000-8000-000000000001'
const P2 = '0a1b2c3d-0000-4000-8000-000000000002'
const TURMA = '0a1b2c3d-0000-4000-8000-0000000000aa'
const OUTRA = '0a1b2c3d-0000-4000-8000-0000000000bb'
const OFERTA = '0a1b2c3d-0000-4000-8000-0000000000cc'
const now = Date.parse('2027-03-01T12:00:00.000Z')
const bounds = {
  offering: {
    status: 'ativa' as const,
    version: 2,
    format: 'classroom' as const,
    lessons: [{ id: 'a1' }, { id: 'a2' }],
  },
  maxConductors: 2,
  firstDay: '2027-02-01',
  lastDay: '2027-06-30',
  now,
}
const encontros = [
  { lessonId: 'a1', startsAt: '2027-03-10T13:00:00-03:00', endsAt: '2027-03-10T14:00:00-03:00' },
  { lessonId: 'a2', startsAt: '2027-03-17T13:00:00-03:00', endsAt: '2027-03-17T14:00:00-03:00' },
]
const valida = {
  offeringId: OFERTA,
  offeringVersion: 2,
  classId: TURMA,
  conductorUserIds: [P1],
  encounters: encontros,
}

describe('a agenda das oficinas da escola', () => {
  test('a régua: um encontro por aula, em ordem, no futuro e dentro do período', () => {
    expect(schoolWorkshopScheduleIssue(valida, bounds)).toBeNull()
    const recusas: [Record<string, unknown>, string][] = [
      [
        { ...valida, offeringVersion: 1 },
        'A oficina mudou. Abra de novo para agendar a versão de agora.',
      ],
      [{ ...valida, conductorUserIds: [] }, 'Escolha de 1 a 2 pessoas para conduzir.'],
      [{ ...valida, conductorUserIds: [P1, P2, P1] }, 'Escolha de 1 a 2 pessoas para conduzir.'],
      [
        { ...valida, encounters: encontros.slice(0, 1) },
        'Agende um encontro para cada aula da oficina.',
      ],
      [
        { ...valida, encounters: [...encontros].reverse() },
        'Os encontros seguem as aulas da oficina, na ordem.',
      ],
      [
        {
          ...valida,
          encounters: [{ ...encontros[0], endsAt: '2027-03-10T18:00:01-03:00' }, encontros[1]],
        },
        'Cada encontro dura de 1 minuto a 4 horas.',
      ],
      [
        {
          ...valida,
          encounters: [
            {
              ...encontros[0],
              startsAt: '2027-02-20T13:00:00-03:00',
              endsAt: '2027-02-20T14:00:00-03:00',
            },
            encontros[1],
          ],
        },
        'Os encontros ficam no futuro.',
      ],
      [
        {
          ...valida,
          encounters: [
            encontros[0],
            {
              ...encontros[1],
              startsAt: '2027-03-10T13:30:00-03:00',
              endsAt: '2027-03-10T14:30:00-03:00',
            },
          ],
        },
        'Um encontro começa depois que o anterior termina.',
      ],
      [
        {
          ...valida,
          encounters: [
            encontros[0],
            {
              ...encontros[1],
              startsAt: '2027-07-01T13:00:00-03:00',
              endsAt: '2027-07-01T14:00:00-03:00',
            },
          ],
        },
        'Os encontros ficam dentro do período das oficinas.',
      ],
      [{ ...valida, cameras: true }, 'Informe só o que a agenda pede.'],
    ]
    for (const [input, frase] of recusas)
      expect(schoolWorkshopScheduleIssue(input, bounds)).toBe(frase)
    expect(
      schoolWorkshopScheduleIssue(valida, {
        ...bounds,
        offering: { ...bounds.offering, status: 'arquivada' },
      }),
    ).toBe('Esta oficina está arquivada.')
    // O dia é o de São Paulo: 23h do dia 30 em São Paulo ainda é o dia 30.
    expect(schoolWorkshopDayOf(Date.parse('2027-07-01T02:00:00.000Z'))).toBe('2027-06-30')
  })

  test('reagendar troca datas e quem conduz; oferta e turma não mudam', () => {
    const { offering: _o, ...rest } = bounds
    const limites = { ...rest, lessonIds: ['a1', 'a2'], format: 'classroom' as const }
    expect(
      schoolWorkshopRescheduleIssue(
        { version: 1, conductorUserIds: [P2], encounters: encontros },
        limites,
      ),
    ).toBeNull()
    expect(
      schoolWorkshopRescheduleIssue(
        { version: 1, classId: OUTRA, conductorUserIds: [P2], encounters: encontros },
        limites,
      ),
    ).toBe('Para trocar a oficina ou a turma, cancele e agende de novo.')
    // E-8: a gravação pode mudar no reagendamento; no presencial, não existe.
    expect(
      schoolWorkshopRescheduleIssue(
        { version: 1, conductorUserIds: [P2], encounters: encontros, recordingRetentionDays: 7 },
        limites,
      ),
    ).toBeNull()
    expect(
      schoolWorkshopRescheduleIssue(
        { version: 1, conductorUserIds: [P2], encounters: encontros, recordingRetentionDays: 7 },
        { ...limites, format: 'onsite' },
      ),
    ).toBe('Encontro presencial não tem gravação.')
  })

  test('E-8: a escola pede a gravação do online por 1 a 90 dias', () => {
    expect(
      schoolWorkshopScheduleIssue({ ...valida, recordingRetentionDays: 30 }, bounds),
    ).toBeNull()
    expect(
      schoolWorkshopScheduleIssue({ ...valida, recordingRetentionDays: null }, bounds),
    ).toBeNull()
    for (const days of [0, 91, 1.5, '30'])
      expect(schoolWorkshopScheduleIssue({ ...valida, recordingRetentionDays: days }, bounds)).toBe(
        'A gravação fica disponível de 1 a 90 dias.',
      )
    expect(
      schoolWorkshopScheduleIssue(
        { ...valida, recordingRetentionDays: 30 },
        { ...bounds, offering: { ...bounds.offering, format: 'onsite' } },
      ),
    ).toBe('Encontro presencial não tem gravação.')
  })

  test('o choque: a mesma turma, a mesma pessoa e o teto de salas; encostar não choca', () => {
    const reservada = {
      id: 'r1',
      classId: OUTRA,
      conductorUserIds: [P2],
      encounters: [{ startsAt: '2027-03-10T13:30:00-03:00', endsAt: '2027-03-10T15:00:00-03:00' }],
    }
    const nova = { classId: TURMA, conductorUserIds: [P1], encounters: encontros }
    expect(schoolWorkshopScheduleClash(nova, [reservada], 1)).toBe(
      'O contrato tem uma sala por vez, e ela já está reservada neste horário.',
    )
    expect(schoolWorkshopScheduleClash(nova, [reservada], 2)).toBeNull()
    expect(schoolWorkshopScheduleClash({ ...nova, conductorUserIds: [P2] }, [reservada], 2)).toBe(
      'Uma das pessoas que conduzem já tem outra oficina neste horário.',
    )
    expect(schoolWorkshopScheduleClash(nova, [{ ...reservada, classId: TURMA }], 2)).toBe(
      'Esta turma já tem uma oficina neste horário.',
    )
    // A própria agenda reagendada não choca com ela mesma.
    expect(schoolWorkshopScheduleClash(nova, [reservada], 1, 'r1')).toBeNull()
    const encostada = {
      ...reservada,
      encounters: [{ startsAt: '2027-03-10T14:00:00-03:00', endsAt: '2027-03-10T15:00:00-03:00' }],
    }
    expect(schoolWorkshopScheduleClash(nova, [encostada], 1)).toBeNull()
  })
})
