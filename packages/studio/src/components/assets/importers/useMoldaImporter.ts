import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ProjectAsset } from '#core'
import { personalIdOf } from '../../../asset-library/personalSync'
import { isPythonProject } from '../../../core/editableProject'
import { projectUsesRaylib } from '../../../core/raylibMediaPaths'
import { captureProjectStorageScope } from '../../../state/projectStorageRuntime'
import { useProjectStore, useProjectStoreApi } from '../../../state/projectStore'
import { useT } from '../../../studio/i18n'
import {
  type StudioMoldaCreationSummary,
  useStudioMoldaLibrary,
} from '../../../studio/molda-library'
import { addMoldaCreationToProject, raylibReadyCreation } from '../addCreationToProject'
import { projectHas3DConsumer } from '../has3DConsumer'
import { useImport3DGate } from '../useImport3DGate'

const EMPTY_ASSETS: ProjectAsset[] = []

export type MoldaLoadState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; creations: StudioMoldaCreationSummary[] }

/**
 * `ok`: entrou; `error`: a frase ficou em `lastError`; `cancelled`: nada mudou; `review`: o Molda
 * pede o consentimento da cena que perde algo (`review` do hook guarda o pedido).
 */
export type MoldaAddOutcome = 'ok' | 'error' | 'cancelled' | 'review'

export interface MoldaReview {
  creation: StudioMoldaCreationSummary
  token: string
  losses: string[]
}

export interface UseMoldaImporterOptions {
  onImported?: () => void
  /** Lista só quando ligado (a janela de sempre desliga na aba Cenários). Padrão: ligado. */
  enabled?: boolean
}

/**
 * Trazer do Molda, sem a tela (16/12/2026): a listagem, a guarda que descarta o import que
 * termina depois de fechar ou de trocar de jogo, o `needs-review` e o "adicionar ao projeto".
 * Saiu do `MoldaImportDialog` para as janelas por faixa usarem a mesma lógica.
 */
export function useMoldaImporter({ onImported, enabled = true }: UseMoldaImporterOptions = {}) {
  const t = useT()
  const adapter = useStudioMoldaLibrary()
  const storeApi = useProjectStoreApi()
  const { assets, has3D, raylib, projectId } = useProjectStore(
    useShallow((s) => ({
      assets: s.project?.assets ?? EMPTY_ASSETS,
      projectId: s.project?.id,
      has3D: projectHas3DConsumer(s.project),
      raylib: !!s.project && isPythonProject(s.project) && projectUsesRaylib(s.project),
    })),
  )
  const gate = useImport3DGate(has3D, raylib)

  const [load, setLoad] = useState<MoldaLoadState>({ phase: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [review, setReview] = useState<MoldaReview | null>(null)
  const lastError = useRef<string | null>(null)
  const owner = useMemo(
    () => ({
      adapter,
      projectId,
      storeApi,
      active: true,
      busy: false,
      controller: new AbortController(),
    }),
    [adapter, projectId, storeApi],
  )
  useEffect(() => {
    owner.active = true
    if (owner.controller.signal.aborted) owner.controller = new AbortController()
    owner.busy = false
    setBusyId(null)
    setReview(null)
    setError(null)
    return () => {
      owner.active = false
      owner.controller.abort()
    }
  }, [owner])

  useEffect(() => {
    if (!adapter || !enabled) return
    // `reloadKey` re-dispara a listagem no "Tentar de novo".
    void reloadKey
    // StrictMode monta→limpa→monta: a flag descarta a resposta da montagem morta.
    let cancelled = false
    const controller = new AbortController(),
      signal = AbortSignal.any([controller.signal, owner.controller.signal])
    setLoad({ phase: 'loading' })
    adapter
      .list({ signal })
      .then((creations) => {
        if (!cancelled) setLoad({ phase: 'ready', creations })
      })
      .catch(() => {
        if (!cancelled) setLoad({ phase: 'error' })
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [adapter, reloadKey, enabled, owner])

  // Quais criações já estão NESTE projeto (o elo é o libId `personal:<id>`).
  const inProject = new Set(assets.map((a) => personalIdOf(a)).filter(Boolean))

  const fail = (message: string): MoldaAddOutcome => {
    lastError.current = message
    setError(message)
    return 'error'
  }

  const add = async (
    creation: StudioMoldaCreationSummary,
    acceptedReview?: string,
  ): Promise<MoldaAddOutcome> => {
    if (!adapter || owner.busy || !owner.active) return 'cancelled'
    owner.busy = true
    const lifetime = owner.controller.signal,
      scope = captureProjectStorageScope(),
      signal = AbortSignal.any([lifetime, ...(scope.signal ? [scope.signal] : [])])
    const current = () =>
      owner.active &&
      !signal.aborted &&
      scope === captureProjectStorageScope() &&
      owner.storeApi.getState().project?.id === owner.projectId
    setBusyId(creation.id)
    setError(null)
    setReview(null)
    lastError.current = null
    try {
      const result = await adapter.import(creation.id, {
        signal,
        ...(acceptedReview ? { acceptedReview } : {}),
      })
      if (!current()) return 'cancelled'
      if (!result.ok) {
        if (result.code === 'needs-review' && result.review) {
          setReview({ creation, ...result.review })
          return 'review'
        }
        if (result.code === 'not-found') {
          // Apagada no Molda entre listar e importar → o card sai da lista.
          setLoad((now) =>
            now.phase === 'ready'
              ? { phase: 'ready', creations: now.creations.filter((c) => c.id !== creation.id) }
              : now,
          )
        }
        return fail(result.error)
      }
      // O MESMO "adicionar ao projeto" do Pinta e da equipe (o elo `personal:<id>` + a origem
      // Molda, e a validação do store cruzando extensão × MIME × assinatura).
      const ready = await raylibReadyCreation(result.asset, raylib)
      if (!current()) return 'cancelled'
      const err = addMoldaCreationToProject(owner.storeApi.getState(), ready)
      if (err) return fail(err)
      onImported?.()
      return 'ok'
    } catch {
      if (!current()) return 'cancelled'
      return fail(t('moldaImport.importError'))
    } finally {
      if (owner.controller.signal === lifetime) {
        owner.busy = false
        if (owner.active) setBusyId(null)
      }
    }
  }

  return {
    adapter,
    assets,
    has3D,
    raylib,
    gate,
    load,
    setLoad,
    reload: () => setReloadKey((value) => value + 1),
    busyId,
    error,
    setError,
    lastError,
    review,
    setReview,
    inProject,
    add,
  }
}
