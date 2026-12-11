import type { CreatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { useEffect, useState } from 'react'
import { structuredBytes } from '../core/structuredBytes'
import type { MoldaToolAccess } from '../core/toolFamilies'
import { createSceneProject } from '../scene/createProject'
import type { MoldaSceneDocument } from '../scene/document'
import { createDocumentEditorStore, type EditorStore } from '../state/editorStore'
import { SceneWorkshop } from './editor/scene/SceneWorkshop'
import { MoldaToolAccessProvider } from './toolAccess'
import { ToastProvider } from './ui/Toast'

/** Same workshop as the learner, with no IDB namespace, gallery, account or remote adapter. */
export function MoldaPreview({
  presentation,
  toolAccess,
}: {
  presentation: CreatorPedagogicalPresentation
  toolAccess?: MoldaToolAccess
}) {
  const [editor, setEditor] = useState<EditorStore<MoldaSceneDocument> | null>(null)
  useEffect(() => {
    const seed = createSceneProject({ kind: 'empty', name: 'Modelo da prévia' })
    const documents = new Map([[seed.id, structuredClone(seed)]])
    const owned = createDocumentEditorStore({
      asset: seed,
      sizeOf: structuredBytes,
      persistence: {
        save: async (document) => {
          documents.set(document.id, structuredClone(document))
        },
      },
    })
    setEditor(owned)
    return () => owned.getState().dispose()
  }, [])
  if (!editor) return <p role="status">Preparando a prévia do Molda…</p>
  return (
    <div
      data-molda-theme="light"
      className="flex h-full min-h-0 flex-col overflow-hidden bg-mld-bg text-mld-text"
    >
      <CreatorPresentationProvider value={presentation}>
        <MoldaToolAccessProvider access={toolAccess}>
          <ToastProvider>
            <SceneWorkshop editor={editor} theme="light" />
          </ToastProvider>
        </MoldaToolAccessProvider>
      </CreatorPresentationProvider>
    </div>
  )
}
