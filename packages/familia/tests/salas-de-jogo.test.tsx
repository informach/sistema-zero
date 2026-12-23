import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

// MP-47 (pranchas Família-Salas e Família-Encerrar): "Salas de jogo de Ana" na aba Limites, com
// "Encerrar a sala" e "Tirar Ana da sala", cada um com a janela de confirmação.

const { SalasDeJogo } = await import('../src/components/familia/multiplayer/salas-de-jogo')
const regras = await import('../src/lib/salas-de-jogo')

const ANA = '11111111-1111-4111-8111-111111111111'
const COLETA = '5f1c2a90-1111-4222-8333-944455566677'
const CORRIDA = 'a83e71c2-1111-4222-8333-944455566677'
const TIGRE = '0c94be15-1111-4222-8333-944455566677'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

type Chamada = { url: string; method: string; body: unknown }
function serve(handler: (url: string, method: string) => Response) {
  const chamadas: Chamada[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      chamadas.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      return handler(url, method)
    },
    { preconnect: originalFetch.preconnect },
  )
  return chamadas
}

const agora = new Date()
const salas = {
  profileId: ANA,
  hosting: {
    limit: 3,
    rooms: [
      {
        roomId: COLETA,
        generation: 1,
        projectId: 'coleta',
        title: 'Coleta na floresta',
        engineId: 'game-2d',
        openedAt: agora.toISOString(),
        players: 3,
      },
      {
        roomId: CORRIDA,
        generation: 1,
        projectId: 'corrida',
        title: null,
        engineId: 'game-2d-advanced',
        openedAt: agora.toISOString(),
        players: 1,
      },
    ],
  },
  playing: [
    {
      roomId: TIGRE,
      generation: 2,
      host: { label: 'Tigre Azul 12', sameFamilyProfileId: null },
      joinedAt: agora.toISOString(),
      entry: { via: 'guardian', byYou: true },
    },
  ],
}
const jogos = {
  profileId: ANA,
  items: [
    {
      id: 'coleta',
      name: 'Coleta na floresta',
      updatedAt: agora.toISOString(),
      thumb: null,
      pendingName: null,
    },
    {
      id: 'corrida',
      name: 'Corrida no espaço',
      updatedAt: agora.toISOString(),
      thumb: null,
      pendingName: null,
    },
  ],
  removed: [],
}

function servirSalas() {
  return serve((url, method) => {
    if (method === 'POST') return Response.json({ closed: true })
    if (url.endsWith('/studio-games')) return Response.json(jogos)
    return Response.json(salas)
  })
}

describe('regras das salas de jogo', () => {
  const hoje = new Date('2026-12-23T20:00:00.000Z')
  const aberta = {
    roomId: COLETA,
    generation: 1,
    projectId: null,
    title: null,
    engineId: 'game-2d' as const,
    openedAt: '2026-12-23T17:10:00.000Z',
    players: 3,
  }
  test('as frases da prancha', () => {
    expect(regras.detalheDaSalaAberta(aberta, hoje)).toBe(
      'Aberta hoje às 14h10 · 3 pessoas jogando',
    )
    expect(regras.detalheDaSalaAberta({ ...aberta, players: 1 }, hoje)).toBe(
      'Aberta hoje às 14h10 · esperando pessoas',
    )
    expect(regras.detalheDaSalaAberta(aberta, new Date('2026-12-24T20:00:00.000Z'))).toBe(
      'Aberta em 23 de dezembro às 14h10 · 3 pessoas jogando',
    )
    const joga = {
      roomId: TIGRE,
      generation: 2,
      host: { label: 'Tigre Azul 12', sameFamilyProfileId: null },
      joinedAt: '2026-12-23T18:20:00.000Z',
      entry: { via: 'guardian' as const, byYou: true },
    }
    expect(regras.tituloDaSalaEmQueJoga(joga)).toBe('Na sala de Tigre Azul 12')
    expect(regras.detalheDaSalaEmQueJoga(joga, hoje)).toBe(
      'Entrou hoje às 15h20 · você aprovou o pedido',
    )
    expect(
      regras.detalheDaSalaEmQueJoga(
        { ...joga, entry: { via: 'trusted_link', byYou: false } },
        hoje,
      ),
    ).toBe('Entrou hoje às 15h20 · amigo de jogo')
    expect(regras.fraseDoEncerrar(aberta, 'Ana')).toBe(
      'As 3 pessoas saem da partida agora. O jogo de Ana continua guardado e Ana pode abrir outra sala depois.',
    )
    expect(regras.nomeDaSala(aberta, new Map(), 'Ana')).toBe('Um jogo de Ana')
    expect(regras.nomeDaSala({ ...aberta, title: 'Coleta' }, new Map(), 'Ana')).toBe('Coleta')
    // Da mesma família: o nome do irmão, pelo perfil.
    const LEO = '22222222-2222-4222-8222-222222222222'
    const daFamilia = { ...joga, host: { label: null, sameFamilyProfileId: LEO } }
    expect(regras.tituloDaSalaEmQueJoga(daFamilia)).toBe('Na sala de alguém da família')
    expect(
      regras.tituloDaSalaEmQueJoga(daFamilia, regras.irmaosPorPerfil([{ id: LEO, name: 'Leo' }])),
    ).toBe('Na sala de Leo')
  })

  test('resposta de outra criança ou fora do contrato não vira sala', () => {
    expect(regras.lerSalasDeJogo(ANA, salas)).not.toBeNull()
    expect(regras.lerSalasDeJogo(TIGRE, salas)).toBeNull()
    expect(regras.lerSalasDeJogo(ANA, { ...salas, extra: 1 })).toBeNull()
    expect(regras.lerNomesDosJogos(TIGRE, jogos).size).toBe(0)
  })
})

