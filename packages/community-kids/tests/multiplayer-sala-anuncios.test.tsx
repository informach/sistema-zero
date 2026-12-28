import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import { SalaDeJogo } from '../src/components/kids/multiplayer/sala-de-jogo'

// MP-57 (parte 2): a sala de quem entra. A quinta pessoa, aprovada quando os quatro lugares já
// estavam ocupados, ouve que a sala está cheia (nunca "você não está mais nesta sala", ela nem
// entrou). O leitor de tela ouve que a partida começou e, depois de uma queda, que a pessoa voltou.
// A rede e o jogador da sala entram pelas props. Compara textos e booleanos.

type Estado = Record<string, unknown>
const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const base = {
  preparing: false,
  room: null,
  info: null,
  isHost: false,
  reconnecting: false,
  problem: null,
  invitation: null,
  requests: [],
  participants: [],
}
const info = {
  version: 1,
  status: 'running',
  round: 1,
  minimumPlayers: 2,
  players: [1, 2],
  ready: [1, 2],
  hostSlot: 1,
  you: { slot: 2, seatEpoch: 1 },
}

function montar() {
  let mudar: ((estado: Estado) => void) | null = null
  const buscar = (async () => Response.json({})) as unknown as typeof fetch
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
  return { buscar, criarJogador, mudar: (estado: Estado) => act(() => mudar?.(estado)) }
}

const anuncio = () => document.querySelector('[data-sala-anuncio]')?.textContent ?? null

afterEach(() => cleanup())

describe('a sala de quem entra: sala cheia e o que o leitor de tela ouve', () => {
  test('a sala recusa o lugar por estar cheia: "Desta vez não deu", com a frase da sala cheia', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        convidado
        roomId={ROOM}
        generation={1}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'PLAYER_LIMIT' } })
    expect(await screen.findByRole('dialog', { name: 'Desta vez não deu' })).toBeTruthy()
    expect(
      screen.getByText('Esta sala já tem quatro jogadores. Tente de novo mais tarde.') !== null,
    ).toBe(true)
    expect(screen.queryByText(/Você não está mais nesta sala/) === null).toBe(true)
    expect(screen.getByRole('link', { name: 'Voltar' }).getAttribute('href')).toBe('/convidado')
  })

  test('quem foi tirada da sala continua vendo "Você não está mais nesta sala."', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        roomId={ROOM}
        generation={1}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'access-ended' } })
    expect(
      await screen.findByRole('dialog', { name: 'Você não está mais nesta sala.' }),
    ).toBeTruthy()
    expect(screen.queryByText(/quatro jogadores/) === null).toBe(true)
  })

  test('o leitor de tela ouve que a partida começou e, depois da queda, que a pessoa voltou', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        roomId={ROOM}
        generation={1}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    const room = { roomId: ROOM, generation: 1, code: 'SALA' }
    sala.mudar({ ...base, phase: 'lobby', room, info: { ...info, status: 'lobby' } })
    expect(anuncio()).toBe('')
    sala.mudar({ ...base, phase: 'playing', room, info })
    expect(anuncio()).toBe('A partida começou.')
    expect(document.querySelector('[data-sala-anuncio]')?.getAttribute('role') === 'status').toBe(
      true,
    )
    sala.mudar({ ...base, phase: 'playing', room, info, reconnecting: true })
    expect(
      (await screen.findByRole('alertdialog', { name: 'Voltando para a partida…' })) !== null,
    ).toBe(true)
    sala.mudar({ ...base, phase: 'playing', room, info, reconnecting: false })
    expect(anuncio()).toBe('Você voltou para a partida.')
    expect(screen.queryByRole('alertdialog') === null).toBe(true)
  })

  test('MP-45: o leitor de tela ouve quem entrou e quem saiu, nunca a própria pessoa', async () => {
    const sala = montar()
    // Os lugares da sala: o rótulo de cada um (o nome para a família, o apelido para quem é de fora).
    const lugares = [
      { slot: 1, label: 'Lia', host: true, you: false },
      { slot: 2, label: null, host: false, you: true },
      { slot: 3, label: 'Ana', host: false, you: false },
    ]
    const buscar = (async () => Response.json({ players: lugares })) as unknown as typeof fetch
    render(
      <SalaDeJogo roomId={ROOM} generation={1} buscar={buscar} criarJogador={sala.criarJogador} />,
    )
    const chegadas = () => document.querySelector('[data-sala-chegadas]')?.textContent ?? null
    const room = { roomId: ROOM, generation: 1, code: 'SALA' }
    const lobby = { ...info, status: 'lobby', players: [1, 2], ready: [] }
    sala.mudar({ ...base, phase: 'lobby', room, info: lobby })
    // A sala como a pessoa a encontrou: nada a anunciar.
    expect(chegadas()).toBe('')
    expect(document.querySelector('[data-sala-chegadas]')?.getAttribute('aria-live')).toBe('polite')
    await screen.findAllByText('Lia')
    sala.mudar({ ...base, phase: 'lobby', room, info: { ...lobby, players: [1, 2, 3] } })
    expect(chegadas()).toBe('Ana entrou na sala.')
    sala.mudar({ ...base, phase: 'lobby', room, info: { ...lobby, players: [2, 3] } })
    expect(chegadas()).toBe('Lia saiu da sala.')
    // Um lugar sem rótulo é anunciado pelo número.
    sala.mudar({ ...base, phase: 'lobby', room, info: { ...lobby, players: [2, 3, 4] } })
    expect(chegadas()).toBe('Jogador 4 entrou na sala.')
  })
})
