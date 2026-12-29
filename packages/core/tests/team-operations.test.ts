import { describe, expect, test } from 'bun:test'
import {
  absenceOf,
  assignmentApplies,
  isRealDayKey,
  queueOfItemKey,
  resolveTeamOwner,
  TEAM_QUEUE_KEYS,
  type TeamAbsenceView,
  teamAbsenceInputSchema,
  teamAssignmentInputSchema,
  teamDeadlineState,
  teamItemDeadline,
  teamQueueUpdateSchema,
  withDefaultQueues,
} from '../src/team-operations'

const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const VIVIANNE = { userId: '33333333-3333-4333-8333-333333333333', name: 'Vivianne' }

function absence(
  person: typeof HELENA,
  startsOn: string,
  endsOn: string,
  coveredBy: typeof HELENA | null = null,
  createdAt = '2026-03-01T12:00:00.000Z',
): TeamAbsenceView {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    person,
    startsOn,
    endsOn,
    coveredBy,
    note: null,
    createdBy: HELENA,
    createdAt,
  }
}

describe('quem cuida do item hoje', () => {
  const queue = { owner: JULIO, substitute: HELENA }

  test('sem ausência nem "Passar para", é o dono da fila', () => {
    expect(resolveTeamOwner({ queue, absences: [], day: '2026-03-03' })).toEqual({
      person: JULIO,
      reason: 'dono',
      absent: null,
    })
  })

  test('dono de folga com cobertura: quem cobre; sem cobertura: o substituto', () => {
    const coberta = [absence(JULIO, '2026-03-03', '2026-03-04', VIVIANNE)]
    expect(resolveTeamOwner({ queue, absences: coberta, day: '2026-03-03' })).toEqual({
      person: VIVIANNE,
      reason: 'cobertura',
      absent: JULIO,
    })
    const semCobertura = [absence(JULIO, '2026-03-03', '2026-03-03')]
    expect(resolveTeamOwner({ queue, absences: semCobertura, day: '2026-03-03' })).toEqual({
      person: HELENA,
      reason: 'substituto',
      absent: JULIO,
    })
    // No dia seguinte à volta, o dono volta a cuidar.
    expect(resolveTeamOwner({ queue, absences: semCobertura, day: '2026-03-04' }).person).toEqual(
      JULIO,
    )
  })

  test('os dois extremos da ausência contam', () => {
    const ausencia = absence(JULIO, '2026-03-02', '2026-03-04')
    expect(absenceOf(JULIO.userId, [ausencia], '2026-03-01')).toBeNull()
    expect(absenceOf(JULIO.userId, [ausencia], '2026-03-02')).not.toBeNull()
    expect(absenceOf(JULIO.userId, [ausencia], '2026-03-04')).not.toBeNull()
    expect(absenceOf(JULIO.userId, [ausencia], '2026-03-05')).toBeNull()
  })

  test('"Passar para" vence o dono da fila; se quem recebeu está fora, cobre a cobertura dele e depois o dono', () => {
    const assignment = { assignee: VIVIANNE, assignedAt: '2026-03-03T12:00:00.000Z' }
    expect(resolveTeamOwner({ queue, absences: [], day: '2026-03-03', assignment })).toEqual({
      person: VIVIANNE,
      reason: 'passado',
      absent: null,
    })
    const folga = [absence(VIVIANNE, '2026-03-03', '2026-03-03')]
    expect(resolveTeamOwner({ queue, absences: folga, day: '2026-03-03', assignment })).toEqual({
      person: JULIO,
      reason: 'dono',
      absent: VIVIANNE,
    })
    const coberta = [absence(VIVIANNE, '2026-03-03', '2026-03-03', HELENA)]
    expect(resolveTeamOwner({ queue, absences: coberta, day: '2026-03-03', assignment })).toEqual({
      person: HELENA,
      reason: 'cobertura',
      absent: VIVIANNE,
    })
  })

  test('item reaberto depois do "Passar para" volta ao dono da fila', () => {
    const assignment = { assignee: VIVIANNE, assignedAt: '2026-03-03T12:00:00.000Z' }
    expect(assignmentApplies(assignment, new Date('2026-03-03T11:00:00.000Z'))).toBe(true)
    expect(assignmentApplies(assignment, new Date('2026-03-03T13:00:00.000Z'))).toBe(false)
    expect(assignmentApplies(assignment, null)).toBe(true)
    expect(
      resolveTeamOwner({
        queue,
        absences: [],
        day: '2026-03-03',
        assignment,
        openedAt: new Date('2026-03-03T13:00:00.000Z'),
      }).person,
    ).toEqual(JULIO)
  })

  test('fila com dono e sem substituto: item passado a quem saiu sem cobertura volta ao dono', () => {
    const ana = { owner: HELENA, substitute: null }
    const assignment = { assignee: JULIO, assignedAt: '2026-03-03T12:00:00.000Z' }
    const folga = [absence(JULIO, '2026-03-03', '2026-03-03')]
    expect(
      resolveTeamOwner({ queue: ana, absences: folga, day: '2026-03-03', assignment }).person,
    ).toEqual(HELENA)
  })

  test('ninguém disponível: o item fica sem dono, sem inventar alguém', () => {
    const todos = [
      absence(JULIO, '2026-03-03', '2026-03-03'),
      absence(HELENA, '2026-03-03', '2026-03-03'),
    ]
    expect(resolveTeamOwner({ queue, absences: todos, day: '2026-03-03' })).toEqual({
      person: null,
      reason: 'sem_dono',
      absent: JULIO,
    })
    expect(
      resolveTeamOwner({
        queue: { owner: null, substitute: null },
        absences: [],
        day: '2026-03-03',
      }),
    ).toEqual({ person: null, reason: 'sem_dono', absent: null })
  })

  test('fila sem dono mas com substituto: o substituto cuida', () => {
    expect(
      resolveTeamOwner({
        queue: { owner: null, substitute: HELENA },
        absences: [],
        day: '2026-03-03',
      }),
    ).toEqual({ person: HELENA, reason: 'substituto', absent: null })
  })

  test('quem cobre também de folga: cai no substituto', () => {
    const ausencias = [
      absence(JULIO, '2026-03-03', '2026-03-03', VIVIANNE),
      absence(VIVIANNE, '2026-03-03', '2026-03-03'),
    ]
    expect(resolveTeamOwner({ queue, absences: ausencias, day: '2026-03-03' }).person).toEqual(
      HELENA,
    )
  })
})

