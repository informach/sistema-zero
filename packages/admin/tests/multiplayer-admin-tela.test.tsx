import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { MultiplayerClient } = await import(
  '../src/app/admin/conteudo/multiplayer/multiplayer-client'
)
const frases = await import('../src/lib/multiplayer-admin')

// MP-48 (pranchas Admin-Salas, Admin-Denuncias e Admin-Uso): a tela e as frases.

const ROOM = '5f1c2a90-1111-4222-8333-944455566677'
const REPORT = '9c0e1c52-6f1a-4d7e-9a0c-1f2e3d4c5b6a'
const ANA = '11111111-1111-4111-8111-111111111111'
const LEO = '22222222-2222-4222-8222-222222222222'
const SOUZA = '33333333-3333-4333-8333-333333333333'
const CORUJA = '55555555-5555-4555-8555-555555555555'
const PRADO = '66666666-6666-4666-8666-666666666666'
const MARTA = '77777777-7777-4777-8777-777777777777'

const people = {
  [ANA]: { name: 'Ana', family: 'Família Souza', team: false },
  [LEO]: { name: 'Leo', family: 'Família Souza', team: false },
  [SOUZA]: { name: 'Paula Souza', family: 'Família Souza', team: false },
  [CORUJA]: { name: 'Bia', family: 'Família Prado', team: false },
  [PRADO]: { name: 'Marta Prado', family: 'Família Prado', team: false },
}

const agora = new Date()
const report = {
  id: REPORT,
  reason: 'unexpected-player' as const,
  status: 'open' as const,
  createdAt: new Date(agora.getTime() - 3 * 60_000).toISOString(),
  closedAt: null,
  decision: null,
  reporter: { profileId: LEO, slot: 2 },
  room: {
    roomId: ROOM,
    code: '5f1c2a90',
    engineId: 'game-2d' as const,
    projectId: 'coleta',
    title: 'Coleta na floresta',
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' as const },
    open: true,
    state: 'playing' as const,
    openedAt: new Date(agora.getTime() - 21 * 60_000).toISOString(),
    closedAt: null,
    participants: [
      {
        slot: 1,
        profileId: ANA,
        accountId: SOUZA,
        audience: 'kids' as const,
        label: null,
        author: true,
        host: true,
        present: true,
        entry: { via: 'host' as const, guardianAccountId: null },
      },
      {
        slot: 2,
        profileId: LEO,
        accountId: SOUZA,
        audience: 'kids' as const,
        label: 'Leo',
        author: false,
        host: false,
        present: true,
        entry: { via: 'same_family' as const, guardianAccountId: null },
      },
      {
        slot: 3,
        profileId: CORUJA,
        accountId: PRADO,
        audience: 'kids' as const,
        label: 'Coruja Verde 7',
        author: false,
        host: false,
        present: true,
        entry: { via: 'guardian' as const, guardianAccountId: PRADO },
      },
    ],
  },
}

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

type Chamada = { url: string; method: string; body: unknown }
function serve() {
  const chamadas: Chamada[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    chamadas.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
    if (method === 'POST')
      return Response.json({
        report: {
          ...report,
          status: 'closed',
          decision: {
            kind: 'resolve',
            reason: 'Convidado com aprovação válida.',
            decidedAt: new Date().toISOString(),
            decidedByAccountId: MARTA,
          },
        },
        alreadyDecided: false,
        people,
      })
    return Response.json({ reports: [report], openCount: 2, nextCursor: null, people })
  }) as typeof fetch
  return chamadas
}

async function montar(role: string) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<MultiplayerClient tab="denuncias" currentRole={role} />)
  })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return { container, root }
}

