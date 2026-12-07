import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createShellRoutes } = await import('../src/routes')

/** O responsável com a sessão regular (a mesma régua do diretório dos responsáveis). */
const SESSION = {
  getSession: async () => ({
    id: '33333333-3333-4333-8333-333333333333',
    email: 'parent@example.invalid',
    firstName: 'Pessoa',
    lastName: 'Teste',
    role: 'customer',
    status: 'active',
    regularSessionId: '44444444-4444-4444-8444-444444444444',
  }),
}

const ANA = '11111111-1111-4111-8111-111111111111'
const BIA = '22222222-2222-4222-8222-222222222222'

function legacy(id: string, name: string) {
  return {
    kind: 'legacy_profile',
    profile: {
      id,
      admissionState: 'ready',
      name,
      publicNickname: null,
      identityConfirmed: true,
      avatarUrl: null,
      whatsapp: null,
      birthDate: null,
      publicProfileEnabled: false,
      voiceInputEnabled: false,
      sortOrder: 0,
    },
  }
}
/** A criança que passou para a guarda nova (07/12/2026): também é da família. */
function guarded(profileId: string, label: string) {
  return {
    kind: 'guarded_profile',
    profile: {
      profileId,
      label,
      avatarUrl: null,
      admission: 'ready',
      custodyKind: 'family_account',
      guardian: {
        role: 'principal',
        permissions: ['read_progress'],
        authorizationVersion: 1,
      },
    },
  }
}
const directory = (profiles: unknown[], status = 200) => ({
  gatewayFetchReadonly: async (path: string) => {
    if (path !== '/auth/parents/learners') throw new Error(`caminho inesperado: ${path}`)
    return { status, body: status === 200 ? { profiles, nextCursor: null } : null }
  },
})

describe('fotos do avatar dos filhos (shell.routes.familyAvatars)', () => {
  test('pede os avatares das crianças da família, nos dois formatos, e devolve a foto de cada uma', async () => {
    const asked: string[][] = []
    const routes = createShellRoutes({
      session: SESSION,
      gateway: directory([legacy(ANA, 'Ana'), guarded(BIA, 'Bia')]),
      members: {
        listAvatarsByProfileIds: async (ids: string[]) => {
          asked.push(ids)
          return {
            status: 200,
            body: { avatars: { [ANA]: { photoUrl: 'https://cdn.test/ana.png', division: null } } },
          }
        },
      },
    } as never)
    const res = await routes.familyAvatars.GET()
    expect(res.status).toBe(200)
    expect(asked).toEqual([[ANA, BIA]])
    // Quem ainda não tem foto volta como null: o menu mostra a inicial.
    expect(await res.json()).toEqual({
      avatars: { [ANA]: 'https://cdn.test/ana.png', [BIA]: null },
    })
  })

  test('sem filhos não chama o members', async () => {
    let calls = 0
    const routes = createShellRoutes({
      session: SESSION,
      gateway: directory([]),
      members: {
        listAvatarsByProfileIds: async () => {
          calls++
          return { status: 200, body: { avatars: {} } }
        },
      },
    } as never)
    const res = await routes.familyAvatars.GET()
    expect(await res.json()).toEqual({ avatars: {} })
    expect(calls).toBe(0)
  })

  test('falha do members passa adiante com o status dele; diretório fora vira 503', async () => {
    const routes = createShellRoutes({
      session: SESSION,
      gateway: directory([legacy(ANA, 'Ana')]),
      members: { listAvatarsByProfileIds: async () => ({ status: 503, body: null }) },
    } as never)
    expect((await routes.familyAvatars.GET()).status).toBe(503)
    const down = createShellRoutes({
      session: SESSION,
      gateway: directory([], 500),
      members: {
        listAvatarsByProfileIds: async () => {
          throw new Error('não deveria chamar')
        },
      },
    } as never)
    expect((await down.familyAvatars.GET()).status).toBe(503)
  })
})
