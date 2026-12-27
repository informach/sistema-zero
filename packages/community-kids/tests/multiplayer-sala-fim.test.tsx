import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import { SalaDeJogo } from '../src/components/kids/multiplayer/sala-de-jogo'

// MP-63: a tela de fim da sala diz quem encerrou (a equipe, o responsável da própria criança ou
// "foi encerrada", sem dizer quem é a outra família) e que a sala PAROU quando ela falha, sem
// parecer que a criança foi tirada. O desfecho vem do serviço (`GET …/como-acabou`), só para quem
// teve lugar. A rede e o jogador da sala entram pelas props. Compara textos e booleanos.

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

function montar(desfecho: unknown | 'falha') {
  let mudar: ((estado: Estado) => void) | null = null
  const pedidos: string[] = []
  const buscar = (async (input: RequestInfo | URL) => {
    const url = String(input)
    pedidos.push(url)
    if (url.endsWith('/como-acabou')) {
      if (desfecho === 'falha') return Response.json({}, { status: 503 })
      return Response.json(desfecho)
    }
    return Response.json({})
  }) as unknown as typeof fetch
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
    buscar,
    criarJogador,
    pedidos,
    mudar: (estado: Estado) => act(() => mudar?.(estado)),
  }
}

function abrir(sala: ReturnType<typeof montar>, convidado = false) {
  render(
    <SalaDeJogo
      convidado={convidado}
      roomId={ROOM}
      generation={1}
      buscar={sala.buscar}
      criarJogador={sala.criarJogador}
    />,
  )
}

const texto = () => document.querySelector('[role="dialog"]')?.textContent ?? ''

afterEach(() => cleanup())

describe('MP-63: a tela de fim diz quem encerrou e quando a sala parou', () => {
  test('a equipe encerrou: "A equipe do Sistema Zero encerrou esta sala."', async () => {
    const sala = montar({ outcome: 'staff' })
    abrir(sala)
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'ended' } })
    expect(await screen.findByText('A equipe do Sistema Zero encerrou esta sala.')).toBeTruthy()
    expect(screen.getByRole('dialog', { name: 'A sala fechou' }) !== null).toBe(true)
    expect(texto().includes('Quem abriu a sala')).toBe(false)
    expect(sala.pedidos).toContain(`/api/multiplayer/salas/${ROOM}/como-acabou`)
  })

  test('o responsável da própria criança encerrou: "Seu responsável encerrou esta sala."', async () => {
    const sala = montar({ outcome: 'your-guardian' })
    abrir(sala)
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'ended' } })
    expect(await screen.findByText('Seu responsável encerrou esta sala.')).toBeTruthy()
    expect(texto().includes('Quem abriu a sala')).toBe(false)
  })

  test('outro responsável ou a exclusão de uma conta: "Esta sala foi encerrada.", sem dizer quem', async () => {
    const sala = montar({ outcome: 'closed' })
    abrir(sala, true)
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'ended' } })
    expect(await screen.findByText('Esta sala foi encerrada.')).toBeTruthy()
    expect(texto().includes('responsável')).toBe(false)
    expect(texto().includes('Quem abriu a sala')).toBe(false)
    // O convidado pergunta pela rota dele.
    expect(sala.pedidos).toContain(`/api/convidado/salas/${ROOM}/como-acabou`)
  })

  test('a sala falhou (o kernel, o diário): "A sala parou", nunca "Você não está mais nesta sala."', async () => {
    // Mesmo sem a resposta do serviço, a conexão que fechou por falha já diz que a sala parou.
    const sala = montar('falha')
    abrir(sala)
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'failed' } })
    expect(await screen.findByRole('dialog', { name: 'A sala parou' })).toBeTruthy()
    expect(screen.getByText('A sala parou de funcionar. Não foi nada que você fez.') !== null).toBe(
      true,
    )
    expect(screen.getByText('Você pode abrir ou entrar em outra sala.') !== null).toBe(true)
    expect(texto().includes('Você não está mais nesta sala')).toBe(false)
  })

  test('a retomada falhou depois da queda: o serviço diz que a sala parou', async () => {
    const sala = montar({ outcome: 'failed' })
    abrir(sala, true)
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'ended' } })
    expect(await screen.findByRole('dialog', { name: 'A sala parou' })).toBeTruthy()
    expect(texto().includes('Quem abriu a sala')).toBe(false)
    // O convidado não abre sala: a frase de apoio fala só de entrar.
    expect(screen.getByText('Você pode entrar em outra sala com um convite novo.') !== null).toBe(
      true,
    )
  })

  test('quem abriu a sala encerrou: a frase de sempre; sem resposta do serviço, também', async () => {
    for (const desfecho of [{ outcome: 'other' }, 'falha'] as const) {
      const sala = montar(desfecho)
      abrir(sala)
      sala.mudar({ ...base, phase: 'failed', problem: { code: 'ended' } })
      expect(
        await screen.findByText('Quem abriu a sala encerrou a partida. Foi divertido jogar junto!'),
      ).toBeTruthy()
      cleanup()
    }
  })

  test('foi tirada e a sala segue aberta: "Você não está mais nesta sala."', async () => {
    const sala = montar({ outcome: 'open' })
    abrir(sala)
    sala.mudar({ ...base, phase: 'failed', problem: { code: 'access-ended' } })
    expect(
      await screen.findByRole('dialog', { name: 'Você não está mais nesta sala.' }),
    ).toBeTruthy()
  })
})
