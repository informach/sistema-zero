import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolLearningScopeSchema } from '@sistemazero/core/learning-identity'
import { ReadSchoolLearningScopeService } from '../../src/application/internal/read-school-learning-scope.service'
import { StudyAuthorityUnavailableError } from '../../src/domain/study-access/errors'

test('a fonte escolar não pode renovar a janela original do leitor', async () => {
  const start = Date.parse('2026-12-05T13:00:00Z'),
    profileId = randomUUID(),
    institutionId = randomUUID()
  let now = start
  const request = {
    purpose: 'school_learning_scope_v1' as const,
    profileId,
    institutionId,
    sessionId: randomUUID(),
  }
  const service = new ReadSchoolLearningScopeService(
    {
      read: async () => {
        now = start + 1000
        return SchoolLearningScopeSchema.parse({
          state: 'resolved',
          request,
          identity: {
            kind: 'learner_profile',
            profileId,
            creatorAccountSnapshotId: null,
            provenance: { kind: 'institution', institutionId, registrationId: randomUUID() },
          },
          principal: { kind: 'learner_profile', profileId },
          authorizationVersion: 1,
          registrationId: randomUUID(),
          deviceId: randomUUID(),
          badgeId: randomUUID(),
          generationCreatedAt: '2026-12-05T12:00:00.000000Z',
          checkedAt: new Date(now).toISOString(),
          validUntil: new Date(now + 2000).toISOString(),
        })
      },
    },
    () => new Date(now),
  )
  const result = await service.read(request)
  if (result.state !== 'resolved') throw new Error('Prova não resolvida.')
  expect(result.validUntil).toBe(new Date(start + 2000).toISOString())
})
test('fonte lenta, resposta de outra sessão ou falha do produtor são indisponibilidade', async () => {
  const start = Date.parse('2026-12-05T13:00:00Z')
  const request = {
    purpose: 'school_learning_scope_v1' as const,
    profileId: randomUUID(),
    institutionId: randomUUID(),
    sessionId: randomUUID(),
  }
  for (const mode of ['slow', 'swapped', 'failed']) {
    let now = start
    const service = new ReadSchoolLearningScopeService(
      {
        read: async () => {
          if (mode === 'failed') throw new Error('Detalhe interno do produtor.')
          if (mode === 'slow') now += 2000
          return {
            state: 'denied',
            request: mode === 'swapped' ? { ...request, sessionId: randomUUID() } : request,
          }
        },
      },
      () => new Date(now),
    )
    await expect(service.read(request)).rejects.toBeInstanceOf(StudyAuthorityUnavailableError)
  }
})