describe('prazo do item pelo calendário de São Paulo', () => {
  // Quarta, 3 de março de 2026, 10h em São Paulo (13h UTC).
  const now = new Date('2026-03-03T13:00:00.000Z')

  test('aberto em + horas da fila', () => {
    expect(teamItemDeadline(new Date('2026-03-02T13:00:00.000Z'), 24).toISOString()).toBe(
      '2026-03-03T13:00:00.000Z',
    )
  })

  test('vencido, hoje, amanhã, nesta semana e mais adiante', () => {
    expect(teamDeadlineState(new Date('2026-03-03T12:59:00.000Z'), now)).toBe('vencido')
    expect(teamDeadlineState(now, now)).toBe('vencido')
    // 23h de São Paulo ainda é hoje, embora já seja dia 4 em UTC.
    expect(teamDeadlineState(new Date('2026-03-04T02:00:00.000Z'), now)).toBe('hoje')
    expect(teamDeadlineState(new Date('2026-03-04T15:00:00.000Z'), now)).toBe('amanha')
    expect(teamDeadlineState(new Date('2026-03-09T15:00:00.000Z'), now)).toBe('semana')
    expect(teamDeadlineState(new Date('2026-03-11T15:00:00.000Z'), now)).toBe('depois')
  })
})

describe('contratos', () => {
  test('as seis filas nascem com prazo padrão e sem dono até a administração configurar', () => {
    const queues = withDefaultQueues([])
    expect(queues.map((queue) => queue.key)).toEqual([...TEAM_QUEUE_KEYS])
    expect(queues.every((queue) => queue.owner === null && queue.deadlineHours > 0)).toBe(true)
    expect(queues.find((queue) => queue.key === 'duvidas')?.label).toBe('Dúvidas das aulas')
  })

  test('dono e substituto precisam ser pessoas diferentes', () => {
    expect(
      teamQueueUpdateSchema.safeParse({ owner: JULIO, substitute: JULIO, deadlineHours: 24 })
        .success,
    ).toBe(false)
    expect(
      teamQueueUpdateSchema.safeParse({ owner: JULIO, substitute: HELENA, deadlineHours: 24 })
        .success,
    ).toBe(true)
    expect(
      teamQueueUpdateSchema.safeParse({ owner: null, substitute: null, deadlineHours: 0 }).success,
    ).toBe(false)
  })

  test('ausência: a volta não vem antes da saída e quem cobre é outra pessoa', () => {
    const base = { person: JULIO, startsOn: '2026-03-03', endsOn: '2026-03-04', coveredBy: HELENA }
    expect(teamAbsenceInputSchema.safeParse(base).success).toBe(true)
    expect(teamAbsenceInputSchema.safeParse({ ...base, endsOn: '2026-03-02' }).success).toBe(false)
    expect(teamAbsenceInputSchema.safeParse({ ...base, coveredBy: JULIO }).success).toBe(false)
    expect(teamAbsenceInputSchema.safeParse({ ...base, startsOn: '03/03/2026' }).success).toBe(
      false,
    )
  })

  test('a fila do item vem da chave e precisa bater com a fila declarada', () => {
    expect(queueOfItemKey('protegidos:ticket:t-1')).toBe('protegidos')
    expect(queueOfItemKey('outra:x')).toBeNull()
    expect(queueOfItemKey('semdoispontos')).toBeNull()
    expect(
      teamAssignmentInputSchema.safeParse({
        itemKey: 'protegidos:report:abc',
        queue: 'ajuda',
        assignee: JULIO,
      }).success,
    ).toBe(false)
  })

  test('datas que não existem são recusadas na borda', () => {
    expect(isRealDayKey('2026-03-03')).toBe(true)
    expect(isRealDayKey('2028-02-29')).toBe(true)
    for (const day of ['2026-02-30', '2026-13-01', '0000-01-01', '2026-3-3', 'ontem'])
      expect([day, isRealDayKey(day)]).toEqual([day, false])
    expect(
      teamAbsenceInputSchema.safeParse({
        person: JULIO,
        startsOn: '2026-02-30',
        endsOn: '2026-03-02',
        coveredBy: null,
      }).success,
    ).toBe(false)
  })

  test('a chave do item é estável e curta, sem espaço nem barra', () => {
    const ok = { itemKey: 'projetos:studio:bloco-1:aluno-2', queue: 'projetos', assignee: JULIO }
    expect(teamAssignmentInputSchema.safeParse(ok).success).toBe(true)
    expect(
      teamAssignmentInputSchema.safeParse({ ...ok, itemKey: 'projetos:com espaço' }).success,
    ).toBe(false)
    expect(teamAssignmentInputSchema.safeParse({ ...ok, itemKey: 'projetos/../x' }).success).toBe(
      false,
    )
    expect(teamAssignmentInputSchema.safeParse({ ...ok, queue: 'outra' }).success).toBe(false)
  })
})

