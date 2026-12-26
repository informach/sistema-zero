import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { clear } from 'idb-keyval'
import { createEmptyProject, type Project } from '#core'
import * as gameUiFonts from '../../official-extensions/gameUiFont'
import * as gameStorage from '../../state/gameStorage'
import { useHighlightStore } from '../../state/highlightStore'
import { useLogsStore } from '../../state/logsStore'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useProjectStore } from '../../state/projectStore'
import { useProRun } from '../../state/proRun'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { useUIStore } from '../../state/uiStore'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioExecutionProvider } from '../../studio/observation'
import {
  chosenCoverPausesSnapshots,
  extractDocumentTitle,
  heldPreviewDocument,
  PreviewIframe,
} from './PreviewIframe'

const PAUSED_PREVIEW_DOC = '<!doctype html><html lang="pt-BR"><body></body></html>'

/** Preserve real storage behavior; report ordering only when the original assertion fails. */
async function traceTripwire(run: () => Promise<void>): Promise<void> {
  const storage = window.localStorage
  const setItem = storage.setItem.bind(storage)
  const removeItem = storage.removeItem.bind(storage)
  const changes: Array<{ operation: string; key: string; time: number; stack?: string }> = []
  const record = (operation: string, key: string) => {
    if (!key.startsWith('sz:run-tripwire:')) return
    changes.push({ operation, key, time: performance.now(), stack: new Error().stack })
    if (changes.length > 20) changes.shift()
  }
  const set = spyOn(storage, 'setItem').mockImplementation((key, value) => {
    record('set', key)
    setItem(key, value)
  })
  const remove = spyOn(storage, 'removeItem').mockImplementation((key) => {
    record('remove', key)
    removeItem(key)
  })
  try {
    await run()
  } catch (error) {
    console.error('Tripwire ordering at failure', {
      changes,
      phase: useProRun.getState().state?.phase,
      running: useUIStore.getState().previewRunning,
    })
    throw error
  } finally {
    set.mockRestore()
    remove.mockRestore()
  }
}

