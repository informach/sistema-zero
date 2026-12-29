import { describe, expect, test } from 'bun:test'
import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import { PLAY_PEOPLE_PATH } from '@sistemazero/core/multiplayer/invitation'
import { PlayPeopleUnavailable } from '../../src/domain/ports/play-people.port'
import { MembersPlayPeople } from '../../src/infrastructure/policy/members-play-people'

const TOKEN = 't'.repeat(32)
const A = '11111111-1111-4111-a111-111111111111'
const B = '22222222-2222-4222-a222-222222222222'
const GUARDIAN = '33333333-3333-4333-a333-333333333333'

function people(reply: (body: Record<string, unknown>) => Response, calls: unknown[] = []) {
  return new MembersPlayPeople({
    membersUrl: new URL('http://members.internal:3003'),
    token: TOKEN,
    fetch: (async (url: URL, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as Record<string, unknown>
      calls.push({
        path: url.pathname,
        token: (init.headers as Record<string, string>)[HOSTING_DECISIONS_TOKEN_HEADER],
        body,
      })
      return reply(body)
    }) as unknown as typeof fetch,
  })
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('pessoas de outra família pelo Members (5.3b)', () => {
  test('o apelido público vem por lote, com o token próprio, e quem não voltou fica sem', async () => {
    const calls: unknown[] = []
    const source = people(
      () =>
        json({ op: 'public-nicknames', nicknames: [{ profileId: A, publicNickname: ' Raio ' }] }),
      calls,
    )
    const names = await source.publicNicknames([A, B, A.toUpperCase()])
    expect(names.get(A)).toBe('Raio')
    expect(names.get(B)).toBeNull()
    expect(calls).toEqual([
      {
        path: PLAY_PEOPLE_PATH,
        token: TOKEN,
        body: { op: 'public-nicknames', profileIds: [A, B] },
      },
    ])
  })

  test('nome real, perfil fora do pedido, status ou rede ruins: indisponível, nunca "sem apelido"', async () => {
    const bad = [
      () =>
        json({
          op: 'public-nicknames',
          nicknames: [{ profileId: A, publicNickname: 'Raio', name: 'Ana Souza' }],
        }),
      () => json({ op: 'public-nicknames', nicknames: [{ profileId: B, publicNickname: 'X' }] }),
      () => json({ error: 'x' }, 503),
      () => new Response('não é json'),
      () => {
        throw new TypeError('rede')
      },
    ]
    for (const reply of bad)
      await expect(people(reply).publicNicknames([A])).rejects.toBeInstanceOf(PlayPeopleUnavailable)
  })

  test('a guarda volta do pedido certo; outra criança na resposta é indisponível', async () => {
    const calls: unknown[] = []
    const yes = people(
      (body) =>
        json({
          op: 'guardianship',
          accountId: body.accountId,
          profileId: body.profileId,
          guardian: true,
        }),
      calls,
    )
    expect(await yes.isGuardian({ accountId: GUARDIAN.toUpperCase(), profileId: A })).toBe(true)
    expect(calls).toEqual([
      {
        path: PLAY_PEOPLE_PATH,
        token: TOKEN,
        body: { op: 'guardianship', accountId: GUARDIAN, profileId: A },
      },
    ])
    const no = people((body) =>
      json({
        op: 'guardianship',
        accountId: body.accountId,
        profileId: body.profileId,
        guardian: false,
      }),
    )
    expect(await no.isGuardian({ accountId: GUARDIAN, profileId: A })).toBe(false)
    const other = people((body) =>
      json({ op: 'guardianship', accountId: body.accountId, profileId: B, guardian: true }),
    )
    await expect(other.isGuardian({ accountId: GUARDIAN, profileId: A })).rejects.toBeInstanceOf(
      PlayPeopleUnavailable,
    )
  })
})
