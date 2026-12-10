import { expect, it } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { type StudioExecutionPolicy, StudioExecutionProvider } from '../../studio/observation'
import { PreviewIframe } from './PreviewIframe'

/** A partida precisa de um motor com porta nativa; o resto da prévia usa o projeto vazio. */
const MULTIPLAYER_EXTENSIONS = [
  { id: 'game-2d', version: '1.0.0', installedAt: 1 },
  { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
]

function fixture(installedExtensions?: typeof MULTIPLAYER_EXTENSIONS) {
  let confirm = () => {}
  let fail = (_error: Error) => {}
  const acknowledgement = new Promise<void>((resolve, reject) => {
    confirm = resolve
    fail = reject
  })
  const writes: string[] = []
  const stores = createStudioStores({
    persistence: {
      load: async () => null,
      save: async (project) => {
        writes.push(project.files?.['script.js'] ?? '')
        await acknowledgement
      },
    },
  })
  const project = {
    ...createEmptyProject(crypto.randomUUID(), 'Guardar antes de rodar'),
    ...(installedExtensions ? { installedExtensions } : {}),
  }
  stores.project.getState().hydrateProject(project)
  stores.ui.getState().setPreviewRunning(false)
  let authority: StudioExecutionPolicy = {
    editingAccess: 'author',
    autoRun: true,
    requireIsolatedPreview: false,
    muted: false,
  }
  const tree = () => (
    <StudioStoresContext.Provider value={stores}>
      <StudioExecutionProvider value={{ ...authority }}>
        <PreviewIframe />
      </StudioExecutionProvider>
    </StudioStoresContext.Provider>
  )
  const view = render(tree())
  fireEvent.load(screen.getByTitle('Pré-visualização'))
  return {
    stores,
    writes,
    confirm,
    fail,
    view,
    rerender: () => view.rerender(tree()),
    changeAuthority: (change: Partial<StudioExecutionPolicy>) => {
      authority = { ...authority, ...change }
      view.rerender(tree())
    },
  }
}

it('a fábrica Multiplayer prepara somente o snapshot gravado depois de descarregar as edições', async () => {
  const f = fixture(MULTIPLAYER_EXTENSIONS)
  await waitFor(async () => {
    const result = await f.stores.previewDocument.get()?.({
      transformScript: (source) => source,
      trustedScripts: [],
      parentOrigin: 'http://localhost',
    })
    expect(result && 'document' in result).toBe(true)
  })
  const code = 'window.MULTIPLAYER_SAVED_SOURCE = true;'
  const unregister = f.stores.pendingEditorEdits.register(() => {
    unregister()
    f.stores.project.getState().setFile('script.js', code)
  })
  const factory = f.stores.previewDocument.get()
  if (!factory) throw new Error('A prévia real não registrou sua fábrica')
  let snapshot: unknown = null
  const task: { promise?: ReturnType<NonNullable<typeof factory>> } = {}
  act(() => {
    task.promise = factory({
      transformScript: (source) => source,
      trustedScripts: [],
      parentOrigin: 'http://localhost',
      multiplayer: {
        signal: new AbortController().signal,
        async prepare(saved) {
          snapshot = saved
          // Negative preparation deliberately stops before opening any room or transport.
          throw new Error('snapshot recebido pela preparação')
        },
      },
    })
  })
  const pending = task.promise
  if (!pending) throw new Error('A fábrica não iniciou a preparação')
  void pending.catch(() => {})
  expect(snapshot).toBeNull()
  await waitFor(() => expect(f.writes).toEqual([code]))
  await act(async () => {
    f.confirm()
  })
  await expect(pending).rejects.toThrow('snapshot recebido pela preparação')
  expect(JSON.stringify(snapshot)).toContain('MULTIPLAYER_SAVED_SOURCE')
})

it('trocar a geração de escrita revoga a preparação Multiplayer antes de ela terminar', async () => {
  const f = fixture(MULTIPLAYER_EXTENSIONS)
  await waitFor(async () => {
    const result = await f.stores.previewDocument.get()?.({
      transformScript: (source) => source,
      trustedScripts: [],
      parentOrigin: 'http://localhost',
    })
    expect(result && 'document' in result).toBe(true)
  })
  const factory = f.stores.previewDocument.get()
  if (!factory) throw new Error('A prévia real não registrou sua fábrica')
  const admitted: { signal?: AbortSignal } = {}
  let entered: () => void = () => {}
  const preparing = new Promise<void>((resolve) => {
    entered = resolve
  })
  const task: { promise?: ReturnType<NonNullable<typeof factory>> } = {}
  act(() => {
    task.promise = factory({
      transformScript: (source) => source,
      trustedScripts: [],
      parentOrigin: 'http://localhost',
      multiplayer: {
        signal: new AbortController().signal,
        prepare(_saved, signal) {
          admitted.signal = signal
          entered()
          return new Promise<never>((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(new Error('preparação revogada')), {
              once: true,
            })
          })
        },
      },
    })
  })
  const pending = task.promise
  if (!pending) throw new Error('A fábrica não iniciou a preparação')
  void pending.catch(() => {})
  await preparing
  act(() => f.changeAuthority({ writerEpoch: 2 }))
  await expect(pending).rejects.toThrow('preparação revogada')
  // The captured signal belongs to the actual mounted factory, not a replacement fake.
  expect(admitted.signal === undefined).toBe(false)
  expect(admitted.signal?.aborted).toBe(true)
})

