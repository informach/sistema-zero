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

describe('MP-47 (28/12): o prazo de abrir salas e a origem do direito', () => {
  // As datas vêm prontas do Members (a regra da MP-11); a tela só formata em São Paulo.
  const coberto = {
    state: 'covered' as const,
    accessEnd: '2027-03-31T15:00:00.000Z',
    sources: ['family-plan' as const],
  }
  const acabou = {
    state: 'ended' as const,
    endedAt: '2027-01-10T15:00:00.000Z',
    saveUntil: '2027-02-09T15:00:00.000Z',
    openUntil: '2027-04-10T15:00:00.000Z',
    sources: ['school' as const],
  }

  test('com o direito: o prazo completo e a origem; sem prazo, só a origem', () => {
    expect(regras.frasesDoDireito(coberto, 'Ana')).toEqual([
      'Pode abrir salas até 31/03/2027, pelo plano da família.',
    ])
    expect(regras.frasesDoDireito({ ...coberto, accessEnd: null }, 'Ana')).toEqual([
      'Pode abrir salas pelo plano da família.',
    ])
    expect(
      regras.frasesDoDireito({ ...coberto, sources: ['family-plan', 'school', 'invite'] }, 'Ana'),
    ).toEqual([
      'Pode abrir salas até 31/03/2027, pelo plano da família, pela escola e por um convite.',
    ])
  })

  test('depois do fim: salas encerradas, os jogos guardados e as duas carências', () => {
    expect(regras.frasesDoDireito(acabou, 'Ana', new Date('2027-01-20T12:00:00.000Z'))).toEqual([
      'Salas encerradas em 10/01. Os jogos ficam guardados até 10/04.',
      'Até 09/02, Ana ainda pode salvar mudanças nos jogos.',
      'O direito vinha pela escola.',
    ])
    expect(regras.frasesDoDireito(acabou, 'Ana', new Date('2027-03-01T12:00:00.000Z'))).toEqual([
      'Salas encerradas em 10/01. Os jogos ficam guardados até 10/04.',
      'Desde 09/02, os jogos abrem só para ver e baixar.',
      'O direito vinha pela escola.',
    ])
    expect(regras.frasesDoDireito(acabou, 'Ana', new Date('2027-05-01T12:00:00.000Z'))).toEqual([
      'Salas encerradas em 10/01. Os jogos ficaram guardados até 10/04.',
      'O direito vinha pela escola.',
    ])
  })

  test('sem fonte, sem resposta do Members ou serviço antigo: nada; nunca "pais" nem travessão', () => {
    expect(regras.frasesDoDireito({ state: 'none' }, 'Ana')).toEqual([])
    expect(regras.frasesDoDireito(null, 'Ana')).toEqual([])
    expect(regras.frasesDoDireito(undefined, 'Ana')).toEqual([])
    const todas = [
      ...regras.frasesDoDireito(coberto, 'Ana'),
      ...regras.frasesDoDireito(acabou, 'Ana', new Date('2027-01-20T12:00:00.000Z')),
      ...Object.values(regras.ORIGEM_DO_DIREITO),
    ].join(' ')
    expect(/\bpais\b/i.test(todas)).toBe(false)
    expect(todas.includes('—')).toBe(false)
  })

  test('o cartão mostra o prazo que o serviço mandou, antes das salas', async () => {
    serve((url) => {
      if (url.endsWith('/studio-games')) return Response.json(jogos)
      return Response.json({ ...salas, rights: coberto })
    })
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    expect(
      await screen.findByText('Pode abrir salas até 31/03/2027, pelo plano da família.'),
    ).toBeTruthy()
    expect(screen.getByText('Abertas por Ana (2 de 3)')).toBeTruthy()
  })

  test('MP-47 (29/12): com o nome guardado, "pelo convite de Pedro"; sem ele, "por um convite"', () => {
    const convite = {
      ...coberto,
      sources: ['invite' as const],
      inviterFirstName: 'Pedro',
    }
    expect(regras.frasesDoDireito(convite, 'Ana')).toEqual([
      'Pode abrir salas até 31/03/2027, pelo convite de Pedro.',
    ])
    expect(
      regras.frasesDoDireito({ ...convite, sources: ['family-plan', 'invite'] }, 'Ana'),
    ).toEqual(['Pode abrir salas até 31/03/2027, pelo plano da família e pelo convite de Pedro.'])
    expect(
      regras.frasesDoDireito(
        { ...acabou, sources: ['invite'], inviterFirstName: 'Pedro' },
        'Ana',
        new Date('2027-05-01T12:00:00.000Z'),
      ),
    ).toEqual([
      'Salas encerradas em 10/01. Os jogos ficaram guardados até 10/04.',
      'O direito vinha pelo convite de Pedro.',
    ])
    // A concessão antiga, sem nome: a frase de antes.
    expect(regras.frasesDoDireito({ ...coberto, sources: ['invite'] }, 'Ana')).toEqual([
      'Pode abrir salas até 31/03/2027, por um convite.',
    ])
    // Nome fora da régua que chegasse por outro caminho não aparece: vira "por um convite".
    for (const nome of [
      '',
      '   ',
      'Pe\u0000dro',
      '\u202ePedro',
      'ana@example.invalid',
      '+5511999999999',
    ])
      expect(regras.frasesDoDireito({ ...convite, inviterFirstName: nome }, 'Ana').join(' ')).toBe(
        'Pode abrir salas até 31/03/2027, por um convite.',
      )
    const frase = regras.frasesDoDireito(convite, 'Ana').join(' ')
    expect(/\bpais\b/i.test(frase)).toBe(false)
    expect(frase.includes('—')).toBe(false)
  })

  test('MP-47 (29/12): o cartão mostra o nome de quem convidou que o serviço mandou', async () => {
    serve((url) => {
      if (url.endsWith('/studio-games')) return Response.json(jogos)
      return Response.json({
        ...salas,
        rights: { ...coberto, sources: ['invite'], inviterFirstName: 'Pedro' },
      })
    })
    render(<SalasDeJogo profileId={ANA} name="Ana" />)
    expect(
      await screen.findByText('Pode abrir salas até 31/03/2027, pelo convite de Pedro.'),
    ).toBeTruthy()
  })

  test('com o Members fora (rights null), o cartão segue sem prazo', async () => {
    serve((url) => {
      if (url.endsWith('/studio-games')) return Response.json(jogos)
      return Response.json({ ...salas, rights: null })
    })
    const { container } = render(<SalasDeJogo profileId={ANA} name="Ana" />)
    expect(await screen.findByText('Abertas por Ana (2 de 3)')).toBeTruthy()
    expect(container.querySelector('[data-prazo-das-salas]') === null).toBe(true)
  })
})
