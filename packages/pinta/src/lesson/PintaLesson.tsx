/** The lesson owns one complete drawing, isolated from the profile's personal gallery. */
import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
  useCreatorPresentation,
} from '@sistemazero/ui/creator-presentation'
import type { JSX, Ref } from 'react'
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { readPintaLessonDocument, writePintaLessonDocument } from '../assets/lesson'
import { type PintaAppContextValue, PintaAppProvider } from '../components/appContext'
import { EditorScreen } from '../components/editor/EditorScreen'
import { ToastProvider } from '../components/ui/Toast'
import { pintaValuesEqual } from '../core/assetEquality'
import type { PintaWorkshopAsset } from '../core/assetMemory'
import { COPY } from '../core/copy'
import { LEGACY_LESSON_ASSET_NAME, LESSON_ASSET_DEFAULT_NAME } from '../core/newAsset'
import { type PintaAsset, sanitizePintaAsset } from '../core/project'
import type { PintaHostAdapter } from '../core/types'
import { collectAssetBundle } from '../export/assetJson'
import { createClipboardStore } from '../state/clipboardStore'
import type { PintaEditorStore, PintaSaveResult } from '../state/editorStore'
import { createGalleryStore } from '../state/galleryStore'
import { createPintaLessonEditorPersistence } from '../state/lessonEditorPersistence'
import { createMemoryPersistence } from '../state/memoryPersistence'
import { createPaletteLibraryStore } from '../state/paletteLibraryStore'
import { createPintaPersistence, type PintaPersistence } from '../state/persistence'

export interface PintaLessonFeatures {
  resize?: boolean
  export?: boolean
}
export interface PintaLessonDocumentSnapshot {
  json: string
  root: PintaWorkshopAsset
  assets: readonly PintaWorkshopAsset[]
}
export interface PintaHandle {
  /** Historical single-asset API. Refuses a native document rather than truncating it. */
  getAsset(): PintaAsset
  save(): Promise<boolean>
  replaceAsset(asset: PintaAsset): boolean
  /** Flushes and captures the explicit root with every dependency. Null means unconfirmed. */
  captureDocument(): Promise<PintaLessonDocumentSnapshot | null>
  /** Portable recovery of the screen. Does not save or confirm a local/cloud revision. */
  captureUnsavedDocument(): Promise<PintaLessonDocumentSnapshot | null>
}
interface LessonOptions {
  presentation?: PintaHostAdapter['presentation']
  presentationControls?: PintaHostAdapter['presentationControls']
  persistence?: 'none' | 'local' | PintaPersistence<PintaWorkshopAsset>
  onChange?: (asset: PintaAsset) => void
  onDocumentChange?: () => void
  allowTools?: readonly string[]
  features?: PintaLessonFeatures
  theme?: 'light' | 'dark'
  handleRef?: Ref<PintaHandle | null>
  /**
   * O envio do bloco (`FAIXA_NA_AULA`, 17/12/2026): o "Pronto!" da tela da faixa chama isto.
   * `true` = enviado (a tela mostra a festa); `false` = não foi (o bloco mostra o porquê).
   */
  onFinish?: () => Promise<boolean>
  /** O Ouvir da plataforma (a voz do Zappy, só no Kids) para a tela da faixa. */
  renderPlatformListen?: PintaHostAdapter['renderPlatformListen']
  /**
   * A Proposta da parte (Visionário, 18/12/2026): objetivo (título da parte), público, critérios e
   * se a parte pede teste com pessoas. A tela do Visionário a mostra só para ler.
   */
  lessonBrief?: LessonBriefView
}
export type PintaLessonProps = LessonOptions &
  (
    | { initialAsset: PintaAsset; initialDocument?: never }
    | { initialDocument: string; initialAsset?: never }
  )