it('um projeto sem motor com porta nativa é recusado antes de preparar a partida', async () => {
  const f = fixture()
  await waitFor(async () => {
    const result = await f.stores.previewDocument.get()?.({
      transformScript: (source) => source,
      trustedScripts: [],
      parentOrigin: 'http://localhost',
    })
    expect(result && 'document' in result).toBe(true)
  })
  const factory = f.stores.previewDocument.get()
  if (!factory) throw new Error('A prévia real não registrou sua fábrica')
  let prepared = 0
  const task: { promise?: ReturnType<NonNullable<typeof factory>> } = {}
  act(() => {
    task.promise = factory({
      transformScript: (source) => source,
      trustedScripts: [],
      parentOrigin: 'http://localhost',
      multiplayer: {
        signal: new AbortController().signal,
        async prepare() {
          prepared++
          throw new Error('não deveria preparar')
        },
      },
    })
  })
  const pending = task.promise
  if (!pending) throw new Error('A fábrica não iniciou a preparação')
  void pending.catch(() => {})
  await act(async () => {
    f.confirm()
  })
  await expect(pending).rejects.toThrow('ainda não abre a partida com quatro jogadores')
  expect(prepared).toBe(0)
})

it('Rodar waits for the host save and executes the latest buffered code without debounce delay', async () => {
  const f = fixture()
  const code = 'window.SAVED_REVISION = "latest buffered edit";'
  const unregister = f.stores.pendingEditorEdits.register(() => {
    unregister()
    f.stores.project.getState().setFile('script.js', code)
  })
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
  })
  await waitFor(() => expect(f.writes).toEqual([code]))
  expect(f.stores.proRun.getState().state?.phase).toBe('preparing')
  expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).not.toContain(btoa(code))
  await act(async () => f.confirm())
  await waitFor(() => {
    expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).toContain(btoa(code))
    expect(f.stores.proRun.getState().state?.phase).toBe('running')
  })
})

it('Parar while saving preserves the write and prevents a late start', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.PRESERVED = true;')
    f.stores.proRun.getState().actions?.run()
  })
  await waitFor(() => expect(f.stores.proRun.getState().state?.phase).toBe('preparing'))
  act(() => f.stores.proRun.getState().actions?.stop())
  await act(async () => f.confirm())
  expect(f.stores.ui.getState().previewRunning).toBe(false)
  expect(f.stores.project.getState().isDirty).toBe(false)
  expect(f.writes).toEqual(['window.PRESERVED = true;'])
  expect(f.stores.proRun.getState().state?.phase).toBe('idle')
})

it('falha de gravação preserva o código e impede executar revisão não confirmada', async () => {
  const f = fixture()
  const code = 'window.DO_NOT_LOSE = true;'
  act(() => {
    f.stores.project.getState().setFile('script.js', code)
    f.stores.proRun.getState().actions?.run()
  })
  await act(async () => f.fail(new Error('Cota excedida')))
  await waitFor(() => expect(f.stores.proRun.getState().state?.phase).toBe('error'))
  expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).not.toContain(btoa(code))
  expect(f.stores.project.getState().isDirty).toBe(true)
  expect(f.stores.project.getState().saveError).toContain('Cota excedida')
  expect(f.stores.project.getState().project?.files?.['script.js']).toBe(code)
})

