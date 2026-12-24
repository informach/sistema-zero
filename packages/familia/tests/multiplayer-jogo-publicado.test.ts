import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'

// MP-45: "Jogar junto" na página do jogo publicado no Família e a sala dele (`/jogar/<id>/sala`).
// Só a conta adulta na própria sessão, AUTORA da publicação, com o Multiplayer aberto para as
// famílias e o endereço do Kids (o convite leva à página do convite do Kids).
const PLAY = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const ADULT = '0f8fad5b-d9cb-469f-a165-70867728950e'
const authors = new Set<string>()
const reads: string[] = []

mock.module('server-only', () => ({}))
const realRoom = {
  ...(await import('@sistemazero/member-shell/server/multiplayer-publication-room')),
}
mock.module('@sistemazero/member-shell/server/multiplayer-publication-room', () => ({
  viewerAuthorsPublication: async (audience: string, playId: string, viewer: string) => {
    reads.push(`owner:${audience}`)
    return authors.has(`${playId}:${viewer}`)
  },
}))
afterAll(() => {
  mock.module('@sistemazero/member-shell/server/multiplayer-publication-room', () => realRoom)
})
const { adultMayOpenPublicationRoom } = await import('../src/server/multiplayer-publication')

const env = {
  controls: process.env.MULTIPLAYER_FAMILY_CONTROLS,
  kids: process.env.KIDS_COMMUNITY_URL,
}
afterEach(() => {
  for (const [name, value] of [
    ['MULTIPLAYER_FAMILY_CONTROLS', env.controls],
    ['KIDS_COMMUNITY_URL', env.kids],
  ] as const) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  authors.clear()
  reads.length = 0
})

function adult(extra: Partial<SessionUser> = {}): SessionUser {
  return {
    id: ADULT,
    email: 'a@exemplo.test',
    firstName: 'Marta',
    lastName: '',
    role: 'student',
    status: 'active',
    sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
    regularSessionId: '9b2f6c1e-1d1b-4c55-9f7e-2a4c1d9b7e11',
    ...extra,
  } as SessionUser
}

function open() {
  process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
  process.env.KIDS_COMMUNITY_URL = 'https://kids.exemplo.test/qualquer'
}

describe('quem vê "Jogar junto" no jogo publicado (Família)', () => {
  test('Multiplayer fechado ou sem o endereço do Kids: nada é lido', async () => {
    authors.add(`${PLAY}:${ADULT}`)
    delete process.env.MULTIPLAYER_FAMILY_CONTROLS
    process.env.KIDS_COMMUNITY_URL = 'https://kids.exemplo.test'
    expect(await adultMayOpenPublicationRoom(adult(), PLAY)).toBeNull()
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    delete process.env.KIDS_COMMUNITY_URL
    expect(await adultMayOpenPublicationRoom(adult(), PLAY)).toBeNull()
    expect(reads).toEqual([])
  })

  test('sem sessão, suporte em nome de alguém ou perfil dentro da conta: nunca', async () => {
    open()
    authors.add(`${PLAY}:${ADULT}`)
    expect(await adultMayOpenPublicationRoom(null, PLAY)).toBeNull()
    expect(
      await adultMayOpenPublicationRoom(adult({ act: { sub: 'equipe' } } as never), PLAY),
    ).toBeNull()
    expect(
      await adultMayOpenPublicationRoom(
        adult({ activeProfile: { accountId: ADULT } } as never),
        PLAY,
      ),
    ).toBeNull()
    expect(reads).toEqual([])
  })

  test('jogo de outra pessoa: não mostra; o adulto autor vê, com a origem do Kids', async () => {
    open()
    expect(await adultMayOpenPublicationRoom(adult(), PLAY)).toBeNull()
    authors.add(`${PLAY}:${ADULT}`)
    expect(await adultMayOpenPublicationRoom(adult(), PLAY)).toEqual({
      conviteOrigem: 'https://kids.exemplo.test',
    })
    expect(reads).toEqual(['owner:adult', 'owner:adult'])
  })
})
