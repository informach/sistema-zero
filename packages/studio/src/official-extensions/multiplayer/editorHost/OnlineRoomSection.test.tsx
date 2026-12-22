import { afterEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../../state/storesContext'
import { createStudioStores } from '../../../state/studioStores'
import { OnlineRoomRefusal, type StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { OnlineRoomSection } from './OnlineRoomSection'

afterEach(() => {
  cleanup()
})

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

function mount(online: StudioMultiplayerOnline, supported = true) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({ project: createEmptyProject('projeto-online', 'Jogo') })
  render(
    <StudioStoresContext.Provider value={stores}>
      <OnlineRoomSection online={online} supported={supported} />
    </StudioStoresContext.Provider>,
  )
  return stores
}

describe('a sala online no painel "Quatro jogadores" (só a equipe)', () => {
  it('abrir pede a sala do projeto aberto e a recusa do servidor vira a frase dela', async () => {
    const { online, created } = adapter()
    mount(online)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a sala online' }))
    await waitFor(() => {
      expect(created).toEqual(['projeto-online'])
      expect(screen.getByRole('status').textContent).toContain(
        'Não foi possível conferir a cópia do projeto',
      )
    })
  })

  it('projeto que não abre a sala não deixa abrir; código errado é recusado sem rede', async () => {
    const { online, created } = adapter()
    mount(online, false)
    const open = screen.getByRole('button', { name: 'Abrir a sala online' })
    expect(open).toHaveProperty('disabled', true)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'qualquer coisa' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar na sala' }))
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('Esse código não é de uma sala')
    })
    expect(created).toEqual([])
  })

  it('código válido pede a admissão; a recusa da admissão aparece como frase', async () => {
    const admitted: string[] = []
    const { online } = adapter({
      async admit(input) {
        admitted.push(`${input.roomId}.${input.generation}`)
        throw new OnlineRoomRefusal('PLAYER_LIMIT')
      },
    })
    mount(online)
    const code = 'a0000000-0000-4000-8000-0000000000aa.1'
    fireEvent.change(screen.getByRole('textbox'), { target: { value: code } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar na sala' }))
    await waitFor(() => {
      expect(admitted).toEqual([code])
      expect(screen.getByRole('status').textContent).toContain('A sala já tem quatro jogadores.')
    })
  })
})
