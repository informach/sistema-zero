import { beforeEach, describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { COPY } from '../core/copy'
import type { MoldaAsset } from '../core/model'
import { galleryToJsonText } from '../export/projectJson'
import { zipGallery } from '../export/zip'
import { createMemoryPersistence } from '../state/memoryPersistence'
import {
  isMoldaAssetOpen,
  resetMoldaPersistenceForTests,
  setMoldaGenerationStoreFactory,
} from '../state/persistence'
import { DOCUMENT_KEY_PREFIX } from '../state/storageKeys'
import { makeModel, makeSky, makeTexture } from '../testing/fixtures'
import { nativeDatabase } from '../testing/nativeDatabase'
import type { MoldaCompletionControl } from './completionControl'
import { MoldaApp } from './MoldaApp'

beforeEach(() => {
  resetMoldaPersistenceForTests()
})

async function settle(): Promise<void> {
  await act(async () => {
    await Bun.sleep(0)
  })
}

function presetOf(asset: MoldaAsset | undefined): string | null {
  return asset?.kind === 'sky' ? asset.params.preset : null
}

/**
 * O editor aberto pelo deep link monta fora do `act`, e os botões aparecem antes dos efeitos
 * passivos: a inscrição no store e o registro do controle do host. O preset marcado só se
 * redesenha depois deles (o efeito do pai nunca roda depois do efeito do filho), então ele
 * prova que o controle já está registrado.
 */
async function waitForEditorEffects(preset: string): Promise<void> {
  await waitFor(() =>
    expect(screen.getByRole('button', { name: preset }).getAttribute('aria-pressed')).toBe('true'),
  )
}

describe('MoldaApp', () => {
  test('editor do céu: trocar o preset salva, desfaz e refaz; Voltar volta à galeria', async () => {
    const persistence = createMemoryPersistence([makeSky()])
    const workspaceStates: boolean[] = []
    render(
      <MoldaApp
        persistence={persistence}
        adapter={{ initialAssetId: 'sky-1' }}
        onWorkspaceChange={(active) => workspaceStates.push(active)}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('fim-de-tarde'),
    )
    expect(workspaceStates.at(-1)).toBe(true)
    const undo = screen.getByRole('button', { name: COPY.editor.undo }) as HTMLButtonElement
    expect(undo.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.nublado }))
    // O documento chega fora do `act` (o `waitFor` desliga esse ambiente): o título pode
    // aparecer antes dos efeitos passivos da montagem. O clique já entra no histórico, mas a
    // barra só se inscreve no store nesses efeitos e redesenha logo depois deles.
    await waitFor(() => expect(undo.disabled).toBe(false))
    await waitFor(() => expect(presetOf(persistence.snapshot()[0])).toBe('nublado'))
    fireEvent.click(undo)
    expect(
      screen.getByRole('button', { name: COPY.skyPresets.entardecer }).getAttribute('aria-pressed'),
    ).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.redo }))
    expect(
      screen.getByRole('button', { name: COPY.skyPresets.nublado }).getAttribute('aria-pressed'),
    ).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: COPY.editor.backToGallery }))
    expect(await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })).toBeDefined()
    expect(workspaceStates.at(-1)).toBe(false)
    await waitFor(() => expect(presetOf(persistence.snapshot()[0])).toBe('nublado'))
  })

  test('Voltar antes do autosave aguarda o salvamento e reenvia a versão nova ao Estúdio', async () => {
    const persistence = createMemoryPersistence([makeSky()])
    const synced: string[] = []
    render(
      <MoldaApp
        persistence={persistence}
        adapter={{
          initialAssetId: 'sky-1',
          resyncToStudio: async (asset) => {
            synced.push(asset.dataUrl)
            return { updated: true }
          },
        }}
      />,
    )
    await screen.findByRole('heading', { level: 1, name: 'fim-de-tarde' })

    fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.nublado }))
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.backToGallery }))

    await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })
    expect(presetOf(persistence.snapshot()[0])).toBe('nublado')
    expect(synced).toHaveLength(1)
  })

  test('sob StrictMode (montagem dupla) o salvamento automático segue vivo e a criação fica aberta', async () => {
    const persistence = createMemoryPersistence([makeSky()])
    render(<MoldaApp persistence={persistence} adapter={{ initialAssetId: 'sky-1' }} />, {
      wrapper: StrictMode,
    })
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('fim-de-tarde'),
    )
    await waitFor(() => expect(isMoldaAssetOpen('sky-1')).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.noite }))
    await waitFor(() => expect(presetOf(persistence.snapshot()[0])).toBe('noite'), {
      timeout: 3000,
    })
    expect(screen.getByRole('status').textContent).toBe(COPY.editor.saved)
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.backToGallery }))
    await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })
    await waitFor(() => expect(isMoldaAssetOpen('sky-1')).toBe(false))
  })

  test('Voltar rechecks edits made during asynchronous Studio delivery before leaving', async () => {
    const memory = createMemoryPersistence([makeSky()])
    let savingAllowed = true
    const persistence = {
      ...memory,
      save: async (asset: MoldaAsset) => {
        if (!savingAllowed) throw new Error('storage unavailable')
        await memory.save(asset)
      },
    }
    let release = (): void => {
      throw new Error('Delivery gate not initialized')
    }
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let deliveries = 0
    render(
      <MoldaApp
        persistence={persistence}
        adapter={{
          initialAssetId: 'sky-1',
          resyncToStudio: async () => {
            deliveries += 1
            await gate
            return { updated: true }
          },
        }}
      />,
    )
    await screen.findByRole('button', { name: COPY.skyPresets.nublado })
    fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.nublado }))
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.backToGallery }))
    await waitFor(() => expect(deliveries).toBe(1))
    savingAllowed = false
    fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.noite }))
    await act(async () => {
      release()
      await gate
    })
    await screen.findAllByText(COPY.editor.saveError)
    expect(screen.queryByRole('heading', { level: 1, name: COPY.gallery.title })).toBeNull()
    expect(
      screen.getByRole('button', { name: COPY.skyPresets.noite }).getAttribute('aria-pressed'),
    ).toBe('true')
    savingAllowed = true
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.backToGallery }))
    await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })
    expect(presetOf(memory.snapshot()[0])).toBe('noite')
    expect(deliveries).toBe(2)
  })

  test('atalho Ctrl+Z desfaz no editor (e não com um modal aberto)', async () => {
    const persistence = createMemoryPersistence([makeSky()])
    render(<MoldaApp persistence={persistence} adapter={{ initialAssetId: 'sky-1' }} />)
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('fim-de-tarde'),
    )
    fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.noite }))
    // Âncora antes do atalho: sem provar que o clique entrou, um "entardecer
    // ainda ligado" passaria como se o desfazer já tivesse acontecido.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: COPY.skyPresets.noite }).getAttribute('aria-pressed'),
      ).toBe('true'),
    )
    fireEvent.keyDown(document, { key: 'z', ctrlKey: true })
    await waitFor(() =>
      expect(
        screen
          .getByRole('button', { name: COPY.skyPresets.entardecer })
          .getAttribute('aria-pressed'),
      ).toBe('true'),
    )
    fireEvent.keyDown(document, { key: 'z', ctrlKey: true, shiftKey: true })
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: COPY.skyPresets.noite }).getAttribute('aria-pressed'),
      ).toBe('true'),
    )
  })

  test('deep link para uma criação que não existe fica na galeria; onChange avisa', async () => {
    let changes = 0
    render(
      <MoldaApp
        persistence={createMemoryPersistence([makeSky()])}
        adapter={{ initialAssetId: 'nope', onChange: () => (changes += 1) }}
      />,
    )
    await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })
    expect(changes).toBeGreaterThan(0)
  })
})

