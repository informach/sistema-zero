import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { EditorFrameBar, EditorFrameHeader } from '@sistemazero/ui/editor-frame'
/**
 * A barra de cima de todo editor: Voltar, nome + selo do tipo, um espaço no
 * meio (abas Montar/Pintar do modelo), desfazer/refazer e o estado do
 * salvamento.
 *
 * Com o chrome do host (o kids), o botão do menu lateral vem ANTES do Voltar e o selo da nuvem
 * logo depois do "Salvo". O editor ignora a seta de volta para Criar e a conta: quem volta do
 * editor é o Voltar dele, para a galeria.
 *
 * Com a moldura do Família (`hostChrome.frame`, 17/12/2026; o céu e a textura que o adulto abre
 * pela galeria) a barra vira o cabeçalho marinho (menu, Voltar para Criar, seletor, nome, estado
 * de guardar, selo que pede atenção, "Meus modelos" = o Voltar de sempre, Apoios) e a barra
 * branca (abas e ações de antes; Desfazer e Refazer no fim). Sem rodapé: a prévia desses editores
 * já fica à mostra, e o "Ver modelo" da moldura é do modelo 3D.
 */
import { clsx } from 'clsx'
import type { JSX, ReactNode } from 'react'
import { useStore } from 'zustand'
import { COPY } from '../../core/copy'
import { FAMILIA_FRAME_COPY } from '../../core/familiaFrameCopy'
import type { EditorStore, SaveState } from '../../state/editorStore'
import { KindChip } from '../gallery/kinds'
import { HostCloudStatus, HostMenuButton, useMoldaHostChrome } from '../hostChrome'
import { Button, IconButton } from '../ui/Button'
import { ArrowLeft, Check, Loader2, Redo2, Undo2 } from '../ui/icons'
import { MoldaFrameCloudStatus, moldaFrameSave } from './familiaFrame'

export function SaveBadge({
  state,
  error,
}: {
  state: SaveState
  error: string | null
}): JSX.Element {
  const text =
    state === 'saved'
      ? COPY.editor.saved
      : state === 'saving'
        ? COPY.editor.saving
        : state === 'dirty'
          ? COPY.editor.dirty
          : (error ?? COPY.editor.saveError)
  return (
    <span
      role="status"
      aria-label={COPY.a11y.editorStatus}
      title={state === 'saved' ? 'Salvo neste computador' : text}
      className={clsx(
        'inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-xs font-bold',
        state === 'error' ? 'bg-mld-danger/15 text-mld-danger' : 'bg-mld-ok/15 text-mld-ok',
      )}
    >
      {state === 'saving' ? (
        <Loader2 aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none" />
      ) : state === 'saved' ? (
        <Check aria-hidden="true" className="size-3.5" />
      ) : null}
      {text}
    </span>
  )
}

export function EditorTopBar({
  editor,
  onBack,
  center,
  actions,
}: {
  editor: EditorStore
  onBack: () => void
  /** Abas de modo (Montar/Pintar), no meio. */
  center?: ReactNode
  /** Botões à direita, antes de desfazer/refazer (Baixar). */
  actions?: ReactNode
}): JSX.Element {
  const asset = useStore(editor, (state) => state.asset)
  const saveState = useStore(editor, (state) => state.saveState)
  const saveError = useStore(editor, (state) => state.saveError)
  const canUndo = useStore(editor, (state) => state.canUndo)
  const canRedo = useStore(editor, (state) => state.canRedo)
  const hostChrome = useMoldaHostChrome()
  const frame = hostChrome?.frame
  const history = (
    <>
      <IconButton
        aria-label={COPY.editor.undo}
        title={`${COPY.editor.undo} (Ctrl+Z)`}
        disabled={!canUndo}
        onClick={() => editor.getState().undo()}
      >
        <Undo2 aria-hidden="true" className="size-5" />
      </IconButton>
      <IconButton
        aria-label={COPY.editor.redo}
        title={`${COPY.editor.redo} (Ctrl+Y)`}
        disabled={!canRedo}
        onClick={() => editor.getState().redo()}
      >
        <Redo2 aria-hidden="true" className="size-5" />
      </IconButton>
    </>
  )
  if (frame)
    return (
      <>
        <h1 tabIndex={-1} className="sr-only">
          {asset.name}
        </h1>
        <EditorFrameHeader
          frame={frame}
          menu={hostChrome.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
          back={hostChrome.back}
          title={asset.name}
          save={moldaFrameSave(saveState, hostChrome)}
          status={<MoldaFrameCloudStatus host={hostChrome} />}
          onCollection={onBack}
          prefs={<CreatorPresentationControls lado="fim" />}
        />
        <EditorFrameBar label={FAMILIA_FRAME_COPY.bar} end={history}>
          {center}
          {actions}
          <p role="status" className="sr-only">
            {saveState === 'error' ? (saveError ?? COPY.editor.saveError) : ''}
          </p>
        </EditorFrameBar>
      </>
    )
  return (
    <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-b-2 border-mld-border bg-mld-surface px-3 py-2 sm:flex">
      <div className="flex shrink-0 items-center gap-1">
        {hostChrome?.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
        <CreatorPresentationControls />
        <Button variant="ghost" onClick={onBack} aria-label={COPY.editor.backToGallery}>
          <ArrowLeft aria-hidden="true" className="size-5" />
          <span className="hidden sm:inline">{COPY.editor.back}</span>
        </Button>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <h1 className="mld-display truncate text-lg text-mld-text">{asset.name}</h1>
        <KindChip kind={asset.kind} className="hidden sm:inline-flex" />
      </div>
      <div className="col-span-2 flex min-w-0 flex-wrap items-center justify-center gap-1 sm:contents">
        {center ? <div className="flex shrink-0 items-center">{center}</div> : null}
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
        {history}
        <SaveBadge state={saveState} error={saveError} />
        {hostChrome?.status ? <HostCloudStatus status={hostChrome.status} variant="bar" /> : null}
      </div>
    </header>
  )
}
