import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { COPY } from '../../core/copy'
import { createAsset } from '../../core/newAsset'
import type { PintaHostAdapter, PintaImageExportFormat } from '../../core/types'
import { createClipboardStore } from '../../state/clipboardStore'
import { createGalleryStore } from '../../state/galleryStore'
import { createPaletteLibraryStore } from '../../state/paletteLibraryStore'
import { createPintaPersistence } from '../../state/persistence'
import { PintaAppProvider } from '../appContext'
import { ToastProvider } from '../ui/Toast'
import { ExportDialog } from './ExportDialog'
import '../../testing/idbMock'

/**
 * O selo "Imagem" do Meu acervo do Construtor: o "Baixar" avisa o host quando sai uma IMAGEM do
 * desenho (aqui o SVG, que não depende de canvas; PNG e GIF pedem canvas e ficam para o navegador).
 * O aviso nunca atrapalha o download.
 */
afterEach(cleanup)

function abrir(adapter: PintaHostAdapter) {
  const asset = createAsset({ kind: 'vector-background', name: 'ceu', width: 240, height: 240 })
  const persistence = createPintaPersistence({ namespace: `export-aviso-${crypto.randomUUID()}` })
  const downloads: string[] = []
  const original = URL.createObjectURL
  URL.createObjectURL = () => 'blob:teste'
  const clique = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    downloads.push(this.download)
  }
  render(
    <PintaAppProvider
      value={{
        adapter,
        gallery: createGalleryStore(persistence),
        persistence,
        clipboard: createClipboardStore({ mirror: null }),
        paletteLibrary: createPaletteLibraryStore(persistence),
        openAsset: () => {},
        closeEditor: () => {},
        takeInitialIntent: () => null,
        initialIntentVersion: 0,
        requestInitialIntent: () => {},
        takeInitialAssetId: () => null,
      }}
    >
      <ToastProvider>
        <ExportDialog
          open
          asset={asset}
          frameRef={{ animationId: null, frameIndex: 0 }}
          onClose={() => {}}
        />
      </ToastProvider>
    </PintaAppProvider>,
  )
  return {
    asset,
    downloads,
    restaurar: () => {
      URL.createObjectURL = original
      HTMLAnchorElement.prototype.click = clique
    },
  }
}

test('baixar o SVG avisa o host uma vez, com o id, o nome e o formato', async () => {
  const avisos: Array<[string, string, PintaImageExportFormat]> = []
  const aberto = abrir({
    onImageExported: (asset, format) => avisos.push([asset.id, asset.name, format]),
  })
  try {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.svg }))
    await waitFor(() => {
      if (avisos.length !== 1) throw new Error('sem aviso')
    })
    expect(avisos).toEqual([[aberto.asset.id, 'ceu', 'svg']])
    expect(aberto.downloads).toEqual(['ceu.svg'])
  } finally {
    aberto.restaurar()
  }
})

test('o host que falha no aviso não impede o download', async () => {
  const aberto = abrir({
    onImageExported: () => {
      throw new Error('fora do ar')
    },
  })
  try {
    fireEvent.click(screen.getByRole('button', { name: COPY.vector.svg }))
    await waitFor(() => {
      if (aberto.downloads.length !== 1) throw new Error('sem download')
    })
    expect(aberto.downloads).toEqual(['ceu.svg'])
  } finally {
    aberto.restaurar()
  }
})
