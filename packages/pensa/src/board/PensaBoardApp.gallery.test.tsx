import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PensaHostAdapter } from '../core/types'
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

function setup(band: AgeBand | null, quadros: readonly unknown[] = QUADROS) {
  const paths: string[] = []
  const adapter: PensaHostAdapter = {
    viewerId: 'fixture',
    mode: 'kids',
    mascotImages: { happy: '/zappy/happy.webp' },
    onOpenGame: mock(),
    onOpenMission: mock(),
    transport: {
      async request<T>(path: string, init?: { method?: string }): Promise<T> {
        paths.push(init?.method && init.method !== 'GET' ? `${init.method} ${path}` : path)
        if (path === '/boards') return quadros as T
        if (init?.method === 'DELETE') return undefined as T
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
  return { paths }
}

describe('Pensa: a tela inicial por faixa', () => {
  test('Faísca: "Minhas ideias" com o Zappy, o "Nova ideia" e os cartões, os recentes primeiro', async () => {
    const { paths } = setup('faisca')
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Castelo' }) !== null).toBe(true),
    )
    expect(screen.getByRole('heading', { name: 'Minhas ideias' })).toBeTruthy()
    expect(screen.getByText('Vamos contar uma ideia?')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Nova ideia' })).toHaveLength(1)
    // O desenho do "Meus Jogos" (16/12/2026): abrir a cópia de um arquivo é o "Importar" da linha
    // do Zappy (o mesmo do Estúdio), e o selo do cabeçalho diz onde as ideias ficam.
    expect(screen.getByRole('button', { name: 'Importar' })).toBeTruthy()
    expect(screen.getByText('Guardado na sua conta')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas, para um adulto' }))
    expect(screen.queryByRole('menuitem', { name: 'Abrir cópia de um quadro' })).toBeNull()
    const titulos = Array.from(document.querySelectorAll('.pz-fx-card__title')).map(
      (title) => title.textContent,
    )
    expect(titulos).toEqual(['Aventura', 'Castelo'])
    fireEvent.click(screen.getByRole('button', { name: 'Abrir Castelo' }))
    await waitFor(() =>
      expect(paths.includes('/boards/00000000-0000-4000-8000-000000000001')).toBe(true),
    )
  })

  test('Faísca: apagar pelo "⋯" do cartão, com Desfazer, e só então o DELETE', async () => {
    const { paths } = setup('faisca')
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Castelo' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas com Castelo, para um adulto' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Apagar esta ideia' }))
    expect(screen.queryByRole('button', { name: 'Abrir Castelo' })).toBeNull()
    expect(screen.getByText('Apagou Castelo')).toBeTruthy()
    expect(paths.some((path) => path.startsWith('DELETE'))).toBe(false)
    // Abrir outra ideia confirma o apagar.
    fireEvent.click(screen.getByRole('button', { name: 'Abrir Aventura' }))
    await waitFor(() =>
      expect(paths.includes('DELETE /boards/00000000-0000-4000-8000-000000000001')).toBe(true),
    )
  })

  test('Explorador: a frase e o "Nova ideia" grande, com os cartões de sempre', async () => {
    setup('explorador')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(screen.getByText('Junte imagens e palavras e ligue suas ideias.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Nova ideia' }).className).toContain(
      'sz-tool-band-start',
    )
    expect(screen.getAllByRole('button', { name: 'Abrir quadro' })).toHaveLength(2)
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
    setup('explorador')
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
      expect(
        screen.queryByText('Ainda não tem ideia guardada. Vamos fazer a primeira?') !== null,
      ).toBe(true),
    )
    expect(screen.getAllByRole('button', { name: 'Nova ideia' })).toHaveLength(2)
    cleanup()
    setup('explorador', [])
    await waitFor(() =>
      expect(screen.queryByText('Toque em Nova ideia para começar o primeiro.') !== null).toBe(
        true,
      ),
    )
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
    for (const band of [
      'explorador',
      'construtor',
      'arquiteto',
      'visionario',
      'realizador',
    ] as const) {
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
