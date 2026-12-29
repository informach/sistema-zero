import { type PintaImageRecipe, pintaImageRecipeKey } from '@sistemazero/core/studio/pinta-image'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ProjectAsset } from '#core'
import { personalIdOf } from '../../../asset-library/personalSync'
import { isPythonProject } from '../../../core/editableProject'
import {
  pintaImageRuntimeCompatible,
  pintaRegionalRuntimeCompatible,
} from '../../../runtime/pintaImageCompatibility'
import { readLocalRevision } from '../../../state/projectStorageRevision'
import { captureProjectStorageScope } from '../../../state/projectStorageRuntime'
import { useProjectStore, useProjectStoreApi } from '../../../state/projectStore'
import { useT } from '../../../studio/i18n'
import {
  type StudioPintaDrawingSummary,
  useStudioPintaLibrary,
} from '../../../studio/pinta-library'
import { useStudioRuntimeEnvironment } from '../../../studio/runtime-environment'
import {
  addPintaCreationToProject,
  projectAssetFromCreation,
  projectPintaImageFromRecipe,
} from '../addCreationToProject'

/**
 * The local writer lineage changes only when the open document is replaced (reopen,
 * host replacement, recovered draft), never on an ordinary edit of the same document.
 */
const documentLineage = (project: { id: string } | null | undefined) =>
  project ? readLocalRevision(project)?.lineage : undefined

const EMPTY_ASSETS: ProjectAsset[] = []

export type PintaLoadState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; drawings: StudioPintaDrawingSummary[] }

/** `ok`: entrou no projeto; `error`: a frase ficou em `lastError`; `cancelled`: nada mudou. */
export type PintaAddOutcome = 'ok' | 'error' | 'cancelled'

export interface PintaAddOptions {
  /**
   * "Atualizar no jogo" (16/12/2026): o desenho já está no projeto e a criança pediu para
   * trocar a imagem pela de agora. Sem isso, trazer de novo um desenho em imagem é recusado.
   */
  refresh?: boolean
  /** Entra marcado como cenário (`ProjectAsset.background`). */
  background?: boolean
}

export interface UsePintaImporterOptions {
  onClose: () => void
  /** Chamado após um import bem-sucedido. */
  onImported?: () => void
  /** Snapshot captured when reviewing this existing portable image. */
  initialTarget?: ProjectAsset
  /** Só fundos e mapas; o desenho entra marcado como fundo. */
  cenario?: boolean
  /** Fecha (chama `onClose`) depois de trazer. */
  closeAfterAdd?: boolean
}

/**
 * Trazer do Pinta, sem a tela: a listagem da galeria, o ciclo de vida que cancela ao trocar de
 * projeto, de linhagem, de acesso ou de linguagem, e o "adicionar ao projeto" com o regional, o
 * vetor, a receita do Python e o cenário. Saiu do `PintaImportDialog` (16/12/2026) para as
 * janelas por faixa usarem a MESMA lógica; a janela de sempre também a usa.
 */
