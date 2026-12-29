import { describe, expect, mock, test } from 'bun:test'
import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { ParentDirectoryRead } from '@sistemazero/member-shell/server/parent-learner-directory'
import { createDeviceHandoffRoute, kidsEntryUrl } from '../src/server/device-handoff'

/**
 * "Abrir o Kids do filho" (proposta Família, 1.7): a entrega do aparelho só fecha a sessão adulta
 * depois de conferir quem pede, o documento, o corpo, o endereço do Kids e a guarda da criança; e a
 * URL que volta leva só o UUID do perfil e a aula interna, nunca credencial.
 */
const userId = '22222222-aaaa-4222-8222-222222222222'
const sid = '66666666-aaaa-4666-8666-666666666666'
const child = '44444444-aaaa-4444-8444-444444444444'
const stranger = '55555555-aaaa-4555-8555-555555555555'
const parent: SessionUser = {
  id: userId,
  email: 'adulto@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}
const directoryOk: ParentDirectoryRead<readonly ParentLearnerDirectoryEntry[]> = {
  kind: 'ok',
  value: [
    { kind: 'legacy_profile', profile: { id: child } } as unknown as ParentLearnerDirectoryEntry,
  ],
}
const KIDS = new URL('https://kids.sistemazero.test')

function setup(
  overrides: Partial<{
    session: SessionUser | null
    directory: ParentDirectoryRead<readonly ParentLearnerDirectoryEntry[]>
    revoked: boolean
    kids: URL | null
  }> = {},
) {
  const endSession = mock(async () => overrides.revoked ?? true)
  const readDirectory = mock(async () => overrides.directory ?? directoryOk)
  const route = createDeviceHandoffRoute({
    getSession: async () => (overrides.session === undefined ? parent : overrides.session),
    readDirectory,
    endSession,
    kidsBaseUrl: () => (overrides.kids === undefined ? KIDS : overrides.kids),
  })
  return { route, endSession, readDirectory }
}

function request(body: unknown, document: string | null = sid) {
  return new Request('https://familia.test/api/familia/entregar-aparelho', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(document ? { 'x-sz-session': document } : {}),
    },
    body: JSON.stringify(body),
  })
}

async function codeOf(response: Response): Promise<string | undefined> {
  return ((await response.json()) as { error?: { code?: string } }).error?.code
}

describe('entregar o aparelho à criança', () => {
  test('com a guarda conferida, fecha a sessão adulta e devolve a entrada do Kids com o perfil', async () => {
    const { route, endSession } = setup()
    const response = await route.POST(request({ profileId: child, next: '/cursos/farol' }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const body = (await response.json()) as { kidsUrl: string }
    expect(body.kidsUrl).toBe(
      `https://kids.sistemazero.test/login/aluno?perfil=${child}&next=%2Fcursos%2Ffarol`,
    )
    expect(endSession).toHaveBeenCalledTimes(1)
  })

  test('sem criança escolhida, a entrada do Kids mostra os perfis do aparelho', async () => {
    const { route, readDirectory } = setup()
    const body = (await (await route.POST(request({}))).json()) as { kidsUrl: string }
    expect(body.kidsUrl).toBe('https://kids.sistemazero.test/login/aluno')
    expect(readDirectory).not.toHaveBeenCalled()
  })

  test('aula fora da régua do estudo não viaja na URL', async () => {
    const { route } = setup()
    const body = (await (
      await route.POST(request({ profileId: child, next: 'https://outro.site/x' }))
    ).json()) as { kidsUrl: string }
    expect(body.kidsUrl).toBe(`https://kids.sistemazero.test/login/aluno?perfil=${child}`)
  })

  test('criança fora da guarda: 404 e a sessão adulta continua', async () => {
    const { route, endSession } = setup()
    const response = await route.POST(request({ profileId: stranger }))
    expect(response.status).toBe(404)
    expect(await codeOf(response)).toBe('PROFILE_NOT_FOUND')
    expect(endSession).not.toHaveBeenCalled()
  })

  test('diretório fora do ar: 503 sem fechar nada; sessão vencida no Auth: 401', async () => {
    const down = setup({ directory: { kind: 'unavailable' } })
    expect((await down.route.POST(request({ profileId: child }))).status).toBe(503)
    expect(down.endSession).not.toHaveBeenCalled()
    const expired = setup({ directory: { kind: 'unauthorized' } })
    expect((await expired.route.POST(request({ profileId: child }))).status).toBe(401)
  })

  test('sem o endereço do Kids, a sessão adulta NÃO é fechada', async () => {
    const { route, endSession } = setup({ kids: null })
    const response = await route.POST(request({ profileId: child }))
    expect(response.status).toBe(503)
    expect(await codeOf(response)).toBe('KIDS_UNAVAILABLE')
    expect(endSession).not.toHaveBeenCalled()
  })

  test('o Auth não confirmou o fim da sessão: 503 e nenhum endereço do Kids', async () => {
    const { route } = setup({ revoked: false })
    const response = await route.POST(request({ profileId: child }))
    expect(response.status).toBe(503)
    const body = (await response.json()) as { kidsUrl?: string; error?: { code?: string } }
    expect(body.kidsUrl).toBeUndefined()
    expect(body.error?.code).toBe('SESSION_REVOKE_FAILED')
  })

  test('sem sessão 401; suporte 403; perfil 403; documento de outra sessão 409; corpo torto 400', async () => {
    const cases: [SessionUser | null, Request, number][] = [
      [null, request({}), 401],
      [{ ...parent, act: { sub: userId, mode: 'readonly' } }, request({ profileId: child }), 403],
      [{ ...parent, activeProfile: { accountId: userId } }, request({ profileId: child }), 403],
      [parent, request({ profileId: child }, null), 409],
      [parent, request({ profileId: child }, '77777777-aaaa-4777-8777-777777777777'), 409],
      [parent, request({ profileId: 'abc' }), 400],
      [parent, request({ profileId: child, token: 'x' }), 400],
    ]
    for (const [session, req, status] of cases) {
      const { route, endSession } = setup({ session })
      expect((await route.POST(req)).status).toBe(status)
      expect(endSession).not.toHaveBeenCalled()
    }
  })

  test('kidsEntryUrl só monta o caminho da entrada da criança no Kids', () => {
    expect(kidsEntryUrl(new URL('https://kids.test/qualquer?x=1'))).toBe(
      'https://kids.test/login/aluno',
    )
  })
})