it('gravação lenta mantém a intenção cancelável sem executar o código não confirmado', async () => {
  const f = fixture()
  const code = 'window.SLOW_SAVE = true;'
  act(() => {
    f.stores.project.getState().setFile('script.js', code)
    f.stores.proRun.getState().actions?.run()
  })
  expect(f.stores.proRun.getState().state?.phase).toBe('preparing')
  await act(async () => Bun.sleep(1600))
  expect(f.stores.proRun.getState().state?.phase).toBe('preparing')
  expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).not.toContain(btoa(code))
  act(() => f.stores.proRun.getState().actions?.stop())
  expect(f.stores.proRun.getState().state?.phase).toBe('idle')
  await act(async () => f.confirm())
  expect(f.stores.proRun.getState().state?.phase).toBe('idle')
})

it('Rodar sem mudança troca a prévia no mesmo instante e não grava de novo', async () => {
  const f = fixture()
  act(() => f.stores.proRun.getState().actions?.run())
  expect(f.stores.ui.getState().previewRunning).toBe(true)
  expect(f.stores.proRun.getState().state?.detail).toBeUndefined()
  act(() => f.stores.proRun.getState().actions?.reload?.())
  expect(f.writes).toEqual([])
})

it('closing the preview while saving cannot start a new game after acknowledgement', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
  })
  f.view.unmount()
  await act(async () => f.confirm())
  expect(f.writes).toHaveLength(1)
  expect(f.stores.ui.getState().previewRunning).toBe(false)
  expect(f.stores.proRun.getState().state).toBeNull()
})

it('switching projects while saving cannot start the replacement project', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
  })
  act(() =>
    f.stores.project
      .getState()
      .hydrateProject(createEmptyProject(crypto.randomUUID(), 'Outro projeto')),
  )
  await act(async () => f.confirm())
  expect(f.stores.ui.getState().previewRunning).toBe(false)
  expect(f.stores.proRun.getState().state?.phase).toBe('idle')
})

it('repeated Rodar while saving starts only one write', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
    f.stores.proRun.getState().actions?.run()
  })
  expect(f.writes).toHaveLength(1)
  await act(async () => f.confirm())
  await waitFor(() => expect(f.stores.proRun.getState().state?.phase).toBe('running'))
})

it('a host rerender with unchanged execution authority does not cancel the run', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
  })
  f.rerender()
  await act(async () => f.confirm())
  await waitFor(() => expect(f.stores.proRun.getState().state?.phase).toBe('running'))
})

it('revoking write authority while saving prevents a late run', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
  })
  f.changeAuthority({ editingAccess: 'observer' })
  await act(async () => f.confirm())
  expect(f.writes).toHaveLength(1)
  expect(f.stores.ui.getState().previewRunning).toBe(false)
  expect(f.stores.proRun.getState().state?.canRun).toBe(false)
})

it('a new writer generation cannot inherit an old run request', async () => {
  const f = fixture()
  act(() => {
    f.stores.project.getState().setFile('script.js', 'window.DIRTY = true;')
    f.stores.proRun.getState().actions?.run()
  })
  f.changeAuthority({ writerEpoch: 2 })
  await act(async () => f.confirm())
  expect(f.writes).toHaveLength(1)
  expect(f.stores.ui.getState().previewRunning).toBe(false)
})

it('automatic preview updates cannot bypass Rodar de novo while its save is pending', async () => {
  const f = fixture()
  act(() => f.stores.ui.getState().setPreviewRunning(true))
  const previous = await waitFor(() => {
    const doc = screen.getByTitle('Pré-visualização').getAttribute('srcdoc')
    expect(doc).toContain('<!-- r:1 -->')
    return doc
  })
  const code = 'window.WAIT_FOR_SAVE = true;'
  act(() => {
    f.stores.project.getState().setFile('script.js', code)
    f.stores.proRun.getState().actions?.reload?.()
  })
  expect(f.stores.proRun.getState().state?.phase).toBe('preparing')
  // Observe beyond the documented 800 ms source debounce: it must not start this revision.
  await act(async () => {
    await Bun.sleep(900)
  })
  expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).toBe(previous)
  await act(async () => f.confirm())
  await waitFor(() =>
    expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).toContain(btoa(code)),
  )
})

it('switching a running project never executes the previous project source in the new preview', async () => {
  const f = fixture()
  const oldCode = 'window.PROJECT_A = true;'
  const newCode = 'window.PROJECT_B = true;'
  act(() => {
    f.stores.project.getState().setFile('script.js', oldCode)
    f.stores.ui.getState().setPreviewRunning(true)
  })
  // A partida automática grava a edição antes de executar: confirmar a gravação libera o jogo A.
  await act(async () => f.confirm())
  await waitFor(() =>
    expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).toContain(btoa(oldCode)),
  )
  const next = createEmptyProject(crypto.randomUUID(), 'Projeto B')
  next.files['script.js'] = newCode
  act(() => f.stores.project.getState().hydrateProject(next))
  expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).not.toContain(btoa(oldCode))
  fireEvent.load(screen.getByTitle('Pré-visualização'))
  await waitFor(() =>
    expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).toContain(btoa(newCode)),
  )
})

