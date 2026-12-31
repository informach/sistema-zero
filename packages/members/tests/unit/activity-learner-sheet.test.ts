import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { fixture } from '../../../core/tests/support/activity-library-fixture'
import { ActivityLearnerService } from '../../src/application/activity-library/activity-learner.service'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
  ActivityRevisionWithdrawnError,
} from '../../src/domain/activity-library/errors'

const revision = {
  id: randomUUID(),
  libraryId: randomUUID(),
  activityId: randomUUID(),
  number: 1,
  current: true,
  withdrawal: null,
}
const actor = {} as never

function reader(decide: () => Promise<unknown>, blocked = false) {
  return new ActivityLearnerService({
    access: { decide: decide as never },
    repository: {
      pinnedRevision: async () =>
        ({
          revision: blocked ? { ...revision, withdrawal: { blocksExecution: true } } : revision,
          content: fixture(),
        }) as never,
      listPublishedActivities: async () => [],
    },
  })
}

test('ficha confere início na biblioteca da revisão sem esperar a auditoria de leitura', async () => {
  const reading = Promise.withResolvers<unknown>()
  const ids: string[] = []
  const service = reader(() => reading.promise)
  const pending = service.read(actor, revision.id, null, undefined, {
    activityId: revision.activityId,
    start: async (id) => {
      ids.push(id)
      return null
    },
  })
  await Promise.resolve()
  expect(ids).toEqual([revision.libraryId])
  reading.resolve({ status: 'allowed' })
  expect((await pending).libraryAccess).toBeNull()
  expect(await service.read(actor, revision.id, null)).not.toHaveProperty('libraryAccess')
})

test('recusa de leitura prevalece e falha temporária de início não libera a ficha', async () => {
  const sheet = {
    activityId: revision.activityId,
    start: async () => {
      throw new ActivityAccessUnavailableError()
    },
  }
  const denied = reader(async () => ({ status: 'denied' }))
  await expect(denied.read(actor, revision.id, null, undefined, sheet)).rejects.toThrow(
    ActivityAccessDeniedError,
  )
  const allowed = reader(async () => ({ status: 'allowed' }))
  await expect(allowed.read(actor, revision.id, null, undefined, sheet)).rejects.toThrow(
    ActivityAccessUnavailableError,
  )
})

test('não consulta início para outra atividade ou uma revisão bloqueada', async () => {
  let starts = 0
  const start = async () => {
    starts++
    return null
  }
  const allowed = async () => ({ status: 'allowed' })
  await reader(allowed).read(actor, revision.id, null, undefined, {
    activityId: randomUUID(),
    start,
  })
  await expect(
    reader(allowed, true).read(actor, revision.id, null, undefined, {
      activityId: revision.activityId,
      start,
    }),
  ).rejects.toThrow(ActivityRevisionWithdrawnError)
  expect(starts).toBe(0)
})

test('a rota inclui somente a licença da revisão e distingue recusa de indisponibilidade', async () => {
  const { activityPlayerRoutes } = await import(
    '../../src/interfaces/http/routes/activity-player.routes'
  )
  const { buildErrorResponse } = await import('../../src/interfaces/http/error-handler')
  const { Elysia } = await import('elysia')
  const { createLogger } = await import('@sistemazero/core/logging')
  const token = randomUUID()
  const path = `http://members.test/members/activities/${revision.activityId}/revisions/${revision.id}`
  let failure: Error | null = null
  const ids: string[] = []
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      activityPlayerRoutes({
        attempts: {
          learner: async () => ({ actor, assertCurrent: () => {} }),
          libraryAccess: async (_input: unknown, libraryId: string) => {
            ids.push(libraryId)
            if (failure) throw failure
            return { libraryId }
          },
        } as never,
        measurements: {} as never,
        assessmentResults: {} as never,
        reader: reader(async () => ({ status: 'allowed' })),
        journeys: {} as never,
        shared: {} as never,
        learnerSubject: (() => ({})) as never,
        internalToken: token,
      }),
    )
  const get = (query = '?withAccess=true') =>
    app.handle(
      new Request(path + query, {
        headers: {
          'x-internal-token': token,
          'x-auth-user-id': randomUUID(),
          'x-auth-account-id': randomUUID(),
          'x-auth-user-role': 'customer',
          'x-auth-user-status': 'active',
        },
      }),
    )
  expect(await (await get('')).json()).not.toHaveProperty('libraryAccess')
  expect(ids).toHaveLength(0)
  expect(await (await get()).json()).toMatchObject({
    libraryAccess: { libraryId: revision.libraryId },
  })
  failure = new ActivityAccessDeniedError()
  expect(await (await get()).json()).toMatchObject({ libraryAccess: null })
  failure = new ActivityAccessUnavailableError()
  expect((await get()).status).toBe(503)
  expect(ids).toEqual(Array(3).fill(revision.libraryId))
})
