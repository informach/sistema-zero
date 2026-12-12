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

function setup(band: AgeBand | null) {
  const paths: string[] = []
  const adapter: PensaHostAdapter = {
    viewerId: 'fixture',
    mode: 'kids',
    mascotImages: { happy: '/zappy/happy.webp' },
    onOpenGame: mock(),
    onOpenMission: mock(),
    transport: {
      async request<T>(path: string): Promise<T> {
        paths.push(path)
        if (path === '/boards') return QUADROS as T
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
  test('Faísca: o Zappy, o "Guardar uma ideia" enorme e blocos grandes, os recentes primeiro', async () => {
    const { paths } = setup('faisca')
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(screen.getByText('Vamos guardar uma ideia?')).toBeTruthy()
    const guardar = screen.getByRole('button', { name: 'Guardar uma ideia' })
    expect(guardar.className).toContain('sz-tool-band-start--faisca')
    expect(screen.queryByRole('button', { name: /^Nova ideia/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Abrir cópia de um quadro' })).toBeTruthy()
    const blocos = screen.getAllByRole('button', { name: /^Abrir quadro / })
    expect(blocos.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Abrir quadro Aventura',
      'Abrir quadro Castelo',
    ])
    expect(blocos[0]?.closest('.sz-tool-block') !== null).toBe(true)
    fireEvent.click(blocos[1] as HTMLElement)
    await waitFor(() =>
      expect(paths.includes('/boards/00000000-0000-4000-8000-000000000001')).toBe(true),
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
    fireEvent.change(screen.getByRole('combobox', { name: 'Ordenar' }), {
      target: { value: 'antigos' },
    })
    expect(nomes()).toEqual(['Castelo', 'Aventura'])
  })

  test('sem faixa: a galeria de sempre, com o cartão "Nova ideia"', async () => {
    setup(null)
    await waitFor(() => expect(screen.queryByText('Castelo') !== null).toBe(true))
    expect(document.querySelector('.sz-tool-band-intro')).toBeNull()
    expect(screen.getByRole('button', { name: /^Nova ideia/ })).toBeTruthy()
  })
})
