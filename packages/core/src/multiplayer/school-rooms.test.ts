import { describe, expect, test } from 'bun:test'
import {
  SCHOOL_ROOM_REASON_LABELS,
  SCHOOL_ROOM_REASON_TEXT_MAX,
  SchoolClassRoomsSchema,
  SchoolRoomActionReasonSchema,
  SchoolRoomCloseInputSchema,
  SchoolRoomRemoveInputSchema,
  SchoolRoomStandingSchema,
  schoolRoomAdmits,
  schoolRoomStaffMayAct,
} from './school-rooms'

const school = '11111111-1111-4111-8111-111111111111'
const otherSchool = '22222222-2222-4222-8222-222222222222'
const classA = '33333333-3333-4333-8333-333333333333'
const classB = '44444444-4444-4444-8444-444444444444'
const actor = {
  accountId: '55555555-5555-4555-8555-555555555555',
  role: 'professor',
  label: 'Carla',
}

describe('a regra de entrada da sala da turma', () => {
  test('entra só quem é da mesma escola e da mesma turma', () => {
    const room = { institutionId: school, classId: classA }
    expect(schoolRoomAdmits(room, { institutionId: school, classId: classA })).toBe(true)
    expect(schoolRoomAdmits(room, { institutionId: school, classId: classB })).toBe(false)
    expect(schoolRoomAdmits(room, { institutionId: otherSchool, classId: classA })).toBe(false)
  })

  test('aluno da escola nunca entra em sala da família, e ninguém de fora entra na da turma', () => {
    expect(schoolRoomAdmits(null, { institutionId: school, classId: classA })).toBe(false)
    expect(schoolRoomAdmits({ institutionId: school, classId: classA }, null)).toBe(false)
    expect(schoolRoomAdmits(null, null)).toBe(true)
  })

  test('as letras do id não mudam a regra', () => {
    expect(
      schoolRoomAdmits(
        { institutionId: school.toUpperCase(), classId: classA },
        { institutionId: school, classId: classA.toUpperCase() },
      ),
    ).toBe(true)
  })
})

describe('quem age nas salas da turma', () => {
  test('coordenação em qualquer turma; professor só na dele; gestão nunca', () => {
    expect(schoolRoomStaffMayAct('coordenacao', false)).toBe(true)
    expect(schoolRoomStaffMayAct('professor', true)).toBe(true)
    expect(schoolRoomStaffMayAct('professor', false)).toBe(false)
    expect(schoolRoomStaffMayAct('gestao', true)).toBe(false)
    expect(schoolRoomStaffMayAct('aluno', true)).toBe(false)
  })
})

describe('o motivo de encerrar e de tirar', () => {
  test('sem motivo é recusado', () => {
    expect(SchoolRoomActionReasonSchema.safeParse({}).success).toBe(false)
    expect(SchoolRoomActionReasonSchema.safeParse({ reason: '' }).success).toBe(false)
    expect(SchoolRoomActionReasonSchema.safeParse({ reason: 'castigo' }).success).toBe(false)
  })

  test('"Outro motivo" exige o texto, de até 200 caracteres', () => {
    expect(SchoolRoomActionReasonSchema.safeParse({ reason: 'other' }).success).toBe(false)
    expect(SchoolRoomActionReasonSchema.safeParse({ reason: 'other', text: '   ' }).success).toBe(
      false,
    )
    const longo = 'a'.repeat(SCHOOL_ROOM_REASON_TEXT_MAX + 1)
    expect(SchoolRoomActionReasonSchema.safeParse({ reason: 'other', text: longo }).success).toBe(
      false,
    )
    const ok = SchoolRoomActionReasonSchema.parse({ reason: 'other', text: '  Briga no recreio ' })
    expect(ok).toEqual({ reason: 'other', text: 'Briga no recreio' })
    const limite = SchoolRoomActionReasonSchema.parse({
      reason: 'other',
      text: 'é'.repeat(SCHOOL_ROOM_REASON_TEXT_MAX),
    })
    expect([...(limite.text ?? '')].length).toBe(SCHOOL_ROOM_REASON_TEXT_MAX)
  })

  test('os outros dois motivos não levam texto', () => {
    expect(SchoolRoomActionReasonSchema.parse({ reason: 'other-activity' })).toEqual({
      reason: 'other-activity',
      text: null,
    })
    expect(
      SchoolRoomActionReasonSchema.safeParse({ reason: 'room-behavior', text: 'xingou' }).success,
    ).toBe(false)
  })

  test('cada motivo tem a frase da janela', () => {
    expect(SCHOOL_ROOM_REASON_LABELS['other-activity']).toBe('Hora de outra atividade')
    expect(SCHOOL_ROOM_REASON_LABELS['room-behavior']).toBe('Comportamento na sala')
    expect(SCHOOL_ROOM_REASON_LABELS.other).toBe('Outro motivo')
  })

  test('o pedido interno também exige o motivo e o registro de quem fez', () => {
    const base = { institutionId: school, classId: classA, actor }
    expect(
      SchoolRoomCloseInputSchema.safeParse({ ...base, reason: 'other-activity', text: null })
        .success,
    ).toBe(true)
    expect(SchoolRoomCloseInputSchema.safeParse({ ...base, text: null }).success).toBe(false)
    expect(
      SchoolRoomCloseInputSchema.safeParse({ ...base, reason: 'other', text: null }).success,
    ).toBe(false)
    expect(
      SchoolRoomRemoveInputSchema.safeParse({
        ...base,
        reason: 'room-behavior',
        text: null,
        profileId: classB,
      }).success,
    ).toBe(true)
    expect(
      SchoolRoomCloseInputSchema.safeParse({
        institutionId: school,
        classId: classA,
        reason: 'other-activity',
        text: null,
      }).success,
    ).toBe(false)
    expect(
      SchoolRoomCloseInputSchema.safeParse({
        ...base,
        actor: { ...actor, role: 'gestao' },
        reason: 'other-activity',
        text: null,
      }).success,
    ).toBe(false)
  })
})

describe('as vistas', () => {
  test('a situação do aluno: liberado com a turma e o tempo do tablet, ou o motivo', () => {
    expect(
      SchoolRoomStandingSchema.safeParse({
        allowed: true,
        classId: classA,
        className: '5º A',
        label: 'Bruno T.',
        sessionEndsAt: '2026-12-23T15:00:00.000Z',
      }).success,
    ).toBe(true)
    expect(
      SchoolRoomStandingSchema.safeParse({ allowed: false, reason: 'switched_off' }).success,
    ).toBe(true)
    expect(SchoolRoomStandingSchema.safeParse({ allowed: false, reason: 'outra' }).success).toBe(
      false,
    )
  })

  test('as salas da turma: desligado não diz nada da turma', () => {
    expect(SchoolClassRoomsSchema.safeParse({ enabled: false }).success).toBe(true)
    expect(SchoolClassRoomsSchema.safeParse({ enabled: false, className: '5º A' }).success).toBe(
      false,
    )
  })
})
