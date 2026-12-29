import { createContext, type ReactNode, useContext, useRef, useState } from 'react'
import { normalizeAssetName } from '../../../core/names'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { EditorStore } from '../../../state/editorStore'
import { useOptionalMoldaApp } from '../../appContext'
import { Button } from '../../ui/Button'
import { Box, Pencil } from '../../ui/icons'

/**
 * Trava o nome da criação (o bloco de aula em `readOnly`): o cabeçalho mostra o nome sem o lápis
 * e sem o formulário de renomear. Fora dela, nada muda.
 */
const ProjectNameLockContext = createContext(false)

export function SceneProjectNameLock({
  locked,
  children,
}: {
  locked: boolean
  children: ReactNode
}) {
  return (
    <ProjectNameLockContext.Provider value={locked}>{children}</ProjectNameLockContext.Provider>
  )
}

/** O nome está travado (o bloco de aula em `readOnly`): a moldura do Família tira o lápis. */
export function useSceneProjectNameLocked(): boolean {
  return useContext(ProjectNameLockContext)
}

/**
 * Renomeia a criação aberta (UM commit) ou devolve o recado de por que não deu. É a regra do
 * formulário do nome, dividida com o lápis da moldura do Família.
 */
export function applySceneProjectName(
  editor: EditorStore<MoldaSceneDocument>,
  value: string,
  assets?: ReadonlyArray<{ id: string; name: string }>,
): string | null {
  const state = editor.getState(),
    normalized = normalizeAssetName(value)
  if (!normalized) return 'Dê um nome com até 48 letras ou números.'
  if (assets?.some((asset) => asset.id !== state.content.id && asset.name === normalized))
    return 'Você já tem uma criação com esse nome. Experimente outro.'
  if (state.content.name !== normalized) state.commit({ ...state.saveSnapshot(), name: normalized })
  return null
}

export function SceneProjectName({
  name,
  editor,
  requestTransition,
}: {
  name: string
  editor: EditorStore<MoldaSceneDocument>
  requestTransition?: (action: () => void) => void
}) {
  const app = useOptionalMoldaApp()
  const disclosure = useRef<HTMLDetailsElement>(null)
  const [error, setError] = useState<string | null>(null)
  const locked = useContext(ProjectNameLockContext)
  if (locked)
    return (
      <div
        data-molda-name-locked=""
        className="mld-display flex min-h-11 min-w-0 shrink items-center gap-2 px-1.5 text-[1.0625rem]"
      >
        <Box aria-hidden="true" className="size-[1.125rem] shrink-0 text-mld-accent" />
        <h1 tabIndex={-1} className="flex min-w-0 items-center gap-1">
          <span className="truncate" title={name}>
            {name}
          </span>
        </h1>
      </div>
    )
  return (
    <details ref={disclosure} className="relative min-w-0 shrink">
      {/* O cubo do Molda, o nome e o lápis, como nos prints: o nome cede com reticências. */}
      <summary
        aria-label={`Renomear ${name}`}
        className="mld-display group flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-1.5 text-[1.0625rem] hover:bg-mld-bg focus-visible:outline-2 focus-visible:outline-mld-accent [&::-webkit-details-marker]:hidden"
      >
        <Box aria-hidden="true" className="size-[1.125rem] shrink-0 text-mld-accent" />
        <h1 tabIndex={-1} className="flex min-w-0 items-center gap-1">
          <span className="truncate" title={name}>
            {name}
          </span>
        </h1>
        <Pencil
          aria-hidden="true"
          className="size-3.5 shrink-0 text-mld-muted group-hover:text-mld-text"
        />
      </summary>
      <form
        className="mld-drop left-0 top-full mt-2"
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          event.currentTarget.reset()
          setError(null)
          if (disclosure.current) {
            disclosure.current.open = false
            disclosure.current.querySelector('summary')?.focus()
          }
        }}
        onSubmit={(event) => {
          event.preventDefault()
          const value = String(new FormData(event.currentTarget).get('name') ?? '')
          const rename = () => {
            const failure = applySceneProjectName(editor, value, app?.gallery.getState().assets)
            if (failure) {
              setError(failure)
              return
            }
            setError(null)
            if (disclosure.current) {
              disclosure.current.open = false
              disclosure.current.querySelector('summary')?.focus()
            }
          }
          if (requestTransition) requestTransition(rename)
          else rename()
        }}
      >
        <label className="space-y-1 text-sm font-bold">
          Nome da criação
          <input
            key={name}
            name="name"
            defaultValue={name}
            maxLength={48}
            required
            className="min-h-11 w-full rounded-lg border border-mld-border bg-mld-surface px-2 text-sm"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-mld-danger">
            {error}
          </p>
        )}
        <Button type="submit">Guardar nome</Button>
      </form>
    </details>
  )
}
