import { describe, expect, test } from 'bun:test'
import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import { HOSTING_RIGHTS_PATH } from '@sistemazero/core/multiplayer/hosting-rights'
import { HostingRightsUnavailable } from '../../src/domain/ports/hosting-rights.port'
import { MembersHostingRights } from '../../src/infrastructure/policy/members-hosting-rights'

// MP-47/48 (28/12/2026): o direito de abrir salas, perguntado ao Members pela rota privada.

const ANA = '11111111-1111-4111-8111-111111111111'
const LEO = '22222222-2222-4222-8222-222222222222'
const TOKEN = 'token-do-members-de-teste-0001'.padEnd(40, 't')
const covered = { state: 'covered', accessEnd: '2027-03-31T03:00:00.000Z', sources: ['school'] }

function reader(reply: (request: Request) => Response | Promise<Response>) {
  const seen: Request[] = []
  const rights = new MembersHostingRights({
    membersUrl: new URL('http://members.internal:3000'),
    token: TOKEN,
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init)
      seen.push(request.clone())
      return reply(request)
    }) as typeof fetch,
  })
  return { rights, seen }
}

describe('MP-47/48: o direito resolvido pelo Members', () => {
  test('pergunta só pela pessoa, com o token, e devolve o direito conferido', async () => {
    const { rights, seen } = reader(() =>
      Response.json({ audience: 'kids', profileId: ANA, rights: covered }),
    )
    expect(await rights.rightsOf({ audience: 'kids', profileId: ANA.toUpperCase() })).toEqual(
      covered as never,
    )
    const [request] = seen
    expect(new URL(request?.url ?? '').pathname).toBe(HOSTING_RIGHTS_PATH)
    expect(request?.method).toBe('POST')
    expect(request?.headers.get(HOSTING_DECISIONS_TOKEN_HEADER)).toBe(TOKEN)
    expect(await request?.json()).toEqual({ audience: 'kids', profileId: ANA })
  })

  test('MP-47 (29/12): o primeiro nome de quem convidou passa; fora da régua, indisponível', async () => {
    const comNome = { ...covered, sources: ['invite'], inviterFirstName: 'Pedro' }
    const { rights } = reader(() =>
      Response.json({ audience: 'kids', profileId: ANA, rights: comNome }),
    )
    expect(await rights.rightsOf({ audience: 'kids', profileId: ANA })).toEqual(comNome as never)
    for (const ruim of [
      { ...comNome, inviterFirstName: 'Pedro Alves' },
      { ...comNome, inviterFirstName: '' },
      { ...comNome, inviterFirstName: 'Pe\u0000dro' },
      { ...comNome, sources: ['school'] },
    ]) {
      const { rights: outro } = reader(() =>
        Response.json({ audience: 'kids', profileId: ANA, rights: ruim }),
      )
      expect(
        await outro.rightsOf({ audience: 'kids', profileId: ANA }).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toBeInstanceOf(HostingRightsUnavailable)
    }
  })

  test('resposta de outra pessoa, fora do contrato ou o Members fora do ar: indisponível', async () => {
    const cases: (() => Response | Promise<Response>)[] = [
      () => Response.json({ audience: 'kids', profileId: LEO, rights: covered }),
      () => Response.json({ audience: 'adult', profileId: ANA, rights: covered }),
      () =>
        Response.json({
          audience: 'kids',
          profileId: ANA,
          rights: { ...covered, sources: ['compra-de-terceiro'] },
        }),
      () => new Response('não é json', { status: 200 }),
      () => Response.json({ error: { code: 'HOSTED_PLAY_UNAVAILABLE' } }, { status: 503 }),
      () => {
        throw new TypeError('rede')
      },
    ]
    for (const reply of cases) {
      const { rights } = reader(reply)
      expect(
        await rights.rightsOf({ audience: 'kids', profileId: ANA }).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toBeInstanceOf(HostingRightsUnavailable)
    }
  })
})
