import { describe, expect, test } from 'bun:test'
import {
  parseSchoolLearnerHomeActivities,
  SCHOOL_LEARNER_HOME_ACTIVITIES_MAX,
} from './school-activities'

/** Marco B (B3): a leitura das atividades da escola no "Para fazer" de casa. */
const atividade = {
  activityId: '11111111-1111-4111-8111-111111111111',
  institutionName: 'Escola Aurora',
  className: '5º ano B',
  kind: 'biblioteca_atividade',
  contentId: '22222222-2222-4222-8222-222222222222',
  contentRevisionId: '33333333-3333-4333-8333-333333333333',
  title: 'Placar com pontos e vidas',
  parentId: '44444444-4444-4444-8444-444444444444',
  parentTitle: 'Biblioteca Escolar',
  number: null,
  dueAt: '2027-03-16T23:59:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  teacherName: 'Prof. Rafael',
  unreadMessages: 1,
  receivedAt: '2027-03-10T12:00:00.000Z',
}

describe('as atividades da escola em casa', () => {
  test('a forma certa passa; a só de sala também (marcada)', () => {
    const lidas = parseSchoolLearnerHomeActivities({
      activities: [atividade, { ...atividade, mayContinueAtHome: false, teacherName: null }],
    })
    expect(lidas?.map((item) => item.mayContinueAtHome)).toEqual([true, false])
    expect(parseSchoolLearnerHomeActivities({ activities: [] })).toEqual([])
  })

  test('fora da forma é null (nunca "sem atividade")', () => {
    expect(parseSchoolLearnerHomeActivities(null)).toBeNull()
    expect(
      parseSchoolLearnerHomeActivities({ activities: [{ ...atividade, kind: 'x' }] }),
    ).toBeNull()
    expect(
      parseSchoolLearnerHomeActivities({ activities: [{ ...atividade, unreadMessages: -1 }] }),
    ).toBeNull()
    expect(
      parseSchoolLearnerHomeActivities({ activities: [{ ...atividade, dueOn: '16/03' }] }),
    ).toBeNull()
    expect(
      parseSchoolLearnerHomeActivities({
        activities: Array.from({ length: SCHOOL_LEARNER_HOME_ACTIVITIES_MAX + 1 }, () => atividade),
      }),
    ).toBeNull()
  })
})