describe('PreviewIframe', () => {
  beforeEach(async () => {
    await clear(captureProjectStorageScope().store)
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
  })

  afterEach(() => {
    cleanup()
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
  })

  // Desde o redesenho de 11/2026 a prévia não tem barra própria: Rodar, Parar e Atualizar moram
  // na barra de cima e no palco (`ClassicStage`), que chamam as ações que ela publica no `proRun`.
  it('não anuncia execução enquanto a leitura do estado salvo ainda segura o documento', async () => {
    const project = createPreviewProject()
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    const originalLoad = gameStorage.loadGameStorage
    let release = () => {}
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    const read = spyOn(gameStorage, 'loadGameStorage').mockImplementation(async (id) => {
      await pending
      return originalLoad(id)
    })
    try {
      render(<PreviewIframe />)
      await act(async () => {})
      expect(read).toHaveBeenCalledWith(project.id)
      expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
      expect(useProRun.getState().state?.phase).toBe('preparing')
      expect(screen.getByTitle('Pré-visualização').getAttribute('aria-busy')).toBe('true')
      await act(async () => release())
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      expect(useProRun.getState().state?.phase).toBe('running')
      expect(screen.getByTitle('Pré-visualização').getAttribute('aria-busy')).toBe('false')
    } finally {
      release()
      read.mockRestore()
    }
  })

  it('na Faísca, a falha ao guardar antes de rodar mostra uma nova tentativa no palco', async () => {
    let storageBusy = true
    const stores = createStudioStores({
      persistence: {
        load: async () => null,
        save: async () => {
          if (storageBusy) throw new Error('Falha de gravação')
        },
      },
    })
    const project = createPreviewProject()
    stores.project.setState({ project, isDirty: true })
    stores.ui.setState({ previewRunning: false })
    render(
      <StudioStoresContext.Provider value={stores}>
        <StudioConfigProvider value={{ ...STANDALONE_CONFIG, faisca: true }}>
          <PreviewIframe />
        </StudioConfigProvider>
      </StudioStoresContext.Provider>,
    )
    await act(async () => stores.proRun.getState().actions?.run())
    expect((await screen.findByRole('alert')).textContent).toContain('Não deu para guardar o jogo')
    expect(stores.project.getState().project).toBe(project)
    expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)

    storageBusy = false
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(stores.project.getState().isDirty).toBe(false)
  })

  it('preserva o jogo ao preparar outra fonte e permite Parar durante a preparação', async () => {
    const base = createPreviewProject()
    const project: Project = {
      ...base,
      installedExtensions: [{ id: 'game-2d', version: '2.1.0', installedAt: 0 }],
    }
    const originalLoad = gameUiFonts.loadGameUiFont
    let release = () => {}
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    const load = spyOn(gameUiFonts, 'loadGameUiFont').mockImplementation(async (...args) => {
      if (args[0] === 'bungee') await pending
      return originalLoad(...args)
    })
    try {
      useProjectStore.setState({ project, isDirty: false, saveError: null })
      render(<PreviewIframe />)
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      const runningDoc = getPreviewSrcDoc()
      act(() =>
        useProjectStore.setState({
          project: {
            ...project,
            files: { ...project.files, 'script.js': 'SZGame2D.useFont("bungee");' },
          },
          isDirty: true,
        }),
      )
      await waitFor(() => expect(load.mock.calls.some((args) => args[0] === 'bungee')).toBe(true), {
        timeout: 3000,
      })
      expect(useProRun.getState().state?.phase).toBe('preparing')
      expect(getPreviewSrcDoc() === runningDoc).toBe(true)
      act(() => useProRun.getState().actions?.stop())
      await waitFor(() => expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC))
      await act(async () => release())
      expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
      expect(useProRun.getState().state?.phase).toBe('idle')
      await act(async () => useProRun.getState().actions?.run())
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Bungee'))
    } finally {
      release()
      load.mockRestore()
    }
  })

  it('aguarda comando explícito sem anunciar execução nem bloquear o botão Rodar', async () => {
    useProjectStore.setState({ project: createPreviewProject(), isDirty: false, saveError: null })
    render(
      <StudioExecutionProvider
        value={{
          editingAccess: 'author',
          autoRun: false,
          requireIsolatedPreview: false,
          muted: false,
        }}
      >
        <PreviewIframe />
      </StudioExecutionProvider>,
    )
    await act(async () => {})
    expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
    expect(useProRun.getState().state).toMatchObject({
      phase: 'idle',
      canRun: true,
      canStop: false,
    })
    await act(async () => useProRun.getState().actions?.run())
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    expect(useProRun.getState().state?.phase).toBe('running')
  })

  it('um cenário 3D que não confere vai para os Problemas sem derrubar a prévia', async () => {
    useLogsStore.getState().clear()
    const project = createPreviewProject()
    project.assets = [
      {
        id: 'cena-quebrada',
        name: 'praca',
        kind: 'scene3d',
        source: 'library',
        originalFileName: 'praca.scene3d.json',
        dataUrl: 'data:application/json;base64,e30=',
      },
    ]
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    expect(() => render(<PreviewIframe />)).not.toThrow()
    await waitFor(() =>
      expect(useLogsStore.getState().entries.some((e) => e.text.includes('praca'))).toBe(true),
    )
    useLogsStore.getState().clear()
  })

  it('executa ao montar, reexecuta ao atualizar e volta a executar ao sair de parado', async () => {
    useProjectStore.setState({
      project: createPreviewProject(),
      isDirty: false,
      saveError: null,
    })

    render(<PreviewIframe />)

    expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
    fireEvent.load(screen.getByTitle('Pré-visualização'))

    const initialDoc = await waitFor(() => {
      const doc = getPreviewSrcDoc()
      expect(doc).toContain('Preview automático')
      expect(doc).toMatch(/<!-- r:\d+ -->/)
      return doc
    })
    const initialNonce = getRenderNonce(initialDoc)

    // O documento entra no DOM antes de o efeito publicar a fase no proRun.
    await waitFor(() => expect(useProRun.getState().state?.phase).toBe('running'))
    act(() => useProRun.getState().actions?.reload?.())

    const refreshedDoc = await waitFor(() => {
      const doc = getPreviewSrcDoc()
      expect(doc).toContain('Preview automático')
      expect(doc).not.toBe(initialDoc)
      expect(getRenderNonce(doc)).toBeGreaterThan(initialNonce)
      return doc
    })
    const refreshedNonce = getRenderNonce(refreshedDoc)

    act(() => useProRun.getState().actions?.stop())

    await waitFor(() => {
      expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
    })

    await waitFor(() => expect(useProRun.getState().state?.phase).toBe('idle'))
    act(() => useProRun.getState().actions?.run())

    await waitFor(() => {
      const doc = getPreviewSrcDoc()
      expect(doc).toContain('Preview automático')
      expect(doc).not.toBe(PAUSED_PREVIEW_DOC)
      expect(getRenderNonce(doc)).toBeGreaterThan(refreshedNonce)
    })
  })

  for (const command of ['Parar', 'Rodar de novo'] as const) {
    it(`${command} libera uma primeira execução sem load e conserva a fonte`, async () => {
      const project = createPreviewProject()
      // A partida automática grava antes de executar (revisão da missão, execução item 2):
      // a edição pendente que o Parar precisa conservar nasce depois de a execução começar.
      useProjectStore.setState({ project, isDirty: false, saveError: null })
      render(<PreviewIframe />)
      const frame = screen.getByTitle('Pré-visualização')
      // Model a program that never completes its first document load. The real
      // document and its preparation still run; only its load acknowledgment is withheld.
      frame.addEventListener(
        'load',
        (event) => {
          if (frame.getAttribute('srcdoc') !== PAUSED_PREVIEW_DOC) event.stopImmediatePropagation()
        },
        true,
      )
      fireEvent.load(frame)
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      act(() => useProjectStore.setState({ isDirty: command === 'Parar' }))
      fireEvent.load(frame)
      await act(async () => {
        if (command === 'Parar') useProRun.getState().actions?.stop()
        else useProRun.getState().actions?.reload?.()
      })
      expect(document.querySelector('[data-sz-preview-gap]')).not.toBeNull()
      expect(useProjectStore.getState().project?.files?.['script.js']).toBe(
        project.files['script.js'],
      )
      if (command === 'Parar') expect(useProjectStore.getState().isDirty).toBe(true)
    })
  }

  // Revisão da missão (achado E3): o vigia da troca derrubava até três vezes um documento que só
  // demora a dar `load`. Ele agora exige silêncio: com sinal de vida do iframe, espera.
  for (const sinalDeVida of [true, false] as const) {
    it(`documento novo sem load ${sinalDeVida ? 'que dá sinal de vida é esperado' : 'e calado é trocado'}`, async () => {
      const project = createPreviewProject()
      useProjectStore.setState({ project, isDirty: false, saveError: null })
      render(<PreviewIframe />)
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      const antes = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
      // O documento B nunca dá load (módulos chegando, ou o processo preso pelo A).
      antes.addEventListener(
        'load',
        (event) => {
          if (antes.getAttribute('srcdoc')?.includes('Documento B'))
            event.stopImmediatePropagation()
        },
        true,
      )
      act(() =>
        useProjectStore.setState({
          project: {
            ...project,
            files: {
              ...project.files,
              'index.html': project.files['index.html'].replace(
                'Preview automático',
                'Documento B',
              ),
            },
          },
          isDirty: false,
        }),
      )
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Documento B'), { timeout: 3000 })
      const contentWindow = antes.contentWindow
      if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
      if (sinalDeVida)
        act(() => {
          window.dispatchEvent(
            new MessageEvent('message', {
              source: contentWindow,
              origin: 'null',
              data: { source: 'sz-preview', kind: 'heartbeat', parts: [], timestamp: Date.now() },
            }),
          )
        })
      await act(async () => Bun.sleep(3_600))
      const depois = screen.queryByTitle('Pré-visualização')
      if (sinalDeVida) {
        expect(document.querySelector('[data-sz-preview-gap]')).toBeNull()
        expect(depois).toBe(antes)
      } else {
        expect(depois === antes && !document.querySelector('[data-sz-preview-gap]')).toBe(false)
      }
    }, 10_000)
  }

  // Lote 2 da missão (21/11/2026): o programa que prende a si mesmo logo no começo (um laço no topo)
  // não dá o batimento imediato a tempo no Chromium: a mensagem fica presa até a tarefa acabar.
  // Com o documento ANTERIOR vivo na hora do pedido, nada o impedia de entrar; trocar o iframe
  // não adianta, só roda o programa de novo e atrasa a guarda de laços (medido: três trocas e o
  // aviso "laço interrompido" ~15 s depois, com a prévia dizendo "Rodando").
  it('documento novo calado com o anterior vivo no pedido não é trocado', async () => {
    const project = createPreviewProject()
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    render(<PreviewIframe />)
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    const antes = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    antes.addEventListener(
      'load',
      (event) => {
        if (antes.getAttribute('srcdoc')?.includes('Documento B')) event.stopImmediatePropagation()
      },
      true,
    )
    const contentWindow = antes.contentWindow
    if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
    // O documento A está vivo: o batimento dele chega logo antes do pedido do B.
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: contentWindow,
          origin: 'null',
          data: { source: 'sz-preview', kind: 'heartbeat', parts: [], timestamp: Date.now() },
        }),
      )
    })
    act(() =>
      useProjectStore.setState({
        project: {
          ...project,
          files: {
            ...project.files,
            'index.html': project.files['index.html'].replace('Preview automático', 'Documento B'),
          },
        },
        isDirty: false,
      }),
    )
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Documento B'), { timeout: 3000 })
    // O B prende a si mesmo: nem batimento nem load.
    await act(async () => Bun.sleep(3_600))
    expect(document.querySelector('[data-sz-preview-gap]') === null).toBe(true)
    expect(screen.queryByTitle('Pré-visualização') === antes).toBe(true)
  }, 10_000)

  // Revisão do lote 2 (21/11/2026): o caso real do resgate é o anterior que FALOU e calou (preso),
  // não um que nunca falou. Com 1,5 s de silêncio (o batimento é de 1 por segundo) ele já conta
  // como preso; a primeira versão do conserto esperava 2,5 s e deixava o documento novo na fila.
  for (const silencio of [1500, 3000] as const) {
    it(`anterior calado há ${silencio} ms no pedido: o documento novo que não entra é trocado`, async () => {
      const project = createPreviewProject()
      useProjectStore.setState({ project, isDirty: false, saveError: null })
      render(<PreviewIframe />)
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      const antes = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
      antes.addEventListener(
        'load',
        (event) => {
          if (antes.getAttribute('srcdoc')?.includes('Documento B'))
            event.stopImmediatePropagation()
        },
        true,
      )
      const contentWindow = antes.contentWindow
      if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            source: contentWindow,
            origin: 'null',
            data: { source: 'sz-preview', kind: 'heartbeat', parts: [], timestamp: Date.now() },
          }),
        )
      })
      await act(async () => Bun.sleep(silencio))
      act(() =>
        useProjectStore.setState({
          project: {
            ...project,
            files: {
              ...project.files,
              'index.html': project.files['index.html'].replace(
                'Preview automático',
                'Documento B',
              ),
            },
          },
          isDirty: false,
        }),
      )
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Documento B'), { timeout: 3000 })
      await act(async () => Bun.sleep(3_600))
      const depois = screen.queryByTitle('Pré-visualização')
      expect(depois === antes && !document.querySelector('[data-sz-preview-gap]')).toBe(false)
    }, 15_000)
  }

  // Revisão do lote 2 (21/11/2026): trocar o iframe a cada Parar deixava o quadro descartado preso
  // no processo da prévia (medido no Chromium 159: 8 Parar e Rodar, 8 documentos a mais, mesmo com
  // um programa vazio; 8 edições no mesmo iframe, nenhum). Com o jogo vivo, o Parar leva o próprio
  // iframe ao documento em branco.
  it('Parar com o jogo vivo leva o mesmo iframe ao documento em branco', async () => {
    const project = createPreviewProject()
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    render(<PreviewIframe />)
    const antes = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    fireEvent.load(antes)
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    fireEvent.load(antes)
    const contentWindow = antes.contentWindow
    if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: contentWindow,
          origin: 'null',
          data: { source: 'sz-preview', kind: 'heartbeat', parts: [], timestamp: Date.now() },
        }),
      )
    })
    await act(async () => {
      useProRun.getState().actions?.stop()
    })
    await waitFor(() => expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC))
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    await act(async () => Bun.sleep(2_400))
    expect(document.querySelector('[data-sz-preview-gap]')).toBeNull()
    expect(screen.queryByTitle('Pré-visualização')).toBe(antes)
  }, 10_000)

  // A rede de segurança: o jogo que prendeu há pouco (ainda com batimento recente) não deixa o
  // documento em branco entrar no mesmo iframe; depois de um instante, o Parar troca como preso.
  it('Parar com o jogo que acabou de prender troca o iframe logo depois', async () => {
    const project = createPreviewProject()
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    render(<PreviewIframe />)
    const antes = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    fireEvent.load(antes)
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    fireEvent.load(antes)
    const contentWindow = antes.contentWindow
    if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: contentWindow,
          origin: 'null',
          data: { source: 'sz-preview', kind: 'heartbeat', parts: [], timestamp: Date.now() },
        }),
      )
    })
    // O processo preso não deixa o documento em branco carregar.
    antes.addEventListener(
      'load',
      (event) => {
        if (antes.getAttribute('srcdoc') === PAUSED_PREVIEW_DOC) event.stopImmediatePropagation()
      },
      true,
    )
    await act(async () => {
      useProRun.getState().actions?.stop()
    })
    await act(async () => Bun.sleep(2_400))
    const depois = screen.queryByTitle('Pré-visualização')
    expect(depois === antes && !document.querySelector('[data-sz-preview-gap]')).toBe(false)
  }, 10_000)

  // Revisão do lote 2 (21/11/2026): o documento em branco (depois do Parar, na abertura, com a
  // marca de execução) não tem programa nenhum e não segura processo. O novo que não entra a
  // partir dele está preso em si mesmo; trocá-lo só rodaria o programa de novo.
  it('começar do parado: o documento novo preso em si mesmo não é trocado', async () => {
    const project = createPreviewProject()
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    render(<PreviewIframe />)
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    await act(async () => {
      useProRun.getState().actions?.stop()
    })
    await waitFor(() => expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC), { timeout: 3000 })
    const parado = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    fireEvent.load(parado)
    parado.addEventListener(
      'load',
      (event) => {
        if (parado.getAttribute('srcdoc') !== PAUSED_PREVIEW_DOC) event.stopImmediatePropagation()
      },
      true,
    )
    // Mais tempo que qualquer janela de silêncio: o documento em branco nunca fala.
    await act(async () => Bun.sleep(3_000))
    await act(async () => {
      useProRun.getState().actions?.run()
    })
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'), {
      timeout: 3000,
    })
    await act(async () => Bun.sleep(3_600))
    expect(document.querySelector('[data-sz-preview-gap]')).toBeNull()
    expect(screen.queryByTitle('Pré-visualização')).toBe(parado)
  }, 15_000)

  // Lote 3.1 (19/11/2026): com a prévia em outra origem o iframe usa `src`, e o `srcdoc` lido do
  // DOM era nulo. Resultado: o Parar nunca reconhecia o jogo preso e não abria o intervalo sem
  // iframe que libera o processo travado.
  it('em outra origem, o Parar reconhece o jogo preso e troca o iframe com o intervalo', async () => {
    useProjectStore.setState({ project: createPreviewProject(), isDirty: false, saveError: null })
    // A validação compara com a origem do host; o happy-dom começa sem endereço ("null").
    // ⚠️ O endereço é global do processo: os outros arquivos da pasta rodam no mesmo processo e
    // conferem a origem (o `StudioProjectPlayer` reprovava). Volta ao endereço de antes no fim.
    const happyDOM = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
    const previousURL = window.location.href
    happyDOM?.setURL('http://localhost:5173/estudio')
    try {
      const adapter = {
        createPreviewUrl: async () => 'https://previa.exemplo.test/jogo.html',
        releasePreviewUrl: () => undefined,
      }
      render(
        <StudioExecutionProvider
          value={{
            editingAccess: 'author',
            autoRun: true,
            requireIsolatedPreview: true,
            muted: false,
            originAdapter: adapter,
          }}
        >
          <PreviewIframe />
        </StudioExecutionProvider>,
      )
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      const frame = await waitFor(
        () => {
          const iframe = screen.getByTitle('Pré-visualização')
          expect(iframe.getAttribute('src')).toBe('https://previa.exemplo.test/jogo.html')
          return iframe
        },
        { timeout: 3000 },
      )
      fireEvent.load(frame)
      await waitFor(() => expect(useProRun.getState().state?.phase).toBe('running'))
      // Nenhum batimento desde o load, e o relógio passou do limite de silêncio.
      const realNow = Date.now
      Date.now = () => realNow() + 10_000
      try {
        act(() => useProRun.getState().actions?.stop())
        expect(document.querySelector('[data-sz-preview-gap]')).not.toBeNull()
      } finally {
        Date.now = realNow
      }
    } finally {
      happyDOM?.setURL(previousURL)
    }
  })

  it('a casca em outro site que nunca fica pronta volta ao documento direto e avisa', async () => {
    // Revisão da missão (achado E5): sem `sz-shell:ready` o documento nunca era enviado e o palco
    // ficava vazio com a barra dizendo "rodando".
    useProjectStore.setState({ project: createPreviewProject(), isDirty: false, saveError: null })
    const happyDOM = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
    const previousURL = window.location.href
    happyDOM?.setURL('http://localhost:5173/estudio')
    useLogsStore.setState({ entries: [] })
    try {
      render(
        <StudioExecutionProvider
          value={{
            editingAccess: 'author',
            autoRun: true,
            requireIsolatedPreview: false,
            muted: false,
            shellUrl: 'https://casca.exemplo.test/v1/classic-shell/1.html',
          }}
        >
          <PreviewIframe />
        </StudioExecutionProvider>,
      )
      expect(screen.getByTitle('Pré-visualização').getAttribute('src')).toBe(
        'https://casca.exemplo.test/v1/classic-shell/1.html',
      )
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'), {
        timeout: 6000,
      })
      expect(screen.getByTitle('Pré-visualização').getAttribute('src')).toBeNull()
      expect(
        useLogsStore.getState().entries.some((entry) => entry.text.includes('prévia isolada')),
      ).toBe(true)
    } finally {
      happyDOM?.setURL(previousURL)
    }
  }, 10_000)

  it('na casca, o "carregou" de um documento já trocado não vale pelo atual', async () => {
    // Achado E7 da revisão de 20/11: o aviso não dizia qual documento carregou.
    const project = createPreviewProject()
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    const happyDOM = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
    const previousURL = window.location.href
    happyDOM?.setURL('http://localhost:5173/estudio')
    const origin = 'https://casca.exemplo.test'
    try {
      render(
        <StudioExecutionProvider
          value={{
            editingAccess: 'author',
            autoRun: true,
            requireIsolatedPreview: false,
            muted: false,
            shellUrl: `${origin}/v1/classic-shell/1.html`,
          }}
        >
          <PreviewIframe />
        </StudioExecutionProvider>,
      )
      const frame = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
      // O happy-dom não dá janela a um iframe com `src` de outro site: uma janela falsa no próprio
      // elemento (é o que o componente consulta para mandar e para autenticar a origem do aviso).
      const enviados: { type?: string; seq?: number; document?: string }[] = []
      // Uma porta de mensagens de verdade faz o papel da janela da casca (é uma origem de
      // mensagem válida), com o envio anotado no lugar de entregue.
      const casca = new MessageChannel().port1
      casca.postMessage = (data: { type?: string; seq?: number; document?: string }) => {
        enviados.push(data)
      }
      Object.defineProperty(frame, 'contentWindow', { configurable: true, get: () => casca })
      const daCasca = (data: unknown) =>
        act(() => {
          const event = new MessageEvent('message', { origin, data })
          // Match the contentWindow fixture without pretending it is a complete Window.
          Object.defineProperty(event, 'source', { value: casca })
          window.dispatchEvent(event)
        })
      fireEvent.load(frame)
      daCasca({ type: 'sz-shell:ready' })
      const pedidos = () => enviados.filter((message) => message.type === 'sz-shell:load')
      // A casca carrega o primeiro documento (a prévia parada) e avisa, como a página dela faria.
      await waitFor(() => expect(pedidos().length).toBeGreaterThan(0))
      daCasca({ type: 'sz-shell:loaded', seq: pedidos().at(-1)?.seq })
      await waitFor(() => expect(pedidos().at(-1)?.document).toContain('Preview automático'), {
        timeout: 3000,
      })
      const antigo = pedidos().at(-1)?.seq
      act(() =>
        useProjectStore.setState({
          project: {
            ...project,
            files: {
              ...project.files,
              'index.html': project.files['index.html'].replace(
                'Preview automático',
                'Documento B',
              ),
            },
          },
          isDirty: false,
        }),
      )
      await waitFor(() => expect(pedidos().at(-1)?.document).toContain('Documento B'), {
        timeout: 3000,
      })
      const atual = pedidos().at(-1)?.seq
      expect(typeof antigo).toBe('number')
      expect(atual).toBe((antigo ?? 0) + 1)
      const avisosDeSom = () => enviados.filter((message) => message.type === 'sz:audio').length
      const antes = avisosDeSom()
      daCasca({ type: 'sz-shell:loaded', seq: antigo })
      expect(avisosDeSom()).toBe(antes)
      daCasca({ type: 'sz-shell:loaded', seq: atual })
      expect(avisosDeSom()).toBe(antes + 1)
    } finally {
      happyDOM?.setURL(previousURL)
    }
  }, 10_000)

  // Um jogo preso num cálculo sem fim segura o processo da prévia: trocar o `srcDoc` do mesmo
  // iframe espera o cálculo, um iframe novo roda na hora (medido no navegador, ver
  // `e2e/preview-hostile-programs.spec.ts`). No caminho normal o iframe NÃO pode ser trocado.
  // Desde a revisão do lote 2 (21/11/2026) o Parar com o jogo vivo também mantém o iframe (o
  // descartado ficava preso no processo da prévia); o jogo preso segue trocado, com o intervalo
  // sem iframe (testes "libera uma primeira execução sem load" e "acabou de prender").
  it('Rodar de novo e Parar com o jogo vivo mantêm o mesmo iframe', async () => {
    useProjectStore.setState({ project: createPreviewProject(), isDirty: false, saveError: null })
    render(<PreviewIframe />)
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    const rodando = await waitFor(() => {
      const doc = getPreviewSrcDoc()
      expect(doc).toContain('Preview automático')
      return doc
    })
    const primeiro = screen.getByTitle('Pré-visualização')
    fireEvent.load(primeiro)

    act(() => useProRun.getState().actions?.reload?.())
    await waitFor(() => {
      expect(getPreviewSrcDoc()).toContain('Preview automático')
      expect(getPreviewSrcDoc()).not.toBe(rodando)
    })
    expect(screen.getByTitle('Pré-visualização') === primeiro).toBe(true)
    // This case stops a live reloaded game. Before load, stopping correctly
    // interrupts startup and replaces its potentially busy process.
    fireEvent.load(primeiro)

    act(() => useProRun.getState().actions?.stop())
    await waitFor(() => expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC))
    const depoisDeParar = screen.getByTitle('Pré-visualização')
    expect(depoisDeParar === primeiro).toBe(true)
    expect(depoisDeParar.getAttribute('sandbox')).toBe(
      'allow-scripts allow-modals allow-pointer-lock',
    )
  })

  // Em navegador que não isola a prévia, um jogo que congela a aba congelaria de novo a cada
  // abertura do projeto (a prévia roda sozinha). A marca de execução quebra o laço.
  // Desde o achado E6 (20/11) a marca é por aba: `sz:run-tripwire:<projeto>#<aba>`.
  const marcaDaAba = (projectId: string) => {
    const key = Object.keys(window.localStorage).find((k) =>
      k.startsWith(`sz:run-tripwire:${projectId}#`),
    )
    return key === undefined ? null : window.localStorage.getItem(key)
  }
  it('a marca já existe quando o documento executável é observado no DOM', async () => {
    const project = createPreviewProject()
    const key = `sz:run-tripwire:${project.id}`
    window.localStorage.removeItem(key)
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    // Observe antes da montagem e em qualquer iframe que entrar no contêiner:
    // o documento pode aparecer no primeiro commit ou num quadro substituto.
    // A microtarefa lê a marca após o commit, antes da tarefa que carrega o documento.
    // O MutationObserver do happy-dom perde callbacks em WeakRef durante o GC.
    // Este ensaio não distingue layout/passivo quando o React roda ambos no commit.
    const container = document.createElement('div')
    document.body.appendChild(container)
    const observed: Array<string | null> = []
    const setAttribute = HTMLIFrameElement.prototype.setAttribute
    const attributeWrites = spyOn(HTMLIFrameElement.prototype, 'setAttribute').mockImplementation(
      function (this: HTMLIFrameElement, name: string, value: string) {
        setAttribute.call(this, name, value)
        if (name.toLowerCase() === 'srcdoc' && String(value).includes('Preview automático'))
          queueMicrotask(() => {
            if (container.contains(this)) observed.push(marcaDaAba(project.id))
          })
      },
    )
    let unmount: (() => void) | undefined
    try {
      unmount = render(<PreviewIframe />, { container }).unmount
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      await waitFor(() => expect(observed.length).toBeGreaterThan(0))
      expect(observed.every((mark) => mark !== null)).toBe(true)
    } finally {
      attributeWrites.mockRestore()
      unmount?.()
      container.remove()
    }
  })

  it('a marca de execução permanece após sinais de vida e só sai ao parar ou sair corretamente', async () =>
    traceTripwire(async () => {
      const project = createPreviewProject()
      const chave = `sz:run-tripwire:${project.id}`
      window.localStorage.removeItem(chave)
      useProjectStore.setState({ project, isDirty: false, saveError: null })
      const montada = render(<PreviewIframe />)
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      const iframe = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
      expect(marcaDaAba(project.id)).not.toBeNull()

      const contentWindow = iframe.contentWindow
      if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
      const batimento = () =>
        act(() => {
          window.dispatchEvent(
            new MessageEvent('message', {
              source: contentWindow,
              origin: 'null',
              data: { source: 'sz-preview', kind: 'heartbeat', parts: [], timestamp: Date.now() },
            }),
          )
        })
      batimento()
      batimento()
      expect(marcaDaAba(project.id)).not.toBeNull()
      batimento()
      expect(marcaDaAba(project.id)).not.toBeNull()
      // Um jogo pode travar depois de já ter enviado batimentos. Encerrar corretamente,
      // não um batimento anterior, é o que permite a próxima abertura automática.

      // A aba congelou com o jogo rodando: nada desmontou, a marca ficou. Na abertura seguinte...
      montada.unmount()
      expect(marcaDaAba(project.id)).toBeNull()
      // A marca que uma aba congelada deixa (aqui no formato sem dono, que conta como parada).
      window.localStorage.setItem(chave, String(Date.now()))
      useUIStore.setState({ previewRunning: true })
      render(<PreviewIframe />)
      fireEvent.load(screen.getByTitle('Pré-visualização'))
      await waitFor(() => expect(useProRun.getState().state?.phase).toBe('idle'))
      expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
      expect(window.localStorage.getItem(chave)).toBeNull()

      // ...a prévia espera o Rodar, e aí roda (com a marca posta de novo).
      act(() => useProRun.getState().actions?.run())
      await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
      expect(marcaDaAba(project.id)).not.toBeNull()
    }))

  it('o erro do jogo vira a fase "erro" com o lugar no código e o sinal do bloco; um jogo novo limpa', async () => {
    useProjectStore.setState({ project: createPreviewProject(), isDirty: false, saveError: null })
    render(<PreviewIframe />)
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'))
    await waitFor(() => expect(useProRun.getState().state?.phase).toBe('running'))
    const iframe = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    const contentWindow = iframe.contentWindow
    if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: contentWindow,
          origin: 'null',
          data: {
            source: 'sz-preview',
            kind: 'runtimeError',
            parts: ['TypeError: Cannot read properties of undefined'],
            timestamp: Date.now(),
            error: { message: 'x', userCode: true, line: 7, col: 3 },
          },
        }),
      )
    })
    await waitFor(() => expect(useProRun.getState().state?.phase).toBe('error'))
    const state = useProRun.getState().state
    expect(state?.errorKind).toBe('runtime')
    expect(state?.errorAt).toEqual({ file: 'script.js', line: 7, column: 3 })
    expect(useHighlightStore.getState().runtimeMark).toMatchObject({ file: 'script.js', line: 7 })
    // Rodar de novo = documento novo: o erro e o sinal saem.
    act(() => useProRun.getState().actions?.reload?.())
    await waitFor(() => expect(useProRun.getState().state?.phase).toBe('running'))
    expect(useHighlightStore.getState().runtimeMark).toBeNull()
  })

  it('executa quando o projeto carregado chega depois da montagem do preview', async () => {
    render(<PreviewIframe />)

    expect(getPreviewSrcDoc()).toBe(PAUSED_PREVIEW_DOC)
    fireEvent.load(screen.getByTitle('Pré-visualização'))

    act(() => {
      useProjectStore.setState({
        project: createPreviewProject(),
        isDirty: false,
        saveError: null,
      })
    })

    await waitFor(() => {
      const doc = getPreviewSrcDoc()
      expect(doc).toContain('Preview automático')
      expect(doc).toMatch(/<!-- r:\d+ -->/)
    })
  })

  it('permite Pointer Lock para a câmera FPS sem abrir o isolamento de origem', () => {
    render(<PreviewIframe />)

    const sandbox = screen.getByTitle('Pré-visualização').getAttribute('sandbox') ?? ''
    expect(sandbox).toContain('allow-pointer-lock')
    expect(sandbox).not.toContain('allow-same-origin')
  })

  it('mostra gamepad automaticamente somente em touch quando a IR usa teclado', async () => {
    const originalTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints')
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 1 })
    const project = createPreviewProject()
    if (!project.ir || !('behavior' in project.ir)) throw new Error('IR v2 esperada no teste')
    project.ir.behavior.loops.push({
      type: 'g2d:updateEachFrame',
      body: [{ type: 'g2d:topDown', spriteVar: 'jogador', speed: 4 }],
    })
    useProjectStore.setState({ project, isDirty: false, saveError: null })

    try {
      render(<PreviewIframe />)
      await waitFor(() => {
        expect(screen.getByRole('group', { name: 'Controles do jogo' })).not.toBeNull()
      })
    } finally {
      if (originalTouchPoints)
        Object.defineProperty(navigator, 'maxTouchPoints', originalTouchPoints)
      else Reflect.deleteProperty(navigator, 'maxTouchPoints')
    }
  })

  it('não mostra gamepad em dispositivo sem touch mesmo quando a IR usa teclado', async () => {
    const originalTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints')
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 0 })
    const project = createPreviewProject()
    if (!project.ir || !('behavior' in project.ir)) throw new Error('IR v2 esperada no teste')
    project.ir.behavior.loops.push({
      type: 'g2d:updateEachFrame',
      body: [{ type: 'g2d:topDown', spriteVar: 'jogador', speed: 4 }],
    })
    useProjectStore.setState({ project, isDirty: false, saveError: null })

    try {
      render(<PreviewIframe />)
      await waitFor(() => {
        expect(getPreviewSrcDoc()).toContain('Preview automático')
        expect(screen.queryByRole('group', { name: 'Controles do jogo' })).toBeNull()
      })
    } finally {
      if (originalTouchPoints)
        Object.defineProperty(navigator, 'maxTouchPoints', originalTouchPoints)
      else Reflect.deleteProperty(navigator, 'maxTouchPoints')
    }
  })
})

