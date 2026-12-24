import { afterEach, describe, expect, test } from 'bun:test'
import type { RoomReaction } from '@sistemazero/core/multiplayer/reactions'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SalaDeJogo } from '../src/components/kids/multiplayer/sala-de-jogo'

// MP-19: a criança silencia as reações dos outros na sala ("Mostrar as reações dos outros"). A
// própria reação continua aparecendo. Lê o aviso para leitores de tela ("Jogador 2: Boa!"), que
// só existe enquanto a reação está na tela. Compara textos e booleanos.

const ROOM = 'a0000000-0000-4000-8000-0000000000bb'
const room = { roomId: ROOM, generation: 1, code: 'SALA' }
const info = {
  status: 'lobby',
  players: [1, 2],
  ready: [],
  hostSlot: 1,
  you: { slot: 1 },
}

function montar() {
  let mudar: ((estado: Record<string, unknown>) => void) | null = null
  let reagiram: ((evento: { slot: number; reaction: RoomReaction }) => void) | null = null
  const buscar = (async () => Response.json({})) as unknown as typeof fetch
  const criarJogador = ((options: { onChange: (estado: Record<string, unknown>) => void }) => {
    mudar = options.onChange
    return {
      enter: async () => {},
      leave: async () => {},
      end: async () => {},
      ready: () => {},
      react: () => true,
      subscribeReactions: (ouvir: typeof reagiram) => {
        reagiram = ouvir
        return () => {
          reagiram = null
        }
      },
    }
  }) as never
  return {
    buscar,
    criarJogador,
    mudar: (estado: Record<string, unknown>) => act(() => mudar?.(estado)),
    reagir: (slot: number, reaction: RoomReaction) => act(() => reagiram?.({ slot, reaction })),
  }
}

const naTela = (texto: string) => (document.body.textContent ?? '').includes(texto)

afterEach(() => cleanup())

describe('reações na sala de jogo', () => {
  test('desligar "Mostrar as reações dos outros" silencia os outros, nunca a própria', async () => {
    const sala = montar()
    render(
      <SalaDeJogo
        roomId={ROOM}
        generation={1}
        buscar={sala.buscar}
        criarJogador={sala.criarJogador}
      />,
    )
    sala.mudar({
      phase: 'lobby',
      preparing: false,
      room,
      info,
      isHost: true,
      reconnecting: false,
      invitation: null,
      requests: [],
      participants: [],
    })
    sala.reagir(2, 'boa')
    expect(naTela('Jogador 2: Boa!')).toBe(true)
    const chave = screen.getByRole('switch', {
      name: 'Mostrar as reações dos outros',
      // Fora da partida o painel existe, mas escondido dos leitores (`aria-hidden`).
      hidden: true,
    })
    expect(chave.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(chave)
    expect(chave.getAttribute('aria-checked')).toBe('false')
    sala.reagir(2, 'uau')
    expect(naTela('Jogador 2: Uau!')).toBe(false)
    sala.reagir(1, 'haha')
    expect(naTela('Você: Haha!')).toBe(true)
    // Ligada de novo, as dos outros voltam a aparecer.
    fireEvent.click(chave)
    sala.reagir(2, 'valeu')
    expect(naTela('Jogador 2: Valeu!')).toBe(true)
  })
})
