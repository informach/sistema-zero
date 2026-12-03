import { describe, expect, mock, test } from 'bun:test'
import { ParentLearnerDirectoryEntrySchema } from '@sistemazero/core/family-identity/parent-directory'
import {
  collectParentLearnerDirectory,
  ParentDirectoryReadError,
} from '../src/lib/parent-learner-directory'
import { SessionUnavailableError } from '../src/lib/session-errors'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createParentLearnerDirectoryReader } = await import(
  '../src/server/parent-learner-directory'
)

const parent: SessionUser = {
  id: '22222222-2222-4222-8222-222222222222',
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: {
    kind: 'parent',
    sessionId: '33333333-3333-4333-8333-333333333333',
    authenticatedAt: 1_800_000_000,
  },
}
function entry(index: number) {
  return ParentLearnerDirectoryEntrySchema.parse({
    kind: 'guarded_profile',
    profile: {
      profileId: `${index.toString(16).padStart(8, '0')}-0000-4000-8000-000000000001`,
      label: `Perfil ${index}`,
      avatarUrl: null,
      admission: 'pending',
      custodyKind: 'family_account',
      guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 1 },
    },
  })
}
const first = entry(1)
const firstId = first.kind === 'guarded_profile' ? first.profile.profileId : first.profile.id
const second = entry(2)

describe('leitura completa do diretório parental', () => {
  test('105 perfis são recuperados por páginas sem truncar os resultados', async () => {
    const all = Array.from({ length: 105 }, (_, index) => entry(index + 1))
    const cursor = all[99]
    if (cursor?.kind !== 'guarded_profile') throw new Error('Cursor ausente.')
    const seen: (string | null)[] = []
    const result = await collectParentLearnerDirectory(async (page) => {
      seen.push(page.after)
      return page.after === null
        ? { profiles: all.slice(0, 100), nextCursor: cursor.profile.profileId }
        : { profiles: all.slice(100), nextCursor: null }
    })
    expect(result).toEqual(all)
    expect(seen).toEqual([null, cursor.profile.profileId])
  })

  test('página repetida ou inválida depois da primeira não produz sucesso parcial', async () => {
    let calls = 0
    await expect(
      collectParentLearnerDirectory(
        async () => {
          calls += 1
          return { profiles: [first], nextCursor: firstId }
        },
        { limit: 1 },
      ),
    ).rejects.toBeInstanceOf(ParentDirectoryReadError)
    expect(calls).toBe(2)
  })
})

describe('leitor SSR parental', () => {
  test('usa apenas Gateway readonly e não mantém dados ao trocar a sessão', async () => {
    let current = first
    let currentParent = parent
    let sessionReads = 0
    const paths: string[] = []
    const reader = createParentLearnerDirectoryReader({
      session: {
        getSession: async () => {
          sessionReads += 1
          return currentParent
        },
      },
      gateway: {
        gatewayFetchReadonly: async (path, options) => {
          paths.push(path)
          expect(options.method).toBeUndefined()
          expect(options.query?.limit).toBe(100)
          return { status: 200, body: { profiles: [current], nextCursor: null } }
        },
      },
    })
    expect(await reader.list()).toEqual({ kind: 'ok', value: [first] })
    current = second
    currentParent = {
      ...parent,
      id: '77777777-7777-4777-8777-777777777777',
      kids: {
        kind: 'parent',
        sessionId: '88888888-8888-4888-8888-888888888888',
        authenticatedAt: 1_800_000_000,
      },
    }
    expect(await reader.list()).toEqual({ kind: 'ok', value: [second] })
    expect(paths).toEqual(['/auth/parents/learners', '/auth/parents/learners'])
    expect(sessionReads).toBe(2)
  })

  test('nega ausência, suporte, sessão infantil/híbrida e erro de verificação antes da rede', async () => {
    for (const user of [
      null,
      { ...parent, kids: undefined },
      { ...parent, activeProfile: { accountId: parent.id } },
      { ...parent, act: { sub: parent.id, mode: 'readonly' as const } },
    ]) {
      let calls = 0
      const reader = createParentLearnerDirectoryReader({
        session: { getSession: async () => user },
        gateway: {
          gatewayFetchReadonly: async () => {
            calls += 1
            return { status: 200, body: {} }
          },
        },
      })
      expect(await reader.list()).toEqual({ kind: user ? 'forbidden' : 'unauthorized' })
      expect(await reader.read(firstId)).toEqual({ kind: user ? 'forbidden' : 'unauthorized' })
      expect(calls).toBe(0)
    }
    const unavailable = createParentLearnerDirectoryReader({
      session: {
        getSession: async () => {
          throw new SessionUnavailableError()
        },
      },
      gateway: {
        gatewayFetchReadonly: async () => {
          throw new Error('Não deve haver rede.')
        },
      },
    })
    expect(await unavailable.list()).toEqual({ kind: 'unavailable' })
    expect(await unavailable.read(firstId)).toEqual({ kind: 'unavailable' })
  })

  test('erro em página posterior e404 desconhecido não viram família vazia', async () => {
    let calls = 0
    const reader = createParentLearnerDirectoryReader({
      session: { getSession: async () => parent },
      gateway: {
        gatewayFetchReadonly: async () => {
          calls += 1
          return calls === 1
            ? { status: 200, body: { profiles: [first], nextCursor: firstId } }
            : { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
        },
      },
    })
    expect(await reader.list()).toEqual({ kind: 'unavailable' })
    const unknown404 = createParentLearnerDirectoryReader({
      session: { getSession: async () => parent },
      gateway: {
        gatewayFetchReadonly: async () => ({ status: 404, body: { error: { code: 'NOT_FOUND' } } }),
      },
    })
    expect(await unknown404.list()).toEqual({ kind: 'unavailable' })
    expect(await unknown404.read(firstId)).toEqual({ kind: 'unavailable' })
  })

  test('leitura individual confere o alvo e404 conhecido continua ausência autorizada', async () => {
    let body: unknown = first
    let status = 200
    const reader = createParentLearnerDirectoryReader({
      session: { getSession: async () => parent },
      gateway: { gatewayFetchReadonly: async () => ({ status, body }) },
    })
    expect(await reader.read(firstId)).toEqual({ kind: 'ok', value: first })
    body = second
    expect(await reader.read(firstId)).toEqual({ kind: 'unavailable' })
    status = 404
    body = { error: { code: 'PROFILE_NOT_FOUND' } }
    expect(await reader.read(firstId)).toEqual({ kind: 'not_found' })
  })

  test('cancelamento interrompe a resposta sem publicar dados já lidos', async () => {
    const controller = new AbortController()
    const reader = createParentLearnerDirectoryReader({
      session: { getSession: async () => parent },
      gateway: {
        gatewayFetchReadonly: async () => {
          controller.abort()
          return { status: 200, body: { profiles: [first], nextCursor: null } }
        },
      },
    })
    await expect(reader.list(controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  })
})