// Comportamento ANTERIOR (referência): montar o documento todo e ler o <title>.
// O `extractDocumentTitle` deve devolver EXATAMENTE o mesmo, sem parsear tudo.
function titleViaFullParse(html: string): string | null {
  try {
    const parsed = new DOMParser().parseFromString(html, 'text/html')
    const title = parsed.querySelector('title')?.textContent?.trim()
    if (title) return title
  } catch {
    // HTML malformado: cai para null (o componente usa o nome do projeto).
  }
  return null
}

describe('heldPreviewDocument (achado E4): o iframe trocado não recebe o documento que travou', () => {
  it('enquanto o próximo prepara, segura o documento que já estava', () => {
    expect(
      heldPreviewDocument({ holding: true, held: 'jogo-a', stuck: null, candidate: 'jogo-b' }),
    ).toBe('jogo-a')
  })

  it('mas não o que travou o iframe que acabou de ser trocado', () => {
    expect(
      heldPreviewDocument({ holding: true, held: 'preso', stuck: 'preso', candidate: 'novo' }),
    ).toBe(PAUSED_PREVIEW_DOC)
  })

  it('pronto o próximo, vale o próximo', () => {
    expect(
      heldPreviewDocument({ holding: false, held: 'preso', stuck: 'preso', candidate: 'novo' }),
    ).toBe('novo')
  })
})