interface InitialDocument {
  root: PintaWorkshopAsset
  assets: readonly PintaWorkshopAsset[]
  native: boolean
}
function nomeDoDesenhoDaAula(asset: PintaAsset): PintaAsset {
  return asset.name === LEGACY_LESSON_ASSET_NAME
    ? { ...asset, name: LESSON_ASSET_DEFAULT_NAME }
    : asset
}
function legacyAsset(asset: PintaWorkshopAsset): PintaAsset {
  const legacy = sanitizePintaAsset(asset)
  if (!legacy || !pintaValuesEqual(asset, legacy))
    throw Error('Use a captura completa para ler este documento da aula.')
  return legacy
}
interface LiveEditor {
  asset(): PintaWorkshopAsset
  saved(): PintaWorkshopAsset
  linked(): readonly PintaWorkshopAsset[] | null
  flush(): Promise<PintaSaveResult>
  replaceLegacy?(asset: PintaAsset): void
}
function liveEditor<Asset extends PintaWorkshopAsset>(editor: PintaEditorStore<Asset>): LiveEditor {
  return {
    asset: () => editor.getState().asset,
    saved: () => editor.getState().savedAsset,
    linked: () => editor.getState().linkedAssets,
    flush: () => editor.getState().flush(),
  }
}
function Message({ theme, error }: { theme: 'light' | 'dark'; error?: string }): JSX.Element {
  return (
    <div
      data-pinta-theme={theme}
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-pin-bg text-pin-text"
    >
      <p
        role={error ? 'alert' : 'status'}
        className="m-auto max-w-80 p-6 text-center text-pin-text"
      >
        {error ?? COPY.gallery.loading}
      </p>
    </div>
  )
}

/** Props fix the seed for the mount. Opening another drawing requires another key. */
export function PintaLesson(props: PintaLessonProps): JSX.Element {
  const [input] = useState(() => ({
    initialAsset: props.initialAsset,
    initialDocument: props.initialDocument,
    persistence: props.persistence,
  }))
  const [initial, setInitial] = useState<InitialDocument | null | undefined>(() => {
    if (input.initialDocument !== undefined) return undefined
    const parsed = sanitizePintaAsset(input.initialAsset)
    if (!parsed) return null
    const root = nomeDoDesenhoDaAula(parsed)
    return { root, assets: [root], native: false }
  })
  useEffect(() => {
    if (input.initialDocument === undefined) return
    let active = true
    void readPintaLessonDocument(input.initialDocument)
      .then((result) => {
        if (active)
          setInitial(result.ok ? { root: result.root, assets: result.assets, native: true } : null)
      })
      .catch(() => {
        if (active) setInitial(null)
      })
    return () => {
      active = false
    }
  }, [input])
  if (!initial)
    return (
      <Message
        theme={props.theme ?? 'light'}
        error={initial === null ? COPY.gallery.lessonBrokenAsset : undefined}
      />
    )
  return (
    <CreatorPresentationProvider value={props.presentation ?? null}>
      <CreatorPresentationActionsProvider value={props.presentationControls ?? null}>
        <LessonEditor {...props} persistence={input.persistence} initial={initial} />
      </CreatorPresentationActionsProvider>
    </CreatorPresentationProvider>
  )
}

