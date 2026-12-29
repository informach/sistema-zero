import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'

// O Multiplayer na área do responsável (telas aprovadas em 22/12/2026): o pedido de jogo de outra
// família em Autorizações, os amigos de jogo em Limites, os convidados em Minha família e a linha
// do "Precisa de você". Sem a chave (`MULTIPLAYER_FAMILY_CONTROLS`), nada disso aparece.

// O registro de módulos do Bun é um só: como os outros arquivos que montam a visão geral, este
// também troca o `next/navigation`.
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh() {},
  }),
}))

const { ChildLimits } = await import('../src/app/(app)/minha-familia/_components/child-limits')
const { AutorizacoesAba } = await import('../src/components/familia/crianca/autorizacoes')
const { VisaoGeralFamilia } = await import('../src/components/familia/minha-familia/visao-geral')
const { PedidosDeJogo } = await import('../src/components/familia/multiplayer/pedidos-de-jogo')
const { AmigosDeJogo } = await import('../src/components/familia/multiplayer/amigos-de-jogo')
const { ConvidadosParaJogar } = await import('../src/components/familia/multiplayer/convidados')
const { KidsOriginProvider } = await import('../src/components/familia/parents/kids-origin')
const { PrecisaDeVoce } = await import('../src/components/familia/home/precisa-de-voce')
const regras = await import('../src/lib/multiplayer-responsavel')
const { jogoDecisions } = await import('../src/lib/pending-decisions')
const { paginaDoTheo } = await import('./fixtures/crianca-pagina')
const { visaoDeExemplo } = await import('./fixtures/minha-familia-exemplo')

const ANA = '11111111-1111-4111-8111-111111111111'
const PEDIDO = '22222222-2222-4222-8222-222222222222'
const VINCULO = '33333333-3333-4333-8333-333333333333'
const CONVIDADO = '44444444-4444-4444-8444-444444444444'
const NOVO = '55555555-5555-4555-8555-555555555555'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

type Chamada = { url: string; method: string; body: unknown }
function serve(handler: (url: string, method: string, body: unknown) => Response) {
  const chamadas: Chamada[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      const body = init?.body ? JSON.parse(String(init.body)) : null
      chamadas.push({ url, method, body })
      return handler(url, method, body)
    },
    { preconnect: originalFetch.preconnect },
  )
  return chamadas
}
const doMultiplayer = (chamadas: readonly Chamada[]) =>
  chamadas.filter((chamada) => chamada.url.startsWith('/api/multiplayer/'))

const pedido = {
  id: PEDIDO,
  profileId: ANA,
  hostLabel: 'Tigre Azul 12',
  audience: 'kids' as const,
  createdAt: '2026-12-22T17:22:00.000Z',
  expiresAt: '2026-12-22T17:32:00.000Z',
}

describe('regras', () => {
  test('a hora e o dia no fuso de São Paulo', () => {
    expect(regras.horaCurta('2026-12-22T17:32:00.000Z')).toBe('14h32')
    expect(regras.diaPorExtenso('2026-12-22T17:32:00.000Z')).toBe('22 de dezembro')
    const agora = new Date('2026-12-22T20:00:00.000Z')
    expect(regras.quandoFoiCriado('2026-12-22T12:00:00.000Z', agora)).toBe('Criado hoje.')
    expect(regras.quandoFoiCriado('2026-12-18T12:00:00.000Z', agora)).toBe(
      'Criado em 18 de dezembro.',
    )
    expect(regras.ateQuando('2026-12-22T17:32:00.000Z', agora)).toBe('até as 14h32')
    expect(regras.ateQuando('2026-12-23T17:32:00.000Z', agora)).toBe(
      'até as 14h32 de 23 de dezembro',
    )
  })

  test('sem perfil de criança, a frase dos convidados não fala de filho', () => {
    expect(regras.textoDosConvidados([])).not.toMatch(/filho/)
    expect(regras.textoDosConvidados(['Ana'])).toContain('jogar com Ana como convidado')
    expect(regras.textoDosConvidados(['Ana', 'Leo'])).toContain('Um amigo dos seus filhos')
    for (const nomes of [[], ['Ana'], ['Ana', 'Leo']])
      expect(regras.textoDosConvidados(nomes)).not.toMatch(/\bpais\b/)
  })

  test('o número sorteado nunca repete um apelido da conta', () => {
    const tomados = Array.from({ length: 98 }, (_, i) => `Raposa Roxa ${i + 1}`)
    expect(regras.sortearNumero('raposa', 'roxo', tomados, () => 0)).toBe(99)
    expect(
      regras.sortearNumero('raposa', 'roxo', [...tomados, 'Raposa Roxa 99'], () => 0),
    ).toBeNull()
    expect(regras.rotuloDaCor('roxo', 'panda')).toBe('Roxo')
    expect(regras.rotuloDaCor('roxo', 'raposa')).toBe('Roxa')
  })

  test('os pedidos de jogo entram nas decisões, só os da criança e no contrato', () => {
    const ana = { id: ANA, name: 'Ana' }
    expect(jogoDecisions(ana, { requests: [pedido] })).toEqual([
      {
        kind: 'jogo',
        profileId: ANA,
        name: 'Ana',
        pedidoId: PEDIDO,
        hostLabel: 'Tigre Azul 12',
        audience: 'kids',
        expiresAt: pedido.expiresAt,
      },
    ])
    expect(jogoDecisions(ana, { requests: [{ ...pedido, profileId: NOVO }] })).toEqual([])
    expect(jogoDecisions(ana, { requests: [{ ...pedido, hostLabel: '' }] })).toEqual([])
    expect(jogoDecisions(ana, null)).toEqual([])
  })
})

