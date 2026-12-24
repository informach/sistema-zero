import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { Elysia } from 'elysia'
import type { AccessCheckService } from '../../src/application/access-check/access-check.service'
import type { StudioAiUsageService } from '../../src/application/ai-usage/studio-ai-usage.service'
import {
  AI_CHAT_OFF_MESSAGE,
  ParentControlsService,
} from '../../src/application/parent-controls/parent-controls.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { studioAiUsageRoutes } from '../../src/interfaces/http/routes/studio-ai-usage.routes'
import { silentLogger } from '../fakes/in-memory'
import { InMemoryParentControlsRepository } from '../fakes/parent-controls-in-memory'

// A reserva de IA do Estúdio (tutor e construtor) respeita a chave dos pais: reserva e despacho
// novos são recusados; acertar e encerrar o que já começou continuam livres.

const TOKEN = 'internal-token-16-chars!!'

function build(aiChat: boolean | ParentControlsService) {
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
        parentControls:
          typeof aiChat === 'boolean'
            ? { aiChatRefusal: async () => (aiChat ? null : AI_CHAT_OFF_MESSAGE) }
            : aiChat,
      }),
    )
  return { app, calls }
}

function call(
  app: ReturnType<typeof build>['app'],
  action: unknown,
  userId: string = randomUUID(),
) {
  return app.handle(
    new Request('http://local/members/internal/studio-ai/usage', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-consumer-id': 'member-shell',
      },
      body: JSON.stringify({
        actor: { userId, accountId: randomUUID(), privileged: false },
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

test('Zappy em staging confere o aceite por perfil na tela, na reserva e novamente no despacho', async () => {
  const perfil = randomUUID(),
    conta = randomUUID()
  const actor = { userId: perfil, accountId: conta, privileged: false }
  let estado = 'pendente'
  const consultas: unknown[] = []
  const controles = new ParentControlsService(
    new InMemoryParentControlsRepository(),
    () => new Date(),
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    {
      async current(selection) {
        consultas.push(selection)
        if (estado === 'indisponivel') throw Error('Auth')
        return {
          selection: estado === 'outro' ? { ...selection, profileId: randomUUID() } : selection,
          state: estado === 'pendente' ? 'pending' : estado === 'negado' ? 'denied' : 'allowed',
          reason:
            estado === 'pendente'
              ? 'missing_consent'
              : estado === 'negado'
                ? 'negative_decision'
                : 'current_consent',
          decisionRefs: estado === 'pendente' ? [] : [randomUUID()],
          validUntil: new Date(Date.now() + (estado === 'vencido' ? -1 : 1500)).toISOString(),
        }
      },
    },
  )
  const { app, calls } = build(controles)
  expect((await controles.paraTelaKids(perfil)).aiChat).toBe(false)
  expect((await call(app, reserve, perfil)).status).toBe(403)
  expect(calls).toEqual([])
  estado = 'aceito'
  expect((await controles.paraTelaKids(perfil)).aiChat).toBe(true)
  expect((await call(app, reserve, perfil)).status).toBe(200)
  for (estado of ['pendente', 'negado', 'indisponivel', 'outro', 'vencido']) {
    const dispatch = await call(
      app,
      { operation: 'dispatch', runId: reserve.request.runId, attempt: 1 },
      perfil,
    )
    expect(dispatch.status).toBe(403)
    expect(await controles.aiChatAllowed(actor)).toBe(false)
  }
  expect(calls).toEqual(['reserve'])
  expect(consultas).toHaveLength(14)
  for (const selecao of consultas)
    expect(selecao).toEqual({
      purpose: 'conversational_ai',
      context: { kind: 'platform' },
      profileId: perfil,
    })
  expect(await controles.aiChatAllowed({ ...actor, audience: 'adult' })).toBe(true)
  expect(consultas).toHaveLength(14)
})
