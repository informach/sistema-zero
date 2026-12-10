import { afterEach, expect, mock, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { TrackExplorer } from '../src/components/kids/band-tracks/track-explorer'
import { learningTrack } from './fixtures/learning-track'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

test('as sete apresentações oferecem a mesma sequência curricular sem inventar travas', () => {
  for (const band of AGE_BANDS) {
    const track = learningTrack()
    const view = render(<TrackExplorer viewerId="perfil" track={track} band={band} readOnly />)
    const expected =
      kidsLearningGuidance(band).view === 'list'
        ? 7
        : Math.min(7, kidsLearningGuidance(band).visible)
    expect(view.getAllByRole('link')).toHaveLength(expected)
    expect(view.queryByText(/trancad|bloquead|vidas|sequência perdida/i)).toBeNull()
    expect(view.getAllByRole('link')[0]?.getAttribute('href')).toContain(
      encodeURIComponent(`trilha-${track.id}`),
    )
    cleanup()
  }
})
test('Faísca vê mais etapas quando quiser e pode abrir uma etapa posterior', () => {
  const view = render(
    <TrackExplorer viewerId="perfil" track={learningTrack()} band="faisca" readOnly />,
  )
  expect(view.queryByText('Proposta 7')).toBeNull()
  fireEvent.click(view.getByRole('button', { name: /Ver mais etapas/ }))
  fireEvent.click(view.getByRole('button', { name: /Ver mais etapas/ }))
  expect(view.getByRole('link', { name: 'Começar: Proposta 7' }).getAttribute('href')).toContain(
    '/cursos/curso-6',
  )
})
test('troca salva apenas a preferência com guarda do perfil e informa falha sem apagar a escolha local', async () => {
  const calls: RequestInit[] = []
  globalThis.fetch = Object.assign(
    mock(async (_input: string | URL | Request, options?: RequestInit) => {
      calls.push(options ?? {})
      return new Response('{}', { status: 503 })
    }),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(<TrackExplorer viewerId="perfil-a" track={learningTrack()} band="faisca" />)
  fireEvent.click(view.getByRole('button', { name: 'Lista' }))
  await waitFor(() =>
    expect(view.getByRole('status').textContent).toContain('Não conseguimos guardar'),
  )
  expect(view.getAllByRole('link')).toHaveLength(7)
  expect(calls[0]?.headers).toEqual({
    'content-type': 'application/json',
    'x-sz-viewer': 'perfil-a',
  })
  expect(JSON.parse(String(calls[0]?.body))).toEqual({
    platform: { version: 1, trackView: 'list' },
  })
})
test('suporte somente leitura pode experimentar a visualização sem escrita', () => {
  globalThis.fetch = Object.assign(
    mock(async () => {
      throw new Error('Não deveria escrever')
    }),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(
    <TrackExplorer viewerId="perfil" track={learningTrack()} band="faisca" readOnly />,
  )
  fireEvent.click(view.getByRole('button', { name: 'Lista' }))
  expect(globalThis.fetch).not.toHaveBeenCalled()
  expect(view.getAllByRole('link')).toHaveLength(7)
})