function LessonEditor({
  initial,
  persistence,
  onChange,
  onDocumentChange,
  allowTools,
  features,
  theme = 'light',
  handleRef,
  onFinish,
  renderPlatformListen,
  lessonBrief,
}: LessonOptions & { initial: InitialDocument }): JSX.Element {
  const presentation = useCreatorPresentation()
  const [boot] = useState(() => {
    const resolved =
      persistence === 'local'
        ? createPintaPersistence()
        : persistence && persistence !== 'none'
          ? persistence
          : createMemoryPersistence<PintaWorkshopAsset>(
              initial.assets,
              initial.native ? { workshop: true } : undefined,
            )
    const memory = !persistence || persistence === 'none'
    const editorPersistence = resolved.lessonDocument
      ? createPintaLessonEditorPersistence(resolved)
      : null
    const storage = editorPersistence?.persistence ?? resolved
    return {
      seed: initial.root,
      persistence: storage,
      editorPersistence,
      compatible:
        !initial.native ||
        (resolved.workshopReader === true && (memory || !!resolved.lessonDocument)),
      gallery: createGalleryStore(storage),
      clipboard: createClipboardStore({ mirror: null }),
      paletteLibrary: createPaletteLibraryStore(resolved, { disabled: true }),
    }
  })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [rootId, setRootId] = useState(boot.seed.id)
  const editorRef = useRef<LiveEditor | null>(null)
  // Keep the immutable dependency objects admitted before mounting the editor. Reading today's
  // catalog during recovery could silently mix another tab's pieces into this tab's unsaved map.
  const recoveryCatalog = useRef<readonly PintaWorkshopAsset[]>(initial.assets)
  useEffect(() => {
    let active = true
    void (async () => {
      try {
        if (!boot.compatible) throw Error('Armazenamento sem suporte ao documento completo')
        let selectedRoot = boot.seed.id
        if (boot.persistence.lessonDocument) {
          const port = boot.persistence.lessonDocument
          let snapshot = await port.capture()
          if (!snapshot) {
            const existing = await boot.persistence.listAllAssets()
            snapshot = existing.length
              ? await port.adopt(boot.seed.id)
              : await port.seed({ rootId: boot.seed.id, assets: initial.assets })
          }
          if (!active) return
          selectedRoot = snapshot.rootId
          boot.editorPersistence?.bind(snapshot)
        }
        await boot.gallery.getState().load()
        if (!active) return
        if (boot.gallery.getState().loadError) throw Error('Falha ao ler o desenho da aula')
        const stored = boot.gallery.getState().assets.find((asset) => asset.id === selectedRoot)
        if (!stored) {
          // Historical injected adapters preserve the conditional one-asset seed contract.
          if (initial.native) throw Error('Documento da aula incompleto')
          await boot.persistence.persistAsset(boot.seed)
          boot.gallery.getState().absorbMany([boot.seed])
        } else if (stored.name === LEGACY_LESSON_ASSET_NAME) {
          await boot.gallery
            .getState()
            .rename(selectedRoot, LESSON_ASSET_DEFAULT_NAME)
            .catch(() => false)
        }
        if (active) {
          recoveryCatalog.current = boot.gallery.getState().assets
          setRootId(selectedRoot)
          setStatus('ready')
        }
      } catch {
        if (active) setStatus('error')
      }
    })()
    return () => {
      active = false
    }
  }, [boot, initial])

  useImperativeHandle(
    handleRef,
    () => ({
      getAsset: () => legacyAsset(editorRef.current?.asset() ?? boot.seed),
      async save() {
        const editor = editorRef.current
        if (!editor || !(await editor.flush()).ok || editorRef.current !== editor) return false
        if (!boot.persistence.lessonDocument) return true
        try {
          const document = await boot.persistence.lessonDocument.capture()
          return (
            editorRef.current === editor &&
            !!document &&
            document.rootId === editor.asset().id &&
            pintaValuesEqual(document.root, editor.saved()) &&
            editor.asset() === editor.saved()
          )
        } catch {
          return false
        }
      },
      replaceAsset(asset) {
        const editor = editorRef.current
        if (!editor?.replaceLegacy || asset.id !== rootId) return false
        const parsed = sanitizePintaAsset(asset)
        if (!parsed) return false
        editor.replaceLegacy(parsed)
        return true
      },
      async captureDocument() {
        const editor = editorRef.current
        if (!editor || !(await editor.flush()).ok || editorRef.current !== editor) return null
        const saved = editor.saved()
        if (editor.asset() !== saved) return null
        try {
          const snapshot = boot.persistence.lessonDocument
            ? await boot.persistence.lessonDocument.capture()
            : null
          if (boot.persistence.lessonDocument && !snapshot) return null
          const root = snapshot?.root ?? saved
          if (root.id !== rootId || root.id !== saved.id || !pintaValuesEqual(root, saved))
            return null
          const catalog = snapshot?.assets ?? (await boot.persistence.listAllAssets())
          const assets = collectAssetBundle(
            root,
            new Map(catalog.map((asset) => [asset.id, asset])),
            new Map(),
          )
          if (!assets) return null
          const written = await writePintaLessonDocument(root, assets)
          if (snapshot) await boot.persistence.lessonDocument?.confirm(snapshot.basis)
          if (
            !written.ok ||
            editorRef.current !== editor ||
            editor.asset() !== saved ||
            editor.saved() !== saved
          )
            return null
          return { json: written.json, root, assets }
        } catch {
          return null
        }
      },
      async captureUnsavedDocument() {
        const editor = editorRef.current
        if (!editor) return null
        const root = editor.asset()
        const linked = editor.linked()
        if (root.id !== rootId) return null
        try {
          const catalog = new Map(recoveryCatalog.current.map((asset) => [asset.id, asset]))
          for (const asset of linked ?? []) catalog.set(asset.id, asset)
          catalog.set(root.id, root)
          const assets = collectAssetBundle(root, catalog, new Map())
          if (!assets) return null
          const written = await writePintaLessonDocument(root, assets)
          if (
            !written.ok ||
            editorRef.current !== editor ||
            editor.asset() !== root ||
            editor.linked() !== linked
          )
            return null
          return {
            json: written.json,
            root: written.document.root,
            assets: written.document.assets,
          }
        } catch {
          return null
        }
      },
    }),
    [boot, rootId],
  )

  const adapter = useMemo<PintaHostAdapter>(
    () => ({
      theme,
      ...(onChange ? { onChange } : {}),
      ...(allowTools ? { allowTools } : {}),
      ...(renderPlatformListen ? { renderPlatformListen } : {}),
    }),
    [theme, onChange, allowTools, renderPlatformListen],
  )
  const allowResize = features?.resize ?? false
  const allowExport = features?.export ?? false
  const context = useMemo<PintaAppContextValue>(
    () => ({
      adapter,
      gallery: boot.gallery,
      persistence: boot.persistence,
      clipboard: boot.clipboard,
      paletteLibrary: boot.paletteLibrary,
      openAsset: () => {},
      closeEditor: () => {},
      takeInitialIntent: () => null,
      initialIntentVersion: 0,
      requestInitialIntent: () => {},
      takeInitialAssetId: () => null,
      lesson: {
        allowResize,
        allowExport,
        ...(initial.native ? { nativeDocument: true } : {}),
        ...(onFinish ? { onFinish } : {}),
        ...(lessonBrief ? { proposta: lessonBrief } : {}),
      },
      ...(onDocumentChange ? { onDocumentChange } : {}),
      onEditorReady(editor) {
        editorRef.current = editor
          ? { ...liveEditor(editor), replaceLegacy: (asset) => editor.getState().replace(asset) }
          : null
      },
      onWorkshopEditorReady(editor) {
        editorRef.current = editor ? liveEditor(editor) : null
      },
    }),
    [
      adapter,
      boot,
      initial.native,
      allowResize,
      allowExport,
      onDocumentChange,
      onFinish,
      lessonBrief,
    ],
  )
  if (status === 'error') return <Message theme={theme} error={COPY.gallery.lessonLoadError} />
  return (
    <div
      data-pinta-theme={theme}
      data-creator-reduced-motion={presentation?.supports.reducedMotion || undefined}
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-pin-bg text-pin-text"
    >
      <PintaAppProvider value={context}>
        <ToastProvider>
          {status === 'ready' ? (
            <EditorScreen key={rootId} assetId={rootId} />
          ) : (
            <p role="status" className="m-auto p-6 text-pin-text-soft">
              {COPY.gallery.loading}
            </p>
          )}
        </ToastProvider>
      </PintaAppProvider>
    </div>
  )
}
