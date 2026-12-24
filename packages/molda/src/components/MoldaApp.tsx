/**
 * `<MoldaApp>`: o componente embarcável. Uncontrolled: galeria ⇄ editor por
 * estado interno; o host só entrega o adapter (tema, Estúdio, deep link) e,
 * se quiser, a persistência (a nuvem do kids embrulha a local).
 *
 * `data-molda-theme` no root escopa TODOS os tokens `mld-*` (o CSS nunca toca
 * o `<html>` do host).
 */
import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import { clsx } from 'clsx'
import type { JSX } from 'react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { unlistedReadIssues } from '../core/assetSummary'
import { COPY } from '../core/copy'
import { MOLDA_LIMITS } from '../core/limits'
import { moldeBounds } from '../core/model'
import { createGallerySceneSource } from '../state/gallerySceneSource'
import { createGalleryStore } from '../state/galleryStore'
import {
  getDefaultMoldaPersistence,
  getMoldaGenerationStore,
  type MoldaPersistence,
} from '../state/persistence'
import {
  MoldaAppProvider,
  type MoldaHostAdapter,
  type MoldaInitialModel,
  useGallery,
  useMoldaApp,
} from './appContext'
import type { MoldaCompletionControl } from './completionControl'
import { DeferredModule } from './editor/DeferredEditor'
import { EditorScreen } from './editor/EditorScreen'
import { type MoldeDaOficina, MoldeDaOficinaContext } from './editor/scene/moldeContext'
import { GalleryScreen } from './gallery/GalleryScreen'
import { MoldaToolAccessProvider } from './toolAccess'
import { ToastProvider, useToast } from './ui/Toast'

export interface MoldaAppProps {
  adapter?: MoldaHostAdapter
  /** Default: a persistência local do namespace corrente. */
  persistence?: MoldaPersistence
  className?: string
  /** Informa ao host quando a oficina ocupa a área de criação. */
  onWorkspaceChange?: (active: boolean) => void
  onCompletionControlChange?: (control: MoldaCompletionControl | null) => void
}

type Screen = { type: 'gallery' } | { type: 'editor'; assetId: string; workshop: boolean }

const EMPTY_ADAPTER: MoldaHostAdapter = {}

/**
 * A oficina 3D é o pedaço mais pesado do pacote. Estática, ela entrava
 * no bundle inicial e a criança baixava a oficina inteira só para ver a galeria; carregada
 * sob demanda, ela só chega quando uma criação abre.
 */
const loadSceneWorkshop = () =>
  import('./editor/scene/SceneWorkshopHost').then((module) => module.SceneWorkshopHost)

/** Abre a criação do deep link assim que a galeria carregar (e a nuvem assentar). */
function InitialAssetOpener({
  id,
  onOpen,
  onMissing,
}: {
  id: string | undefined
  onOpen: (id: string) => void
  /** `true` = a galeria já conta que a criação sumiu, sem o aviso flutuante. */
  onMissing: () => boolean
}): null {
  const ready = useGallery((state) => state.loaded && !state.syncing)
  const exists = useGallery((state) => id !== undefined && state.assets.some((a) => a.id === id))
  const { persistence } = useMoldaApp()
  const listed = useGallery((state) => state.assets)
  const unreadable = unlistedReadIssues(persistence.getReadIssues?.() ?? [], listed).some(
    (issue) => issue.id === id,
  )
  const { showToast } = useToast()
  const done = useRef(false)
  useEffect(() => {
    if (!id || done.current || !ready) return
    done.current = true
    if (exists && !unreadable) onOpen(id)
    // Criação que não está neste aparelho (nem desceu da nuvem): a galeria abre e AVISA,
    // em vez de ficar muda (o "Editar" do Estúdio chega por aqui).
    else if (unreadable || !onMissing())
      showToast(unreadable ? COPY.gallery.recoveryHint : COPY.gallery.creationGone)
  }, [id, ready, exists, unreadable, onOpen, onMissing, showToast])
  return null
}

