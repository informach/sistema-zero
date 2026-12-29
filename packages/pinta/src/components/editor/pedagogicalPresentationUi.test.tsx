import { afterEach, beforeEach, expect, test } from 'bun:test'
import { FAIXA_NO_PIXEL, INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { COPY } from '../../core/copy'
import { createPixelSpriteAsset, createVectorSpriteAsset } from '../../core/project'
import { createMemoryPersistence } from '../../state/memoryPersistence'
import { clearIdbMock } from '../../testing/idbMock'
import { PintaApp } from '../PintaApp'
import type { MapLevel } from './mapTools/mapLevels'
import { MapLevelSelect } from './TilemapPanels'

beforeEach(clearIdbMock)

// Os testes do vetor na caixa comum usam o Inventor do passo A (sem a tela própria dele); com o
// passo B, o vetor do Inventor abre no editor da faixa (`inventorEditorUi.test.tsx`).
// O pixel daqui é o do editor comum: com `FAIXA_NO_PIXEL` ele abre a casca da faixa
// (`faisca/pixel/faiscaPixelEditorUi.test.tsx`).
const inventorPublicado = INVENTOR_FORMATO.grava
const noPixelPublicado = FAIXA_NO_PIXEL.liga
beforeEach(() => {
  INVENTOR_FORMATO.grava = false
  FAIXA_NO_PIXEL.liga = false
})
afterEach(() => {
  INVENTOR_FORMATO.grava = inventorPublicado
  FAIXA_NO_PIXEL.liga = noPixelPublicado
})

test('mapa adapta a faixa automaticamente e conserva a expansão durante a edição', () => {
  function MapOptions({ band }: { band: 'faisca' | 'inventor' }) {
    const [level, setLevel] = useState<MapLevel>('advanced')
    return (
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('pinta', band)}>
        <MapLevelSelect level={level} onChange={(next) => setLevel(next)} />
        <output aria-label="Opções do mapa">{level}</output>
      </CreatorPresentationProvider>
    )
  }
  const view = render(<MapOptions band="faisca" />)
  expect(screen.getByLabelText('Opções do mapa').textContent).toBe('start')
  fireEvent.click(screen.getByRole('button', { name: 'Mais opções do mapa' }))
  expect(screen.getByLabelText('Opções do mapa').textContent).toBe('advanced')
  view.rerender(<MapOptions band="faisca" />)
  expect(screen.getByLabelText('Opções do mapa').textContent).toBe('advanced')
  view.rerender(<MapOptions band="inventor" />)
  expect(screen.queryByRole('combobox') === null).toBe(true)
  expect(screen.getByLabelText('Opções do mapa').textContent).toBe('advanced')
})

// O vetor da Faísca (16/12/2026), o do Explorador e o do Construtor (17/12/2026) abrem no editor
// próprio da faixa, sem "Mais ferramentas": o vetor segue coberto pelo Inventor, que mantém a caixa.
for (const [kind, band] of [
  ['pixel', 'faisca'],
  ['vector', 'inventor'],
] as const) {
  test(`${kind}: descobrir e recolher preserva o instrumento escolhido e o documento`, async () => {
    const asset =
      kind === 'pixel'
        ? createPixelSpriteAsset({ name: 'minha-obra', frameSize: 32 })
        : createVectorSpriteAsset({ name: 'minha-obra', frameSize: 32 })
    const persistence = createMemoryPersistence([asset])
    render(
      <PintaApp
        persistence={persistence}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', band),
          initialAssetId: asset.id,
        }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    const toolbar = within(screen.getByRole('toolbar', { name: COPY.a11y.tools }))
    const lineName = COPY.tools.line
    expect(toolbar.queryByRole('button', { name: lineName }) === null).toBe(true)
    fireEvent.click(toolbar.getByRole('button', { name: 'Mais ferramentas' }))
    fireEvent.click(toolbar.getByRole('button', { name: lineName }))
    fireEvent.click(toolbar.getByRole('button', { name: 'Recolher ferramentas' }))
    expect(toolbar.getByRole('button', { name: lineName }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(toolbar.getByRole('button', { name: lineName }).textContent?.includes(lineName)).toBe(
      true,
    )
    expect((await persistence.listAllAssets()).find((item) => item.id === asset.id)).toEqual(asset)
  })
}

test('Mais ferramentas não revela instrumento negado pela aula', async () => {
  const asset = createPixelSpriteAsset({ name: 'aula', frameSize: 32 })
  render(
    <PintaApp
      persistence={createMemoryPersistence([asset])}
      adapter={{
        presentation: creatorPedagogicalPresentation('pinta', 'explorador'),
        initialAssetId: asset.id,
        allowTools: ['pencil', 'eraser'],
      }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
  )
  const toolbar = within(screen.getByRole('toolbar', { name: COPY.a11y.tools }))
  fireEvent.click(toolbar.getByRole('button', { name: 'Mais ferramentas' }))
  expect(toolbar.queryByRole('button', { name: COPY.tools.line }) === null).toBe(true)
  // "Botões maiores" usa o toque da faixa que o host põe no <html> (56px sem host com faixa).
  expect(toolbar.getByRole('button', { name: COPY.tools.pencil }).style.minHeight).toBe(
    'var(--fx-toque, 56px)',
  )
})

test('Desenhar começa uma obra vazia sem exigir nome, tema ou escolha técnica (só personagem ou cenário)', async () => {
  const persistence = createMemoryPersistence()
  render(
    <PintaApp
      persistence={persistence}
      adapter={{ presentation: creatorPedagogicalPresentation('pinta', 'faisca') }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /^Desenhar/ }) !== null).toBe(true),
  )
  fireEvent.click(screen.getByRole('button', { name: /^Desenhar/ }))
  // A pergunta da Faísca (17/12/2026): personagem ou cenário, com figura e palavra.
  fireEvent.click(await screen.findByRole('button', { name: /^Cenário/ }))
  fireEvent.click(await screen.findByRole('button', { name: 'Começar' }))
  // O desenho vetorial da Faísca abre no editor da faixa (o trilho "Instrumentos").
  await waitFor(() =>
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
  )
  const saved = await persistence.listAllAssets()
  expect(saved.length).toBe(1)
  // O cenário nasce "meu-cenario" (19/12/2026, decisão dela: a galeria mostra "meu cenário").
  expect(saved[0]?.name).toBe('meu-cenario')
  expect(saved[0]?.kind).toBe('vector-background')
  if (saved[0]?.kind === 'vector-background') expect(saved[0].shapes).toEqual([])
})
