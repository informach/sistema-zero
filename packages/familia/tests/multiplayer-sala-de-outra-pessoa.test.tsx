import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

// MP-45 e MP-46 (28/12/2026): o adulto do Família na sala de jogo de outra pessoa, pelo link do
// convite. Sem login, o convite leva ao login e volta para ele; perfil dentro da conta, suporte e
// conta suspensa ouvem o motivo, sem pedir. O pedido espera quem abriu a sala; a recusa do adulto
// de fora, a sala cheia e a sessão caída têm frase própria. Na sala, quem entra e quem sai é
// anunciado ao leitor de tela, e o jogo que saiu do Mural fecha a sala com o motivo.
const { ConviteDaSalaDoAdulto, SalaDoAdulto } = await import(
  '../src/components/familia/multiplayer/sala-de-outra-pessoa'
)

const CODIGO = 'a'.repeat(43)
const PEDIDO = '22222222-2222-4222-8222-222222222222'
const SALA = '33333333-3333-4333-8333-333333333333'

type Chamada = { url: string; method: string; body: unknown }
function rede(responder: (url: string, method: string) => Response) {
  const chamadas: Chamada[] = []
  const buscar = (async (input: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    chamadas.push({ url: input, method, body: init?.body ? JSON.parse(String(init.body)) : null })
    return responder(input, method)
  }) as never
  return { buscar, chamadas }
}

const indo: string[] = []
const assignOriginal = window.location.assign
afterEach(() => {
  cleanup()
  indo.length = 0
  window.sessionStorage.clear()
  window.location.assign = assignOriginal
  window.history.replaceState(null, '', '/')
})
function seguirNavegacao() {
  window.location.assign = ((url: string) => indo.push(String(url))) as never
}
function abrirLink() {
  window.history.replaceState(null, '', '/sala')
  window.location.hash = CODIGO
}

describe('o convite da sala para o adulto (Família)', () => {
  test('sem login: o convite não revela nada e leva ao login, que volta para o convite', async () => {
    abrirLink()
    const { buscar, chamadas } = rede(() => Response.json({}))
    render(<ConviteDaSalaDoAdulto impedimento="sem-sessao" buscar={buscar} />)
    const entrar = await screen.findByRole('link', { name: 'Entrar com a minha conta' })
    expect(entrar.getAttribute('href')).toBe('/login?next=%2Fsala')
    // Nada foi perguntado à sala; o código ficou guardado nesta aba e saiu do endereço.
    expect(chamadas).toEqual([])
    expect(window.location.hash).toBe('')
    expect(window.sessionStorage.getItem('sz:convite-da-sala')).toBe(CODIGO)
  })

  test('perfil dentro da conta e conta suspensa: o motivo claro, sem pedir', async () => {
    abrirLink()
    const { buscar, chamadas } = rede(() => Response.json({}))
    const { unmount } = render(<ConviteDaSalaDoAdulto impedimento="outra-sessao" buscar={buscar} />)
    expect(
      (await screen.findByText(/Este convite é para a sua própria conta adulta/)) !== null,
    ).toBe(true)
    unmount()
    abrirLink()
    render(<ConviteDaSalaDoAdulto impedimento="conta-suspensa" buscar={buscar} />)
    expect((await screen.findByText(/Sua conta está suspensa/)) !== null).toBe(true)
    expect(screen.getByRole('link', { name: 'Ir para a Ajuda' }).getAttribute('href')).toBe(
      '/ajuda',
    )
    expect(chamadas).toEqual([])
  })

  test('pede como a própria conta, espera quem abriu a sala e entra quando a porta abre', async () => {
    abrirLink()
    seguirNavegacao()
    let leituras = 0
    const { buscar, chamadas } = rede((url) => {
      if (url.endsWith('/convites/consulta'))
        return Response.json({
          invitation: { audience: 'kids', expiresAt: '2027-01-10T15:00:00Z' },
        })
      if (url.endsWith('/convites/pedido'))
        return Response.json({ request: { id: PEDIDO, status: 'pending', room: null } })
      leituras++
      return Response.json({
        request:
          leituras < 2
            ? { id: PEDIDO, status: 'pending', room: null }
            : { id: PEDIDO, status: 'approved', room: { roomId: SALA, generation: 3 } },
      })
    })
    render(<ConviteDaSalaDoAdulto impedimento={null} buscar={buscar} intervaloMs={5} />)
    expect((await screen.findByText(/vê só o seu primeiro nome/)) !== null).toBe(true)
    const pedir = screen.getByRole('button', { name: 'Pedir para entrar' })
    await waitFor(() => expect(pedir.hasAttribute('disabled')).toBe(false))
    fireEvent.click(pedir)
    expect((await screen.findByRole('heading', { name: 'Pedido enviado' })) !== null).toBe(true)
    await waitFor(() => expect(indo).toEqual([`/sala/${SALA}?g=3`]))
    // O código só foi no corpo, e nunca a identidade de ninguém.
    expect(chamadas.find((c) => c.url.endsWith('/convites/pedido'))?.body).toEqual({ code: CODIGO })
    expect(window.sessionStorage.getItem('sz:convite-da-sala')).toBeNull()
  })

  test('as recusas do servidor: adulto de fora, sala cheia e sessão caída', async () => {
    const casos: [Response, RegExp, string | null][] = [
      [
        Response.json(
          { error: { code: 'SPACE_FORBIDDEN', reason: 'other_family_adult' } },
          { status: 403 },
        ),
        /Só entra o responsável de uma criança que já está nela/,
        null,
      ],
      [
        Response.json({ error: { code: 'PLAYER_LIMIT' } }, { status: 409 }),
        /já tem quatro jogadores/,
        null,
      ],
      [
        Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
        /Sua sessão terminou/,
        '/login?next=%2Fsala',
      ],
    ]
    for (const [resposta, frase, login] of casos) {
      abrirLink()
      const { buscar } = rede((url) =>
        url.endsWith('/convites/consulta')
          ? Response.json({ invitation: { audience: 'kids', expiresAt: '2027-01-10T15:00:00Z' } })
          : resposta.clone(),
      )
      const { unmount } = render(<ConviteDaSalaDoAdulto impedimento={null} buscar={buscar} />)
      const pedir = await screen.findByRole('button', { name: 'Pedir para entrar' })
      await waitFor(() => expect(pedir.hasAttribute('disabled')).toBe(false))
      fireEvent.click(pedir)
      expect((await screen.findByText(frase)) !== null).toBe(true)
      expect(screen.getByRole('heading', { name: 'Desta vez não deu' }) !== null).toBe(true)
      if (login)
        expect(
          screen.getByRole('link', { name: 'Entrar com a minha conta' }).getAttribute('href'),
        ).toBe(login)
      unmount()
    }
  })
})

