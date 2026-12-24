import { afterEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { OnlineRoomRefusal, type StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { PublicationRoomSection } from './PublicationRoomSection'

/**
 * MP-45: a sala do jogo publicado no Mural, aberta pela página do jogo. A tela é a da aba "Jogar
 * junto" sem o editor (nenhum provedor do Estúdio em volta) e a sala nasce da PUBLICAÇÃO: o pedido
 * leva só o id dela, e quem decide é o servidor.
 */
afterEach(() => {
  cleanup()
})

const PLAY_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7'

function adapter(overrides: Partial<StudioMultiplayerOnline> = {}) {
  const created: string[] = []
  const online: StudioMultiplayerOnline = {
    async createRoom(input) {
      created.push(input.projectId)
      throw new OnlineRoomRefusal('OWNERSHIP_UNRESOLVED')
    },
    async admit() {
      throw new OnlineRoomRefusal('SERVICE_UNAVAILABLE')
    },
    async artifact() {
      throw new OnlineRoomRefusal('SERVICE_UNAVAILABLE')
    },
    async close() {},
    async issueInvitation() {
      return { code: 'c'.repeat(43), expiresAt: '2026-12-23T14:10:00.000Z' }
    },
    async pendingRequests() {
      return []
    },
    async decideRequest() {},
    async participants() {
      return []
    },
    async removeParticipant() {},
    ...overrides,
  }
  return { online, created }
}

describe('a sala do jogo publicado (MP-45)', () => {
  it('quem não é o autor é recusado pelo servidor, com a frase de sempre e sem entrar', async () => {
    const admitted: string[] = []
    const { online, created } = adapter({
      async admit(input) {
        admitted.push(input.roomId)
        throw new OnlineRoomRefusal('SERVICE_UNAVAILABLE')
      },
    })
    render(<PublicationRoomSection online={online} publicationId={PLAY_ID} />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a sala online' }))
    await waitFor(() => {
      expect(screen.getByRole('status').textContent?.length ?? 0).toBeGreaterThan(0)
    })
    // A sala nasce só da publicação desta página; a recusa não abre lugar nenhum.
    expect(created).toEqual([PLAY_ID])
    expect(admitted).toEqual([])
    expect(screen.queryByText('Convite') === null).toBe(true)
  })

  it('a sala aberta pela publicação recebe quem abriu pela admissão da sala criada', async () => {
    const admitted: { roomId: string; generation: number }[] = []
    const ROOM = '0f8fad5b-d9cb-469f-a165-70867728950e'
    const { online, created } = adapter({
      async createRoom(input) {
        created.push(input.projectId)
        return { roomId: ROOM, generation: 1 }
      },
      async admit(input) {
        admitted.push({ roomId: input.roomId, generation: input.generation })
        throw new OnlineRoomRefusal('SERVICE_UNAVAILABLE')
      },
    })
    render(<PublicationRoomSection online={online} publicationId={PLAY_ID} />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a sala online' }))
    await waitFor(() => {
      expect(admitted).toEqual([{ roomId: ROOM, generation: 1 }])
    })
    expect(created).toEqual([PLAY_ID])
  })

  it('a chave do responsável desligada vira a frase da criança', async () => {
    const { online } = adapter({
      async createRoom() {
        throw new OnlineRoomRefusal('PARENT_PERMISSION_REQUIRED')
      },
    })
    render(<PublicationRoomSection online={online} publicationId={PLAY_ID} />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a sala online' }))
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(
        'Quem cuida de você ainda não deixou abrir salas com os seus jogos. Peça para olharem em Limites, no app Família.',
      )
    })
  })

  it('o texto da aba "Jogar junto", com a versão do Mural e sem o código da equipe', () => {
    const { online } = adapter()
    render(<PublicationRoomSection online={online} publicationId={PLAY_ID} />)
    expect(screen.getByRole('region', { name: 'Jogar junto' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Jogar com amigos' })).toBeTruthy()
    expect(
      screen.getByText(
        'Abra uma sala com este jogo e chame até 3 pessoas. Cada uma joga no próprio aparelho. A sala usa a versão do jogo que está no Mural.',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('textbox') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Entrar na sala' }) === null).toBe(true)
    // Sem o editor em volta, quem vê pode abrir (o servidor decide).
    expect(
      (screen.getByRole('button', { name: 'Abrir a sala online' }) as HTMLButtonElement).disabled,
    ).toBe(false)
  })
})
