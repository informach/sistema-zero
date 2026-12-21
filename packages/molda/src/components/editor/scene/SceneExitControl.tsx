import { type JSX, type RefObject, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { EditorStore } from '../../../state/editorStore'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import { ArrowLeft } from '../../ui/icons'

export type SceneExitMode = 'saved' | 'discard'

/**
 * O fluxo de sair (salvar, conferir e só então `onExit`) e o diálogo dele, sem o botão: a seta do
 * `SceneExitControl` e o "Meus modelos" da moldura do Família disparam o MESMO caminho. O
 * diálogo devolve o foco a `returnFocusTo` (ou a quem estava focado ao abrir).
 */
export function useSceneExit({
  editor,
  cancelPreview,
  backup,
  onExit,
  beforeExit,
  returnFocusTo,
}: {
  editor: EditorStore<MoldaSceneDocument>
  cancelPreview(): void
  backup(): boolean
  onExit(mode: SceneExitMode): void
  beforeExit?(): Promise<boolean>
  returnFocusTo?: RefObject<HTMLElement | null>
}): { leave(): void; dialog: JSX.Element } {
  const copy = COPY.scene.exit
  const session = useMemo(
    () => ({ editor, onExit, active: false, serial: 0, busy: false }),
    [editor, onExit],
  )
  const [state, setState] = useState<{
    session: typeof session
    open: boolean
    pending: boolean
    error: string | null
  }>({
    session,
    open: false,
    pending: false,
    error: null,
  })
  const current = state.session === session ? state : { open: false, pending: false, error: null }
  useLayoutEffect(() => {
    session.active = true
    return () => {
      session.active = false
      session.serial++
      session.busy = false
    }
  }, [session])
  function close() {
    session.serial++
    session.busy = false
    setState({ session, open: false, pending: false, error: null })
  }
  async function saveAndLeave() {
    if (session.busy || !session.active) return
    session.busy = true
    const serial = ++session.serial
    const owns = () => session.active && serial === session.serial
    setState({ session, open: true, pending: true, error: null })
    try {
      cancelPreview()
      await session.editor.getState().flush()
      if (!owns()) return
      const saved = session.editor.getState()
      if (saved.saveState !== 'saved' || saved.asset !== saved.savedAsset) {
        setState({ session, open: true, pending: false, error: saved.saveError ?? copy.failed })
        return
      }
      if (beforeExit) {
        const ready = await beforeExit()
        if (!owns()) return
        if (!ready) {
          close()
          return
        }
      }
      setState({ session, open: false, pending: false, error: null })
      session.onExit('saved')
    } catch {
      if (owns()) setState({ session, open: true, pending: false, error: copy.failed })
    } finally {
      if (owns()) session.busy = false
    }
  }
  const dialog = (
    <Dialog open={current.open} title={copy.title} onClose={close} returnFocusTo={returnFocusTo}>
      <p className="text-sm text-mld-text-soft">{copy.hint}</p>
      {current.error && (
        <p role="alert" className="mt-3 text-sm text-mld-danger">
          {current.error}
        </p>
      )}
      {current.pending && (
        <p role="status" className="mt-3 text-sm text-mld-muted">
          {copy.saving}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={close}>{copy.stay}</Button>
        <Button variant="primary" disabled={current.pending} onClick={() => void saveAndLeave()}>
          {copy.save}
        </Button>
        {current.error && (
          <>
            <Button
              onClick={() => {
                if (!backup())
                  setState({ session, open: true, pending: false, error: COPY.scene.backupError })
              }}
            >
              {COPY.scene.backup}
            </Button>
            <Button
              onClick={() => {
                session.serial++
                session.editor.getState().dispose()
                setState({ session, open: false, pending: false, error: null })
                session.onExit('discard')
              }}
            >
              {copy.discard}
            </Button>
          </>
        )}
      </div>
    </Dialog>
  )
  return { leave: () => void saveAndLeave(), dialog }
}

/** Exiting cancels previews only after explicit consent, never merely opening the dialog. */
export function SceneExitControl({
  editor,
  cancelPreview,
  backup,
  onExit,
  beforeExit,
  requestTransition = (action) => action(),
  label,
  className = 'sz-tool-back',
}: {
  editor: EditorStore<MoldaSceneDocument>
  cancelPreview(): void
  backup(): boolean
  onExit(mode: SceneExitMode): void
  beforeExit?(): Promise<boolean>
  requestTransition?(action: () => void): void
  /** O nome da seta (padrão "Meus projetos"); a Faísca diz "Voltar para Minhas criações". */
  label?: string
  className?: string
}) {
  const copy = COPY.scene.exit
  const trigger = useRef<HTMLButtonElement>(null)
  const exit = useSceneExit({
    editor,
    cancelPreview,
    backup,
    onExit,
    beforeExit,
    returnFocusTo: trigger,
  })
  return (
    <>
      {/*
       * A seta de voltar é o QUADRADO quieto das barras da plataforma (a do editor do Pinta e a
       * dos prints de 14/10): o nome "Meus projetos" segue no texto escondido e no `title`.
       */}
      <button
        ref={trigger}
        type="button"
        title={label ?? copy.open}
        className={className}
        onClick={() => {
          requestTransition(() => {
            exit.leave()
          })
        }}
      >
        <ArrowLeft aria-hidden="true" />
        <span className="sr-only">{label ?? copy.open}</span>
      </button>
      {exit.dialog}
    </>
  )
}
