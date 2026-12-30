import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import type { SchoolClassRoom } from '@sistemazero/core/multiplayer/school-rooms'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SchoolClassRoomsView } from '../src/components/escola/school-class-rooms-view'
import { SchoolHome } from '../src/components/escola/school-home'

// Multiplayer na escola (23/12/2026): a página "Salas da turma" e o cartão do Início no tablet.
// Compara textos e booleanos (nunca o elemento num expect que pode falhar).

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const CHEIA = 'a0000000-0000-4000-8000-0000000000bb'
const REQ = 'b0000000-0000-4000-8000-0000000000bb'
const salas: SchoolClassRoom[] = [
  {
    roomId: ROOM,
    generation: 3,
    hostLabel: 'Bruno T.',
    title: 'Corrida no espaço',
    players: 2,
    full: false,
  },
  {
    roomId: CHEIA,
    generation: 1,
    hostLabel: 'Lia S.',
    title: 'Coleta na floresta',
    players: 4,
    full: true,
  },
]

type Resposta = { status: number; body: unknown }
function buscar(respostas: Record<string, Resposta>) {
  const chamadas: { url: string; method: string }[] = []
  const fn = async (input: string, init?: RequestInit) => {
    chamadas.push({ url: input, method: init?.method ?? 'GET' })
    const chave = Object.keys(respostas).find((parte) => input.endsWith(parte))
    const resposta = chave ? respostas[chave] : { status: 503, body: {} }
    return Response.json(resposta?.body ?? {}, { status: resposta?.status ?? 503 })
  }
  return { fn, chamadas }
}

afterEach(() => cleanup())

