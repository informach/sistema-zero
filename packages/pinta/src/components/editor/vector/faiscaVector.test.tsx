import { afterEach, beforeEach, expect, test } from 'bun:test'
import { FAIXA_NA_AULA, INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import { createVectorBackgroundAsset, createVectorSpriteAsset } from '../../../core/project'
import { PintaLesson } from '../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import { PintaApp } from '../../PintaApp'
import { TOOLS, vectorToolsForBand } from './vectorTools'

beforeEach(clearIdbMock)

// Os testes do vetor na caixa comum usam o Inventor do passo A (sem a tela própria dele); com o
// passo B, o vetor do Inventor abre no editor da faixa (`inventorEditorUi.test.tsx`).
const inventorPublicado = INVENTOR_FORMATO.grava
// A montagem simplificada do Explorador vale no bloco de aula só com `FAIXA_NA_AULA` desligado
// (17/12/2026); ligado, a aula abre a tela da faixa (testado abaixo e em `exploradorEditorUi`).
const naAulaPublicado = FAIXA_NA_AULA.liga
beforeEach(() => {
  INVENTOR_FORMATO.grava = false
  FAIXA_NA_AULA.liga = false
})
afterEach(() => {
  INVENTOR_FORMATO.grava = inventorPublicado
  FAIXA_NA_AULA.liga = naAulaPublicado
})

test('Borracha e Balde do vetor são só da Faísca, com atalhos próprios', () => {
  const faisca = vectorToolsForBand(true).map((tool) => tool.id)
  expect(faisca).toContain('eraser')
  expect(faisca).toContain('fill')
  const outras = vectorToolsForBand(false).map((tool) => tool.id)
  expect(outras).not.toContain('eraser')
  expect(outras).not.toContain('fill')
  expect(outras).toHaveLength(TOOLS.length - 2)
  const atalhos = TOOLS.map((tool) => tool.shortcut)
  expect(new Set(atalhos).size).toBe(atalhos.length)
})

test('na Faísca o vetor abre no editor da faixa: Lápis, Balde e Apagar no trilho', async () => {
  // Desde 16/12/2026 o desenho vetorial da Faísca abre no `FaiscaVectorEditor` (o trilho de seis
  // instrumentos do canvas); a caixa de ferramentas e a barra da seleção ficam para as outras
  // faixas. Os testes do editor novo moram em `editor/faisca/faiscaEditorUi.test.tsx`.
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
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
  )
  const trilho = within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
  for (const name of ['Lápis', 'Balde', 'Apagar', 'Mexer'])
    expect(trilho.queryByRole('button', { name }) !== null).toBe(true)
  expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) === null).toBe(true)
})

