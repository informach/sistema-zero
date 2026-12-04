import { type StudioHandle, StudioLesson } from '@sistemazero/studio'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  observeWorkspaceLifetime,
  workspaceLifetimeProject,
  workspaceLifetimeSnapshot,
} from '../../../studio/e2e/helpers/workspaceLifetime'

type Transition = 'mode' | 'layout' | 'hidden'

interface WorkspaceLifetimeProbe {
  snapshot(): ReturnType<typeof workspaceLifetimeSnapshot>
  status(): { disposals: number; savesAfterDisposal: number; transitioned: boolean }
  save(): Promise<void>
}

declare global {
  interface Window {
    lessonWorkspaceLifetime?: WorkspaceLifetimeProbe
  }
}

/** The real lesson editor, with a deterministic host transition before Blockly's queued events. */
export function WorkspaceLifetimeFixture({ transition }: { transition: Transition }) {
  const handle = useRef<StudioHandle>(null)
  const [width, setWidth] = useState(transition === 'hidden' ? 600 : 1200)
  const [hidden, setHidden] = useState(false)
  const [project] = useState(workspaceLifetimeProject)
  const [observer] = useState(() =>
    observeWorkspaceLifetime(() => {
      const editor = handle.current
      if (!editor || transition === 'hidden') return false
      flushSync(() => {
        if (transition === 'mode') editor.setMode('bridge')
        else setWidth(600)
      })
      return true
    }),
  )
  window.lessonWorkspaceLifetime = {
    snapshot: () => workspaceLifetimeSnapshot(handle.current?.getProject() ?? null),
    status: observer.status,
    save: async () => {
      if (!handle.current) throw new Error('O editor ainda não abriu')
      await handle.current.save()
    },
  }
  return (
    <>
      <button type="button" onClick={() => setHidden(true)}>
        Ir para a revisão
      </button>
      <button type="button" onClick={() => setHidden(false)}>
        Voltar para compartilhar
      </button>
      <div style={{ width, height: 700, display: hidden ? 'none' : undefined }}>
        <StudioLesson
          ref={handle}
          initialProject={project}
          persistence="none"
          autoRun={false}
          allowedModes={['blocks', 'bridge']}
          features={{ preview: false }}
        />
      </div>
    </>
  )
}
