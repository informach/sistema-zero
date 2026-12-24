import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'

// MP-45: "Jogar junto" na página do jogo publicado e a sala dele (`/jogar/<id>/sala`). Só a criança
// AUTORA, na própria sessão, com o Multiplayer aberto para as famílias e a chave "Abrir salas com os
// jogos que criou" (a mesma regra da aba do Estúdio). Quem decide se a sala abre é o servidor.
const PLAY = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const KID = '0f8fad5b-d9cb-469f-a165-70867728950e'
const authors = new Set<string>()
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
  viewerAuthorsPublication: async (audience: string, playId: string, viewer: string) => {
    reads.push(`owner:${audience}`)
    return authors.has(`${playId}:${viewer}`)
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
  host = true
  membersUp = true
  reads.length = 0
})

const child = { id: KID, kids: { kind: 'student' as const }, act: undefined }

describe('quem vê "Jogar junto" no jogo publicado (Kids)', () => {
  test('Multiplayer fechado para as famílias: nada é lido', async () => {
    delete process.env.MULTIPLAYER_FAMILY_CONTROLS
    authors.add(`${PLAY}:${KID}`)
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe(false)
    expect(reads).toEqual([])
  })

  test('suporte, sessão de leitura e sem sessão: nunca', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    authors.add(`${PLAY}:${KID}`)
    expect(await childMayOpenPublicationRoom(null, PLAY)).toBe(false)
    expect(await childMayOpenPublicationRoom({ id: KID, kids: { kind: 'support' } }, PLAY)).toBe(
      false,
    )
    expect(await childMayOpenPublicationRoom({ ...child, act: { sub: 'equipe' } }, PLAY)).toBe(
      false,
    )
    expect(reads).toEqual([])
  })

  test('sem a chave dos responsáveis ou com o Members fora: não mostra', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    authors.add(`${PLAY}:${KID}`)
    host = false
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe(false)
    host = true
    membersUp = false
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe(false)
    expect(reads.includes('owner:kids')).toBe(false)
  })

  test('jogo de outra criança: não mostra; a autora vê', async () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe(false)
    authors.add(`${PLAY}:${KID}`)
    expect(await childMayOpenPublicationRoom(child, PLAY)).toBe(true)
    expect(reads.at(-1)).toBe('owner:kids')
  })
})