describe('cotação do dólar da equipe', () => {
  test('centavos inteiros entre R$ 1 e R$ 50; micro-US$ viram reais', async () => {
    const { microUsdToBrl, teamSettingsUpdateSchema } = await import('../src/team-operations')
    expect(teamSettingsUpdateSchema.safeParse({ usdBrlRateCents: 540 }).success).toBe(true)
    expect(teamSettingsUpdateSchema.safeParse({ usdBrlRateCents: 99 }).success).toBe(false)
    expect(teamSettingsUpdateSchema.safeParse({ usdBrlRateCents: 5.4 }).success).toBe(false)
    expect(teamSettingsUpdateSchema.safeParse({ usdBrlRateCents: 540, x: 1 }).success).toBe(false)
    expect(microUsdToBrl(2_000_000, 540)).toBeCloseTo(10.8)
  })
})

describe('semanas da Revisão', () => {
  test('a segunda-feira de São Paulo, só segunda é semana, e o passo de 7 dias', async () => {
    const { isWeekStart, shiftWeek, weekStartOf, weeklySignalsSchema } = await import(
      '../src/team-operations'
    )
    // Domingo 23h em São Paulo ainda é a semana que começou na segunda anterior.
    expect(weekStartOf(new Date('2026-12-07T02:30:00.000Z'))).toBe('2026-11-30')
    expect(weekStartOf(new Date('2026-12-07T03:30:00.000Z'))).toBe('2026-12-07')
    expect(isWeekStart('2026-11-30')).toBe(true)
    expect(isWeekStart('2026-12-01')).toBe(false)
    expect(isWeekStart('2026-02-30')).toBe(false)
    expect(shiftWeek('2026-12-28', 1)).toBe('2027-01-04')
    expect(shiftWeek('2026-11-30', -1)).toBe('2026-11-23')
    expect(weeklySignalsSchema.safeParse({ porPessoa: [] }).success).toBe(false)
  })
})

