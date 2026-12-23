import { afterEach, expect, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, render } from '@testing-library/react'
import { FaiscaTrilha } from '../src/components/kids/faisca/faisca-trilha'

afterEach(cleanup)

const item = (id: string, done = false) => ({
  id,
  slug: id,
  title: `Curso ${id}`,
  subtitle: null,
  coverImageUrl: null,
  kind: 'course' as const,
  ageBand: 'inventor' as const,
  done,
  lessons: { done: 0, total: 3 },
  activity: null,
})

const trilha = (items: ReturnType<typeof item>[]) =>
  ({
    id: 't',
    name: 'Criação de Jogos · Inventor',
    objective: 'Investigue uma parte de cada vez.',
    areaSlug: 'criacao-de-jogos',
    ageBand: 'inventor',
    goals: [],
    done: items.filter((i) => i.done).length,
    total: items.length,
    items,
  }) as unknown as LearnerTrackView

test('Inventor: banner roxo e a etapa de agora com o anel e o selo', () => {
  const view = render(
    <FaiscaTrilha
      track={trilha([item('um', true), item('dois'), item('tres')])}
      viewerId="v"
      readOnly
      compacta
      inventor
      passos={['Divida a ideia em partes.']}
    />,
  )
  const banner = view.getByRole('region', { name: 'Trilha Criação de Jogos · Inventor' })
  expect(banner.getAttribute('style')?.includes('#6b3fd1')).toBe(true)
  const agora = view.getByRole('link', { name: /Curso dois/ })
  expect(agora.getAttribute('aria-current')).toBe('step')
  expect(agora.querySelector('.trilha-selo.jogando [data-anel-atual]')).toBeTruthy()
  expect(agora.textContent).not.toContain('Etapa 2')
  expect(agora.getAttribute('aria-haspopup')).toBe('dialog')
})

test('sem unidades na leitura, nenhum baú de enfeite (o baú é sempre o da unidade)', () => {
  for (const inventor of [true, false]) {
    const view = render(
      <FaiscaTrilha
        track={trilha([item('um', true)])}
        viewerId="v"
        readOnly
        compacta
        inventor={inventor}
      />,
    )
    expect(view.queryByText(/Baú da trilha/) === null).toBe(true)
    view.unmount()
  }
})