describe('extractDocumentTitle (paridade com o parse completo)', () => {
  const cases: string[] = [
    // Sem título → null (caminho comum, antes montava o documento à toa).
    '<!doctype html><html><body><h1>oi</h1></body></html>',
    '',
    '   ',
    // Título simples.
    '<!doctype html><html><head><title>Meu Jogo</title></head><body></body></html>',
    // Espaços ao redor (devem ser aparados).
    '<head><title>   Espaçado   </title></head>',
    // Entidades HTML (precisam ser decodificadas como textContent faria).
    '<head><title>Frutas &amp; Verduras</title></head>',
    '<head><title>5 &lt; 10 &amp;&amp; 10 &gt; 5</title></head>',
    '<head><title>Aspas &quot;duplas&quot; e &#39;simples&#39;</title></head>',
    // Atributos na tag title.
    '<head><title lang="pt-BR">Com Atributo</title></head>',
    // Caixa alta (HTML é case-insensitive).
    '<head><TITLE>Maiúsculo</TITLE></head>',
    // Múltiplos títulos → vence o primeiro (igual querySelector).
    '<head><title>Primeiro</title><title>Segundo</title></head>',
    // Título vazio / só espaços → null.
    '<head><title></title></head>',
    '<head><title>   </title></head>',
    // Quebra de linha dentro do título.
    '<head><title>Linha 1\n  Linha 2</title></head>',
    // Não confundir com uma tag parecida.
    '<head><titlebar>Não é título</titlebar></head>',
    // Título no body (querySelector acharia mesmo assim).
    '<body><title>No Corpo</title></body>',
  ]

  for (const html of cases) {
    it(`casa o parse completo para: ${JSON.stringify(html).slice(0, 50)}`, () => {
      expect(extractDocumentTitle(html)).toBe(titleViaFullParse(html))
    })
  }
})

