/**
 * MP-56: contrato HTTP das chamadas privadas entre o Multiplayer e o Members, com o cliente REAL
 * de um lado e a rota REAL do outro, por HTTP de verdade (sem dublê do transporte):
 *
 * - Multiplayer → Members: `MembersHostingPolicy` (abrir sala) e `MembersPlayPeople` (apelido e
 *   guarda) contra `multiplayerHostingRoutes` com `MultiplayerHostingService` e
 *   `MultiplayerPlayPeopleService` reais; só as leituras do Members (regra do editor, chaves dos
 *   pais, tempo do dia e provas no Auth) são de mentira.
 * - O aviso de revogação (Members/Auth → Multiplayer) está em
 *   `packages/multiplayer/tests/integration/revocation-contract.test.ts`.
 *
 * Negativas: token errado, identidade de fora no pedido, corpo fora do contrato (400, nunca 500).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { HOSTING_DECISIONS_PATH } from '@sistemazero/core/multiplayer/hosting-decision'
import { PLAY_PEOPLE_PATH } from '@sistemazero/core/multiplayer/invitation'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import { Elysia } from 'elysia'
import { ConstructionTeamPolicy } from '../../../multiplayer/src/infrastructure/policy/construction-team.policy'
import {
  HostOrTeamSeats,
  MembersHostingPolicy,
} from '../../../multiplayer/src/infrastructure/policy/members-hosting.policy'
import { MembersPlayPeople } from '../../../multiplayer/src/infrastructure/policy/members-play-people'
import { actorFromGateway } from '../../../multiplayer/src/interfaces/http/identity'
import { MultiplayerHostingService } from '../../src/application/studio/multiplayer-hosting.service'
import { MultiplayerPlayPeopleService } from '../../src/application/studio/multiplayer-play-people.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { resolveStudioFreeActor } from '../../src/interfaces/http/auth'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { multiplayerHostingRoutes } from '../../src/interfaces/http/routes/multiplayer-hosting.routes'

const TOKEN = 'mp56-hosting-token-'.padEnd(48, 'h')
const ADULT = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a'
const SESSION = '8b8b8b8b-8b8b-4b8b-8b8b-8b8b8b8b8b8b'
const DENIED = '9c9c9c9c-9c9c-4c9c-8c9c-9c9c9c9c9c9c'
const CHILD = '1d1d1d1d-1d1d-4d1d-8d1d-1d1d1d1d1d1d'
const NOW = new Date('2027-03-01T12:00:00.000Z')
const COVERAGE_END = new Date('2027-04-01T00:00:00.000Z')

const asked: { path: string; status: number }[] = []
let members: ReturnType<typeof Bun.serve>
let membersUrl: URL

let teamActive = true
beforeAll(() => {
  const service = new MultiplayerHostingService({
    freeStudio: {
      async executeWithWindow(actor) {
        if (actor.userId === DENIED) throw new AccessDeniedError('Sem o Estúdio Completo.')
        // O fim da cobertura e os blocos conquistados (aqui o catálogo inteiro) importam para a
        // sala; o resto da decisão do editor não viaja.
        return {
          access: { pro: false, modes: ['blocks'], blocks: null },
          coverageEnd: COVERAGE_END,
        } as Awaited<
          ReturnType<
            ConstructorParameters<
              typeof MultiplayerHostingService
            >[0]['freeStudio']['executeWithWindow']
          >
        >
      },
    },
    parentControls: {
      forChild: async () => {
        throw new Error('O ensaio só abre salas de adulto.')
      },
    },
    usage: { today: async () => ({ blocked: false, remainingSeconds: null }) },
    clock: () => NOW,
    resolveEdgeActor: resolveStudioFreeActor,
    sessions: { regular: async () => true, study: async () => true },
    standing: async () => true,
    activeTeam: async (id) => id === ADULT && teamActive,
    sleep: async () => {},
  })
  const people = new MultiplayerPlayPeopleService({
    publicNicknames: async (ids) =>
      new Map(ids.map((id) => [id, id === CHILD ? 'Raposa Roxa 14' : null])),
    standing: async (input) => input.profileId === CHILD,
  })
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({
        code,
        error,
        logger: { debug() {}, info() {}, warn() {}, error() {} },
      })
      set.status = response.status
      return response.body
    })
    .use(multiplayerHostingRoutes({ token: TOKEN, service, people }))
  members = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    // O gancho onAfterResponse pode rodar já no teste seguinte. Observe a resposta HTTP
    // efetiva antes de entregá-la ao cliente, inclusive para recusas do middleware.
    async fetch(request) {
      const response = await app.fetch(request)
      asked.push({ path: new URL(request.url).pathname, status: response.status })
      return response
    },
  })
  membersUrl = new URL(`http://127.0.0.1:${members.port}`)
})
afterAll(() => {
  members?.stop(true)
})

function adult(id: string) {
  return actorFromGateway(
    new Headers({
      'x-auth-user-id': id,
      'x-auth-account-id': id,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-regular-session-id': SESSION,
    }),
  )
}
const savedOf = (id: string): RoomOrigin => ({
  kind: 'saved-project',
  projectId: 'projeto-mp56',
  revision: 1,
  sourceHash: 'a'.repeat(64),
  accountId: id,
  profileId: id,
  audience: 'adult',
})
const policy = (token = TOKEN) => {
  const unavailable: string[] = []
  return {
    unavailable,
    policy: new MembersHostingPolicy({
      membersUrl,
      token,
      seats: new HostOrTeamSeats(new ConstructionTeamPolicy()),
      onUnavailable: (name) => unavailable.push(name),
    }),
  }
}

describe('MP-56: Multiplayer → Members (cliente real, rota real, HTTP de verdade)', () => {
  test('abrir sala: a regra do editor atravessa e o fim da cobertura vira o prazo da sala', async () => {
    const { policy: hosting } = policy()
    const decision = await hosting.authorizeRoom({
      actor: adult(ADULT),
      origin: savedOf(ADULT),
      language: 'javascript',
      now: NOW,
    })
    expect(decision).toMatchObject({ allowed: true, accessEnd: COVERAGE_END })
    if (!decision.allowed) throw new Error('recusado')
    expect(decision.recheckAt?.getTime()).toBe(NOW.getTime() + 60 * 60_000)
  })

  test('MP-24: a prévia Kids da própria conta reconfirma a equipe na retomada pelo contrato real', async () => {
    const { policy: hosting } = policy()
    const ownAccount = (role: 'admin' | 'staff') =>
      actorFromGateway(
        new Headers({
          'x-auth-user-id': ADULT,
          'x-auth-user-role': role,
          'x-auth-user-status': 'active',
          'x-auth-regular-session-id': SESSION,
        }),
      )
    const origin = { ...savedOf(ADULT), audience: 'kids' as const }
    const input = { origin, language: 'javascript' as const, now: NOW }
    // A licença do editor comum não vira prévia Kids pelo papel de admin no Família.
    expect(await hosting.authorizeRoom({ ...input, actor: ownAccount('admin') })).toMatchObject({
      allowed: true,
      accessEnd: COVERAGE_END,
      policyVersion: 2,
    })
    expect(await hosting.authorizeRoom({ ...input, actor: ownAccount('staff') })).toMatchObject({
      allowed: true,
      policyVersion: 3,
    })
    expect(await hosting.authorizeContinuation({ ...input, teamPreview: true })).toMatchObject({
      allowed: true,
      policyVersion: 3,
    })
    teamActive = false
    try {
      expect(await hosting.authorizeContinuation({ ...input, teamPreview: true })).toMatchObject({
        allowed: false,
      })
    } finally {
      teamActive = true
    }
  })
  test('sem o Estúdio Completo, a sala não abre; o motivo do contrato chega ao serviço', async () => {
    const { policy: hosting } = policy()
    expect(
      await hosting.authorizeRoom({
        actor: adult(DENIED),
        origin: savedOf(DENIED),
        language: 'python',
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'HOSTING_UNAVAILABLE' })
  })

  test('token errado: o Members recusa (401) e o serviço trata como indisponível, nunca libera', async () => {
    asked.length = 0
    const { policy: hosting, unavailable } = policy('outro-token-'.padEnd(48, 'x'))
    const decision = await hosting.authorizeRoom({
      actor: adult(ADULT),
      origin: savedOf(ADULT),
      language: 'javascript',
      now: NOW,
    })
    expect(decision).toMatchObject({ allowed: false, reason: 'SERVICE_UNAVAILABLE' })
    expect(unavailable.length).toBeGreaterThan(0)
    expect(asked).toEqual([{ path: HOSTING_DECISIONS_PATH, status: 401 }])
  })

  test('corpo fora do contrato ou identidade de fora: 400 e 401, nunca 500', async () => {
    const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
      fetch(new URL(path, membersUrl), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-multiplayer-hosting-token': TOKEN,
          ...headers,
        },
        body: JSON.stringify(body),
      })
    for (const path of [HOSTING_DECISIONS_PATH, PLAY_PEOPLE_PATH]) {
      const bad = await post(path, { purpose: 'qualquer', op: 'qualquer' })
      expect({ path, status: bad.status }).toEqual({ path, status: 400 })
      const foreign = await post(path, {}, { 'x-auth-user-id': ADULT })
      expect({ path, status: foreign.status }).toEqual({ path, status: 401 })
    }
  })

  test('apelido público e guarda pela rota real', async () => {
    const people = new MembersPlayPeople({ membersUrl, token: TOKEN })
    const names = await people.publicNicknames([CHILD, ADULT])
    expect(names.get(CHILD)).toBe('Raposa Roxa 14')
    expect(names.get(ADULT)).toBeNull()
    expect(await people.isGuardian({ accountId: ADULT, profileId: CHILD })).toBe(true)
    expect(await people.isGuardian({ accountId: ADULT, profileId: DENIED })).toBe(false)
  })
})

describe('MP-56: Members → Auth, a condição do autor (subject-standing)', () => {
  const INTERNAL = 'mp56-auth-internal-token-'.padEnd(48, 'a')
  const reads: unknown[] = []
  let auth: ReturnType<typeof Bun.serve>
  beforeAll(async () => {
    const { subjectStandingRoutes } = await import(
      '../../../auth/src/interfaces/http/routes/subject-standing.routes'
    )
    const { ReadSubjectStandingService } = await import(
      '../../../auth/src/application/internal/read-subject-standing.service'
    )
    const service = new ReadSubjectStandingService({
      async read(request) {
        reads.push(request)
        return {
          request,
          state: request.profileId === DENIED ? 'inactive' : 'active',
          checkedAt: NOW.toISOString(),
        }
      },
    })
    auth = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: subjectStandingRoutes({ service, internalToken: INTERNAL }).fetch,
    })
  })
  afterAll(() => {
    auth?.stop(true)
  })

  const proofWith = async (token: string) => {
    const { multiplayerSessionProof } = await import(
      '../../src/multiplayer-session-proof.composition'
    )
    return multiplayerSessionProof(
      {
        AUTH_BASE_URL: `http://127.0.0.1:${auth.port}`,
        AUTH_INTERNAL_TOKEN: token,
      } as Parameters<typeof multiplayerSessionProof>[0],
      () => NOW,
    )
  }

  test('a resposta real do Auth decide: ativo, inativo; o pedido volta conferido', async () => {
    reads.length = 0
    const proof = await proofWith(INTERNAL)
    expect(await proof.standing({ accountId: ADULT, profileId: ADULT, audience: 'adult' })).toBe(
      true,
    )
    expect(await proof.standing({ accountId: ADULT, profileId: DENIED, audience: 'kids' })).toBe(
      false,
    )
    expect(reads).toHaveLength(2)
  })

  test('token errado: o Auth recusa e a prova lança (o serviço de salas trata como indisponível)', async () => {
    reads.length = 0
    const proof = await proofWith('token-errado-do-ensaio-'.padEnd(48, 'e'))
    const error = await proof
      .standing({ accountId: ADULT, profileId: ADULT, audience: 'adult' })
      .then(
        () => null,
        (caught: unknown) => caught,
      )
    expect(error).toBeInstanceOf(Error)
    expect(reads).toEqual([])
  })
})
