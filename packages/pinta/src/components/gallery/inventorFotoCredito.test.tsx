/**
 * O "Trazer foto" do Inventor (17/12/2026): a galeria fica como é, mas na faixa EXATA do Inventor
 * e com `INVENTOR_FORMATO.grava` a foto pede o crédito ("de onde veio") e o guarda no `credits` do
 * desenho criado. O happy-dom não decodifica imagens: o decoder é substituído na fronteira.
 */
import { afterAll, afterEach, beforeAll, beforeEach, expect, mock, test } from 'bun:test'
import { INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { COPY } from '../../core/copy'
import { clearIdbMock } from '../../testing/idbMock'

mock.module('../../import/decodeImage', () => ({
  IMPORT_ACCEPT: 'image/png,image/jpeg,image/webp',
  MAX_IMAGE_FILE_BYTES: 20 * 1024 * 1024,
  decodeImageFile: async () => ({
    data: new Uint8ClampedArray(4 * 4 * 4).map((_, i) => (i % 4 === 0 || i % 4 === 3 ? 255 : 0)),
    width: 4,
    height: 4,
  }),
}))

const { PintaApp } = await import('../PintaApp')
const { createMemoryPersistence } = await import('../../state/memoryPersistence')

let gravaAntes = INVENTOR_FORMATO.grava
beforeAll(() => {
  gravaAntes = INVENTOR_FORMATO.grava
  INVENTOR_FORMATO.grava = true
})
afterAll(() => {
  INVENTOR_FORMATO.grava = gravaAntes
})
beforeEach(() => clearIdbMock())
afterEach(async () => {
  cleanup()
  await new Promise((resolve) => setTimeout(resolve, 30))
})

test('no Inventor, a foto pede de onde veio e o crédito vai para o desenho criado', async () => {
  const persistence = createMemoryPersistence()
  const { container } = render(
    <PintaApp
      persistence={persistence}
      adapter={{ presentation: creatorPedagogicalPresentation('pinta', 'inventor') }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: COPY.gallery.importImage }) !== null).toBe(true),
  )
  const input = container.querySelector('input[type="file"][accept*="image/png"]')
  const file = new File([new Uint8Array([137, 80, 78, 71])], 'foto.png', { type: 'image/png' })
  fireEvent.change(input as HTMLInputElement, { target: { files: [file] } })
  await waitFor(() => expect(screen.queryByText(COPY.inventor.fotoTitulo) !== null).toBe(true))
  // Sem crédito não segue.
  fireEvent.click(screen.getByRole('button', { name: COPY.inventor.fotoSeguir }))
  expect(screen.queryByText(COPY.importImage.title) === null).toBe(true)
  fireEvent.change(screen.getByRole('textbox', { name: COPY.inventor.fotoCampo }), {
    target: { value: 'Livro de bichos da biblioteca' },
  })
  fireEvent.click(screen.getByRole('button', { name: COPY.inventor.fotoSeguir }))
  await waitFor(() => expect(screen.queryByText(COPY.importImage.title) !== null).toBe(true), {
    timeout: 5000,
  })
  fireEvent.click(
    screen.getByRole('button', { name: new RegExp(COPY.importImage.asBackground.title) }),
  )
  fireEvent.click(screen.getByRole('button', { name: COPY.importImage.next }))
  fireEvent.change(screen.getByRole('textbox', { name: COPY.newAsset.nameTitle }), {
    target: { value: 'bichos' },
  })
  fireEvent.click(screen.getByRole('button', { name: COPY.importImage.create }))
  await waitFor(async () => {
    const [criado] = await persistence.listAllAssets()
    expect(criado?.kind === 'pixel-background' ? (criado.credits?.[0]?.text ?? null) : null).toBe(
      'Livro de bichos da biblioteca',
    )
  })
})

test('fora do Inventor, a foto segue direto (sem pedir crédito)', async () => {
  const { container } = render(
    <PintaApp
      persistence={createMemoryPersistence()}
      adapter={{ presentation: creatorPedagogicalPresentation('pinta', 'arquiteto') }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: COPY.gallery.importImage }) !== null).toBe(true),
  )
  const input = container.querySelector('input[type="file"][accept*="image/png"]')
  const file = new File([new Uint8Array([137, 80, 78, 71])], 'foto.png', { type: 'image/png' })
  fireEvent.change(input as HTMLInputElement, { target: { files: [file] } })
  await waitFor(() => expect(screen.queryByText(COPY.importImage.title) !== null).toBe(true), {
    timeout: 5000,
  })
  expect(screen.queryByText(COPY.inventor.fotoTitulo) === null).toBe(true)
})