function createPreviewProject(): Project {
  return {
    ...createEmptyProject('project-preview', 'Projeto Preview'),
    files: {
      'index.html': `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Projeto Preview</title>
  </head>
  <body>
    <main>Preview automático</main>
  </body>
</html>`,
      'style.css': 'main { color: rgb(12, 83, 148); }',
      'script.js': 'document.body.dataset.executed = "true";',
    },
  }
}

function getPreviewSrcDoc(): string {
  const iframe = screen.getByTitle('Pré-visualização')
  return iframe.getAttribute('srcdoc') ?? ''
}

/**
 * ⭐ Regressão de um defeito MUDO: o documento esperava a fonte chegar
 * (`gameUiFontReady` segura o render) e depois montava o preview SEM ela. Nada
 * quebrava — a criança escolhia "Press Start 2P", nada mudava na tela, e o
 * jogo exportado (que passa pelo outro caminho) saía com a letra certa.
 *
 * Este teste anda pelo caminho do EDITOR, que era o único quebrado.
 */
describe('PreviewIframe — a fonte escolhida chega ao documento', () => {
  beforeEach(() => {
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
  })

  afterEach(() => {
    cleanup()
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
  })

  it('embute a fonte que o bloco pediu, e só ela', async () => {
    const project = createPreviewProject()
    useProjectStore.setState({
      project: {
        ...project,
        files: {
          ...project.files,
          'script.js': 'SZGame2D.useFont("pressStart2P");',
        },
        // ⚠️ A extensão instalada é PRÉ-REQUISITO: um projeto sem nenhuma não
        // recebe a fonte (é do HUD dos motores), e mandá-la seria 12 KB à toa
        // numa página de HTML e CSS.
        installedExtensions: [{ id: 'game-2d', version: '0.74.0', installedAt: 0 }],
      },
      isDirty: false,
      saveError: null,
    })

    render(<PreviewIframe />)
    fireEvent.load(screen.getByTitle('Pré-visualização'))

    await waitFor(() => {
      const doc = getPreviewSrcDoc()
      expect(doc).toContain('Preview automático')
      // A família resolvida chega ao runtime pelo bootstrap...
      expect(doc).toContain('Press Start 2P')
      // ...e os bytes vêm embutidos, porque a CSP do preview não busca fonte na rede.
      expect(doc).toContain('data:font/woff2;base64,')
      // Uma fonte só: as outras quatro nem entram no grafo.
      expect(doc.split('@font-face').length - 1).toBe(1)
    })
  })
})

