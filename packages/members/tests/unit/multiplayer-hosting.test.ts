import { describe, expect, test } from 'bun:test'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { Elysia } from 'elysia'
import type { FreeStudioActor } from '../../src/application/studio/free-studio-access.service'
import { MultiplayerHostingService } from '../../src/application/studio/multiplayer-hosting.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { resolveStudioFreeActor } from '../../src/interfaces/http/auth'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { multiplayerHostingRoutes } from '../../src/interfaces/http/routes/multiplayer-hosting.routes'
import { silentLogger } from '../fakes/in-memory'

const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const OTHER = '44444444-4444-4444-a444-444444444444'
const TOKEN = 't'.repeat(40)
const kidsAuthor = { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' } as const
const studentEdge = {
  'x-auth-user-id': PROFILE,
  'x-auth-account-id': ACCOUNT,
  'x-auth-user-role': 'customer',
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'student',
}

function setup(outcome: { nextChangeAt: Date | null } | Error = { nextChangeAt: null }): {
  service: MultiplayerHostingService
  calls: { actor: FreeStudioActor; language: string }[]
} {
  const calls: { actor: FreeStudioActor; language: string }[] = []
  const service = new MultiplayerHostingService({
    freeStudio: {
      async executeWithWindow(actor, purpose, language) {
        expect(purpose).toBe('creation')
        calls.push({ actor, language: language ?? 'javascript' })
        if (outcome instanceof Error) throw outcome
        return { access: { pro: false, modes: ['blocks'], blocks: [] }, ...outcome }
      },
    },
    resolveEdgeActor: resolveStudioFreeActor,
  })
  return { service, calls }
}

const ask = (overrides: Record<string, unknown> = {}) => ({
  purpose: 'host',
  author: kidsAuthor,
  language: 'javascript',
  edge: studentEdge,
  ...overrides,
})

describe('quem pode hospedar, pela regra do editor', () => {
  test('sem direito no editor, a sala não abre (e o motivo exato fica com o editor)', async () => {
    const { service } = setup(new AccessDeniedError('Sua faixa ainda não libera o Estúdio.'))
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'editor_rights' })
  })

  test('sessão de suporte, computador e Escola nunca chegam à regra', async () => {
    const { service, calls } = setup()
    for (const extra of [
      { 'x-auth-impersonator-id': OTHER },
      { 'x-auth-impersonation-mode': 'read' },
      { 'x-auth-desktop-device-id': OTHER },
    ])
      expect(await service.decide(ask({ edge: { ...studentEdge, ...extra } }))).toEqual({
        allowed: false,
        reason: 'session',
      })
    expect(
      await service.decide(ask({ edge: { ...studentEdge, 'x-auth-kids-institution-id': OTHER } })),
    ).toEqual({ allowed: false, reason: 'school' })
    expect(await service.decide(ask({ edge: { ...studentEdge, 'x-auth-app': 'escola' } }))).toEqual(
      { allowed: false, reason: 'school' },
    )
    expect(calls).toEqual([])
  })

  test('só o próprio autor abre a sala do projeto dele', async () => {
    const { service, calls } = setup()
    // Outro perfil da mesma conta, a conta do responsável e uma conta inativa: recusados.
    expect(
      await service.decide(ask({ edge: { ...studentEdge, 'x-auth-user-id': OTHER } })),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(
      await service.decide(
        ask({
          edge: {
            'x-auth-user-id': ACCOUNT,
            'x-auth-user-role': 'customer',
            'x-auth-user-status': 'active',
          },
        }),
      ),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(
      await service.decide(ask({ edge: { ...studentEdge, 'x-auth-user-status': 'disabled' } })),
    ).toEqual({ allowed: false, reason: 'session' })
    // Adulto cujo perfil autor não é a própria conta: origem inconsistente.
    expect(
      await service.decide(
        ask({ author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'adult' }, edge: null }),
      ),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(calls).toEqual([])
  })

  test('com direito, devolve o próximo instante em que o acesso pode mudar', async () => {
    const end = new Date('2027-03-01T00:00:00.000Z')
    const { service, calls } = setup({ nextChangeAt: end })
    expect(await service.decide(ask({ language: 'python' }))).toEqual({
      allowed: true,
      recheckAt: end.toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls).toEqual([
      {
        actor: {
          userId: PROFILE,
          accountId: ACCOUNT,
          audience: 'kids',
          privileged: false,
          readOnly: false,
        },
        language: 'python',
      },
    ])
  })

  test('a reconferência sem sessão pergunta pelo autor e nunca vale como prévia da equipe', async () => {
    const { service, calls } = setup({ nextChangeAt: null })
    expect(await service.decide(ask({ edge: null }))).toMatchObject({ allowed: true })
    expect(calls[0]?.actor).toEqual({
      audience: 'kids',
      userId: PROFILE,
      accountId: ACCOUNT,
      privileged: false,
      readOnly: false,
    })
  })

  test('falha que não é recusa (leitura indisponível) sobe: nunca vira liberado', async () => {
    const { service } = setup(new Error('banco fora'))
    await expect(service.decide(ask())).rejects.toThrow('banco fora')
  })
})

describe('rota privada da pergunta', () => {
  const { service } = setup()
  const mount = (token: string | undefined) =>
    new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = response.status
        return response.body
      })
      .use(multiplayerHostingRoutes({ service, token }))
  const app = mount(TOKEN)
  const post = (headers: Record<string, string>, body: unknown = ask()) =>
    app.handle(
      new Request(`http://members${HOSTING_DECISIONS_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )

  test('sem o token próprio, com outro token ou com identidade em cabeçalho: recusada', async () => {
    expect((await post({})).status).toBe(401)
    expect((await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: 'x'.repeat(40) })).status).toBe(401)
    expect(
      (await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN, 'x-auth-user-id': PROFILE })).status,
    ).toBe(401)
    expect(
      (await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN, authorization: 'Bearer x' })).status,
    ).toBe(401)
    const unset = mount(undefined)
    const response = await unset.handle(
      new Request(`http://members${HOSTING_DECISIONS_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN },
        body: JSON.stringify(ask()),
      }),
    )
    expect(response.status).toBe(401)
  })

  test('com o token, responde sem cache', async () => {
    const response = await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({ allowed: true, policyVersion: 2 })
  })
})