it('o Parar do cartão "parece travado" cancela o Rodar que ainda está gravando', async () => {
  // Achado da revisão da missão (execução, item 1): o botão do cartão só desligava a prévia;
  // a gravação confirmava depois e o Rodar pendente religava o jogo sozinho.
  let confirm = () => {}
  const acknowledgement = new Promise<void>((resolve) => {
    confirm = resolve
  })
  const stores = createStudioStores({
    persistence: { load: async () => null, save: async () => acknowledgement },
  })
  stores.project
    .getState()
    .hydrateProject(createEmptyProject(crypto.randomUUID(), 'Cartão de travado'))
  stores.ui.getState().setPreviewRunning(false)
  const config = {
    ...STANDALONE_CONFIG,
    previewSecurity: { ...STANDALONE_CONFIG.previewSecurity, heartbeatTimeoutMs: 300 },
  }
  render(
    <StudioConfigProvider value={config}>
      <StudioStoresContext.Provider value={stores}>
        <StudioExecutionProvider
          value={{
            editingAccess: 'author',
            autoRun: true,
            requireIsolatedPreview: false,
            muted: false,
          }}
        >
          <PreviewIframe />
        </StudioExecutionProvider>
      </StudioStoresContext.Provider>
    </StudioConfigProvider>,
  )
  fireEvent.load(screen.getByTitle('Pré-visualização'))
  // Sem mudança, Rodar executa na hora. O documento nunca dá sinal de vida: o vigia acusa.
  act(() => stores.proRun.getState().actions?.run())
  await waitFor(() => expect(stores.ui.getState().previewRunning).toBe(true))
  const stop = await screen.findByRole('button', { name: 'Parar' }, { timeout: 4000 })
  // A criança conserta e aperta Rodar de novo: a gravação fica pendente.
  act(() => {
    stores.project.getState().setFile('script.js', 'window.CONSERTO = true;')
    stores.proRun.getState().actions?.run()
  })
  await waitFor(() => expect(stores.proRun.getState().state?.phase).toBe('preparing'))
  act(() => fireEvent.click(stop))
  await act(async () => confirm())
  await act(async () => Bun.sleep(50))
  expect(stores.ui.getState().previewRunning).toBe(false)
  expect(stores.proRun.getState().state?.phase).toBe('idle')
}, 10_000)

it('a prévia que monta já rodando grava a edição pendente antes de executar', async () => {
  // Achado da revisão da missão (execução, item 2): com o jogo escondido, o Rodar do palco só
  // liga a prévia; ao montar, a partida automática executava a revisão suja sem gravar.
  let confirm = () => {}
  const acknowledgement = new Promise<void>((resolve) => {
    confirm = resolve
  })
  const writes: string[] = []
  const stores = createStudioStores({
    persistence: {
      load: async () => null,
      save: async (project) => {
        writes.push(project.files?.['script.js'] ?? '')
        await acknowledgement
      },
    },
  })
  stores.project
    .getState()
    .hydrateProject(createEmptyProject(crypto.randomUUID(), 'Jogo escondido'))
  const code = 'window.EDITADO_COM_O_JOGO_ESCONDIDO = true;'
  stores.project.getState().setFile('script.js', code)
  stores.ui.getState().setPreviewRunning(true)
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioExecutionProvider
        value={{
          editingAccess: 'author',
          autoRun: true,
          requireIsolatedPreview: false,
          muted: false,
        }}
      >
        <PreviewIframe />
      </StudioExecutionProvider>
    </StudioStoresContext.Provider>,
  )
  fireEvent.load(screen.getByTitle('Pré-visualização'))
  await waitFor(() => expect(writes).toEqual([code]))
  expect(stores.proRun.getState().state?.phase).toBe('preparing')
  expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).not.toContain(btoa(code))
  await act(async () => confirm())
  await waitFor(() =>
    expect(screen.getByTitle('Pré-visualização').getAttribute('srcdoc')).toContain(btoa(code)),
  )
  expect(stores.project.getState().isDirty).toBe(false)
})
