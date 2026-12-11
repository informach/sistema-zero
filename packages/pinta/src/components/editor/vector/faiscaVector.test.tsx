import { beforeEach, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import { createVectorSpriteAsset } from '../../../core/project'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import { PintaApp } from '../../PintaApp'
import { TOOLS } from './vectorTools'

beforeEach(clearIdbMock)

test('o vetor tem Borracha e Balde, com atalhos próprios', () => {
  const ids = TOOLS.map((tool) => tool.id)
  expect(ids).toContain('eraser')
  expect(ids).toContain('fill')
  const atalhos = TOOLS.map((tool) => tool.shortcut)
  expect(new Set(atalhos).size).toBe(atalhos.length)
})

test('na Faísca o trilho mostra Selecionar, Borracha e Balde e a coluna é a paleta', async () => {
  const asset = createVectorSpriteAsset({ name: 'minha-casa', frameSize: 32 })
  render(
    <PintaApp
      persistence={createMemoryPersistence([asset])}
      adapter={{
        presentation: creatorPedagogicalPresentation('pinta', 'faisca'),
        initialAssetId: asset.id,
      }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
  )
  const toolbar = within(screen.getByRole('toolbar', { name: COPY.a11y.tools }))
  for (const name of [COPY.vector.select, COPY.tools.eraser, COPY.tools.fill, COPY.tools.rect])
    expect(toolbar.queryByRole('button', { name }) !== null).toBe(true)
  expect(toolbar.queryByRole('button', { name: COPY.tools.line }) === null).toBe(true)
  // Sem forma escolhida, a barra da Faísca explica o que fazer.
  expect(
    screen.queryByText('Toque numa forma para mudar o tamanho, girar ou copiar.') !== null,
  ).toBe(true)
})
