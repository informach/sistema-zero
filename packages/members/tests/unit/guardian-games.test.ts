import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import { ForbiddenError } from '@sistemazero/core/http'
import { HubSubjectReportResponseSchema } from '@sistemazero/core/hub-subject-report'
import { canonicalLearningEventDeliveryLifecycle } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { GetGuardianGamesService } from '../../src/application/guardians/get-guardian-games.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { HubSubjectReportGateway } from '../../src/domain/ports/hub-subject-report.port'
import { adminLearningInspectionFixture } from '../fakes/admin-learning-inspection'

function fixture() {
  const f = adminLearningInspectionFixture(),
    child = f.frame.request.subject
  if (child.kind !== 'learner_profile') throw new Error('fixture')
  const actor = { userId: f.frame.request.actor.userId, sessionId: f.frame.request.actor.sessionId }
  let allowed = true,
    lifeCalls = 0,
    hubCalls = 0
  const reports: HubSubjectReportGateway = {
    read: async (request, original) => {
      hubCalls++
      return {
        response: HubSubjectReportResponseSchema.parse({
          request,
          checkedAt: f.clock().toISOString(),
          validUntil: request.window.validUntil,
          result: {
            kind: 'showcase',
            legacyState: 'known',
            items: [
              {
                id: randomUUID(),
                title: 'Jogo confirmado',
                playId: 'public',
                createdAt: f.clock().toISOString(),
              },
            ],
            nextCursor: null,
          },
        }),
        assertCurrent: original,
      }
    },
  }
  const service = new GetGuardianGamesService({
    clock: f.clock,
    reports,
    authority: {
      authorize: async (request) => ({
        ...request,
        allowed,
        authorizationVersion: allowed ? 2 : null,
        validUntil: new Date(f.clock().getTime() + 2000).toISOString(),
      }),
    },
    lifecycle: {
      read: async (request) => {
        lifeCalls++
        return {
          ...f.frame.lifecycle,
          request,
          snapshotHash: sha256Hex(
            canonicalLearningEventDeliveryLifecycle({
              request,
              records: f.frame.lifecycle.records,
            }),
          ),
        }
      },
    },
  })
  return {
    ...f,
    actor,
    child,
    service,
    reports,
    setAllowed(value: boolean) {
      allowed = value
    },
    calls: () => ({ lifeCalls, hubCalls }),
  }
}
test('responsávelB recebe somente jogos do perfil sem ter compra nem virar origemA/Study', async () => {
  const f = fixture(),
    result = await f.service.execute(f.actor, f.child.profileId)
  expect(ParentGamesSchema.safeParse(result).success).toBe(true)
  expect(result.state).toBe('available')
  expect(result.games).toHaveLength(1)
  expect(JSON.stringify(result)).not.toContain(f.creator)
  expect(JSON.stringify(result)).not.toContain(f.actor.userId)
  expect(JSON.stringify(result)).not.toContain(f.actor.sessionId)
  expect(f.calls()).toEqual({ lifeCalls: 1, hubCalls: 1 })
})
test('revogar read_progress impede lifecycle/Hub antes de buscar qualquer jogo', async () => {
  const f = fixture()
  f.setAllowed(false)
  expect(
    await f.service.execute(f.actor, f.child.profileId).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(ContentNotFoundError)
  expect(f.calls()).toEqual({ lifeCalls: 0, hubCalls: 0 })
})
test('negativa factual tardia não é convertida em lista vazia ou sucesso parcial', async () => {
  const f = fixture()
  f.reports.read = async () => {
    throw new ForbiddenError('guarda retirada')
  }
  expect(
    await f.service.execute(f.actor, f.child.profileId).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(ContentNotFoundError)
})
test('Hub indisponível preserva ausência explícita; prazo original vencido recusa o resultado', async () => {
  const f = fixture()
  f.reports.read = async () => {
    throw new Error('RPC fora')
  }
  expect(await f.service.execute(f.actor, f.child.profileId)).toEqual({
    profileId: f.child.profileId,
    state: 'unavailable',
    games: null,
    nextCursor: null,
  })
  f.reports.read = async () => {
    f.setTime(f.at + 3000)
    throw new Error('resposta tardia')
  }
  expect(
    await f.service.execute(f.actor, f.child.profileId).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(ParentAuthorityUnavailableError)
})
