import { describe, expect, test } from 'bun:test'
import type { LiveCohort, LiveOccurrence, LiveParticipation } from '@sistemazero/core/live'
import type { LiveMediaAuthorization } from '../../src/application/live/live.service'
import { toMediaAccess } from '../../src/infrastructure/live/create-live-media'

// Oficinas da escola E-6: na sala de aula online, a vez de falar vence sozinha também na mídia.
function acesso(participation: Partial<LiveParticipation>): LiveMediaAuthorization {
  return {
    role: 'learner',
    actorId: 'bia',
    accountId: 'bia',
    sessionId: 's',
    occurrenceId: 'o',
    roomVersion: 1,
    participation: {
      learnerId: 'bia',
      displayName: 'Bia',
      deviceId: 'd',
      admission: 'admitted',
      joinedAt: '2027-03-10T16:00:00.000Z',
      seenAt: '2027-03-10T16:00:00.000Z',
      handAt: null,
      helpAt: null,
      microphoneLocked: false,
      cameraLocked: true,
      turnGranted: true,
      muteEpoch: 0,
      ...participation,
    } as LiveParticipation,
    occurrence: { speakingMode: 'turns', hardEndsAt: '2099-01-01T00:00:00.000Z' } as LiveOccurrence,
    cohort: {} as LiveCohort,
    displayName: 'Bia',
  }
}

describe('a vez de falar na mídia', () => {
  test('com prazo: publica só dentro do prazo; câmera trancada não publica vídeo', () => {
    const dentro = toMediaAccess(acesso({ turnUntil: new Date(Date.now() + 60_000).toISOString() }))
    expect([dentro.canPublishAudio, dentro.canPublishVideo]).toEqual([true, false])
    const vencida = toMediaAccess(acesso({ turnUntil: new Date(Date.now() - 1).toISOString() }))
    expect(vencida.canPublishAudio).toBe(false)
    // Sem prazo (as outras turmas), como antes.
    expect(toMediaAccess(acesso({})).canPublishAudio).toBe(true)
  })
})
