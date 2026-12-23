import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type {
  SchoolClassGameRooms,
  SchoolUnitGameRooms,
} from '@sistemazero/core/multiplayer/school-rooms'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * Multiplayer na escola (23/12/2026): as telas das salas de jogo no app Escola (pranchas
 * Escola-Turma-Salas, Escola-Encerrar, Escola-Tirar, Escola-Combinados e Escola-Unidade) com a
 * copy da proposta. Compara textos e booleanos (nunca o elemento num expect que pode falhar).
 */
const refreshes: string[] = []
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh: () => refreshes.push('refresh'), push: () => {} }),
}))
const { GameRoomsTab } = await import('../src/components/screens/turma-salas-de-jogo')
const { GameRoomsSwitch } = await import('../src/components/screens/turma-salas-de-jogo-actions')
const { GameRoomsCard } = await import('../src/components/screens/unidade-screens')
const { GameRoomsLogCard } = await import('../src/components/screens/relatorios-screen')
const lib = await import('../src/lib/school-game-rooms')

const TURMA = '33333333-3333-4333-8333-333333333333'
const SALA = '44444444-4444-4444-8444-444444444444'
const BRUNO = '55555555-5555-4555-8555-000000000001'
const JULIA = '55555555-5555-4555-8555-000000000002'
const PEDRO = '55555555-5555-4555-8555-000000000003'

const salas: SchoolClassGameRooms = {
  enabled: true,
  rooms: [
    {
      roomId: SALA,
      hostLabel: 'Bruno T.',
      title: 'Corrida no espaço',
      openedAt: '2027-03-01T13:12:00.000Z',
      playing: true,
      players: [
        { profileId: BRUNO, label: 'Bruno T.', author: true },
        { profileId: JULIA, label: 'Júlia M.', author: false },
        { profileId: PEDRO, label: 'Pedro A.', author: false },
      ],
    },
  ],
  today: [
    {
      id: '66666666-6666-4666-8666-000000000001',
      kind: 'close',
      at: '2027-03-01T12:40:00.000Z',
      roomLabel: 'Davi R.',
      title: null,
      targetLabel: null,
      actor: { label: 'Carla', role: 'professor' },
      reason: 'other-activity',
      text: null,
    },
    {
      id: '66666666-6666-4666-8666-000000000002',
      kind: 'remove',
      at: '2027-03-01T13:31:00.000Z',
      roomLabel: 'Bruno T.',
      title: 'Corrida no espaço',
      targetLabel: 'Caio L.',
      actor: { label: 'Marina', role: 'coordenacao' },
      reason: 'room-behavior',
      text: null,
    },
  ],
}

