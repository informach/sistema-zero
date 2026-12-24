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

function mount(
  online: StudioMultiplayerOnline,
  supported = true,
  variant: 'team' | 'child' | 'school' = 'team',
) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({ project: createEmptyProject('projeto-online', 'Jogo') })
  render(
    <StudioStoresContext.Provider value={stores}>
      <OnlineRoomSection online={online} supported={supported} variant={variant} />
    </StudioStoresContext.Provider>,
  )
  return stores
}

describe('a aba "Jogar junto" da criança (MP-45)', () => {
  it('o texto da criança, sem o código da sala da equipe nem a entrada pelo código', () => {
    const { online } = adapter()
    mount(online, true, 'child')
    expect(screen.getByRole('region', { name: 'Jogar junto' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Jogar com amigos' })).toBeTruthy()
    expect(
      screen.getByText(
        'Abra uma sala com este jogo e chame até 3 pessoas. Cada uma joga no próprio aparelho. A sala usa a última versão salva do seu projeto.',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('textbox') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Entrar na sala' }) === null).toBe(true)
    expect(document.body.textContent?.includes('equipe')).toBe(false)
  })

  it('a recusa da chave do responsável vira a frase da criança, sem falar da equipe', async () => {
    const { online, created } = adapter({
      async createRoom(input) {
        created.push(input.projectId)
        throw new OnlineRoomRefusal('PARENT_PERMISSION_REQUIRED')
      },
    })
    mount(online, true, 'child')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a sala online' }))
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(
        'Quem cuida de você ainda não deixou abrir salas com os seus jogos. Peça para olharem em Limites, no app Família.',
      )
    })
    expect(created).toEqual(['projeto-online'])
  })

  it('o link do convite mostra só o começo do código', async () => {
    const { shortInvitationLink } = await import('./playTogetherCopy')
    expect(shortInvitationLink(`https://kids.sistemazero.com.br/sala#${'k'.repeat(43)}`)).toBe(
      'kids.sistemazero.com.br/sala#kkkkkkkk…',
    )
  })
})

describe('a aba "Jogar com a turma" do tablet da escola (Multiplayer na escola)', () => {
  it('as recusas da escola viram a frase do aluno, sem convite, código nem equipe', async () => {
    for (const [refusal, text] of [
      [
        'SPACE_FORBIDDEN',
        'As salas de jogo da sua turma não estão abertas agora. Seu projeto foi preservado.',
      ],
      ['ACCESS_ENDED', 'O tempo do tablet acabou. A sala fechou, e seu projeto foi preservado.'],
      [
        'SCHOOL_ROOM_NOT_SAVED',
        'Seu jogo ainda está sendo guardado. Espere um pouco e tente de novo.',
      ],
      [
        'SCHOOL_WALL_RECORDED_VOICE',
        'Este projeto tem a sua voz gravada. Para jogar com a turma, tire as falas gravadas antes.',
      ],
    ] as const) {
      const invited: string[] = []
      const { online, created } = adapter({
        classroom: { className: '5º A' },
        async createRoom(input) {
          created.push(input.projectId)
          throw new OnlineRoomRefusal(refusal)
        },
        async issueInvitation() {
          invited.push('convite')
          throw new OnlineRoomRefusal('FORBIDDEN')
        },
      })
      mount(online, true, 'school')
      expect(screen.getByRole('region', { name: 'Jogar com a turma' })).toBeTruthy()
      expect(screen.getByRole('heading', { name: 'Jogar com a turma' })).toBeTruthy()
      expect(
        screen.getByText(
          'Abra uma sala com este jogo. Os colegas da sua turma veem a sala e pedem para entrar, e você aprova. Cada pessoa joga no próprio tablet. A sala usa a última versão salva do seu projeto.',
        ),
      ).toBeTruthy()
      expect(screen.queryByRole('textbox') === null).toBe(true)
      fireEvent.click(screen.getByRole('button', { name: 'Abrir a sala online' }))
      await waitFor(() => {
        expect(screen.getByRole('status').textContent).toBe(text)
      })
      expect(created).toEqual(['projeto-online'])
      expect(invited).toEqual([])
      expect(document.body.textContent?.includes('equipe')).toBe(false)
      expect(document.body.textContent?.includes('link')).toBe(false)
      cleanup()
    }
  })

  it('o texto da turma: o nome da turma vem do host; sem ele, "da sua turma"', async () => {
    const { playWithClassText } = await import('./playTogetherCopy')
    expect(playWithClassText('class.text', { className: '5º A' })).toBe(
      'A sala aparece em "Salas da turma" para os colegas do 5º A. Ninguém de fora da turma entra.',
    )
    expect(playWithClassText('requests.class', { ago: 'pediu agora' })).toBe(
      'da sua turma, pediu agora',
    )
  })
})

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
