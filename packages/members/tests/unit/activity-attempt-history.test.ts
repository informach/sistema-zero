import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { activityPlayerRoutes } from '../../src/interfaces/http/routes/activity-player.routes'

const TOKEN = 'activity-history-token'
const ACTIVITY = randomUUID()

describe('GET /members/activity-attempts', () => {
  function app() {
    const asked: [string, string | undefined][] = []
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        activityPlayerRoutes({
          attempts: {
            list: async (_: unknown, activityId?: string) => {
              asked.push(['list', activityId])
              return []
            },
            history: async (_: unknown, activityId: string) => {
              asked.push(['history', activityId])
              return []
            },
          } as never,
          measurements: {} as never,
          assessmentResults: {} as never,
          reader: {} as never,
          journeys: {} as never,
          shared: {} as never,
          learnerSubject: (() => ({})) as never,
          internalToken: TOKEN,
        }),
      )
    const profile = randomUUID()
    const get = async (query: string) => {
      const response = await server.handle(
        new Request(`http://members.test/members/activity-attempts${query}`, {
          headers: {
            'x-internal-token': TOKEN,
            'x-auth-user-id': profile,
            'x-auth-account-id': randomUUID(),
            'x-auth-user-role': 'customer',
            'x-auth-user-status': 'active',
          },
        }),
      )
      return response.status
    }
    return { get, asked }
  }

  test('o histórico só vem quando a tela pede, e sempre de uma atividade', async () => {
    const { get, asked } = app()
    expect(await get('')).toBe(200)
    expect(await get(`?activityId=${ACTIVITY}`)).toBe(200)
    expect(await get(`?activityId=${ACTIVITY}&history=true`)).toBe(200)
    expect(asked).toEqual([
      ['list', undefined],
      ['list', ACTIVITY],
      ['history', ACTIVITY],
    ])
    for (const query of ['?history=true', `?activityId=${ACTIVITY}&history=1`, '?activityId=x'])
      expect(await get(query)).toBeGreaterThanOrEqual(400)
    expect(asked).toHaveLength(3)
  })
})
