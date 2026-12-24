import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PensaHostAdapter } from '../core/types'
import { faiscaStarterBoard } from './faiscaStarterBoard'
import { PensaBoardApp } from './PensaBoardApp'

/**
 * A tela inicial do quadro livre por faixa (11/12/2026): só a apresentação muda. Abrir um quadro,
 * abrir uma cópia e começar uma ideia nova seguem em todas as faixas.
 */
afterEach(cleanup)

const QUADROS = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    title: 'Castelo',
    revision: 1,
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    title: 'Aventura',
    revision: 2,
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
]

function setup(
  band: AgeBand | null,
  quadros: readonly unknown[] = QUADROS,
  extra: Partial<PensaHostAdapter> = {},
) {
  const paths: string[] = []
  const bodies: unknown[] = []
  const adapter: PensaHostAdapter = {
    ...extra,
    viewerId: 'fixture',
    mode: 'kids',
    mascotImages: { happy: '/zappy/happy.webp' },
    onOpenGame: mock(),
    onOpenMission: mock(),
    transport: {
      async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
        paths.push(init?.method && init.method !== 'GET' ? `${init.method} ${path}` : path)
        if (path === '/boards') return quadros as T
        if (init?.method === 'DELETE') return undefined as T
        if (extra.ideaMarks && path.startsWith('/boards/')) {
          const id = path.slice('/boards/'.length)
          const view = {
            id,
            revision: 1,
            updatedAt: '2026-12-10T10:00:00.000Z',
            document: faiscaStarterBoard(),
          }
          if (init?.method !== 'PUT') return view as T
          bodies.push(init.body)
          return { board: view, conflict: false } as T
        }
        throw Error('offline')
      },
    },
  }
  render(
    <PensaBoardApp
      adapter={adapter}
      presentation={creatorPedagogicalPresentation('pensa', band)}
      aiAllowed={false}
    />,
  )
  return { paths, bodies }
}