/**
 * Abre o modelo com molde do host (`adapter.initialModel`), 1x: reabre o modelo de mesmo nome ou
 * cria um com a caixa do molde. Espera a galeria e a nuvem assentarem, como o deep link.
 */
function InitialModelOpener({
  model,
  onOpen,
}: {
  model: MoldaInitialModel | undefined
  /** Abre a criação do molde (o MoldaApp guarda que ela é a do molde). */
  onOpen: (id: string) => void
}): null {
  const ready = useGallery((state) => state.loaded && !state.syncing)
  const { gallery } = useMoldaApp()
  const { showToast } = useToast()
  const done = useRef(false)
  useEffect(() => {
    if (!model || done.current || !ready) return
    done.current = true
    // O nome com sufixo também conta (`molde-geladeira-2`): quando o nome puro já era de outra
    // criação, a galeria criou esta com sufixo, e da próxima vez ela tem que ser achada.
    const doMolde = (name: string) =>
      name === model.name ||
      (name.startsWith(`${model.name}-`) && /^\d+$/.test(name.slice(model.name.length + 1)))
    const existing = gallery
      .getState()
      .assets.find((asset) => asset.kind === 'model' && doMolde(asset.name))
    if (existing) {
      onOpen(existing.id)
      return
    }
    void gallery
      .getState()
      .create({ kind: 'model', name: model.name, starterBox: model.box })
      .then((result) => {
        if (result.ok) onOpen(result.asset.id)
        else showToast(COPY.gallery.moldeError)
      })
  }, [model, ready, gallery, onOpen, showToast])
  return null
}

