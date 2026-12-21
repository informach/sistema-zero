import { describe, expect, test } from 'bun:test'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { Elysia } from 'elysia'
import type { FreeStudioActor } from '../../src/application/studio/free-studio-access.service'
import {
  CHILD_PROOF_TTL_MS,
  CHILD_RECHECK_INTERVAL_MS,
  HOSTING_RECHECK_INTERVAL_MS,
  MultiplayerHostingService,
} from '../../src/application/studio/multiplayer-hosting.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { resolveStudioFreeActor } from '../../src/interfaces/http/auth'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { multiplayerHostingRoutes } from '../../src/interfaces/http/routes/multiplayer-hosting.routes'
import { silentLogger } from '../fakes/in-memory'

const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const OTHER = '44444444-4444-4444-a444-444444444444'
const TOKEN = 't'.repeat(40)
const SESSION = '55555555-5555-4555-a555-555555555555'
const studySession = { kind: 'study', sessionId: SESSION } as const
const regularSession = { kind: 'regular', sessionId: SESSION } as const
const kidsAuthor = { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' } as const
const studentEdge = {
  'x-auth-user-id': PROFILE,
  'x-auth-account-id': ACCOUNT,
  'x-auth-user-role': 'customer',
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'student',
}

const NOW = new Date('2027-01-10T00:00:00.000Z')

/** As chaves dos pais e o limite do dia da criança (por padrão: as duas chaves ligadas). */
const family = {
  controls: { ...DEFAULT_PARENT_CONTROLS, multiplayerHost: true, multiplayerParticipate: true },
  blocked: false,
  remainingSeconds: null as number | null,
  reads: 0,
}

/** O que o Auth responde sobre a sessão guardada pela sala (5.5). */
const auth = {
  holds: true,
  down: false,
  asked: [] as { kind: 'regular' | 'study'; input: Record<string, string> }[],
}

function setup(outcome: { coverageEnd: Date | null } | Error = { coverageEnd: null }): {
  service: MultiplayerHostingService
  calls: { actor: FreeStudioActor; language: string }[]
} {
  family.controls = {
    ...DEFAULT_PARENT_CONTROLS,
    multiplayerHost: true,
    multiplayerParticipate: true,
  }
  family.blocked = false
  family.remainingSeconds = null
  family.reads = 0
  auth.holds = true
  auth.down = false
  auth.asked = []
  const calls: { actor: FreeStudioActor; language: string }[] = []
  const service = new MultiplayerHostingService({
    parentControls: {
      async forChild(profileId) {
        expect(profileId).toBe(PROFILE)
        family.reads++
        return family.controls
      },
    },
    usage: {
      async today(actor) {
        expect(actor).toEqual({ userId: PROFILE, accountId: ACCOUNT, counted: true })
        return { blocked: family.blocked, remainingSeconds: family.remainingSeconds }
      },
    },
    freeStudio: {
      async executeWithWindow(actor, purpose, language) {
        expect(purpose).toBe('creation')
        calls.push({ actor, language: language ?? 'javascript' })
        if (outcome instanceof Error) throw outcome
        return { access: { pro: false, modes: ['blocks'], blocks: [] }, ...outcome }
      },
    },
    clock: () => NOW,
    resolveEdgeActor: resolveStudioFreeActor,
    sessions: {
      async regular(input) {
        auth.asked.push({ kind: 'regular', input })
        if (auth.down) throw new Error('Auth fora do ar')
        return auth.holds
      },
      async study(input) {
        auth.asked.push({ kind: 'study', input })
        if (auth.down) throw new Error('Auth fora do ar')
        return auth.holds
      },
    },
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

  test('com direito, a criança recebe o fim da prova (o menor) e a reconferência em 5 min', async () => {
    const end = new Date('2027-03-01T00:00:00.000Z')
    const { service, calls } = setup({ coverageEnd: end })
    expect(await service.decide(ask({ language: 'python' }))).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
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

  test('a reconferência pergunta pelo autor, prova a sessão guardada e nunca vale como prévia da equipe', async () => {
    const { service, calls } = setup({ coverageEnd: null })
    // Licença sem fim: na criança o direito ainda acaba na prova (o Members fora fecha a sala).
    expect(await service.decide(ask({ edge: null, session: studySession }))).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls[0]?.actor).toEqual({
      audience: 'kids',
      userId: PROFILE,
      accountId: ACCOUNT,
      privileged: false,
      readOnly: false,
    })
    // A sessão de estudo da criança, pela conta e pelo perfil dela.
    expect(auth.asked).toEqual([
      { kind: 'study', input: { accountId: ACCOUNT, profileId: PROFILE, sessionId: SESSION } },
    ])
  })

  test('5.5: na reconferência, sessão ausente, de outro tipo ou que deixou de valer derruba', async () => {
    const { service, calls } = setup({ coverageEnd: null })
    const adult = { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' } as const
    // Sem a sessão guardada (Multiplayer anterior, sala antiga): nega, sem perguntar ao Auth.
    expect(await service.decide(ask({ edge: null }))).toEqual({ allowed: false, reason: 'session' })
    expect(await service.decide(ask({ edge: null, session: null }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    // A criança fala pela sessão de estudo; o adulto, pela própria sessão regular.
    expect(await service.decide(ask({ edge: null, session: regularSession }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    expect(await service.decide(ask({ author: adult, edge: null, session: studySession }))).toEqual(
      { allowed: false, reason: 'session' },
    )
    expect(auth.asked).toEqual([])
    // Saiu da conta, conta suspensa ou excluída, guarda retirada: o Auth não reconhece mais.
    auth.holds = false
    expect(await service.decide(ask({ edge: null, session: studySession }))).toEqual({
      allowed: false,
      reason: 'session',
    })
    expect(
      await service.decide({
        purpose: 'participate',
        participant: kidsAuthor,
        edge: null,
        session: studySession,
      }),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(
      await service.decide(ask({ author: adult, edge: null, session: regularSession })),
    ).toEqual({ allowed: false, reason: 'session' })
    expect(auth.asked.at(-1)).toEqual({
      kind: 'regular',
      input: { accountId: ACCOUNT, sessionId: SESSION },
    })
    // Nada disso chegou à regra do editor nem às chaves dos pais.
    expect(calls).toEqual([])
    expect(family.reads).toBe(0)
    // Auth fora do ar não vira liberado nem negado: sobe, e a sala segue só até o prazo que tem.
    auth.holds = true
    auth.down = true
    await expect(service.decide(ask({ edge: null, session: studySession }))).rejects.toThrow()
  })

  test('na abertura, a sessão viva é a da borda: o campo da reconferência é ignorado', async () => {
    const { service } = setup({ coverageEnd: null })
    auth.holds = false
    expect(await service.decide(ask({ session: studySession }))).toMatchObject({ allowed: true })
    expect(auth.asked).toEqual([])
  })

  test('a prévia da equipe não tem fim nem reconferência (sem sessão ela não seria reconhecida)', async () => {
    const { service } = setup({ coverageEnd: null })
    const staff = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide(
        ask({ author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'kids' }, edge: staff }),
      ),
    ).toEqual({ allowed: true, accessEnd: null, recheckAt: null, policyVersion: 2, rightsEpoch: 0 })
  })

  test('falha que não é recusa (leitura indisponível) sobe: nunca vira liberado', async () => {
    const { service } = setup(new Error('banco fora'))
    await expect(service.decide(ask())).rejects.toThrow('banco fora')
  })
})

describe('chaves dos pais e limite do dia (5.2)', () => {
  test('a criança só hospeda com a chave "hospedar" ligada e antes do limite do dia', async () => {
    const { service } = setup()
    family.controls = { ...family.controls, multiplayerHost: false }
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
    // Sem linha guardada vale o padrão: o Multiplayer começa desligado.
    family.controls = DEFAULT_PARENT_CONTROLS
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
    family.controls = { ...DEFAULT_PARENT_CONTROLS, multiplayerHost: true }
    family.blocked = true
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'daily_limit' })
    // A chave "participar" não abre sala.
    family.controls = { ...DEFAULT_PARENT_CONTROLS, multiplayerParticipate: true }
    family.blocked = false
    expect(await service.decide(ask())).toEqual({ allowed: false, reason: 'guardian' })
  })

  test('participar não pede licença: só identidade, a chave "participar" e o limite', async () => {
    const { service, calls } = setup(new AccessDeniedError('Sem Estúdio.'))
    const participate = (edge: unknown = studentEdge) => ({
      purpose: 'participate',
      participant: kidsAuthor,
      edge,
      // Na reconferência (`edge: null`), a sessão de estudo que a sala guardou.
      ...(edge === null ? { session: studySession } : {}),
    })
    expect(await service.decide(participate())).toEqual({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(NOW.getTime() + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: 2,
      rightsEpoch: 0,
    })
    expect(calls).toEqual([])
    family.controls = { ...family.controls, multiplayerParticipate: false }
    expect(await service.decide(participate())).toEqual({ allowed: false, reason: 'guardian' })
    family.controls = { ...family.controls, multiplayerParticipate: true }
    family.blocked = true
    expect(await service.decide(participate(null))).toEqual({
      allowed: false,
      reason: 'daily_limit',
    })
    // Perfil de outra pessoa não participa por ela.
    expect(await service.decide(participate({ ...studentEdge, 'x-auth-user-id': OTHER }))).toEqual({
      allowed: false,
      reason: 'session',
    })
  })

  test('o tempo que resta hoje e a cobertura mais curta encurtam o fim da criança', async () => {
    const soon = new Date(NOW.getTime() + 60_000)
    const { service } = setup({ coverageEnd: soon })
    expect(await service.decide(ask())).toMatchObject({ accessEnd: soon.toISOString() })
    family.remainingSeconds = 30
    expect(await service.decide(ask())).toMatchObject({
      accessEnd: new Date(NOW.getTime() + 30_000).toISOString(),
    })
  })

  test('o adulto participa sem chave dos pais e sem reconferência', async () => {
    const { service } = setup()
    const adultEdge = {
      'x-auth-user-id': ACCOUNT,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
    }
    expect(
      await service.decide({
        purpose: 'participate',
        participant: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' },
        edge: adultEdge,
      }),
    ).toEqual({ allowed: true, accessEnd: null, recheckAt: null, policyVersion: 2, rightsEpoch: 0 })
    expect(family.reads).toBe(0)
  })

  test('o adulto anfitrião reconfere no teto de 1 h, sem chave dos pais', async () => {
    const { service } = setup({ coverageEnd: null })
    expect(
      await service.decide(
        ask({
          author: { accountId: ACCOUNT, profileId: ACCOUNT, audience: 'adult' },
          edge: null,
          session: regularSession,
        }),
      ),
    ).toMatchObject({
      allowed: true,
      recheckAt: new Date(NOW.getTime() + HOSTING_RECHECK_INTERVAL_MS).toISOString(),
    })
    expect(family.reads).toBe(0)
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