test('deep link para uma criação que não existe abre a galeria e AVISA', async () => {
  render(
    <MoldaApp
      persistence={createMemoryPersistence([makeModel()])}
      adapter={{ initialAssetId: 'nao-existe' }}
    />,
  )
  await screen.findByText(/Este modelo não está mais aqui/)
  screen.getByRole('heading', { level: 1, name: COPY.gallery.title })
})

test('controle do host grava o céu aberto antes de entregar o snapshot', async () => {
  const persistence = createMemoryPersistence([makeSky()])
  let control: MoldaCompletionControl | null = null
  const view = render(
    <MoldaApp
      persistence={persistence}
      adapter={{ initialAssetId: 'sky-1' }}
      onCompletionControlChange={(value) => {
        control = value
      }}
    />,
  )
  await screen.findByRole('button', { name: COPY.skyPresets.nublado })
  fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.nublado }))
  await waitForEditorEffects(COPY.skyPresets.nublado)
  const results: Awaited<ReturnType<MoldaCompletionControl['flush']>>[] = []
  await act(async () => {
    results.push(await control!.flush())
  })
  const result = results[0]
  expect(result?.id).toBe('sky-1')
  expect(presetOf(persistence.snapshot()[0])).toBe('nublado')
  expect(JSON.parse(result!.json).id).toBe('sky-1')
  view.unmount()
  expect(control).toBeNull()
})

