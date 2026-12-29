import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'

// MP-45: quem vê "Jogar junto" na página do jogo publicado. Só o autor, pelo MESMO recibo de
// propriedade que o BFF confere ao abrir a sala da publicação (MP-27). Recibo ausente, de outra
// pessoa ou ilegível: não mostra.
mock.module('server-only', () => ({}))
const ownership = await import('../src/server/studio-publication-ownership')
const { publicationRoomViewer, viewerAuthorsPublication } = await import(
  '../src/server/multiplayer-publication-room'
)

afterEach(() => {
  mock.restore()
})

function owner(authorId: string, audience: 'kids' | 'adult' = 'kids') {
  return { key: 'k', playId: randomUUID(), authorId, audience, bindingHash: 'h' }
}

describe('quem vê "Jogar junto" no jogo publicado', () => {
  test('sem sessão, nada é lido', async () => {
    const read = spyOn(ownership, 'readStudioPublicationOwner')
    expect(await viewerAuthorsPublication('kids', randomUUID(), null)).toBe(false)
    expect(read).not.toHaveBeenCalled()
  })

  test('publicação de outra pessoa, sem recibo ou recibo ilegível: não mostra', async () => {
    const viewer = randomUUID()
    spyOn(ownership, 'readStudioPublicationOwner').mockResolvedValueOnce(owner(randomUUID()))
    expect(await viewerAuthorsPublication('kids', randomUUID(), viewer)).toBe(false)
    spyOn(ownership, 'readStudioPublicationOwner').mockResolvedValueOnce(null)
    expect(await viewerAuthorsPublication('kids', randomUUID(), viewer)).toBe(false)
    spyOn(ownership, 'readStudioPublicationOwner').mockRejectedValueOnce(new Error('r2 fora'))
    expect(await viewerAuthorsPublication('kids', randomUUID(), viewer)).toBe(false)
  })

  test('o autor vê (o id comparado sem diferença de caixa), no público pedido', async () => {
    const viewer = randomUUID()
    const playId = randomUUID()
    const read = spyOn(ownership, 'readStudioPublicationOwner').mockResolvedValue(
      owner(viewer.toUpperCase(), 'adult'),
    )
    expect(await viewerAuthorsPublication('adult', playId, viewer)).toBe(true)
    expect(read).toHaveBeenCalledWith('adult', playId)
  })

  test('MP-45: outra pessoa com sessão vê como "other"; sem recibo ou fora do ar, nada', async () => {
    const viewer = randomUUID()
    spyOn(ownership, 'readStudioPublicationOwner').mockResolvedValueOnce(owner(randomUUID()))
    expect(await publicationRoomViewer('kids', randomUUID(), viewer)).toBe('other')
    spyOn(ownership, 'readStudioPublicationOwner').mockResolvedValueOnce(owner(viewer))
    expect(await publicationRoomViewer('kids', randomUUID(), viewer)).toBe('author')
    spyOn(ownership, 'readStudioPublicationOwner').mockResolvedValueOnce(null)
    expect(await publicationRoomViewer('kids', randomUUID(), viewer)).toBeNull()
    spyOn(ownership, 'readStudioPublicationOwner').mockRejectedValueOnce(new Error('r2 fora'))
    expect(await publicationRoomViewer('kids', randomUUID(), viewer)).toBeNull()
    expect(await publicationRoomViewer('kids', randomUUID(), null)).toBeNull()
  })
})
