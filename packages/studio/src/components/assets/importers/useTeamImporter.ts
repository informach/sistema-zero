import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ProjectAsset } from '#core'
import { personalIdOf } from '../../../asset-library/personalSync'
import { isPythonProject } from '../../../core/editableProject'
import { projectUsesRaylib } from '../../../core/raylibMediaPaths'
import { useProjectStore, useProjectStoreApi } from '../../../state/projectStore'
import { useT } from '../../../studio/i18n'
import { type StudioTeamArtSummary, useStudioTeamLibrary } from '../../../studio/team-library'
import {
  addMoldaCreationToProject,
  addPintaCreationToProject,
  raylibReadyCreation,
} from '../addCreationToProject'
import { projectHas3DConsumer } from '../has3DConsumer'
import { useImport3DGate } from '../useImport3DGate'

const EMPTY_ASSETS: ProjectAsset[] = []

export type TeamLoadState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; items: StudioTeamArtSummary[] }

/** Os mesmos resultados do `useMoldaImporter`. */
export type TeamAddOutcome = 'ok' | 'error' | 'cancelled' | 'review'

export interface TeamReview {
  item: StudioTeamArtSummary
  token: string
  losses: string[]
}

/**
 * Trazer da equipe, sem a tela (16/12/2026): a listagem das artes entregues pelas colegas, a
 * guarda do jogo aberto, o `needs-review` do Molda e o "adicionar ao projeto" das duas
 * ferramentas. Saiu do `TeamImportDialog` para as janelas por faixa.
 */
export function useTeamImporter({ onImported }: { onImported?: () => void } = {}) {
  const t = useT()
  const adapter = useStudioTeamLibrary()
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

  const [load, setLoad] = useState<TeamLoadState>({ phase: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [review, setReview] = useState<TeamReview | null>(null)
  const lastError = useRef<string | null>(null)

  // Um import que termina depois de a janela fechar ou de outro jogo abrir NÃO entrega nada
  // (senão a arte cairia no jogo errado).
  const owner = useMemo(
    () => ({ adapter, projectId, storeApi, active: true, busy: false }),
    [adapter, projectId, storeApi],
  )
  useEffect(() => {
    owner.active = true
    setBusyId(null)
    setReview(null)
    setError(null)
    setNotice(null)
    return () => {
      owner.active = false
    }
  }, [owner])

  useEffect(() => {
    if (!adapter) return
    // `reloadKey` re-dispara a listagem no "Tentar de novo".
    void reloadKey
    // StrictMode monta → limpa → monta: a flag descarta a resposta da montagem morta.
    let cancelled = false
    setLoad({ phase: 'loading' })
    adapter
      .list()
      .then((items) => {
        if (!cancelled) setLoad({ phase: 'ready', items })
      })
      .catch(() => {
        if (!cancelled) setLoad({ phase: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [adapter, reloadKey])

  // Quais artes já estão NESTE jogo (o elo é o `libId personal:<id>` da criação da colega).
  const inProject = new Set(assets.map((asset) => personalIdOf(asset)).filter(Boolean))

  const fail = (message: string): TeamAddOutcome => {
    lastError.current = message
    setError(message)
    return 'error'
  }

  const add = async (
    item: StudioTeamArtSummary,
    acceptedReview?: string,
  ): Promise<TeamAddOutcome> => {
    if (!adapter || owner.busy || !owner.active) return 'cancelled'
    owner.busy = true
    const current = () => owner.active && owner.storeApi.getState().project?.id === owner.projectId
    const alreadyInGame = Boolean(item.assetId && inProject.has(item.assetId))
    setBusyId(item.id)
    setError(null)
    setNotice(null)
    setReview(null)
    lastError.current = null
    try {
      const imported = await adapter.import(
        item.id,
        acceptedReview ? { acceptedReview } : undefined,
      )
      if (!current()) return 'cancelled'
      if (!imported.result.ok) {
        const refusal = imported.result
        if (refusal.code === 'needs-review' && 'review' in refusal && refusal.review) {
          setReview({ item, ...refusal.review })
          return 'review'
        }
        // A colega apagou a arte (ou a missão deixou de estar entregue) entre listar e trazer.
        if (refusal.code === 'not-found')
          setLoad((now) =>
            now.phase === 'ready'
              ? { phase: 'ready', items: now.items.filter((other) => other.id !== item.id) }
              : now,
          )
        return fail(refusal.error)
      }
      // Num projeto Raylib, o céu do Molda vira imagem panorâmica antes de entrar.
      const molda =
        imported.tool === 'molda' ? await raylibReadyCreation(imported.result.asset, raylib) : null
      if (!current()) return 'cancelled'
      const state = owner.storeApi.getState()
      // O MESMO caminho das janelas do Pinta e do Molda (atualiza no lugar se já está no jogo).
      const err =
        imported.tool === 'pinta'
          ? addPintaCreationToProject(state, imported.result.asset)
          : addMoldaCreationToProject(state, molda ?? imported.result.asset)
      if (err) return fail(err)
      if (alreadyInGame) setNotice(t('teamImport.refreshed', { name: item.name }))
      onImported?.()
      return 'ok'
    } catch {
      if (!current()) return 'cancelled'
      return fail(t('teamImport.importError'))
    } finally {
      owner.busy = false
      if (current()) setBusyId(null)
    }
  }

  return {
    adapter,
    assets,
    has3D,
    raylib,
    gate,
    load,
    reload: () => setReloadKey((value) => value + 1),
    busyId,
    error,
    notice,
    lastError,
    review,
    setReview,
    inProject,
    add,
  }
}