describe('sem a chave, nada aparece', () => {
  test('Limites: sem amigos de jogo e sem ler o Multiplayer', async () => {
    const chamadas = serve(() => Response.json({ controls: DEFAULT_PARENT_CONTROLS }))
    render(<ChildLimits profileId={ANA} name="Ana" readUsage={false} />)
    await screen.findByRole('switch', { name: /gravar a própria voz/ })
    expect(screen.queryByText(/Amigos de jogo/) === null).toBe(true)
    expect(doMultiplayer(chamadas)).toEqual([])
  })

  test('Autorizações: sem o pedido de jogo e sem ler o Multiplayer', async () => {
    const chamadas = serve(() => Response.json({}, { status: 503 }))
    render(<AutorizacoesAba pagina={paginaDoTheo({ aba: 'autorizacoes' })} />)
    await screen.findByText(/Mudou de ideia/)
    expect(screen.queryByText(/chamou Theo para jogar/) === null).toBe(true)
    expect(doMultiplayer(chamadas)).toEqual([])
  })

  test('Minha família: sem "Convidados para jogar" e sem ler o Multiplayer', async () => {
    const chamadas = serve(() => Response.json({}, { status: 503 }))
    render(<VisaoGeralFamilia visao={visaoDeExemplo('decisoes')} />)
    await screen.findByRole('heading', { name: 'Crianças' })
    expect(screen.queryByText('Convidados para jogar') === null).toBe(true)
    expect(doMultiplayer(chamadas)).toEqual([])
  })

  test('com a chave, Limites traz a frase nova e os amigos de jogo', async () => {
    serve((url) =>
      url.endsWith('/confianca')
        ? Response.json({ links: [] })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={ANA} name="Ana" readUsage={false} multiplayerControls />)
    await screen.findByRole('heading', { name: 'Amigos de jogo de Ana' })
    expect(screen.getByText('Ana ainda não tem amigos de jogo.')).toBeTruthy()
  })
})