describe('horas da equipe', () => {
  test('uma casa decimal, frente uma vez só e o reforço em duas semanas seguidas', async () => {
    const { reinforcementState, teamHoursInputSchema, teamHoursLimit } = await import(
      '../src/team-operations'
    )
    expect(
      teamHoursInputSchema.safeParse({ entries: [{ front: 'caixa', hours: 2.5 }] }).success,
    ).toBe(true)
    expect(
      teamHoursInputSchema.safeParse({ entries: [{ front: 'caixa', hours: 2.25 }] }).success,
    ).toBe(false)
    expect(
      teamHoursInputSchema.safeParse({
        entries: [
          { front: 'caixa', hours: 1 },
          { front: 'caixa', hours: 2 },
        ],
      }).success,
    ).toBe(false)
    // 4,4 + 59,7 + 15,9 = 80 certinho (a soma em ponto flutuante passaria de 80).
    expect(
      teamHoursInputSchema.safeParse({
        entries: [
          { front: 'caixa', hours: 4.4 },
          { front: 'conteudo', hours: 59.7 },
          { front: 'gravacao', hours: 15.9 },
        ],
      }).success,
    ).toBe(true)
    expect(teamHoursLimit(56)).toBeCloseTo(44.8)
    expect(teamHoursLimit(0)).toBe(0)
    const week = (weekStart: string, hours: number) => ({
      weekStart,
      hours,
      recorded: true,
      planned: 56,
      complete: true,
    })
    const current = '2026-11-30'
    // Duas semanas encerradas acima: reforço.
    expect(
      reinforcementState(
        [week('2026-11-16', 50), week('2026-11-23', 46), week(current, 5)],
        current,
      ),
    ).toBe('reforco')
    // Uma encerrada acima e a atual ainda baixa: atenção.
    expect(
      reinforcementState(
        [week('2026-11-16', 30), week('2026-11-23', 46), week(current, 5)],
        current,
      ),
    ).toBe('atencao')
    // A atual já passou do limite e a anterior também: reforço.
    expect(
      reinforcementState(
        [week('2026-11-16', 30), week('2026-11-23', 46), week(current, 45)],
        current,
      ),
    ).toBe('reforco')
    expect(
      reinforcementState(
        [week('2026-11-16', 50), week('2026-11-23', 30), week(current, 5)],
        current,
      ),
    ).toBe('ok')
  })
})
