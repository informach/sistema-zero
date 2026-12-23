import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'

// Multiplayer na escola (23/12/2026): a sala da turma no tablet. Quando a sala acaba, o aluno vê se
// foi a escola que encerrou a sala ("A escola encerrou esta sala.") ou que o tirou ("A escola tirou
// você desta sala."), nunca o motivo nem quem fez, e volta às salas da turma. O tempo do tablet
// avisa 2 minutos antes. Compara textos e booleanos.

type Estado = Record<string, unknown>
let mudar: ((estado: Estado) => void) | null = null
const saidas: string[] = []
const previousRoom = { ...(await import('@sistemazero/studio/multiplayer-room')) }
mock.module('@sistemazero/studio/multiplayer-room', () => ({
  ...previousRoom,
  createRoomPlayer: (options: { onChange: (estado: Estado) => void }) => {
    mudar = options.onChange
    return {
      enter: async () => {},
      leave: async () => {
        saidas.push('leave')
      },
      end: async () => {},
      ready: () => {},
      react: () => true,
      subscribeReactions: () => () => {},
    }
  },
}))
const pedidos: string[] = []
let comoAcabou: unknown = { closedBySchool: false, removedBySchool: false }
const previousFetch = { ...(await import('@sistemazero/member-shell/lib/session-fetch')) }
mock.module('@sistemazero/member-shell/lib/session-fetch', () => ({
  ...previousFetch,
  sessionFetch: async (input: string) => {
    pedidos.push(input)
    return Response.json(input.endsWith('/como-acabou') ? comoAcabou : {})
  },
}))
const { SalaDeJogo } = await import('../src/components/kids/multiplayer/sala-de-jogo')

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const base = {
  preparing: false,
  room: null,
  info: null,
  isHost: false,
  reconnecting: false,
  invitation: null,
  requests: [],
  participants: [],
}

afterEach(() => {
  cleanup()
  mudar = null
  pedidos.length = 0
  saidas.length = 0
})

describe('a sala da turma no tablet', () => {
  test('a escola encerrou a sala: "A sala fechou" com a frase da escola', async () => {
    comoAcabou = { closedBySchool: true, removedBySchool: false }
    render(<SalaDeJogo escola roomId={ROOM} generation={2} />)
    act(() => mudar?.({ ...base, phase: 'closed', problem: { code: 'ended' } }))
    expect(await screen.findByText('A escola encerrou esta sala.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'A sala fechou' }) !== null).toBe(true)
    expect(
      screen.getByRole('link', { name: 'Voltar para as salas da turma' }).getAttribute('href'),
    ).toBe('/escola/salas')
    expect(pedidos).toContain(`/api/escola/salas/${ROOM}/como-acabou`)
    expect(screen.queryByText(/Quem abriu a sala encerrou/) === null).toBe(true)
  })

  test('a escola tirou o aluno: "Você não está mais nesta sala", sem motivo nem quem fez', async () => {
    comoAcabou = { closedBySchool: false, removedBySchool: true }
    render(<SalaDeJogo escola roomId={ROOM} generation={2} />)
    act(() => mudar?.({ ...base, phase: 'failed', problem: { code: 'removed' } }))
    expect(await screen.findByText('A escola tirou você desta sala.')).toBeTruthy()
    expect(screen.getByText('Se tiver dúvida, fale com quem cuida da sua turma.') !== null).toBe(
      true,
    )
    expect(screen.queryByText(/Comportamento|Professor|Coordenação/) === null).toBe(true)
  })

  test('quem abriu encerrou: a janela de sempre', async () => {
    comoAcabou = { closedBySchool: false, removedBySchool: false }
    render(<SalaDeJogo escola roomId={ROOM} generation={2} />)
    act(() => mudar?.({ ...base, phase: 'closed', problem: { code: 'ended' } }))
    expect(
      await screen.findByText('Quem abriu a sala encerrou a partida. Foi divertido jogar junto!'),
    ).toBeTruthy()
    await waitFor(() => expect(pedidos.length > 0).toBe(true))
    expect(screen.queryByText('A escola encerrou esta sala.') === null).toBe(true)
  })

  test('o tempo do tablet avisa 2 minutos antes', async () => {
    render(<SalaDeJogo escola roomId={ROOM} generation={2} />)
    act(() => {
      window.dispatchEvent(
        new CustomEvent('sz:usage-tempo', {
          detail: { deadline: Date.now() + 60_000, blocked: false },
        }),
      )
    })
    expect(await screen.findByText('O tempo do tablet está acabando')).toBeTruthy()
    expect(screen.getByText('O tempo do tablet é combinado com a escola.') !== null).toBe(true)
  })

  test('fora da escola, a família segue com as rotas e o texto dela', async () => {
    render(<SalaDeJogo roomId={ROOM} generation={2} />)
    act(() => mudar?.({ ...base, phase: 'closed', problem: { code: 'ended' } }))
    expect(
      await screen.findByText('Quem abriu a sala encerrou a partida. Foi divertido jogar junto!'),
    ).toBeTruthy()
    expect(pedidos.some((url) => url.includes('como-acabou'))).toBe(false)
  })
})