describe('o pedido de jogo em Autorizações', () => {
  const lista = (url: string) =>
    url === `/api/multiplayer/responsavel/criancas/${ANA}/pedidos`
      ? Response.json({ requests: [pedido] })
      : Response.json({ approved: true })

  test('mostra quem chamou e o prazo; "outras vezes sem me perguntar" manda trust: true', async () => {
    const chamadas = serve(lista)
    render(<PedidosDeJogo profileId={ANA} name="Ana" />)
    await screen.findByRole('heading', { name: 'Tigre Azul 12 chamou Ana para jogar' })
    expect(screen.getByText(/O pedido vale até as 14h32/)).toBeTruthy()
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /Deixar Ana jogar com Tigre Azul 12 outras vezes sem me perguntar/,
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Deixar jogar' }))
    await screen.findByText(/Vocês viraram amigos de jogo/)
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post?.url).toBe(`/api/multiplayer/responsavel/pedidos/${PEDIDO}/aprovar`)
    expect(post?.body).toEqual({ trust: true })
  })

  test('"Deixar jogar" sem marcar não cria amigo; "Agora não" recusa sem dizer quem', async () => {
    const chamadas = serve(lista)
    const { unmount } = render(<PedidosDeJogo profileId={ANA} name="Ana" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Deixar jogar' }))
    await screen.findByText('Pronto: Ana pode entrar na sala de Tigre Azul 12.')
    expect(chamadas.find((chamada) => chamada.method === 'POST')?.body).toEqual({})
    unmount()
    const outras = serve(lista)
    render(<PedidosDeJogo profileId={ANA} name="Ana" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Agora não' }))
    await screen.findByText(/Tigre Azul 12 não fica sabendo quem recusou/)
    expect(outras.find((chamada) => chamada.method === 'POST')?.url).toBe(
      `/api/multiplayer/responsavel/pedidos/${PEDIDO}/recusar`,
    )
  })

  test('sem pedido esperando, ou com a borda fechada (404), nada aparece', async () => {
    const chamadas = serve(() => Response.json({ requests: [] }))
    const { container, unmount } = render(<PedidosDeJogo profileId={ANA} name="Ana" />)
    await waitFor(() => expect(doMultiplayer(chamadas).length).toBe(1))
    expect(container.textContent).toBe('')
    unmount()
    const fechado = serve(() => Response.json({}, { status: 404 }))
    const segundo = render(<PedidosDeJogo profileId={ANA} name="Ana" />)
    await waitFor(() => expect(doMultiplayer(fechado).length).toBe(1))
    expect(segundo.container.textContent).toBe('')
  })

  test('na página da criança, com a chave, o cartão aparece em Autorizações', async () => {
    const theo = paginaDoTheo({ aba: 'autorizacoes' })
    serve((url) =>
      url === `/api/multiplayer/responsavel/criancas/${theo.crianca.id}/pedidos`
        ? Response.json({ requests: [{ ...pedido, profileId: theo.crianca.id }] })
        : Response.json({}, { status: 503 }),
    )
    render(<AutorizacoesAba pagina={{ ...theo, multiplayerControls: true }} />)
    await screen.findByRole('heading', { name: 'Tigre Azul 12 chamou Theo para jogar' })
  })
})

describe('amigos de jogo em Limites', () => {
  test('Desfazer chama a rota e tira o amigo da lista', async () => {
    const chamadas = serve((url) =>
      url.endsWith('/confianca')
        ? Response.json({
            links: [
              {
                id: VINCULO,
                profileId: ANA,
                friendLabel: 'Tigre Azul 12',
                createdAt: '2026-12-22T15:00:00.000Z',
              },
            ],
          })
        : Response.json({ revoked: true }),
    )
    render(<AmigosDeJogo profileId={ANA} name="Ana" />)
    expect(await screen.findByText('Desde 22 de dezembro')).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: 'Desfazer a amizade de jogo com Tigre Azul 12' }),
    )
    await screen.findByText(/saiu dos amigos de jogo de Ana/)
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post?.url).toBe(`/api/multiplayer/responsavel/confianca/${VINCULO}/desfazer`)
    expect(screen.queryByText('Desde 22 de dezembro') === null).toBe(true)
  })
})