export function usePintaImporter({
  onClose,
  onImported,
  initialTarget,
  cenario = false,
  closeAfterAdd = false,
}: UsePintaImporterOptions) {
  const lastError = useRef<string | null>(null)
  const fail = (message: string): PintaAddOutcome => {
    lastError.current = message
    setError(message)
    return 'error'
  }
  const t = useT()
  const adapter = useStudioPintaLibrary()
  const environment = useStudioRuntimeEnvironment()
  const assets = useProjectStore(useShallow((s) => s.project?.assets ?? EMPTY_ASSETS))
  const storeApi = useProjectStoreApi()
  const python = useProjectStore((s) => !!s.project && isPythonProject(s.project))

  const [load, setLoad] = useState<PintaLoadState>({ phase: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const owner = useMemo(
    () => ({
      adapter,
      storeApi,
      environment,
      active: false,
      lifetime: new AbortController(),
      pending: null as AbortController | null,
      preview: null as AbortController | null,
    }),
    [adapter, storeApi, environment],
  )
  const [selection, setSelection] = useState<{ owner: typeof owner; drawingId: string } | null>(
    () =>
      initialTarget?.pintaImage
        ? { owner, drawingId: initialTarget.pintaImage.recipe.drawingId }
        : null,
  )
  const selectedDrawingId = selection?.owner === owner ? selection.drawingId : null
  const setSelectedDrawingId = (drawingId: string | null) =>
    setSelection(drawingId ? { owner, drawingId } : null)
  useLayoutEffect(() => {
    if (owner.lifetime.signal.aborted) owner.lifetime = new AbortController()
    owner.active = true
    setBusyId(null)
    setError(null)
    // Observe every transition, including A→B→A batched into one React render.
    // Ordinary source/name edits keep the same project id and lineage and remain valid;
    // replacing the document with another revision cancels like switching projects.
    const unsubscribe = storeApi.subscribe((state, previous) => {
      if (
        state.project?.id !== previous.project?.id ||
        state.editingAccess !== previous.editingAccess ||
        documentLineage(state.project) !== documentLineage(previous.project) ||
        (state.project?.programmingLanguage ?? 'javascript') !==
          (previous.project?.programmingLanguage ?? 'javascript')
      ) {
        owner.pending?.abort()
        owner.preview?.abort()
        if (owner.active) setSelection(null)
      }
    })
    return () => {
      owner.active = false
      owner.lifetime.abort()
      unsubscribe()
    }
  }, [owner, storeApi])
  const close = () => {
    if (!owner.active) return
    owner.active = false
    owner.lifetime.abort()
    onClose()
  }

  useEffect(() => {
    if (!adapter) return
    // `reloadKey` re-dispara a listagem no "Tentar de novo".
    void reloadKey
    // StrictMode monta→limpa→monta: a flag descarta a resposta da montagem morta.
    let cancelled = false
    const controller = new AbortController()
    const scope = captureProjectStorageScope()
    const signal = AbortSignal.any([
      controller.signal,
      owner.lifetime.signal,
      ...(scope.signal ? [scope.signal] : []),
    ])
    setLoad({ phase: 'loading' })
    adapter
      .list({ signal, ...(python ? { includeImageSelection: true } : {}) })
      .then((drawings) => {
        if (!cancelled && owner.active && !signal.aborted) setLoad({ phase: 'ready', drawings })
      })
      .catch(() => {
        if (!cancelled && owner.active && !signal.aborted) setLoad({ phase: 'error' })
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [adapter, owner, python, reloadKey])

  // Quais desenhos já estão NESTE projeto (o elo é o libId `personal:<id>`).
  const inProject = new Set(assets.map((a) => personalIdOf(a)).filter(Boolean))

  const handleAdd = async (
    drawing: StudioPintaDrawingSummary,
    requestedRecipe?: PintaImageRecipe,
    options: PintaAddOptions = {},
  ): Promise<PintaAddOutcome> => {
    const initial = storeApi.getState()
    if (
      !adapter ||
      !owner.active ||
      owner.pending ||
      !initial.project ||
      initial.editingAccess !== 'author'
    )
      return 'cancelled'
    const recipe = requestedRecipe ? structuredClone(requestedRecipe) : undefined
    const pythonProject = isPythonProject(initial.project)
    const completeScene = pythonProject && drawing.regionalWorld === true && !recipe
    if (pythonProject !== (!!recipe || completeScene) || (recipe && !adapter.previewImage)) {
      return fail(t('pintaImport.image.unavailable'))
    }
    if (
      completeScene &&
      !pintaRegionalRuntimeCompatible(
        initial.project.runtime,
        initial.project.installedExtensions,
        environment?.catalog,
      )
    ) {
      return fail(t('pintaImport.image.sceneRuntimeUnavailable'))
    }
    // O cenário que já está no projeto (trazido antes como personagem): só ganha a marca de fundo.
    const already = cenario && !recipe ? projectAssetFromCreation(initial, drawing.id) : null
    if (already) {
      const err = initial.updateAssetImage(already.id, {
        dataUrl: already.dataUrl,
        background: true,
      })
      if (err) {
        return fail(err)
      }
      onImported?.()
      if (closeAfterAdd) close()
      return 'ok'
    }
    const expectedTarget = recipe
      ? structuredClone(initialTarget ?? projectPintaImageFromRecipe(initial, recipe) ?? null)
      : undefined
    const projectId = initial.project.id
    const lineage = documentLineage(initial.project)
    const controller = new AbortController()
    const scope = captureProjectStorageScope()
    const signal = AbortSignal.any([
      controller.signal,
      owner.lifetime.signal,
      ...(scope.signal ? [scope.signal] : []),
    ])
    if (signal.aborted) return 'cancelled'
    owner.pending = controller
    const current = () =>
      owner.active &&
      owner.pending === controller &&
      !signal.aborted &&
      storeApi.getState().project?.id === projectId &&
      // A first save stamps an unstamped document in place; the subscription covers replacements.
      (lineage === undefined || documentLineage(storeApi.getState().project) === lineage) &&
      !!storeApi.getState().project &&
      isPythonProject(storeApi.getState().project!) === pythonProject &&
      storeApi.getState().editingAccess === 'author'
    const aborted = () => {
      if (owner.pending !== controller) return
      owner.pending = null
      if (owner.active) setBusyId(null)
    }
    signal.addEventListener('abort', aborted, { once: true })
    setBusyId(drawing.id)
    setError(null)
    try {
      const imageModel = recipe
        ? await import('../../../asset-library/pintaImageTarget')
        : undefined
      if (!current()) return 'cancelled'
      const result = await adapter.import(drawing.id, {
        signal,
        ...(recipe && imageModel
          ? {
              image: {
                recipe,
                limits: imageModel.pintaImageTargetLimits(
                  storeApi.getState().project?.assets ?? [],
                  expectedTarget?.id,
                ),
              },
            }
          : {}),
      })
      if (!current()) return 'cancelled'
      if (!result.ok) {
        lastError.current = result.error
        setError(result.error)
        if (result.code === 'not-found' && load.phase === 'ready') {
          // Apagado no Pinta entre listar e importar → o card sai da lista.
          setLoad({ phase: 'ready', drawings: load.drawings.filter((d) => d.id !== drawing.id) })
        }
        return 'error'
      }
      const state = storeApi.getState()
      if (completeScene && !result.asset.regional) {
        return fail(t('pintaImport.image.selectionChanged'))
      }
      if (recipe && imageModel) {
        if (!result.asset.pintaImage) {
          return fail(t('pintaImport.image.selectionChanged'))
        }
        if (
          !state.project ||
          !isPythonProject(state.project) ||
          !pintaImageRuntimeCompatible(
            result.asset.pintaImage,
            state.project.runtime,
            environment?.catalog,
          )
        ) {
          return fail(t('pintaImport.image.sceneRuntimeUnavailable'))
        }
        imageModel.assertPintaImageFits(
          { dataUrl: result.asset.dataUrl, derivation: result.asset.pintaImage },
          imageModel.pintaImageTargetLimits(state.project?.assets ?? [], expectedTarget?.id),
        )
        if (pintaImageRecipeKey(result.asset.pintaImage.recipe) !== pintaImageRecipeKey(recipe)) {
          return fail(t('pintaImport.image.selectionChanged'))
        }
      }
      // Existing regional maps and rasterized vectors have explicit refresh actions.
      if (
        !recipe &&
        !options.refresh &&
        !result.asset.regional &&
        projectAssetFromCreation(state, result.asset.id) &&
        !result.asset.dataUrl.startsWith('data:image/svg+xml')
      ) {
        return fail(t('pintaImport.vectorTooLarge'))
      }
      // O MESMO "adicionar ao projeto" do Molda e da equipe (atualiza se já estiver lá).
      const err = result.asset.regional
        ? await state.importRegionalPintaMaterial(result.asset, signal)
        : addPintaCreationToProject(state, result.asset, expectedTarget, {
            background: cenario || options.background === true || drawing.role === 'background',
          })
      if (err) {
        return fail(err)
      }
      const done = current()
      if (done) onImported?.()
      if (closeAfterAdd && done) close()
      return done ? 'ok' : 'cancelled'
    } catch (cause) {
      if (!current()) return 'cancelled'
      return fail(recipe && cause instanceof Error ? cause.message : t('pintaImport.importError'))
    } finally {
      const active = current()
      signal.removeEventListener('abort', aborted)
      if (owner.pending === controller) owner.pending = null
      if (active) setBusyId(null)
    }
  }

  return {
    adapter,
    environment,
    assets,
    storeApi,
    python,
    load,
    setLoad,
    reload: () => setReloadKey((value) => value + 1),
    busyId,
    error,
    setError,
    lastError,
    owner,
    close,
    selectedDrawingId,
    setSelectedDrawingId,
    inProject,
    add: handleAdd,
  }
}
