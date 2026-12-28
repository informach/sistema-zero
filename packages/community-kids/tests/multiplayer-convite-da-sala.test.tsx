import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { fingirNavegacao } from './support/rota'

// MP-45: a página do convite (`/sala#<código>`). O código sai do endereço logo depois de lido e só
// vai no CORPO do pedido; sem login, a página oferece entrar com a conta ou como convidado; cada
// recusa tem a frase aprovada. Compara textos e booleanos.
const pushes: string[] = []
await fingirNavegacao({
  useRouter: () => ({ push: (href: string) => pushes.push(href) }),
})
const { ConviteDaSala } = await import('../src/components/kids/multiplayer/convite-da-sala')

const CODE = 'K'.repeat(43)
const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const REQ = 'b0000000-0000-4000-8000-0000000000bb'

type Resposta = { status: number; body: unknown }
function buscar(respostas: Record<string, Resposta>) {
  const chamadas: { url: string; body: string | null }[] = []
  const fn = async (input: string, init?: RequestInit) => {
    chamadas.push({ url: input, body: typeof init?.body === 'string' ? init.body : null })
    const chave = Object.keys(respostas).find((parte) => input.endsWith(parte))
    const resposta = chave ? respostas[chave] : { status: 503, body: {} }
    return Response.json(resposta?.body ?? {}, { status: resposta?.status ?? 503 })
  }
  return { fn, chamadas }
}

function abrirCom(codigo: string) {
  window.location.hash = codigo
}

afterEach(() => {
  cleanup()
  pushes.length = 0
  window.sessionStorage.clear()
  window.history.replaceState(null, '', '/sala')
})

describe('a página do convite da sala', () => {
  test('lê o código do #, tira do endereço e mostra o prazo sem dizer de quem é a sala', async () => {
    abrirCom(CODE)
    const { fn, chamadas } = buscar({
      '/convites/consulta': {
        status: 200,
        body: { invitation: { audience: 'kids', expiresAt: '2030-01-02T14:10:00.000Z' } },
      },
    })
    render(<ConviteDaSala buscar={fn} />)
    expect(
      await screen.findByRole('heading', { name: 'Você recebeu um convite para jogar' }),
    ).toBeTruthy()
    await waitFor(() => expect(screen.getByText(/O convite vale até/) !== null).toBe(true))
    expect(window.location.hash).toBe('')
    expect(chamadas[0]?.url).toBe('/api/multiplayer/convites/consulta')
    expect(chamadas[0]?.url.includes(CODE)).toBe(false)
    expect(JSON.parse(chamadas[0]?.body ?? '{}')).toEqual({ code: CODE })
  })

  test('"Pedir para entrar" abre a janela aprovada; aprovado leva à sala', async () => {
    abrirCom(CODE)
    const { fn } = buscar({
      '/convites/consulta': {
        status: 200,
        body: { invitation: { audience: 'kids', expiresAt: '2030-01-02T14:10:00.000Z' } },
      },
      '/convites/pedido': {
        status: 201,
        body: { request: { id: REQ, status: 'guardian_pending', room: null } },
      },
      [`/pedidos/${REQ}`]: {
        status: 200,
        body: { request: { id: REQ, status: 'approved', room: { roomId: ROOM, generation: 2 } } },
      },
    })
    render(<ConviteDaSala buscar={fn} />)
    const pedir = await screen.findByRole('button', { name: 'Pedir para entrar' })
    await waitFor(() => expect(pedir.hasAttribute('disabled')).toBe(false))
    fireEvent.click(pedir)
    await waitFor(() => expect(pushes).toEqual([`/sala/${ROOM}?g=2`]))
  })

  test('sem login: entrar com a conta da criança ou como convidado', async () => {
    abrirCom(CODE)
    const { fn } = buscar({ '/convites/consulta': { status: 401, body: {} } })
    render(<ConviteDaSala buscar={fn} />)
    const conta = await screen.findByRole('link', { name: 'Entrar com a minha conta' })
    expect(conta.getAttribute('href')).toBe('/login?next=%2Fsala')
    expect(screen.getByRole('link', { name: 'Entrar como convidado' }).getAttribute('href')).toBe(
      '/convidado',
    )
    // O código fica guardado nesta aba para depois do login (nunca no endereço).
    expect(window.sessionStorage.getItem('sz:convite-da-sala')).toBe(CODE)
    // Sem o endereço do Família, nenhum caminho para o adulto (nunca um link quebrado).
    expect(screen.queryByRole('link', { name: 'Entrar pelo Sistema Zero Família' }) === null).toBe(
      true,
    )
  })

  test('MP-45/MP-46: o adulto segue para o convite do Família com o mesmo código', async () => {
    abrirCom(CODE)
    const { fn } = buscar({ '/convites/consulta': { status: 401, body: {} } })
    render(<ConviteDaSala buscar={fn} familiaOrigem="https://familia.exemplo.test" />)
    const adulto = await screen.findByRole('link', { name: 'Entrar pelo Sistema Zero Família' })
    expect(adulto.getAttribute('href')).toBe(`https://familia.exemplo.test/sala#${CODE}`)
  })

  test('convite vencido, sem código ou trocado: "Este convite não vale mais"', async () => {
    const { fn } = buscar({})
    render(<ConviteDaSala buscar={fn} />)
    expect(await screen.findByRole('heading', { name: 'Este convite não vale mais' })).toBeTruthy()
    expect(screen.getByText('Ele passou do prazo ou foi trocado por um novo.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voltar para o Estúdio' })).toBeTruthy()
  })

  test('as outras recusas usam a mesma janela, com a frase de cada motivo', async () => {
    const casos: [Resposta, string][] = [
      [
        { status: 403, body: { error: { code: 'PARENT_PERMISSION_REQUIRED' } } },
        'Quem cuida de você ainda não deixou entrar em salas de jogo de outras pessoas. Peça para olharem em Limites, no app Família.',
      ],
      [
        { status: 409, body: { error: { code: 'PLAYER_LIMIT' } } },
        'Esta sala já tem quatro jogadores. Tente de novo mais tarde.',
      ],
      [
        {
          status: 403,
          body: { error: { code: 'SPACE_FORBIDDEN', reason: 'public_nickname_required' } },
        },
        'Para pedir para entrar na sala de outra família, você precisa de um apelido. Peça a um responsável para escolher um.',
      ],
    ]
    for (const [resposta, frase] of casos) {
      abrirCom(CODE)
      const { fn } = buscar({
        '/convites/consulta': {
          status: 200,
          body: { invitation: { audience: 'kids', expiresAt: '2030-01-02T14:10:00.000Z' } },
        },
        '/convites/pedido': resposta,
      })
      render(<ConviteDaSala buscar={fn} />)
      const pedir = await screen.findByRole('button', { name: 'Pedir para entrar' })
      await waitFor(() => expect(pedir.hasAttribute('disabled')).toBe(false))
      fireEvent.click(pedir)
      expect(await screen.findByText(frase)).toBeTruthy()
      // MP-57: o foco vai para a janela da recusa (o leitor de tela anuncia "Desta vez não deu").
      const janela = screen.getByRole('region', { name: 'Desta vez não deu' })
      expect(document.activeElement === janela).toBe(true)
      cleanup()
    }
  })
})