describe('convidados para jogar', () => {
  const coruja = {
    id: CONVIDADO,
    nickname: 'Coruja Verde 7',
    createdAt: '2026-12-18T15:00:00.000Z',
    code: null,
  }

  test('criar convidado manda só o apelido bicho + cor + número e mostra o código', async () => {
    const codigo = 'A'.repeat(43)
    const chamadas = serve((url, method) => {
      if (url.endsWith('/convidados') && method === 'GET')
        return Response.json({ guests: [coruja] })
      if (url.endsWith('/convidados') && method === 'POST')
        return Response.json(
          {
            id: NOVO,
            nickname: 'Raposa Roxa 14',
            createdAt: new Date().toISOString(),
            code: null,
          },
          { status: 201 },
        )
      if (url.endsWith(`/convidados/${NOVO}/codigo`))
        return Response.json(
          { guestId: NOVO, code: codigo, expiresAt: '2026-12-23T17:32:00.000Z' },
          { status: 201 },
        )
      return Response.json({}, { status: 503 })
    })
    // 13/99 → o 14º número livre (o sorteio é o índice entre os livres).
    render(<ConvidadosParaJogar criancas={['Ana', 'Leo']} sortear={() => 13 / 99} />)
    expect(await screen.findByText('Coruja Verde 7')).toBeTruthy()
    expect(screen.getByText(/Um amigo dos seus filhos/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Criar convidado' }))
    const janela = await screen.findByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: 'Raposa' }))
    fireEvent.click(within(janela).getByRole('button', { name: 'Roxa' }))
    await within(janela).findByText('Raposa Roxa 14')
    fireEvent.click(within(janela).getByRole('button', { name: 'Criar Raposa Roxa 14' }))
    await within(janela).findByText(codigo)
    const post = chamadas.find(
      (chamada) => chamada.method === 'POST' && chamada.url.endsWith('/convidados'),
    )
    expect(post?.body).toEqual({ nickname: { animal: 'raposa', color: 'roxo', number: 14 } })
    expect(chamadas.some((chamada) => chamada.url.endsWith(`/convidados/${NOVO}/codigo`))).toBe(
      true,
    )
  })

  test('o 4º convidado mostra a recusa do servidor', async () => {
    serve((url, method) => {
      if (method === 'GET') return Response.json({ guests: [coruja] })
      if (url.endsWith('/convidados'))
        return Response.json(
          {
            error: {
              code: 'SPONSORED_GUEST_LIMIT_REACHED',
              message: 'Você já tem três convidados. Apague um para criar outro.',
            },
          },
          { status: 409 },
        )
      return Response.json({}, { status: 503 })
    })
    render(<ConvidadosParaJogar criancas={['Ana']} sortear={() => 0} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Criar convidado' }))
    const janela = await screen.findByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: 'Panda' }))
    fireEvent.click(within(janela).getByRole('button', { name: 'Azul' }))
    fireEvent.click(await within(janela).findByRole('button', { name: 'Criar Panda Azul 1' }))
    expect(
      (await within(janela).findByRole('alert')).textContent ===
        'Você já tem três convidados. Apague um para criar outro.',
    ).toBe(true)
  })

  test('código de entrada e apagar usam as rotas do convidado', async () => {
    const codigo = 'B'.repeat(43)
    const chamadas = serve((url, method) => {
      if (method === 'GET') return Response.json({ guests: [coruja] })
      if (url.endsWith('/codigo'))
        return Response.json(
          { guestId: CONVIDADO, code: codigo, expiresAt: '2026-12-23T17:32:00.000Z' },
          { status: 201 },
        )
      if (method === 'DELETE') return Response.json({ deleted: true })
      return Response.json({}, { status: 503 })
    })
    render(<ConvidadosParaJogar criancas={[]} />)
    expect(await screen.findByText(/pode jogar como convidado/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Código de entrada de Coruja Verde 7' }))
    await screen.findByText(codigo)
    // Sem a origem do Kids configurada, não há link quebrado: só o código.
    expect(screen.queryByRole('button', { name: 'Copiar o link de entrada' }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Apagar Coruja Verde 7' }))
    const janela = await screen.findByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: 'Apagar' }))
    await waitFor(() => expect(screen.queryByText('Coruja Verde 7') === null).toBe(true))
    expect(chamadas.find((chamada) => chamada.method === 'DELETE')?.url).toBe(
      `/api/multiplayer/responsavel/convidados/${CONVIDADO}`,
    )
  })

  test('MP-46: com a origem do Kids, "Copiar o link de entrada" copia a entrada já preenchida', async () => {
    const codigo = 'C'.repeat(43)
    serve((url, method) => {
      if (method === 'GET') return Response.json({ guests: [coruja] })
      if (url.endsWith('/codigo'))
        return Response.json(
          { guestId: CONVIDADO, code: codigo, expiresAt: '2026-12-23T17:32:00.000Z' },
          { status: 201 },
        )
      return Response.json({}, { status: 503 })
    })
    const copiados: string[] = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (texto: string) => void copiados.push(texto) },
    })
    render(
      <KidsOriginProvider origin="https://kids.sistemazero.test">
        <ConvidadosParaJogar criancas={[]} />
      </KidsOriginProvider>,
    )
    await screen.findByText(/pode jogar como convidado/)
    fireEvent.click(screen.getByRole('button', { name: 'Código de entrada de Coruja Verde 7' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar o link de entrada' }))
    await screen.findByRole('button', { name: 'Copiado' })
    expect(copiados).toEqual([`https://kids.sistemazero.test/convidado#${codigo}`])
  })
})

describe('Precisa de você', () => {
  test('o pedido de jogo leva à aba Autorizações da criança', () => {
    render(
      <PrecisaDeVoce
        items={[
          {
            kind: 'jogo',
            profileId: ANA,
            name: 'Ana',
            pedidoId: PEDIDO,
            hostLabel: 'Tigre Azul 12',
            audience: 'kids',
            expiresAt: pedido.expiresAt,
          },
        ]}
        criancas={[{ id: ANA, band: null, photoUrl: null }]}
      />,
    )
    expect(document.body.textContent).toContain('É uma criança de outra família.')
    const responder = screen.getByRole('link', { name: 'Responder' })
    expect(responder.getAttribute('href')).toContain('aba=autorizacoes')
  })
})
