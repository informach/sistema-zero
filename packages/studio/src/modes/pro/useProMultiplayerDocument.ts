/**
 * A prévia do Pro entrega à instância a receita do documento da PARTIDA (MP-50, item 1), como a
 * prévia do Clássico (`PreviewIframe`) entrega a dela: o laboratório de quatro telas pede o
 * documento de cada vaga por aqui. Só existe com o Multiplayer instalado num projeto JavaScript.
 *
 * Antes de montar, a regra do Rodar: o que os editores ainda seguram desce para o projeto e o
 * projeto é gravado (a partida roda o projeto gravado). O documento é o build da prévia com as
 * cópias trocadas (`multiplayerBuild.ts`), montado no navegador quando dá ou pelo compilador do
 * servidor do editor (`runtime`). Outros pedidos (os testes do aluno) ficam com a prévia clássica.
 */
import { useLayoutEffect, useRef } from 'react'
import { createRunPreparation } from '../../components/preview/prepareRun'
import { javaScriptProject } from '../../core/editableProject'
import type { PreviewDocumentFactory } from '../../state/previewDocumentFactory'
import { flushProjectOperations } from '../../state/projectOperations'
import { projectSourceKey } from '../../state/projectSourceKey'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import {
  usePendingEditorEdits,
  usePreviewDocumentSource,
  useStudioPersistence,
} from '../../state/studioStores'
import { useStudioExecution } from '../../studio/observation'
import type { StudioProRuntimeAdapter } from '../../studio/pro-runtime'

export function useProMultiplayerDocument(runtime: StudioProRuntimeAdapter | null): void {
  const previewDocument = usePreviewDocumentSource()
  const store = useProjectStoreApi()
  const persistence = useStudioPersistence()
  const pendingEdits = usePendingEditorEdits()
  const execution = useStudioExecution()
  const projectId = useProjectStore((s) => javaScriptProject(s.project)?.id ?? null)
  const withMultiplayer = useProjectStore(
    (s) =>
      javaScriptProject(s.project)?.installedExtensions?.some(
        (extension) => extension.id === 'multiplayer',
      ) ?? false,
  )
  // Lidos na hora do pedido, sem registrar uma fábrica nova a cada mudança do editor.
  const live = useRef({ runtime, persistence, pendingEdits, execution })
  live.current = { runtime, persistence, pendingEdits, execution }

  useLayoutEffect(() => {
    if (!previewDocument || !projectId || !withMultiplayer) return
    const lifetime = new AbortController()
    const factory: PreviewDocumentFactory = async (request) => {
      const multiplayer = request.multiplayer
      // A foto do mundo do Mundo 3D (MP-44) também sai daqui: a árvore do Pro, sem partida.
      if (
        (!multiplayer && !request.worldCapture) ||
        lifetime.signal.aborted ||
        multiplayer?.signal.aborted
      )
        return { unavailable: 'loading' }
      const host = live.current
      if (host.execution.editingAccess === 'observer') return { unavailable: 'loading' }
      const prepared = await new Promise<{
        project: ReturnType<typeof javaScriptProject>
        failed: boolean
      }>((resolve) => {
        let failed = false
        let started = false
        void createRunPreparation({
          project: () => {
            const project = store.getState().project
            return project?.id === projectId ? project : null
          },
          dirty: () => store.getState().isDirty,
          flush: () => host.pendingEdits?.flush(),
          save: async () => {
            await flushProjectOperations(store, projectId)
            await host.persistence.save()
          },
          pending: () => undefined,
          error: (message) => {
            if (message) failed = true
          },
        })
          .run((project) => {
            started = true
            resolve({ project: javaScriptProject(project), failed: false })
          })
          .then(() => {
            if (!started) resolve({ project: null, failed })
          })
      })
      const project = prepared.project
      if (!project) return { unavailable: prepared.failed ? 'unsaved' : 'loading' }
      const { buildSavedProMultiplayerDocument, buildSavedProWorldCaptureDocument } = await import(
        '../../official-extensions/multiplayer/editorHost/proDocument'
      )
      // A gravação troca o objeto da store sem mudar o que roda: a partida só fica velha quando as
      // fontes ou o projeto aberto mudam.
      const sources = projectSourceKey(project)
      const current = () => {
        const open = store.getState().project
        return open === project || (open !== null && projectSourceKey(open) === sources)
      }
      if (!multiplayer)
        return buildSavedProWorldCaptureDocument(
          project,
          request,
          lifetime.signal,
          current,
          live.current.runtime,
        )
      return buildSavedProMultiplayerDocument(
        project,
        request,
        lifetime.signal,
        current,
        live.current.runtime,
      )
    }
    const unregister = previewDocument.register(factory)
    return () => {
      lifetime.abort()
      unregister()
    }
  }, [previewDocument, projectId, withMultiplayer, store])
}