describe('Salas da turma no tablet', () => {
  test('não sobrepõe consultas lentas, pausa em segundo plano e para se a escola desligar', async () => {
    const intervalo = spyOn(globalThis, 'setInterval')
    const visibilidade = Object.getOwnPropertyDescriptor(document, 'hidden')
    try {
      const resposta = Promise.withResolvers<Response>()
      let chamadas = 0
      render(
        <SchoolClassRoomsView
          className="5º A"
          rooms={salas}
          buscar={() => {
            chamadas++
            return resposta.promise
          }}
        />,
      )
      const tick = intervalo.mock.calls.find(([, ms]) => ms === 5000)?.[0]
      if (typeof tick !== 'function') throw Error('Faltou a atualização das salas')
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      tick()
      expect(chamadas).toBe(0)
      Object.defineProperty(document, 'hidden', { configurable: true, value: false })
      document.dispatchEvent(new Event('visibilitychange'))
      tick()
      tick()
      expect(chamadas).toBe(1)
      resposta.resolve(Response.json({ enabled: false }))
      // A cada passo entre a resposta e a troca da tela: nenhum deles pode consultar de novo.
      for (let passo = 0; passo < 50; passo++) {
        tick()
        await Promise.resolve()
      }
      await screen.findByText('As salas de jogo da turma estão desligadas')
      document.dispatchEvent(new Event('visibilitychange'))
      tick()
      expect(chamadas).toBe(1)
    } finally {
      intervalo.mockRestore()
      if (visibilidade) Object.defineProperty(document, 'hidden', visibilidade)
      else Reflect.deleteProperty(document, 'hidden')
    }
  })

  test('sair da página cancela a consulta da turma em andamento', () => {
    const sinais: (AbortSignal | undefined | null)[] = []
    const { unmount } = render(
      <SchoolClassRoomsView
        className="5º A"
        rooms={salas}
        buscar={async (_, init) => {
          sinais.push(init?.signal)
          return Response.json({ rooms: [] })
        }}
      />,
    )
    document.dispatchEvent(new Event('visibilitychange'))
    expect(sinais[0]?.aborted).toBe(false)
    unmount()
    expect(sinais[0]?.aborted).toBe(true)
  })

  test('lista as salas com a copy da prancha: o nome do crachá, o jogo e os lugares', () => {
    render(<SchoolClassRoomsView className="5º A" rooms={salas} buscar={buscar({}).fn} />)
    expect(screen.getByRole('heading', { name: 'Salas da turma 5º A' }) !== null).toBe(true)
    expect(
      screen.getByText(
        'Os colegas que abriram uma sala agora. Peça para entrar, e quem abriu a sala aprova.',
      ) !== null,
    ).toBe(true)
    expect(screen.getByText('Sala de Bruno T.') !== null).toBe(true)
    expect(screen.getByText('Corrida no espaço') !== null).toBe(true)
    expect(screen.getByText('Na sala: 2 de 4') !== null).toBe(true)
    expect(screen.getByText('Na sala: 4 de 4') !== null).toBe(true)
    const cheia = screen.getByRole('button', { name: 'Sala cheia' })
    expect(cheia.hasAttribute('disabled')).toBe(true)
  })

  test('sem nenhuma sala: a frase da prancha', () => {
    render(<SchoolClassRoomsView className="5º A" rooms={[]} buscar={buscar({}).fn} />)
    expect(screen.getByText('Nenhum colega abriu uma sala agora.') !== null).toBe(true)
  })

  test('"Pedir para entrar" abre "Pedido enviado" e, aprovado, leva à sala', async () => {
    const indo: string[] = []
    const { fn, chamadas } = buscar({
      [`/salas/${ROOM}/pedir`]: {
        status: 200,
        body: { request: { id: REQ, status: 'pending', room: null } },
      },
      [`/pedidos/${REQ}`]: {
        status: 200,
        body: { request: { id: REQ, status: 'approved', room: { roomId: ROOM, generation: 3 } } },
      },
    })
    // A aprovação espera a janela ser lida: na hora, ela às vezes fecharia antes da conferência.
    const lida = Promise.withResolvers<void>()
    render(
      <SchoolClassRoomsView
        className="5º A"
        rooms={salas}
        buscar={async (input, init) => {
          const resposta = await fn(input, init)
          if (input.includes('/pedidos/')) await lida.promise
          return resposta
        }}
        navigate={(href) => indo.push(href)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pedir para entrar' }))
    expect(await screen.findByText('Pedido enviado')).toBeTruthy()
    expect(
      screen.getByText(
        'Agora quem abriu a sala precisa abrir a porta da sala. Quando abrir, o jogo começa aqui.',
      ) !== null,
    ).toBe(true)
    lida.resolve()
    await waitFor(() => expect(indo).toEqual([`/escola/sala/${ROOM}?g=3`]))
    expect(chamadas[0]).toEqual({ url: `/api/escola/salas/${ROOM}/pedir`, method: 'POST' })
    expect(chamadas.some((chamada) => chamada.url === `/api/escola/pedidos/${REQ}`)).toBe(true)
  })

  test('recusado (outra turma, sala fechada): "Desta vez não deu", e volta à lista', async () => {
    const { fn } = buscar({
      [`/salas/${ROOM}/pedir`]: { status: 404, body: { error: { code: 'INVITE_INVALID' } } },
    })
    render(<SchoolClassRoomsView className="5º A" rooms={salas} buscar={fn} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pedir para entrar' }))
    expect(await screen.findByText('Desta vez não deu')).toBeTruthy()
    expect(
      screen.getByText('Você não vai entrar nesta sala agora. Veja as outras salas da turma.') !==
        null,
    ).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para as salas da turma' }))
    await waitFor(() => expect(screen.queryByText('Desta vez não deu') === null).toBe(true))
  })
})

describe('o cartão "Salas da turma" no Início do tablet', () => {
  test('aparece só com o combinado ligado', () => {
    const { unmount } = render(
      <SchoolHome
        nickname="Júlia"
        activities={[]}
        classRooms={{ enabled: true, className: '5º A', rooms: salas }}
      />,
    )
    expect(screen.getByText('Salas da turma') !== null).toBe(true)
    expect(screen.getByText('2 salas abertas agora. Peça para entrar.') !== null).toBe(true)
    unmount()
    render(<SchoolHome nickname="Júlia" activities={[]} classRooms={{ enabled: false }} />)
    expect(screen.queryByText('Salas da turma') === null).toBe(true)
    cleanup()
    render(<SchoolHome nickname="Júlia" activities={[]} classRooms={null} />)
    expect(screen.queryByText('Salas da turma') === null).toBe(true)
  })
})