test('fora da Faísca o trilho vetorial não ganha Borracha nem Balde', async () => {
  // Desde 17/12/2026 o vetor do Explorador e o do Construtor também abrem no editor da faixa (com
  // o Balde e o Apagar no trilho); a caixa comum fica com o Inventor em diante.
  const asset = createVectorSpriteAsset({ name: 'outra-faixa', frameSize: 32 })
  render(
    <PintaApp
      persistence={createMemoryPersistence([asset])}
      adapter={{
        presentation: creatorPedagogicalPresentation('pinta', 'inventor'),
        initialAssetId: asset.id,
      }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
  )
  const toolbar = within(screen.getByRole('toolbar', { name: COPY.a11y.tools }))
  expect(toolbar.queryByRole('button', { name: COPY.tools.eraser }) === null).toBe(true)
  expect(toolbar.queryByRole('button', { name: COPY.tools.fill }) === null).toBe(true)
})

// A montagem simplificada do Explorador (16/12/2026) segue valendo no BLOCO DE AULA com
// `FAIXA_NA_AULA` desligado: fora dele o vetor do Explorador abre no editor da faixa (17/12/2026,
// `exploradorEditorUi.test.tsx`).
test('na aula do Explorador a barra é a de toque e a prévia dos quadros é Ver mexer', async () => {
  const asset = createVectorSpriteAsset({ name: 'gato-pulando', frameSize: 32 })
  render(
    <PintaLesson
      initialAsset={asset}
      presentation={creatorPedagogicalPresentation('pinta', 'explorador')}
    />,
  )
  await waitFor(() =>
    expect(
      screen.queryByText('Toque numa forma para mudar o tamanho, girar ou copiar.') !== null,
    ).toBe(true),
  )
  // A prévia dos quadros se chama "Ver mexer"; as camadas (quando a criança as abre em Mais
  // ferramentas) se chamam "Partes".
  const texto = document.body.textContent ?? ''
  expect(texto.includes('Ver mexer')).toBe(true)
  expect(texto.includes(COPY.animation.preview)).toBe(false)
  expect(texto.includes(COPY.layers.title)).toBe(false)
})

test('com FAIXA_NA_AULA ligado, a aula do Explorador abre a tela da faixa, sem a caixa comum', async () => {
  FAIXA_NA_AULA.liga = true
  render(
    <PintaLesson
      initialAsset={createVectorSpriteAsset({ name: 'gato-pulando', frameSize: 32 })}
      presentation={creatorPedagogicalPresentation('pinta', 'explorador')}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
  )
  expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) === null).toBe(true)
  expect(document.querySelector('[data-pin-faixa="explorador"]') !== null).toBe(true)
})

/** Um cenário com uma forma: sem forma o painel das camadas não aparece em faixa nenhuma. */
function comUmaForma() {
  return {
    ...createVectorBackgroundAsset({ name: 'campo', width: 64, height: 64 }),
    shapes: [makeRect({ x: 4, y: 4 }, { x: 30, y: 30 }, DEFAULT_STYLE)],
  }
}

test('na aula do Explorador as Partes só aparecem quando a criança as abre em Mais ferramentas', async () => {
  const asset = comUmaForma()
  render(
    <PintaLesson
      initialAsset={asset}
      presentation={creatorPedagogicalPresentation('pinta', 'explorador')}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
  )
  const partes = () => document.querySelector('section[aria-label="Partes"]') !== null
  const toolbar = within(screen.getByRole('toolbar', { name: COPY.a11y.tools }))
  expect(partes()).toBe(false)
  expect(toolbar.queryByRole('button', { name: 'Partes' }) === null).toBe(true)
  fireEvent.click(toolbar.getByRole('button', { name: 'Mais ferramentas' }))
  fireEvent.click(toolbar.getByRole('button', { name: 'Partes' }))
  await waitFor(() => expect(partes()).toBe(true))
  expect(toolbar.getByRole('button', { name: 'Partes' }).getAttribute('aria-pressed')).toBe('true')
  // Recolher a caixa não fecha as Partes: quem fecha é o mesmo botão.
  fireEvent.click(toolbar.getByRole('button', { name: 'Recolher ferramentas' }))
  expect(partes()).toBe(true)
  fireEvent.click(toolbar.getByRole('button', { name: 'Mais ferramentas' }))
  fireEvent.click(toolbar.getByRole('button', { name: 'Partes' }))
  await waitFor(() => expect(partes()).toBe(false))
})

test('do Inventor em diante as camadas continuam na coluna, sem o botão Partes', async () => {
  const asset = comUmaForma()
  render(
    <PintaApp
      persistence={createMemoryPersistence([asset])}
      adapter={{
        presentation: creatorPedagogicalPresentation('pinta', 'inventor'),
        initialAssetId: asset.id,
      }}
    />,
  )
  await waitFor(() =>
    expect(document.querySelector(`section[aria-label="${COPY.layers.title}"]`) !== null).toBe(
      true,
    ),
  )
  const toolbar = within(screen.getByRole('toolbar', { name: COPY.a11y.tools }))
  fireEvent.click(toolbar.getByRole('button', { name: 'Mais ferramentas' }))
  expect(toolbar.queryByRole('button', { name: 'Partes' }) === null).toBe(true)
})