function getRenderNonce(doc: string): number {
  const match = doc.match(/<!-- r:(\d+) -->/)
  expect(match).not.toBeNull()
  return Number(match?.[1])
}

describe('chosenCoverPausesSnapshots (B3, 26/09/2026): o preview para de fotografar pela capa RESOLVIDA, não pelo nome cru', () => {
  const imagem = {
    id: 'a1',
    name: 'tela-inicial',
    kind: 'image' as const,
    dataUrl: 'data:image/png;base64,AAA',
    source: 'upload' as const,
  }

  it('sem projeto, ou sem capa escolhida, as fotos seguem', () => {
    expect(chosenCoverPausesSnapshots(null)).toBe(false)
    expect(chosenCoverPausesSnapshots({ assets: [imagem] })).toBe(false)
  })

  it('capa escolhida que EXISTE no projeto segura as fotos', () => {
    expect(chosenCoverPausesSnapshots({ assets: [imagem], coverAssetName: 'tela-inicial' })).toBe(
      true,
    )
  })

  it('nome pendurado (a imagem já não está no projeto, ou não é imagem) NÃO segura as fotos: a capa cai na automática e ela precisa existir', () => {
    expect(chosenCoverPausesSnapshots({ assets: [], coverAssetName: 'tela-inicial' })).toBe(false)
    expect(
      chosenCoverPausesSnapshots({
        assets: [{ ...imagem, kind: 'audio' }],
        coverAssetName: 'tela-inicial',
      }),
    ).toBe(false)
  })
})