describe('a sala do adulto (Família)', () => {
  type Estado = Record<string, unknown>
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
  const room = { roomId: SALA, generation: 1, code: 'SALA' }
  const lobby = {
    version: 1,
    status: 'lobby',
    round: 1,
    minimumPlayers: 2,
    players: [1, 2],
    ready: [],
    hostSlot: 1,
    you: { slot: 2, seatEpoch: 1 },
  }
  function montar(responder: (url: string) => Response) {
    let mudar: ((estado: Estado) => void) | null = null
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
    const { buscar } = rede((url) => responder(url))
    render(
      <SalaDoAdulto roomId={SALA} generation={1} buscar={buscar} criarJogador={criarJogador} />,
    )
    return (estado: Estado) => act(() => mudar?.(estado))
  }
  const lugares = [
    { slot: 1, label: 'Lia', host: true, you: false },
    { slot: 2, label: null, host: false, you: true },
    { slot: 3, label: 'Theo', host: false, you: false },
  ]

  test('os controles fora do jogo, o crédito do autor e os anúncios de quem entra e sai', async () => {
    const mudar = montar((url) =>
      url.endsWith('/lugares')
        ? Response.json({ players: lugares, credit: 'Bia Faísca' })
        : Response.json({}),
    )
    mudar({ ...base, phase: 'lobby', room, info: lobby })
    const chegadas = () => document.querySelector('[data-sala-chegadas]')?.textContent ?? null
    expect(chegadas()).toBe('')
    expect((await screen.findByText('Jogo criado por Bia Faísca.')) !== null).toBe(true)
    for (const nome of ['Ajuda', 'Sair da sala', 'Estou pronto'])
      expect(screen.getByRole('button', { name: nome }) !== null).toBe(true)
    expect(screen.getByRole('list', { name: 'Lugares' }) !== null).toBe(true)
    mudar({ ...base, phase: 'lobby', room, info: { ...lobby, players: [1, 2, 3] } })
    expect(chegadas()).toBe('Theo entrou na sala.')
    mudar({ ...base, phase: 'lobby', room, info: { ...lobby, players: [2, 3] } })
    expect(chegadas()).toBe('Lia saiu da sala.')
  })

  test('o jogo saiu do Mural: a sala fecha com o motivo', async () => {
    const mudar = montar((url) =>
      url.endsWith('/como-acabou') ? Response.json({ outcome: 'withdrawn' }) : Response.json({}),
    )
    mudar({ ...base, phase: 'closed', problem: { code: 'ended' } })
    expect(
      (await screen.findByText('O jogo saiu do Mural, e a sala fechou para todo mundo.')) !== null,
    ).toBe(true)
    expect(screen.getByRole('dialog', { name: 'A sala fechou' }) !== null).toBe(true)
  })

  test('sala cheia e sessão caída: o motivo claro, sem lugar', async () => {
    const mudar = montar(() => Response.json({}))
    mudar({ ...base, phase: 'failed', problem: { code: 'PLAYER_LIMIT' } })
    expect((await screen.findByText(/já tem quatro jogadores/)) !== null).toBe(true)
    cleanup()
    const outra = montar(() => Response.json({}, { status: 404 }))
    outra({ ...base, phase: 'failed', problem: { code: 'UNAUTHORIZED' } })
    expect((await screen.findByText(/Sua sessão terminou/)) !== null).toBe(true)
    expect(
      screen.getByRole('link', { name: 'Entrar com a minha conta' }).getAttribute('href'),
    ).toBe('/login?next=%2Fsala')
  })
})