describe('Salas de jogo de Ana', () => {
  test('mostra as salas abertas por Ana com o nome do jogo e a sala em que ela joga', async () => {
    servirSalas()
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    expect(await screen.findByText('Coleta na floresta')).toBeTruthy()
    expect(screen.getByText('Salas de jogo de Ana')).toBeTruthy()
    expect(screen.getByText('Abertas por Ana (2 de 3)')).toBeTruthy()
    expect(screen.getByText('Corrida no espaço')).toBeTruthy()
    expect(screen.getByText('Ana está jogando')).toBeTruthy()
    expect(screen.getByText('Na sala de Tigre Azul 12')).toBeTruthy()
    expect(
      screen.getByText(
        'Ana abre até 3 salas ao mesmo tempo. A sala fecha sozinha 2 minutos depois que todo mundo sai.',
      ),
    ).toBeTruthy()
  })

  test('Encerrar a sala abre a janela e só encerra depois de confirmar', async () => {
    const chamadas = servirSalas()
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Encerrar a sala "Coleta na floresta"' }),
    )
    const janela = screen.getByRole('dialog')
    expect(within(janela).getByText('Encerrar a sala "Coleta na floresta"?')).toBeTruthy()
    expect(
      within(janela).getByText(
        'As 3 pessoas saem da partida agora. O jogo de Ana continua guardado e Ana pode abrir outra sala depois.',
      ),
    ).toBeTruthy()
    expect(chamadas.some((chamada) => chamada.method === 'POST')).toBe(false)
    fireEvent.click(within(janela).getByRole('button', { name: 'Encerrar a sala' }))
    await screen.findByText('Pronto: a sala "Coleta na floresta" foi encerrada.')
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post?.url).toBe(`/api/multiplayer/responsavel/criancas/${ANA}/salas/${COLETA}/encerrar`)
    expect(post?.body).toEqual({})
    expect(screen.queryByText('Coleta na floresta') === null).toBe(true)
  })

  test('Tirar Ana da sala usa a mesma janela, com o texto dela', async () => {
    const chamadas = servirSalas()
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Tirar Ana da sala de Tigre Azul 12' }),
    )
    const janela = screen.getByRole('dialog')
    expect(within(janela).getByText('Tirar Ana da sala de Tigre Azul 12?')).toBeTruthy()
    expect(
      within(janela).getByText('Ana sai da partida agora. Os outros continuam jogando.'),
    ).toBeTruthy()
    // Voltar não faz nada.
    fireEvent.click(within(janela).getByRole('button', { name: 'Voltar' }))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tirar Ana da sala de Tigre Azul 12' }))
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Tirar Ana da sala' }),
    )
    await screen.findByText('Pronto: Ana saiu da sala de Tigre Azul 12.')
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post?.url).toBe(`/api/multiplayer/responsavel/criancas/${ANA}/salas/${TIGRE}/tirar`)
  })

  test('recusa do serviço aparece na janela; nada some da lista', async () => {
    serve((url, method) => {
      if (method === 'POST')
        return Response.json({ error: { code: 'INVITE_INVALID' } }, { status: 404 })
      if (url.endsWith('/studio-games')) return Response.json(jogos)
      return Response.json(salas)
    })
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Encerrar a sala "Coleta na floresta"' }),
    )
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Encerrar a sala' }),
    )
    await screen.findByText('Não deu para encerrar a sala agora. Tente de novo.')
    await waitFor(() => expect(screen.getAllByText('Coleta na floresta').length > 0).toBe(true))
  })

  test('sem as salas (falha), diz que não deu para ler; fechado (404), não aparece', async () => {
    serve(() => Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 }))
    const { unmount } = render(<SalasDeJogo profileId={ANA} name="Ana" />)
    expect(await screen.findByText(/as salas de jogo/)).toBeTruthy()
    unmount()
    const chamadas = serve(() => Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 }))
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    await waitFor(() => expect(chamadas.length).toBe(2))
    await act(async () => {})
    expect(screen.queryByText('Salas de jogo de Ana') === null).toBe(true)
  })
})