describe('Pensa: a tela inicial por faixa', () => {
  test('Faísca: "Minhas ideias" com o Zappy, o Continuar e os ladrilhos, os recentes primeiro', async () => {
    const { paths } = setup('faisca')
    await waitFor(() =>
      expect(document.querySelector('[data-pz-faisca-ideia]') !== null).toBe(true),
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Minhas ideias' })).toBeTruthy()
    expect(
      screen.getByText('Toque numa ideia para continuar a história. Ou comece uma nova!'),
    ).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Nova ideia' })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Começar de uma história' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Importar/ })).toBeNull()
    expect(screen.getByText('Guardado na sua conta')).toBeTruthy()
    // O Continuar é a mais nova.
    expect(screen.getByRole('heading', { level: 2, name: 'Aventura' })).toBeTruthy()
    const ids = Array.from(document.querySelectorAll('[data-pz-faisca-ideia]')).map((li) =>
      li.getAttribute('data-pz-faisca-ideia'),
    )
    expect(ids).toEqual([QUADROS[1]?.id ?? null, QUADROS[0]?.id ?? null])
    fireEvent.click(screen.getByRole('button', { name: 'Castelo' }))
    await waitFor(() =>
      expect(paths.includes('/boards/00000000-0000-4000-8000-000000000001')).toBe(true),
    )
  })

  test('Faísca: "Tirar daqui" pelo "⋯", com Desfazer, e só então o DELETE', async () => {
    const { paths } = setup('faisca')
    await waitFor(() =>
      expect(document.querySelector('[data-pz-faisca-ideia]') !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas para Castelo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirar daqui' }))
    expect(screen.queryByRole('button', { name: 'Castelo' })).toBeNull()
    expect(screen.getByText('Tirei esta ideia daqui.')).toBeTruthy()
    expect(paths.some((path) => path.startsWith('DELETE'))).toBe(false)
    // Abrir outra ideia confirma o tirar.
    fireEvent.click(screen.getByRole('button', { name: 'Aventura' }))
    await waitFor(() =>
      expect(paths.includes('DELETE /boards/00000000-0000-4000-8000-000000000001')).toBe(true),
    )
  })

  test('Faísca: "Começar de uma história" cria a ideia já com as cinco partes', async () => {
    const { paths } = setup('faisca')
    await waitFor(() =>
      expect(document.querySelector('[data-pz-faisca-ideia]') !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Começar de uma história' }))
    const janela = screen.getByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: /^O sapo na lagoa/ }))
    fireEvent.click(within(janela).getByRole('button', { name: 'Começar com o sapo na lagoa' }))
    // Gravada na hora (não é rascunho): a história pronta já é uma ideia.
    await waitFor(() => expect(paths.some((path) => path.startsWith('PUT /boards/'))).toBe(true))
  })

  test('Explorador (24/12/2026): "Minhas ideias" com o Continuar, os começos e a mais nova primeiro', async () => {
    const { paths } = setup('explorador')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Continuar Aventura' }) !== null).toBe(true),
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Minhas ideias' })).toBeTruthy()
    expect(document.querySelector('.sz-tool-bands') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar Aventura' }))
    await waitFor(() => expect(paths.includes(`/boards/${QUADROS[1]?.id}`)).toBe(true))
  })

  test('Construtor: "Na sua faixa: Com o Zappy", a tabela e o "Ordenar"', async () => {
    setup('construtor')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(screen.getByText('Na sua faixa: Com o Zappy')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Novo projeto' })).toBeTruthy()
    const tabela = screen.getByRole('list', { name: 'Meus quadros' })
    const nomes = () =>
      within(tabela)
        .getAllByRole('listitem')
        .map((li) => li.querySelector('.sz-tool-row__name')?.textContent)
    expect(nomes()).toEqual(['Aventura', 'Castelo'])
    // O "Ordenar" é a Escolha da faixa (C3): três botões, sem lista nativa.
    expect(screen.queryByRole('combobox', { name: 'Ordenar' })).toBeNull()
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Ordenar' })).getByRole('button', {
        name: 'Mais antigos',
      }),
    )
    expect(nomes()).toEqual(['Castelo', 'Aventura'])
  })

  test('a galeria na casca comum das outras ferramentas (sz-tool-bands)', async () => {
    setup('construtor')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(document.querySelector('.pz-screen')?.className).toContain('sz-tool-bands')
  })

  test('Arquiteto: o cartão "Nova ideia" vira o ÚNICO começo, "+ Nova ideia"', async () => {
    setup('arquiteto')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    const comecos = screen.getAllByRole('button', { name: /Nova ideia/ })
    expect(comecos).toHaveLength(1)
    expect(comecos[0]?.className).toContain('sz-tool-pill--primary')
    expect(document.querySelector('.pz-board__new')).toBeNull()
    expect(screen.getByRole('button', { name: 'Abrir cópia de um quadro' })).toBeTruthy()
  })

  test('Visionário: o portfólio com a revisão guardada de cada quadro (dado da lista)', async () => {
    setup('visionario')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(document.querySelector('.sz-tool-grid--portfolio')).toBeTruthy()
    expect(screen.getByText('1 versão')).toBeTruthy()
    expect(screen.getByText('2 versões')).toBeTruthy()
    expect(screen.queryByText('Publicado')).toBeNull()
  })

  test('Realizador: a tabela (Nome, Mudou e a versão) com o "Ordenar" na linha', async () => {
    setup('realizador')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    const tabela = screen.getByRole('list', { name: 'Meus quadros' })
    expect(within(tabela).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('group', { name: 'Ordenar' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Nova ideia/ })).toHaveLength(1)
  })

  test('sem quadros: o estado vazio cita o único começo (Zappy até o Inventor, texto depois)', async () => {
    setup('faisca', [])
    await waitFor(() =>
      expect(screen.queryByText('Vamos contar a sua primeira ideia?') !== null).toBe(true),
    )
    expect(screen.getAllByRole('button', { name: 'Nova ideia' })).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull()
    cleanup()
    setup('explorador', [])
    await waitFor(() =>
      expect(screen.queryByRole('heading', { level: 1, name: 'Minhas ideias' }) !== null).toBe(
        true,
      ),
    )
    expect(document.querySelector('.sz-tool-empty--zappy')).toBeNull()
    cleanup()
    setup('visionario', [])
    await waitFor(() =>
      expect(screen.queryByText('Crie o primeiro quadro em Nova ideia.') !== null).toBe(true),
    )
    expect(document.querySelector('.sz-tool-empty--zappy')).toBeNull()
  })

  test('Marco C (C3b): a miniatura desenhada do quadro em todas as faixas; sem ela, o ícone', async () => {
    const miniatura =
      'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E'
    // A Faísca desenha a capa com o Quem e o Onde do resumo (FaiscaGallery), não a miniatura.
    // O Explorador mostra os três quadros da ideia (ExploradorIdeasGallery), lidos do documento.
    for (const band of ['construtor', 'arquiteto', 'visionario', 'realizador'] as const) {
      setup(band, [{ ...QUADROS[0], thumb: miniatura }, QUADROS[1]])
      await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
      const imagens = document.querySelectorAll('img[data-miniatura-do-quadro]')
      expect([band, imagens.length]).toEqual([band, 1])
      expect(imagens[0]?.getAttribute('src')).toBe(miniatura)
      cleanup()
    }
  })

  test('sem faixa: a galeria de sempre, com o cartão "Nova ideia"', async () => {
    setup(null)
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(document.querySelector('.sz-tool-band-intro')).toBeNull()
    expect(screen.getByRole('button', { name: /^Nova ideia/ })).toBeTruthy()
  })
})

