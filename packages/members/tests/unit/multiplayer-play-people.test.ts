import { describe, expect, test } from 'bun:test'
import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import { PLAY_PEOPLE_PATH } from '@sistemazero/core/multiplayer/invitation'
import type { SubjectStandingRequest } from '@sistemazero/core/multiplayer/subject-standing'
import { Elysia } from 'elysia'
import { MultiplayerPlayPeopleService } from '../../src/application/studio/multiplayer-play-people.service'
import type { Env } from '../../src/infrastructure/config/env'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { multiplayerHostingRoutes } from '../../src/interfaces/http/routes/multiplayer-hosting.routes'
import { multiplayerSessionProof } from '../../src/multiplayer-session-proof.composition'
import { silentLogger } from '../fakes/in-memory'

// Multiplayer 5.3b: o Members responde ao serviço de salas o apelido público (do Auth) e se uma
// conta é responsável vigente de uma criança (o `subject-standing` da criança).

const GUARDIAN = '22222222-2222-4222-a222-222222222222'
const CHILD = '33333333-3333-4333-a333-333333333333'
const OTHER = '44444444-4444-4444-a444-444444444444'
const TOKEN = 't'.repeat(40)

function service(guardians: string[] = [`${GUARDIAN}:${CHILD}`]) {
  const asked: SubjectStandingRequest[] = []
  const people = new MultiplayerPlayPeopleService({
    publicNicknames: async (ids) =>
      new Map(ids.map((id) => [id, id === CHILD ? '  Raio\u0000 Azul ' : null])),
    standing: async (input) => {
      asked.push(input)
      return guardians.includes(`${input.accountId}:${input.profileId}`)
    },
  })
  return { people, asked }
}

describe('pessoas de outra família no Members (Multiplayer 5.3b)', () => {
  test('o apelido público vem limpo, na ordem pedida, e quem não tem fica sem', async () => {
    const { people } = service()
    expect(
      await people.answer({ op: 'public-nicknames', profileIds: [CHILD, OTHER.toUpperCase()] }),
    ).toEqual({
      op: 'public-nicknames',
      nicknames: [
        { profileId: CHILD, publicNickname: 'Raio Azul' },
        { profileId: OTHER, publicNickname: null },
      ],
    })
  })

  test('a guarda é a condição da criança no Auth para AQUELA conta', async () => {
    const { people, asked } = service()
    expect(
      await people.answer({ op: 'guardianship', accountId: GUARDIAN, profileId: CHILD }),
    ).toEqual({ op: 'guardianship', accountId: GUARDIAN, profileId: CHILD, guardian: true })
    // O responsável de outra criança não é responsável desta.
    expect(
      await people.answer({ op: 'guardianship', accountId: OTHER, profileId: CHILD }),
    ).toMatchObject({ guardian: false })
    // A conta adulta "responsável" por si mesma nunca conta (não é criança).
    expect(
      await people.answer({ op: 'guardianship', accountId: GUARDIAN, profileId: GUARDIAN }),
    ).toMatchObject({ guardian: false })
    // Sem ser criança desta conta, o Members pergunta se é convidado dela (5.4).
    expect(asked).toEqual([
      { accountId: GUARDIAN, profileId: CHILD, audience: 'kids' },
      { accountId: OTHER, profileId: CHILD, audience: 'kids' },
      { accountId: OTHER, profileId: CHILD, audience: 'guest' },
    ])
  })

  test('5.4: o convidado gratuito tem por responsável só a conta que o criou', async () => {
    const GUEST = '66666666-6666-4666-a666-666666666666'
    const asked: SubjectStandingRequest[] = []
    const people = new MultiplayerPlayPeopleService({
      publicNicknames: async (ids) => new Map(ids.map((id) => [id, null])),
      standing: async (input) => {
        asked.push(input)
        // O Auth só reconhece o convidado como convidado (nunca como criança) e só desta conta.
        return (
          input.audience === 'guest' && input.accountId === GUARDIAN && input.profileId === GUEST
        )
      },
    })
    expect(
      await people.answer({ op: 'guardianship', accountId: GUARDIAN, profileId: GUEST }),
    ).toMatchObject({ guardian: true })
    // Responsável de outra conta não decide pelo convidado alheio.
    expect(
      await people.answer({ op: 'guardianship', accountId: OTHER, profileId: GUEST }),
    ).toMatchObject({ guardian: false })
    expect(asked.map((item) => item.audience)).toEqual(['kids', 'guest', 'kids', 'guest'])
  })

  test('pedido fora do contrato é recusado', async () => {
    const { people } = service()
    for (const bad of [
      { op: 'public-nicknames', profileIds: [] },
      { op: 'guardianship', accountId: GUARDIAN },
      { op: 'names', profileIds: [CHILD] },
    ])
      await expect(people.answer(bad)).rejects.toThrow()
  })

  test('a rota privada usa o token da hosting-decision e não aceita identidade em cabeçalho', async () => {
    const { people } = service()
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = response.status
        return response.body
      })
      .use(
        multiplayerHostingRoutes({
          service: { decide: async () => ({ allowed: false, reason: 'session' }) },
          token: TOKEN,
          people,
        }),
      )
    const post = (headers: Record<string, string>) =>
      app.handle(
        new Request(`http://members${PLAY_PEOPLE_PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify({ op: 'guardianship', accountId: GUARDIAN, profileId: CHILD }),
        }),
      )
    expect((await post({})).status).toBe(401)
    expect(
      (await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN, 'x-auth-user-id': GUARDIAN })).status,
    ).toBe(401)
    const ok = await post({ [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN })
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual({
      op: 'guardianship',
      accountId: GUARDIAN,
      profileId: CHILD,
      guardian: true,
    })
  })
})

describe('o apelido público lido no Auth', () => {
  const env = { AUTH_BASE_URL: 'http://auth.internal', AUTH_INTERNAL_TOKEN: TOKEN } as Env
  test('pela rota interna dos perfis, só o apelido: o nome real nunca sai', async () => {
    const seen: { url: string; token: string | null; body: unknown }[] = []
    const fetchImpl = async (url: URL, init: RequestInit) => {
      seen.push({
        url: url.toString(),
        token: new Headers(init.headers).get('x-internal-token'),
        body: JSON.parse(String(init.body)),
      })
      return Response.json({
        profiles: [
          {
            id: CHILD,
            name: 'Ana Souza Lima',
            publicNickname: 'Raio',
            publicProfileEnabled: false,
          },
          { id: OTHER, name: 'Bia', publicNickname: null, publicProfileEnabled: true },
        ],
      })
    }
    const proof = multiplayerSessionProof(env, () => new Date(), fetchImpl)
    const names = await proof.publicNicknames([CHILD, OTHER, GUARDIAN])
    expect([...names]).toEqual([
      [CHILD, 'Raio'],
      [OTHER, null],
      [GUARDIAN, null],
    ])
    expect(seen).toEqual([
      {
        url: 'http://auth.internal/auth/internal/profiles/batch',
        token: TOKEN,
        body: { ids: [CHILD, OTHER, GUARDIAN] },
      },
    ])
  })

  test('Auth fora do ar ou fora do formato lança (nunca vira "sem apelido")', async () => {
    for (const reply of [
      () => Response.json({}, { status: 503 }),
      () => Response.json({ profiles: 'x' }),
    ]) {
      const proof = multiplayerSessionProof(
        env,
        () => new Date(),
        async () => reply(),
      )
      await expect(proof.publicNicknames([CHILD])).rejects.toThrow()
    }
  })
})
