import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'

// MP-45: "Jogar junto" na página do jogo publicado e a sala dele (`/jogar/<id>/sala`). A criança na
// própria sessão, com o Multiplayer aberto para as famílias e a chave "Abrir salas de jogo" (a mesma
// regra da aba do Estúdio): a autora e, desde 28/12/2026, quem joga o jogo de outra pessoa do Mural
// (com o recibo da publicação neste público). Quem decide se a sala abre é o servidor.
const PLAY = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const KID = '0f8fad5b-d9cb-469f-a165-70867728950e'
const authors = new Set<string>()
const published = new Set<string>()
let host = true
let membersUp = true
const reads: string[] = []

mock.module('server-only', () => ({}))
const realMembers = { ...(await import('../src/server/members')) }
mock.module('../src/server/members', () => ({
  ...realMembers,
  getGamificationReadonly: async () => {
    reads.push('gamification')
    if (!membersUp) throw new Error('members fora')
    return { status: 200, body: { parentControls: { multiplayerHost: host } } }
  },
}))
const realRoom = {
  ...(await import('@sistemazero/member-shell/server/multiplayer-publication-room')),
}
mock.module('@sistemazero/member-shell/server/multiplayer-publication-room', () => ({
  publicationRoomViewer: async (audience: string, playId: string, viewer: string) => {
    reads.push(`owner:${audience}`)
    if (authors.has(`${playId}:${viewer}`)) return 'author'
    return published.has(playId) ? 'other' : null
  },
}))
afterAll(() => {
  mock.module('../src/server/members', () => realMembers)
  mock.module('@sistemazero/member-shell/server/multiplayer-publication-room', () => realRoom)
})
const { childMayOpenPublicationRoom } = await import('../src/server/multiplayer-publication')

const original = process.env.MULTIPLAYER_FAMILY_CONTROLS
afterEach(() => {
  if (original === undefined) delete process.env.MULTIPLAYER_FAMILY_CONTROLS
  else process.env.MULTIPLAYER_FAMILY_CONTROLS = original
  authors.clear()
  published.clear()
  host = true
  membersUp = true
  reads.length = 0
})

const child = { id: KID, kids: { kind: 'student' as const }, act: undefined }

describe('quem vê "Jogar junto" no jogo publicado (Kids)', () => {
  test('Multiplayer fechado para as famílias: nada é lido', async () => {
    delete process.env.MULTIPLAYER_FAMILY_CONTROLS
    authors.add(`${PLAY}:${KID}`)
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBeNull()
    expect(reads).toEqual([])
  })

  test('suporte, sessão de leitura e sem sessão: nunca', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    authors.add(`${PLAY}:${KID}`)
    expect(await childMayOpenPublicationRoom(null, PLAY)).toBeNull()
    expect(
      await childMayOpenPublicationRoom({ id: KID, kids: { kind: 'support' } }, PLAY),
    ).toBeNull()
    expect(await childMayOpenPublicationRoom({ ...child, act: { sub: 'equipe' } }, PLAY)).toBeNull()
    expect(reads).toEqual([])
  })

  test('sem a chave dos responsáveis ou com o Members fora: não mostra', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    authors.add(`${PLAY}:${KID}`)
    host = false
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBeNull()
    host = true
    membersUp = false
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBeNull()
    expect(reads.includes('owner:kids')).toBe(false)
  })

  test('sem recibo da publicação neste público: não mostra; a autora vê como autora', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBeNull()
    authors.add(`${PLAY}:${KID}`)
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe('author')
    expect(reads.at(-1)).toBe('owner:kids')
  })

  test('MP-45: o jogo de outra criança publicado no Mural mostra "Jogar junto" (como outra pessoa)', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    published.add(PLAY)
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe('other')
    // Sem a chave dos responsáveis, nem o jogo de outra pessoa.
    host = false
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBeNull()
  })
})