describe('PreviewIframe — o Kit Plataforma troca de variante AO VIVO', () => {
  beforeEach(() => {
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
  })

  afterEach(() => {
    cleanup()
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
  })

  it('sem o kit no código, o runtime vem sem ele; a criança usa o kit e o runtime recarrega com ele', async () => {
    const base = createPreviewProject()
    const withJs = (js: string): Project => ({
      ...base,
      files: { ...base.files, 'script.js': js },
      installedExtensions: [{ id: 'game-3d', version: '0.31.0', installedAt: 0 }],
    })
    // `MAX_STAGE_MESHES` só existe no fragmento do kit; `platformKitAbsent` só na variante sem.
    useProjectStore.setState({
      project: withJs('const cena = SZGame3D.createFullscreenScene("#000");'),
      isDirty: false,
      saveError: null,
    })
    render(<PreviewIframe />)
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    await waitFor(
      () => {
        const doc = getPreviewSrcDoc()
        expect(doc).toContain('platformKitAbsent')
        expect(doc).not.toContain('MAX_STAGE_MESHES')
      },
      { timeout: 5000 },
    )

    act(() => {
      useProjectStore.setState({
        project: withJs('const jogo = SZGame3D.createPlatformScene("tela");'),
        isDirty: true,
        saveError: null,
      })
    })
    await waitFor(
      () => {
        const doc = getPreviewSrcDoc()
        expect(doc).toContain('MAX_STAGE_MESHES')
        expect(doc).not.toContain('platformKitAbsent')
      },
      { timeout: 5000 },
    )
  })
})

/**
 * O jeito do Explorador na prévia da Cena Viva (L8, 11/12/2026): a dica entra no documento só com
 * `features.explorador`, e o aviso das linhas que rodam acende o bloco (as linhas vão ao
 * `highlightStore`); um documento novo apaga. Sem o jeito (Faísca e as outras faixas), nada muda.
 */