export function MoldaApp({
  adapter,
  persistence,
  className,
  onWorkspaceChange,
  onCompletionControlChange,
}: MoldaAppProps): JSX.Element {
  const adapterValue = adapter ?? EMPTY_ADAPTER
  const [persist] = useState(() => persistence ?? getDefaultMoldaPersistence())
  // Modelos, texturas e céus compartilham o banco do perfil e a mesma galeria.
  const [sceneStore] = useState(() => getMoldaGenerationStore())
  const [scene] = useState(() => createGallerySceneSource(sceneStore))
  const [gallery] = useState(() => createGalleryStore(persist, { scene }))
  const [screen, setScreen] = useState<Screen>({ type: 'gallery' })
  // O molde do host: lido 1x (o adapter pode mudar de identidade a cada render).
  const [initialModel] = useState(() => adapterValue.initialModel)
  // A criação aberta pelo molde: só ela ganha o guia e as conferências na oficina.
  const [moldeId, setMoldeId] = useState<string | null>(null)
  const molde = useMemo<MoldeDaOficina | null>(() => {
    if (!initialModel) return null
    const { min, max } = moldeBounds(initialModel.box)
    return {
      name: initialModel.box.name ?? initialModel.name,
      min,
      max,
      maxTriangles: initialModel.maxTriangles ?? MOLDA_LIMITS.maxTriangles,
    }
  }, [initialModel])
  const screenRef = useRef(screen)
  const editorControl = useRef<MoldaCompletionControl | null>(null)
  useLayoutEffect(() => {
    screenRef.current = screen
  }, [screen])
  const registerControl = useCallback((control: MoldaCompletionControl | null) => {
    editorControl.current = control
  }, [])
  useEffect(() => {
    if (!onCompletionControlChange) return
    const control: MoldaCompletionControl = {
      async flush() {
        const before = screenRef.current
        if (before.type === 'gallery') return null
        const editor = editorControl.current
        if (!editor) throw new Error('A criação ainda está abrindo')
        const result = await editor.flush()
        const after = screenRef.current
        if (
          after.type !== 'editor' ||
          after.assetId !== before.assetId ||
          editorControl.current !== editor ||
          result?.id !== before.assetId
        )
          throw new Error('A criação aberta mudou durante o salvamento')
        return result
      },
    }
    onCompletionControlChange(control)
    return () => onCompletionControlChange(null)
  }, [onCompletionControlChange])
  const editorOpen = screen.type === 'editor'
  useLayoutEffect(() => {
    onWorkspaceChange?.(editorOpen)
    return () => onWorkspaceChange?.(false)
  }, [editorOpen, onWorkspaceChange])
  /** Todo modelo abre na oficina 3D. A leitura converte arquivos antigos quando necessário. */
  function open(assetId: string): void {
    const summary = gallery.getState().getById(assetId)
    setScreen({ type: 'editor', assetId, workshop: summary?.kind === 'model' })
  }

  const openMolde = useCallback((id: string) => {
    setMoldeId(id)
    setScreen({ type: 'editor', assetId: id, workshop: true })
  }, [])

  useEffect(() => {
    void gallery.getState().load()
    return gallery.getState().attachPersistence()
  }, [gallery])

  const onChange = adapterValue.onChange
  useEffect(() => {
    if (!onChange) return
    return gallery.subscribe((state, previous) => {
      if (state.assets !== previous.assets) onChange()
    })
  }, [gallery, onChange])

  // O Explorador tem a página "Este modelo não está mais aqui", com o caminho para a caixa.
  const contaQueSumiu = adapterValue.presentation?.band === 'explorador'
  const [missingModel, setMissingModel] = useState(false)
  const onMissing = useCallback(() => {
    setMissingModel(contaQueSumiu)
    return contaQueSumiu
  }, [contaQueSumiu])
  const context = useMemo(
    () => ({
      adapter: adapterValue,
      gallery,
      persistence: persist,
      scene,
      missingModel,
      forgetMissingModel: () => setMissingModel(false),
    }),
    [adapterValue, gallery, persist, scene, missingModel],
  )

  return (
    <div
      data-molda-theme={adapterValue.theme ?? 'light'}
      data-creator-reduced-motion={adapterValue.presentation?.supports.reducedMotion || undefined}
      className={clsx(
        'relative flex h-full min-h-0 flex-col overflow-hidden bg-mld-bg text-mld-text',
        className,
      )}
    >
      <CreatorPresentationProvider value={adapterValue.presentation ?? null}>
        <CreatorPresentationActionsProvider value={adapterValue.presentationControls ?? null}>
          <MoldaAppProvider value={context}>
            <MoldaToolAccessProvider access={adapterValue.toolAccess}>
              <ToastProvider>
                {screen.type === 'gallery' ? (
                  <GalleryScreen onOpen={open} />
                ) : screen.workshop ? (
                  <MoldeDaOficinaContext.Provider value={screen.assetId === moldeId ? molde : null}>
                    <DeferredModule
                      reloadPage
                      key={screen.assetId}
                      load={loadSceneWorkshop}
                      onBack={() => setScreen({ type: 'gallery' })}
                      props={{
                        store: sceneStore,
                        initialId: screen.assetId,
                        theme: adapterValue.theme ?? 'light',
                        onCompletionControlChange: registerControl,
                        ...(adapterValue.resyncToStudio
                          ? {
                              resyncToStudio: adapterValue.resyncToStudio,
                              canResyncToStudio: adapterValue.canResyncToStudio,
                            }
                          : {}),
                        onRouteChange: (id: string | null) => {
                          if (id === null) setScreen({ type: 'gallery' })
                        },
                      }}
                    />
                  </MoldeDaOficinaContext.Provider>
                ) : (
                  <EditorScreen
                    key={screen.assetId}
                    assetId={screen.assetId}
                    onCompletionControlChange={registerControl}
                    onBack={() => setScreen({ type: 'gallery' })}
                  />
                )}
                <InitialAssetOpener
                  id={adapterValue.initialAssetId}
                  onOpen={open}
                  onMissing={onMissing}
                />
                <InitialModelOpener model={initialModel} onOpen={openMolde} />
              </ToastProvider>
            </MoldaToolAccessProvider>
          </MoldaAppProvider>
        </CreatorPresentationActionsProvider>
      </CreatorPresentationProvider>
    </div>
  )
}
