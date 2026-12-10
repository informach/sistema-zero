import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { Elysia } from 'elysia'
import type { AccessCheckService } from '../../src/application/access-check/access-check.service'
import type { StudioAiUsageService } from '../../src/application/ai-usage/studio-ai-usage.service'
import { AI_CHAT_OFF_MESSAGE } from '../../src/application/parent-controls/parent-controls.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { studioAiUsageRoutes } from '../../src/interfaces/http/routes/studio-ai-usage.routes'
import { silentLogger } from '../fakes/in-memory'

// A reserva de IA do Estúdio (tutor e construtor) respeita a chave dos pais: reserva e despacho
// novos são recusados; acertar e encerrar o que já começou continuam livres.

const TOKEN = 'internal-token-16-chars!!'

function build(aiChat: boolean) {
  const calls: string[] = []
  const service = {
    reserve: async () => {
      calls.push('reserve')
      return { runId: randomUUID() }
    },
    finish: async () => {
      calls.push('finish')
    },
  } as unknown as StudioAiUsageService
  const accessCheck = {
    execute: async () => ({ grants: ['estudio-completo'], communities: [] }),
  } as unknown as AccessCheckService
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = status
      return body
    })
    .use(
      studioAiUsageRoutes({
        service,
        internalToken: TOKEN,
        accessCheck,
        parentControls: { aiChatRefusal: async () => (aiChat ? null : AI_CHAT_OFF_MESSAGE) },
      }),
    )
  return { app, calls }
}

function call(app: ReturnType<typeof build>['app'], action: unknown) {
  return app.handle(
    new Request('http://local/members/internal/studio-ai/usage', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-consumer-id': 'member-shell',
      },
      body: JSON.stringify({
        actor: { userId: randomUUID(), accountId: randomUUID(), privileged: false },
        action,
      }),
    }),
  )
}

const reserve = {
  operation: 'reserve',
  request: {
    runId: randomUUID(),
    projectId: 'meu-jogo',
    purpose: 'tutor',
    model: 'modelo/teste',
    inputBytes: 100,
    maxOutputTokens: 200,
    maxAttempts: 1,
  },
}

test('com a conversa desligada, a reserva nova é recusada com o recado dos pais', async () => {
  const { app, calls } = build(false)
  const res = await call(app, reserve)
  expect(res.status).toBe(403)
  expect(JSON.stringify(await res.json())).toContain(AI_CHAT_OFF_MESSAGE)
  expect(calls).toEqual([])
})

test('encerrar o que já começou continua livre', async () => {
  const { app, calls } = build(false)
  const res = await call(app, { operation: 'finish', runId: randomUUID() })
  expect(res.status).toBe(200)
  expect(calls).toEqual(['finish'])
})

test('com a conversa ligada, a reserva segue normal', async () => {
  const { app, calls } = build(true)
  const res = await call(app, reserve)
  expect(res.status).toBe(200)
  expect(calls).toEqual(['reserve'])
})