describe('PreviewIframe — o jeito do Explorador na Cena Viva', () => {
  beforeEach(() => {
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
    useHighlightStore.setState({ cenaRunningLines: [] })
  })
  afterEach(() => {
    cleanup()
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    useUIStore.setState({ previewRunning: true })
    useHighlightStore.setState({ cenaRunningLines: [] })
  })

  function cenaProject(): Project {
    return {
      ...createPreviewProject(),
      installedExtensions: [{ id: 'cena-viva', version: '0.2.0', installedAt: 0 }],
    }
  }

  async function renderWith(explorador: boolean, faisca = false) {
    const { STANDALONE_CONFIG, StudioConfigProvider } = await import('../../studio/config')
    useProjectStore.setState({ project: cenaProject(), isDirty: false, saveError: null })
    render(
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, explorador, faisca }}>
        <PreviewIframe />
      </StudioConfigProvider>,
    )
    fireEvent.load(screen.getByTitle('Pré-visualização'))
    await waitFor(() => expect(getPreviewSrcDoc()).toContain('Preview automático'), {
      timeout: 5000,
    })
  }

  it('com o jeito, a dica vai ao documento e as linhas que rodam acendem; um jogo novo apaga', async () => {
    await renderWith(true)
    expect(getPreviewSrcDoc()).toContain('window.__szCenaVivaJeito = "explorador";')
    const iframe = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    const contentWindow = iframe.contentWindow
    if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
    const send = (data: unknown) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', { source: contentWindow, origin: 'null', data }),
        )
      })
    // De outro projeto (um documento antigo) não acende nada.
    send({ type: 'sz:cena-viva-passos', projectId: 'outro', linhas: [9] })
    expect(useHighlightStore.getState().cenaRunningLines).toEqual([])
    send({ type: 'sz:cena-viva-passos', projectId: 'project-preview', linhas: [9, 14] })
    expect(useHighlightStore.getState().cenaRunningLines).toEqual([9, 14])
    // Rodar de novo = documento novo: nada aceso até o motor avisar de novo.
    act(() => useProRun.getState().actions?.reload?.())
    await waitFor(() => expect(useHighlightStore.getState().cenaRunningLines).toEqual([]))
  })

  it('o Parar do palco vira "Parado" no Estúdio (F2); o Rodar do palco volta a "Rodando"', async () => {
    await renderWith(false)
    const iframe = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    const contentWindow = iframe.contentWindow
    if (!contentWindow) throw new Error('O happy-dom não deu janela ao iframe')
    const send = (data: unknown) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', { source: contentWindow, origin: 'null', data }),
        )
      })
    await waitFor(() => expect(useProRun.getState().state?.phase).toBe('running'))
    expect(useProRun.getState().state?.held).toBeUndefined()
    // De outro projeto (um documento antigo) não muda nada.
    send({ type: 'sz:cena-viva', projectId: 'outro', acao: 'parar' })
    expect(useProRun.getState().state?.held).toBeUndefined()
    send({ type: 'sz:cena-viva', projectId: 'project-preview', acao: 'parar' })
    await waitFor(() => expect(useProRun.getState().state?.held === true).toBe(true))
    // O palco segue à vista (fase de jogo aberto), sem o Parar da barra.
    expect(useProRun.getState().state?.phase).toBe('running')
    expect(useProRun.getState().state?.canStop).toBe(false)
    send({ type: 'sz:cena-viva', projectId: 'project-preview', acao: 'rodar' })
    await waitFor(() => expect(useProRun.getState().state?.held === undefined).toBe(true))
  })

  it('no Explorador o jogo só roda no Rodar, e mudar um bloco volta à montagem', async () => {
    const jogo = (casas: number, coluna = 1) => `SZCenaViva.runProject(function __szProjectRun() {
  SZCenaViva.cena({
    palco: "2d",
    inicio: "pronta:praia",
    elenco: [
      { quem: "pronta:gato", coluna: ${coluna}, linha: 2 },
    ],
    roteiros: [
      { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.andar("direita", ${casas}); } },
    ],
  });
});
`
    const comCodigo = (js: string) =>
      act(() => {
        const atual = (useProjectStore.getState().project ?? cenaProject()) as Project
        useProjectStore.setState({
          project: { ...atual, files: { ...atual.files, 'script.js': js } },
        })
      })
    const { STANDALONE_CONFIG, StudioConfigProvider } = await import('../../studio/config')
    comCodigo(jogo(1))
    render(
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, explorador: true }}>
        <PreviewIframe />
      </StudioConfigProvider>,
    )
    const iframe = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
    const pedidos: { parar: boolean; velho: boolean; testar: boolean }[] = []
    // O happy-dom troca a janela do iframe a cada documento: uma só, para ouvir os pedidos.
    const palco = {
      postMessage(data: { type?: string; parar: boolean; velho: boolean; testar: boolean }) {
        if (data?.type === 'sz:cena-viva-montagem')
          pedidos.push({ parar: data.parar, velho: data.velho, testar: data.testar })
      },
    } as unknown as Window
    Object.defineProperty(iframe, 'contentWindow', { configurable: true, get: () => palco })
    const rodarNoPalco = () =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            source: palco,
            origin: 'null',
            data: { type: 'sz:cena-viva', projectId: 'project-preview', acao: 'rodar' },
          }),
        )
      })
    const parado = () => useProRun.getState().state?.held === true
    // O código da criança entra no documento como `data:` (a CSP confere o hash dele).
    const codigoDoDocumento = () =>
      [...getPreviewSrcDoc().matchAll(/data:text\/javascript;base64,([A-Za-z0-9+/=]+)/g)]
        .map((achado) => Buffer.from(achado[1] ?? '', 'base64').toString('utf8'))
        .join('\n')
    const documentoCom = async (trecho: string) => {
      await waitFor(() => expect(codigoDoDocumento().includes(trecho)).toBe(true), {
        timeout: 5000,
      })
      fireEvent.load(iframe)
    }
    const DICA = 'window.__szCenaVivaParado = true;</script>'

    // Abre parado, sem destaque: ainda não há mudança para testar.
    fireEvent.load(iframe)
    await documentoCom('eu.andar("direita", 1)')
    expect(getPreviewSrcDoc().includes(DICA)).toBe(true)
    await waitFor(() => expect(parado()).toBe(true))
    await waitFor(() =>
      expect(pedidos.at(-1)).toEqual({ parar: true, velho: false, testar: false }),
    )

    // O Rodar do palco roda na hora, no documento que já está aberto.
    const aberto = getPreviewSrcDoc()
    rodarNoPalco()
    await waitFor(() => expect(parado()).toBe(false))
    expect(getPreviewSrcDoc() === aberto).toBe(true)

    // Mudou um bloco: para, destaca o Rodar e NÃO troca o documento (cada um fica onde parou).
    comCodigo(jogo(4))
    await waitFor(() => expect(parado()).toBe(true))
    expect(pedidos.at(-1)).toEqual({ parar: true, velho: true, testar: true })
    await act(() => new Promise((resolve) => setTimeout(resolve, 1000)))
    expect(getPreviewSrcDoc() === aberto).toBe(true)

    // O Rodar do palco, agora, abre o documento novo, que já nasce rodando.
    const rodadas = useUIStore.getState().cenaRodadas
    rodarNoPalco()
    await documentoCom('eu.andar("direita", 4)')
    expect(getPreviewSrcDoc().includes(DICA)).toBe(false)
    expect(parado()).toBe(false)
    expect(useUIStore.getState().cenaRodadas).toBe(rodadas + 1)
    await waitFor(() =>
      expect(pedidos.at(-1)).toEqual({ parar: false, velho: false, testar: false }),
    )

    // Mudou o programa e a casa: o documento novo abre parado, com a arrumação de agora.
    comCodigo(jogo(2, 3))
    await documentoCom('coluna: 3')
    expect(getPreviewSrcDoc().includes(DICA)).toBe(true)
    await waitFor(() => expect(pedidos.at(-1)).toEqual({ parar: true, velho: false, testar: true }))
  }, 20_000)

  it('na Faísca o projeto abre rodando; no Explorador, só o Rodar com o jogo escondido', async () => {
    const dica = '<script>window.__szCenaVivaParado = true;</script>'
    await renderWith(false, true)
    expect(getPreviewSrcDoc().includes(dica)).toBe(false)
    expect(useProRun.getState().state?.held).toBeUndefined()
    cleanup()
    useUIStore.setState({ cenaRodarAoAbrir: true })
    await renderWith(true)
    expect(getPreviewSrcDoc().includes(dica)).toBe(false)
    expect(useProRun.getState().state?.held).toBeUndefined()
    // A marca vale uma vez: o próximo projeto abre parado.
    expect(useUIStore.getState().cenaRodarAoAbrir).toBe(false)
    cleanup()
    await renderWith(true)
    expect(getPreviewSrcDoc().includes(dica)).toBe(true)
  })

  it('sem o jeito (as outras faixas), a dica não entra no documento', async () => {
    await renderWith(false)
    // O motor cita a dica (lê se ela existe); o que não pode entrar é o script que a define.
    expect(getPreviewSrcDoc().includes('window.__szCenaVivaJeito = "explorador";')).toBe(false)
    expect(getPreviewSrcDoc().includes('window.__szCenaVivaJeito = "faisca";')).toBe(false)
  })

  it('na Faísca (L4, F6), a dica da Faísca vai ao documento (bloco aceso, Começo, rastro)', async () => {
    await renderWith(false, true)
    expect(getPreviewSrcDoc()).toContain('window.__szCenaVivaJeito = "faisca";')
    expect(getPreviewSrcDoc().includes('window.__szCenaVivaJeito = "explorador";')).toBe(false)
  })
})
