import { expect, test } from 'bun:test'
import { liveEnrollmentEvidence } from '../src/live'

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