describe('frases do Admin de Multiplayer', () => {
  test('quem denunciou, quem estava na sala e o estado', () => {
    expect(frases.quemDenunciou(report, people)).toBe('Leo · Família Souza (jogador 2)')
    expect(frases.quemAbriu(report.room, people)).toBe('Ana · Família Souza')
    expect(
      report.room.participants
        .map((person) => frases.pessoaNaSala(person, SOUZA, people))
        .join(' · '),
    ).toBe(
      '1 Ana (Família Souza) · 2 Leo (Família Souza) · 3 Coruja Verde 7 (Bia, criança da Família Prado, entrada aprovada por Marta Prado, responsável)',
    )
    expect(frases.estadoDaSala(report.room, agora)).toBe('Jogando, aberta há 21 min')
    expect(frases.estadoDaSala({ ...report.room, open: false }, agora)).toBe('Encerrada')
    expect(frases.haQuanto(new Date(agora.getTime() - 90 * 60_000).toISOString(), agora)).toBe(
      'há 1 h',
    )
    expect(frases.horas(4.5)).toBe('4,5 h')
    expect(frases.REPORT_REASON_LABELS['unsafe-content']).toBe(
      'Apareceu algo que me deixou desconfortável',
    )
  })

  test('o jogo da sala pelo nome guardado; sem ele, de quem é', () => {
    expect(frases.jogoDaSala(report.room, people)).toBe('Coleta na floresta')
    expect(frases.jogoDaSala({ ...report.room, title: null }, people)).toBe('Jogo de Ana')
  })
})

describe('aba Denúncias', () => {
  test('a moderação decide com o motivo; sem motivo, nada é enviado', async () => {
    const chamadas = serve()
    const { container, root } = await montar('admin')
    expect(container.textContent).toContain('Denúncias (2)')
    expect(container.textContent).toContain('Tem alguém aqui que eu não conheço')
    expect(container.textContent).toContain('Leo · Família Souza (jogador 2)')
    const resolver = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Resolver sem encerrar',
    )
    await act(async () => {
      resolver?.click()
    })
    expect(chamadas.some((chamada) => chamada.method === 'POST')).toBe(false)
    const motivo = container.querySelector('textarea') as HTMLTextAreaElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
      setter?.call(motivo, 'Convidado com aprovação válida.')
      motivo.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => {
      resolver?.click()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post).toEqual({
      url: `/api/admin/multiplayer/reports/${REPORT}/decision`,
      method: 'POST',
      body: { decision: 'resolve', reason: 'Convidado com aprovação válida.' },
    })
    await act(async () => root.unmount())
  })

  test('a equipe sem moderação vê a faixa de só leitura e os botões apagados', async () => {
    serve()
    const { container, root } = await montar('staff')
    expect(container.textContent).toContain('Só leitura.')
    const botoes = [...container.querySelectorAll('button')].filter((button) =>
      ['Encerrar a sala', 'Resolver sem encerrar'].includes(button.textContent ?? ''),
    )
    expect(botoes.length).toBe(2)
    expect(botoes.every((button) => button.disabled)).toBe(true)
    await act(async () => root.unmount())
  })
})