describe('Pensa da Faísca: as marcas das ideias (lote 3)', () => {
  const CASTELO = QUADROS[0]?.id ?? ''
  const AVENTURA = QUADROS[1]?.id ?? ''
  function marcas(estado: {
    removed?: { id: string; itemId: string; expiresAt: string }[]
    renames?: { id: string; itemId: string; name: string }[]
  }) {
    const gravadas: Array<[string, string]> = []
    const resolvidas: Array<[string, string]> = []
    return {
      gravadas,
      resolvidas,
      ideaMarks: {
        list: async () => ({
          checkedAt: '2026-12-19T10:00:00.000Z',
          removed: estado.removed ?? [],
          renames: estado.renames ?? [],
        }),
        remove: async (itemId: string, name: string) => {
          gravadas.push([itemId, name])
        },
        resolve: async (markId: string, resolution: 'deleted' | 'applied') => {
          resolvidas.push([markId, resolution])
        },
      },
    }
  }
  const ideias = () =>
    Array.from(document.querySelectorAll('[data-pz-faisca-ideia]')).map((li) =>
      li.getAttribute('data-pz-faisca-ideia'),
    )

  test('a tirada some da galeria', async () => {
    const { ideaMarks } = marcas({
      removed: [{ id: 'm1', itemId: CASTELO, expiresAt: '2027-01-18T10:00:00.000Z' }],
    })
    setup('faisca', QUADROS, { ideaMarks })
    await waitFor(() => expect(ideias()).toEqual([AVENTURA]))
  })

  test('"Tirar daqui" guarda a marca, sem o DELETE', async () => {
    const { ideaMarks, gravadas } = marcas({})
    const { paths } = setup('faisca', QUADROS, { ideaMarks })
    await waitFor(() => expect(ideias()).toHaveLength(2))
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas para Castelo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirar daqui' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fechar o aviso' }))
    await waitFor(() => expect(gravadas).toEqual([[CASTELO, 'Castelo']]))
    expect(paths.some((path) => path.startsWith('DELETE'))).toBe(false)
    expect(ideias()).toEqual([AVENTURA])
  })

  test('o nome novo do responsável é gravado e confirmado', async () => {
    const { ideaMarks, resolvidas } = marcas({
      renames: [{ id: 'm2', itemId: CASTELO, name: '  O castelo   do dragão ' }],
    })
    const { bodies } = setup('faisca', QUADROS, { ideaMarks })
    await waitFor(() => expect(resolvidas).toEqual([['m2', 'applied']]))
    const corpo = bodies[0] as { document: { title: string } }
    expect(corpo.document.title).toBe('O castelo do dragão')
  })
})