const fetches: { url: string; body: unknown }[] = []
const realFetch = globalThis.fetch
beforeEach(() => {
  fetches.length = 0
  refreshes.length = 0
  globalThis.fetch = (async (input: string, init?: RequestInit) => {
    fetches.push({ url: input, body: init?.body ? JSON.parse(String(init.body)) : null })
    return Response.json({ ok: true })
  }) as unknown as typeof fetch
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

describe('as frases das salas de jogo', () => {
  test('a aba, a sala e o registro de hoje com a copy da prancha', () => {
    expect(lib.gameRoomsTabLabel(salas)).toBe('Salas de jogo · 1')
    expect(lib.gameRoomsTabLabel(null)).toBe('Salas de jogo')
    const room = salas.rooms[0]
    if (!room) throw new Error('sem sala')
    expect(lib.roomTitle(room)).toBe('Sala de Bruno T. · Corrida no espaço')
    expect(lib.roomDetail(room)).toBe('Aberta às 10h12 · partida em andamento')
    const [fechou, tirou] = salas.today
    if (!fechou || !tirou) throw new Error('sem registro')
    expect(lib.logTitle(fechou)).toBe('Sala de Davi R. encerrada às 9h40')
    expect(lib.logDetail(fechou)).toBe('Por Carla, Professor · Hora de outra atividade')
    expect(lib.logTitle(tirou)).toBe('Caio L. tirado da sala de Bruno T. às 10h31')
    expect(lib.logDetail(tirou)).toBe('Por Marina, Coordenação · Comportamento na sala')
    expect(lib.logDetail({ ...fechou, reason: 'other', text: 'Briga no recreio' })).toBe(
      'Por Carla, Professor · Briga no recreio',
    )
  })

  test('o motivo da janela: sem motivo ou sem o texto do "Outro motivo", nada sai', () => {
    expect(lib.actionBody(null, '')).toBeNull()
    expect(lib.actionBody('other', '   ')).toBeNull()
    expect(lib.actionBody('other', 'x'.repeat(201))).toBeNull()
    expect(lib.actionBody('other', ' Briga ')).toEqual({ reason: 'other', text: 'Briga' })
    expect(lib.actionBody('room-behavior', 'ignorado')).toEqual({ reason: 'room-behavior' })
  })

  test('as janelas de encerrar e de tirar', () => {
    const room = salas.rooms[0]
    if (!room) throw new Error('sem sala')
    expect(lib.closeDialogText(room)).toEqual({
      title: 'Encerrar a sala de Bruno T.?',
      text: 'As 3 pessoas saem da partida agora. O jogo de Bruno T. continua guardado.',
    })
    expect(lib.removeDialogText('Júlia M.')).toEqual({
      title: 'Tirar Júlia M. da sala?',
      text: 'Júlia M. sai da partida agora e não volta para esta sala. Outras salas da turma continuam abertas para Júlia M.',
    })
  })
})

describe('a aba "Salas de jogo" da turma', () => {
  test('mostra as salas, quem abriu (sem "Tirar"), o registro e como funciona', () => {
    render(<GameRoomsTab classId={TURMA} rooms={salas} />)
    expect(screen.getByRole('heading', { name: 'Salas abertas agora (1)' }) !== null).toBe(true)
    expect(screen.getByText('Sala de Bruno T. · Corrida no espaço') !== null).toBe(true)
    expect(screen.getAllByRole('button', { name: 'Tirar da sala' }).length).toBe(2)
    expect(screen.getAllByRole('button', { name: 'Encerrar a sala' }).length).toBe(1)
    expect(screen.getByText('Sala de Davi R. encerrada às 9h40') !== null).toBe(true)
    expect(screen.getByText('Por Marina, Coordenação · Comportamento na sala') !== null).toBe(true)
    expect(
      screen.getByText(
        'A conversa é só com as reações prontas. Quando um aluno denuncia, a equipe do Sistema Zero analisa.',
      ) !== null,
    ).toBe(true)
  })

  test('encerrar pede o motivo antes de mandar; "Outro motivo" abre o campo de 200', async () => {
    render(<GameRoomsTab classId={TURMA} rooms={salas} />)
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar a sala' }))
    expect(screen.getByRole('heading', { name: 'Encerrar a sala de Bruno T.?' }) !== null).toBe(
      true,
    )
    expect(
      screen.getByText('O motivo fica no registro da turma, com o seu nome e a hora.') !== null,
    ).toBe(true)
    const dialog = screen.getByRole('dialog')
    const confirmar = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent === 'Encerrar a sala',
    )
    if (!confirmar) throw new Error('sem o botão de confirmar')
    expect(confirmar.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByLabelText('Outro motivo'))
    expect(confirmar.hasAttribute('disabled')).toBe(true)
    fireEvent.change(screen.getByLabelText('Escreva o motivo'), {
      target: { value: 'Briga no recreio' },
    })
    expect(confirmar.hasAttribute('disabled')).toBe(false)
    fireEvent.click(confirmar)
    await waitFor(() => expect(refreshes.length).toBe(1))
    expect(fetches).toEqual([
      {
        url: `/api/escola/turmas/${TURMA}/salas-de-jogo/${SALA}/encerrar`,
        body: { reason: 'other', text: 'Briga no recreio' },
      },
    ])
  })

  test('tirar leva o aluno e o motivo', async () => {
    render(<GameRoomsTab classId={TURMA} rooms={salas} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Tirar da sala' })[0] as HTMLElement)
    expect(screen.getByRole('heading', { name: 'Tirar Júlia M. da sala?' }) !== null).toBe(true)
    fireEvent.click(screen.getByLabelText('Comportamento na sala'))
    const dialog = screen.getByRole('dialog')
    const confirmar = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent === 'Tirar da sala',
    )
    if (!confirmar) throw new Error('sem o botão de confirmar')
    fireEvent.click(confirmar)
    await waitFor(() => expect(fetches.length).toBe(1))
    expect(fetches[0]).toEqual({
      url: `/api/escola/turmas/${TURMA}/salas-de-jogo/${SALA}/alunos/${JULIA}/tirar`,
      body: { reason: 'room-behavior' },
    })
  })

  test('a leitura que não veio mostra o cartão de erro', () => {
    render(<GameRoomsTab classId={TURMA} rooms={null} />)
    expect(screen.getByText('As salas de jogo da turma não carregaram agora.') !== null).toBe(true)
  })
})

describe('o combinado "Os alunos jogam juntos online"', () => {
  test('desligado por padrão; ligar manda o combinado e relê a página', async () => {
    render(<GameRoomsSwitch classId={TURMA} enabled={false} />)
    expect(screen.getByText('Os alunos jogam juntos online') !== null).toBe(true)
    const chave = screen.getByRole('switch')
    expect(chave.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(chave)
    await waitFor(() => expect(refreshes.length).toBe(1))
    expect(fetches).toEqual([
      { url: `/api/escola/turmas/${TURMA}/salas-de-jogo`, body: { enabled: true } },
    ])
  })
})

describe('o cartão "Salas de jogo agora" da Visão da unidade', () => {
  const unit: SchoolUnitGameRooms = {
    classes: [
      { classId: TURMA, className: '5º A', rooms: 2, players: 4 },
      { classId: SALA, className: '4º B', rooms: 1, players: 4 },
    ],
    today: { closed: 5, removed: 1 },
  }
  const data = (gameRooms: SchoolUnitGameRooms | null | undefined) =>
    ({
      classes: [
        {
          id: TURMA,
          teachers: [{ userId: BRUNO, name: 'Carla Souza', role: 'professor', active: true }],
        },
        {
          id: SALA,
          teachers: [{ userId: JULIA, name: 'Rafael Lima', role: 'professor', active: true }],
        },
      ],
      ...(gameRooms === undefined ? {} : { gameRooms }),
    }) as never

  test('a copy da prancha, com "Ver na turma" levando à aba', () => {
    render(<GameRoomsCard data={data(unit)} />)
    expect(screen.getByRole('heading', { name: 'Salas de jogo agora' }) !== null).toBe(true)
    expect(screen.getByText('3 salas em 2 turmas · 8 alunos jogando') !== null).toBe(true)
    expect(screen.getByText('2 salas · 4 alunos jogando · Professor: Carla') !== null).toBe(true)
    expect(
      screen.getByText(
        'Hoje: 5 salas encerradas pela escola e 1 aluno tirado de uma sala. O registro de cada turma mostra quem fez e o motivo.',
      ) !== null,
    ).toBe(true)
    const links = screen.getAllByRole('link', { name: 'Ver na turma' })
    expect(links[0]?.getAttribute('href')).toBe(`/turmas/${TURMA}?parte=salas`)
    // Não há botão de encerrar nem de tirar na Visão da unidade.
    expect(screen.queryByRole('button') === null).toBe(true)
  })

  test('sem nada aberto nem encerrado, o cartão não aparece; sem leitura, o erro', () => {
    const { container, unmount } = render(
      <GameRoomsCard data={data({ classes: [], today: { closed: 0, removed: 0 } })} />,
    )
    expect(container.textContent).toBe('')
    unmount()
    render(<GameRoomsCard data={data(null)} />)
    expect(screen.getByText('As salas de jogo não carregaram agora.') !== null).toBe(true)
  })
})

describe('o registro completo em Relatórios', () => {
  test('cada linha com o dia, o que aconteceu, quem fez e o motivo; sem nada, a frase', () => {
    const { unmount } = render(<GameRoomsLogCard log={{ entries: salas.today, truncated: true }} />)
    expect(
      screen.getByRole('heading', { name: 'Salas de jogo encerradas pela escola' }) !== null,
    ).toBe(true)
    expect(screen.getByText('01/03/2027 · Sala de Davi R. encerrada às 9h40') !== null).toBe(true)
    expect(screen.getByText('Por Carla, Professor · Hora de outra atividade') !== null).toBe(true)
    expect(screen.getByText(/O período tem mais registros/) !== null).toBe(true)
    unmount()
    render(<GameRoomsLogCard log={{ entries: [], truncated: false }} />)
    expect(
      screen.getByText('Nenhuma sala encerrada e nenhum aluno tirado no período.') !== null,
    ).toBe(true)
  })
})
