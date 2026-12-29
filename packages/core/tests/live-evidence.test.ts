import { expect, test } from 'bun:test'
import { liveEnrollmentEvidence, liveSessionAttendance } from '../src/live'

const occurrence = (state: 'scheduled' | 'live' | 'ended', admission?: 'admitted' | 'waiting') => ({
  id: `o-${state}`,
  sessionId: 's1',
  state,
  participants: admission
    ? [
        {
          learnerId: 'bia',
          admission,
          joinedAt: '2026-11-07T17:05:00.000Z',
        } as never,
      ]
    : [],
  marks: [
    { sectionId: 'antes', at: '2026-11-07T17:00:00.000Z' },
    { sectionId: 'depois', at: '2026-11-07T17:10:00.000Z' },
  ],
})

test('esteve no encontro só admitida; partes conduzidas só depois de entrar', () => {
  const enrollment = { id: 'e1', learnerId: 'bia', status: 'active' as const }
  const sessions = [{ id: 's1' }]
  expect(liveEnrollmentEvidence(enrollment, sessions, [occurrence('ended', 'admitted')])).toEqual([
    {
      enrollmentId: 'e1',
      sessionId: 's1',
      occurrenceId: 'o-ended',
      attended: true,
      mediatedSectionIds: ['depois'],
    },
  ])
  expect(
    liveEnrollmentEvidence(enrollment, sessions, [occurrence('ended', 'waiting')])[0]?.attended,
  ).toBe(false)
  // Encontro que não aconteceu não entra; vaga sem criança ou retirada, também não.
  expect(liveEnrollmentEvidence(enrollment, sessions, [occurrence('scheduled')])).toEqual([])
  expect(
    liveEnrollmentEvidence({ ...enrollment, learnerId: null }, sessions, [
      occurrence('ended', 'admitted'),
    ]),
  ).toEqual([])
  expect(
    liveEnrollmentEvidence({ ...enrollment, status: 'revoked' }, sessions, [
      occurrence('ended', 'admitted'),
    ]),
  ).toEqual([])
})

test('"Você esteve": a presença de uma pessoa no encontro, null enquanto não se sabe', () => {
  const at = (
    state: 'scheduled' | 'lobby' | 'live' | 'ended' | 'cancelled',
    admission?: 'admitted' | 'waiting' | 'removed',
    sessionId = 's1',
  ) => ({
    sessionId,
    state,
    participants: admission ? [{ learnerId: 'ana', admission } as never] : [],
  })
  expect(liveSessionAttendance('ana', 's1', [at('ended', 'admitted')])).toBe(true)
  expect(liveSessionAttendance('ana', 's1', [at('live', 'admitted')])).toBe(true)
  expect(liveSessionAttendance('ana', 's1', [at('ended', 'waiting')])).toBe(false)
  expect(liveSessionAttendance('ana', 's1', [at('ended')])).toBe(false)
  // Outra pessoa admitida não conta; o encontro que não terminou ainda não diz.
  expect(liveSessionAttendance('bia', 's1', [at('ended', 'admitted')])).toBe(false)
  expect(liveSessionAttendance('ana', 's1', [at('scheduled')])).toBeNull()
  expect(liveSessionAttendance('ana', 's1', [at('lobby', 'admitted')])).toBeNull()
  expect(liveSessionAttendance('ana', 's1', [at('live')])).toBeNull()
  expect(liveSessionAttendance('ana', 's1', [at('cancelled')])).toBeNull()
  // Remarcado: a ocorrência cancelada e a nova; vale a em que esteve. Outro encontro não conta.
  expect(liveSessionAttendance('ana', 's1', [at('cancelled'), at('ended', 'admitted')])).toBe(true)
  expect(liveSessionAttendance('ana', 's1', [at('ended', 'admitted', 's2')])).toBeNull()
})