describe('MP-48 (28/12): encerradas, direito e a fila das publicações', () => {
  const PLAY = '0b6f3c1d-2e4a-4b5c-8d9e-0f1a2b3c4d5e'
  const POST_ID = '7f8ca8ea-78e5-4e45-9f0d-4c235e82f125'
  const sala = {
    roomId: ROOM,
    code: '5f1c2a90',
    engineId: 'game-2d' as const,
    projectId: null,
    title: 'Coleta na floresta',
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' as const },
    hostProfileId: ANA,
    players: 0,
    capacity: 4 as const,
    state: 'closed' as const,
    openedAt: new Date(agora.getTime() - 60 * 60_000).toISOString(),
    openReports: 0,
    origin: { kind: 'publication' as const, publicationId: PLAY, revision: 'abcdef0123456789' },
    closedAt: new Date(agora.getTime() - 5 * 60_000).toISOString(),
    closeReason: 'access-ended',
  }
  const direito = {
    roomId: ROOM,
    code: '5f1c2a90',
    author: sala.author,
    open: false,
    recorded: {
      accessEnd: '2027-03-31T15:00:00.000Z',
      recheckAt: null,
      policyVersion: 2,
      rightsEpoch: 0,
      origin: 'publication',
      space: 'public',
      school: false,
    },
    current: {
      state: 'ended',
      endedAt: '2027-01-10T15:00:00.000Z',
      saveUntil: '2027-02-09T15:00:00.000Z',
      openUntil: '2027-04-10T15:00:00.000Z',
      sources: ['family-plan'],
    },
    currentSkipped: null,
    people,
  }

  function servir(plays: unknown) {
    const chamadas: Chamada[] = []
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      chamadas.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      if (method === 'POST') return Response.json({ ok: true })
      if (url.includes('/rights')) return Response.json(direito)
      if (url.includes('/reports'))
        return Response.json({ reports: [], openCount: 0, nextCursor: null, people })
      const page = { rooms: [sala], total: 1, nextCursor: null, people }
      return Response.json(url.includes('/publications') ? { ...page, plays } : page)
    }) as typeof fetch
    return chamadas
  }

  async function abrir(tab: 'encerradas' | 'publicacoes', role = 'admin') {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<MultiplayerClient tab={tab} currentRole={role} />)
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return { container, root }
  }

  test('a causa do fim vem do código gravado; o direito abre só leitura, com fonte e carências', async () => {
    const chamadas = servir([])
    const { container, root } = await abrir('encerradas')
    expect(chamadas[0]?.url ?? '').toContain('status=closed')
    expect(container.textContent).toContain(
      'O direito de quem abriu acabou: o prazo, uma revogação, a chave do responsável ou o tempo do dia',
    )
    const botao = container.querySelector(
      'button[aria-label="Ver o direito de quem abriu a sala 5f1c2a90"]',
    ) as HTMLButtonElement
    await act(async () => {
      botao.click()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const texto = document.body.textContent ?? ''
    expect(texto).toContain('O que a sala gravou')
    expect(texto).toContain('Regra do editor (Estúdio Completo)')
    expect(texto).toContain('Plano da família')
    expect(texto).toContain('Salvar os jogos até')
    expect(chamadas.some((chamada) => chamada.url.endsWith(`/rooms/${ROOM}/rights`))).toBe(true)
    expect(chamadas.some((chamada) => chamada.method === 'POST')).toBe(false)
    expect(frases.causaDoFim('codigo-novo')).toBe('Outro motivo (codigo-novo)')
    expect(frases.causaDoFim('publication-withdrawn')).toBe('A publicação saiu do Mural')
    await act(async () => root.unmount())
  })

  test('a fila mostra o estado no Mural; retirar pede motivo e leva a mesma operação', async () => {
    const chamadas = servir([
      {
        playId: PLAY,
        threadId: POST_ID,
        status: 'visible',
        audience: 'kids',
        createdAt: agora.toISOString(),
      },
    ])
    const { container, root } = await abrir('publicacoes')
    expect(container.textContent).toContain('No Mural (aprovada)')
    expect(container.textContent).toContain('Encerrada: O direito de quem abriu acabou')
    const retirar = container.querySelector(
      'button[aria-label="Retirar do Mural o jogo da sala 5f1c2a90"]',
    ) as HTMLButtonElement
    await act(async () => {
      retirar.click()
    })
    const motivo = document.body.querySelector('textarea') as HTMLTextAreaElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
      setter?.call(motivo, 'Jogo com conteúdo impróprio.')
      motivo.dispatchEvent(new Event('input', { bubbles: true }))
    })
    // O botão da janela (o da linha tem o mesmo texto).
    const janela = document.body.querySelector('[role="dialog"]') as HTMLElement
    const confirmar = [...janela.querySelectorAll('button')].find(
      (button) => button.textContent === 'Retirar do Mural',
    ) as HTMLButtonElement
    await act(async () => {
      confirmar.click()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post?.url).toBe(`/api/admin/multiplayer/publications/${POST_ID}/withdraw`)
    expect(post?.body).toMatchObject({ reason: 'Jogo com conteúdo impróprio.' })
    expect(typeof (post?.body as { operationId?: unknown }).operationId).toBe('string')
    await act(async () => root.unmount())
  })

  test('a equipe sem moderação vê o post esperando revisão com Aprovar apagado; sem o Mural, avisa', async () => {
    servir([
      {
        playId: PLAY,
        threadId: POST_ID,
        status: 'pending',
        audience: 'kids',
        createdAt: agora.toISOString(),
      },
    ])
    const { container, root } = await abrir('publicacoes', 'staff')
    expect(container.textContent).toContain('Esperando revisão')
    const aprovar = container.querySelector(
      'button[aria-label="Aprovar no Mural o jogo da sala 5f1c2a90"]',
    ) as HTMLButtonElement
    expect(aprovar.disabled).toBe(true)
    await act(async () => root.unmount())
    servir(null)
    const semMural = await abrir('publicacoes')
    expect(semMural.container.textContent).toContain(
      'O Mural não respondeu agora: o estado de revisão dos posts não veio.',
    )
    await act(async () => semMural.root.unmount())
  })
})