test('controle do host recusa criação quando salvamento do editor falha', async () => {
  const persistence = createMemoryPersistence([makeSky()])
  persistence.save = async () => {
    throw new Error('offline')
  }
  let control: MoldaCompletionControl | null = null
  render(
    <MoldaApp
      persistence={persistence}
      adapter={{ initialAssetId: 'sky-1' }}
      onCompletionControlChange={(value) => {
        control = value
      }}
    />,
  )
  await screen.findByRole('button', { name: COPY.skyPresets.nublado })
  fireEvent.click(screen.getByRole('button', { name: COPY.skyPresets.nublado }))
  await waitForEditorEffects(COPY.skyPresets.nublado)
  let failed = false
  await act(async () => {
    try {
      await control!.flush()
    } catch {
      failed = true
    }
  })
  expect(failed).toBe(true)
})

describe('MoldaApp: molde do host (Arquipélago)', () => {
  const molde = {
    name: 'molde-geladeira',
    box: { width: 13.12, height: 28, depth: 13.28, name: 'Geladeira' },
    maxTriangles: 5000,
  }

  test('cria o modelo com a caixa do molde e abre a oficina; da segunda vez reabre o mesmo', async () => {
    const db = await nativeDatabase()
    setMoldaGenerationStoreFactory(() => db.store)
    let view: ReturnType<typeof render> | undefined
    try {
      const persistence = createMemoryPersistence()
      // A galeria e a oficina leem o mesmo armazenamento no host real.
      const save = persistence.save
      persistence.save = async (asset) => {
        await save(asset)
        await db.seed(`${DOCUMENT_KEY_PREFIX}${asset.id}`, { ...asset, formatVersion: 1 })
      }
      view = render(<MoldaApp persistence={persistence} adapter={{ initialModel: molde }} />)
      await waitFor(() =>
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('molde-geladeira'),
      )
      const criado = persistence.snapshot()[0]
      if (criado?.kind !== 'model') throw new Error('modelo esperado')
      expect(persistence.snapshot()).toHaveLength(1)
      expect(criado.parts.map((p) => [p.name, p.from, p.to])).toEqual([
        ['Geladeira', [-6.5, 0, -6.75], [6.5, 28, 6.75]],
      ])
      // As conferências do molde no painel da oficina.
      const cartao = await screen.findByRole('region', { name: 'Molde: Geladeira' })
      expect(within(cartao).getByText('Cabe no molde')).toBeDefined()
      expect(within(cartao).getByText('A frente está na marca rosa')).toBeDefined()
      expect(within(cartao).getByText('Leve para a ilha: 12 de 5.000 triângulos')).toBeDefined()
      view.unmount()

      view = render(<MoldaApp persistence={persistence} adapter={{ initialModel: molde }} />)
      await waitFor(() =>
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('molde-geladeira'),
      )
      expect(persistence.snapshot().map((a) => a.id)).toEqual([criado.id])
    } finally {
      view?.unmount()
      db.close()
      setMoldaGenerationStoreFactory(null)
    }
  })
})
