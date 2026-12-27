import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { SalaDeJogo } from '../src/components/kids/multiplayer/sala-de-jogo'

// Multiplayer na escola (23/12/2026): a sala da turma no tablet. Quando a sala acaba, o aluno vê se
// foi a escola que encerrou a sala ("A escola encerrou esta sala.") ou que o tirou ("A escola tirou
// você desta sala."), nunca o motivo nem quem fez, e volta às salas da turma. O tempo do tablet
// avisa 2 minutos antes. A rede e o jogador da sala entram pelas props (sem `mock.module`, que vale
// para o processo inteiro e derrubava os arquivos seguintes). Compara textos e booleanos.

type Estado = Record<string, unknown>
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

function montar(comoAcabou: unknown = { closedBySchool: false, removedBySchool: false }) {
  const pedidos: string[] = []
  let mudar: ((estado: Estado) => void) | null = null
  const buscar = (async (input: RequestInfo | URL) => {
    const url = String(input)
    pedidos.push(url)
    return Response.json(
      url.endsWith('/como-acabou')
        ? comoAcabou
        : url.endsWith('/jogo')
          ? { project: { name: 'Coleta da turma' }, rules: {}, declarationRules: {} }
          : {},
    )
  }) as typeof fetch
  const criarJogador = ((options: { onChange: (estado: Estado) => void }) => {
    mudar = options.onChange
    return {
      enter: async () => {},
      leave: async () => {},
      end: async () => {},
      ready: () => {},
      react: () => true,
      subscribeReactions: () => () => {},
    }
  }) as never
  return {
    pedidos,
    buscar,
    criarJogador,
    mudar: (estado: Estado) => act(() => mudar?.(estado)),
  }
}

afterEach(() => cleanup())

describe('a sala da turma no tablet', () => {
  test('o nome do jogo vem só depois do lugar (antes, o serviço ainda não entrega o jogo)', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        escola
        roomId={ROOM}
        generation={2}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    const room = { roomId: ROOM, generation: 2, code: 'SALA' }
    sala.mudar({ ...base, phase: 'opening', room })
    await act(async () => {})
    expect(sala.pedidos.some((url) => url.endsWith('/jogo'))).toBe(false)
    sala.mudar({ ...base, phase: 'lobby', room })
    await waitFor(() =>
      expect(screen.queryByText('Sala de jogo · Coleta da turma') !== null).toBe(true),
    )
    expect(sala.pedidos.filter((url) => url.endsWith('/jogo')).length).toBe(1)
  })

  test('a escola encerrou a sala: "A sala fechou" com a frase da escola', async () => {
    const sala = montar({ closedBySchool: true, removedBySchool: false })
    render(
      <SalaDeJogo
        escola
        roomId={ROOM}
        generation={2}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({ ...base, phase: 'closed', problem: { code: 'ended' } })
    expect(await screen.findByText('A escola encerrou esta sala.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'A sala fechou' }) !== null).toBe(true)
    expect(
      screen.getByRole('link', { name: 'Voltar para as salas da turma' }).getAttribute('href'),
    ).toBe('/escola/salas')
    expect(sala.pedidos).toContain(`/api/escola/salas/${ROOM}/como-acabou`)
    expect(screen.queryByText(/Quem abriu a sala encerrou/) === null).toBe(true)
  })

  test('a escola tirou o aluno: "Você não está mais nesta sala", sem motivo nem quem fez', async () => {
    const sala = montar({ closedBySchool: false, removedBySchool: true })
    render(
      <SalaDeJogo
        escola
        roomId={ROOM}
        generation={2}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'removed' } })
    expect(await screen.findByText('A escola tirou você desta sala.')).toBeTruthy()
    expect(screen.getByText('Se tiver dúvida, fale com quem cuida da sua turma.') !== null).toBe(
      true,
    )
    expect(screen.queryByText(/Comportamento|Professor|Coordenação/) === null).toBe(true)
  })

  test('quem abriu encerrou: a janela de sempre', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        escola
        roomId={ROOM}
        generation={2}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({ ...base, phase: 'closed', problem: { code: 'ended' } })
    expect(
      await screen.findByText('Quem abriu a sala encerrou a partida. Foi divertido jogar junto!'),
    ).toBeTruthy()
    await waitFor(() => expect(sala.pedidos.length > 0).toBe(true))
    expect(screen.queryByText('A escola encerrou esta sala.') === null).toBe(true)
  })

  test('o tempo do tablet avisa 2 minutos antes', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        escola
        roomId={ROOM}
        generation={2}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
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
    const sala = montar()
    render(
      <SalaDeJogo
        roomId={ROOM}
        generation={2}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({ ...base, phase: 'closed', problem: { code: 'ended' } })
    expect(
      await screen.findByText('Quem abriu a sala encerrou a partida. Foi divertido jogar junto!'),
    ).toBeTruthy()
    // MP-63: a família pergunta como a sala acabou pela rota dela, nunca pela da escola.
    expect(sala.pedidos.some((url) => url.includes('/api/escola/'))).toBe(false)
    expect(sala.pedidos).toContain(`/api/multiplayer/salas/${ROOM}/como-acabou`)
  })
})
