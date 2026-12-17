/**
 * A barra da oficina da Faísca (16/12/2026, prancha 3): 96 px, branca, com o fio de 2 px.
 * Voltar, a miniatura e o nome com o "Guardado" em pílula menta, espaço, Desfazer, a divisória,
 * Apoios, "Me ajuda" (só quando o host manda o link) e "Pronto!". Saíram o Trazer 3D, o Salvar e
 * exportar, o Refazer e as abas: o que é do adulto mora na área do responsável. O Explorador
 * (17/12/2026) usa a mesma barra com o Refazer de volta, ao lado do Desfazer (`onRedo`). O
 * Construtor (17/12/2026) troca os Apoios por Plano, Versões e Apoios (`tools`) e o "Pronto!"
 * pelo Conferir (`finish`).
 */
import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
import { ApoiosMenu } from '@sistemazero/ui/apoios-menu'
import {
  useCreatorPresentation,
  useCreatorPresentationController,
} from '@sistemazero/ui/creator-presentation'
import type { JSX, ReactNode } from 'react'
import { useStore } from 'zustand'
import { EXPLORADOR_SCENE_COPY, FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import type { EditorStore } from '../../../../state/editorStore'
import { isPlainClick, useMoldaHostChrome } from '../../../hostChrome'
import { SceneExitControl, type SceneExitMode } from '../SceneExitControl'
import { FaiscaIcon } from './FaiscaIcons'

const copy = FAISCA_SCENE_COPY.bar

/**
 * Só o "Apoios" do `CreatorPresentationControls` (o componente da ui desenha também o "Ouvir
 * orientação", que aqui seria um segundo Ouvir ao lado do Zappy). Mesma regra de gravação dele:
 * com os apoios do perfil, grava no perfil; sem eles, na preferência da ferramenta.
 */
export function FaiscaApoios(): JSX.Element | null {
  const presentation = useCreatorPresentation(),
    controller = useCreatorPresentationController()
  if (!presentation || !controller) return null
  const supports = presentation.supports
  const apoios: ApoiosDeUso = controller.apoios ?? {
    largeControls: supports.largeControls,
    reducedMotion: supports.reducedMotion,
    words: supports.words,
    listen: supports.narration,
  }
  async function mudar(patch: Partial<ApoiosDeUso>): Promise<boolean> {
    if (!controller) return false
    if (controller.mudarApoios) return controller.mudarApoios(patch)
    const next = { ...apoios, ...patch }
    return controller.save({
      words: next.words,
      largeControls: next.largeControls,
      reducedMotion: next.reducedMotion,
      narration: next.listen,
    })
  }
  return (
    <ApoiosMenu
      key={controller.scopeKey}
      apoios={apoios}
      onMudar={mudar}
      faixa={presentation.band}
      variante="ferramenta"
      lado="fim"
      somenteLeitura={controller.readOnly}
      ocupado={!controller.canSave}
      aviso={controller.status === 'loading' ? 'Lendo seus apoios…' : (controller.error ?? null)}
      extra={
        controller.error && controller.status === 'error' ? (
          <button type="button" className="sz-tool-pill" onClick={controller.reload}>
            Tentar novamente
          </button>
        ) : null
      }
      className="mld-fx-apoios"
    />
  )
}

export function FaiscaSceneBar({
  editor,
  name,
  onExit,
  beforeExit,
  backup,
  cancelPreview,
  requestTransition,
  onUndo,
  onRedo,
  onDone,
  doneBusy,
  tools,
  finish,
  doneAlso = false,
}: {
  editor: EditorStore<MoldaSceneDocument>
  name: string
  onExit?: (mode: SceneExitMode) => void
  beforeExit(): Promise<boolean>
  backup(): boolean
  cancelPreview(): void
  requestTransition?(action: () => void): void
  onUndo(): void
  /** O Refazer do Explorador; sem ele (Faísca), o botão não aparece. */
  onRedo?: () => void
  onDone(): void
  doneBusy: boolean
  /** O que fica no lugar dos Apoios (o Plano, as Versões e os Apoios do Construtor). */
  tools?: ReactNode
  /** O que fica no lugar do "Pronto!" (o Conferir do Construtor). */
  finish?: ReactNode
  /**
   * O "Pronto!" também, depois do `finish` (a tela da faixa no bloco de aula, `FAIXA_NA_AULA`: o
   * Construtor, o Inventor e o Arquiteto ganham o "Pronto!" que envia o bloco).
   */
  doneAlso?: boolean
}): JSX.Element {
  const host = useMoldaHostChrome()
  const canUndo = useStore(editor, (state) => state.canUndo)
  const canRedo = useStore(editor, (state) => state.canRedo)
  const saveState = useStore(editor, (state) => state.saveState)
  const saveError = useStore(editor, (state) => state.saveError)
  const state = saveError ? 'error' : saveState === 'saved' ? 'saved' : 'saving'
  const label = state === 'error' ? copy.failed : state === 'saved' ? copy.saved : copy.saving
  const askHelp = host?.askHelp ?? null
  return (
    <header className="mld-fx-bar">
      {onExit && (
        <SceneExitControl
          editor={editor}
          onExit={onExit}
          beforeExit={beforeExit}
          backup={backup}
          cancelPreview={cancelPreview}
          requestTransition={requestTransition}
          label={copy.back}
          className="mld-fx-ib"
        />
      )}
      <span className="mld-fx-bar__thumb" aria-hidden="true">
        <FaiscaIcon.model />
      </span>
      <span className="mld-fx-bar__title">
        <h1 tabIndex={-1} className="mld-fx-bar__name">
          {name}
        </h1>
        <span
          role="status"
          data-state={state}
          title={saveError ?? undefined}
          className="mld-fx-saved"
        >
          {state === 'saved' ? <FaiscaIcon.check /> : null}
          {label}
        </span>
      </span>
      <span className="mld-fx-bar__space" />
      <button
        type="button"
        className="mld-fx-ib"
        aria-label={copy.undo}
        title={copy.undo}
        disabled={!canUndo}
        onClick={onUndo}
      >
        <FaiscaIcon.undo />
      </button>
      {onRedo ? (
        <button
          type="button"
          className="mld-fx-ib"
          aria-label={EXPLORADOR_SCENE_COPY.redo}
          title={EXPLORADOR_SCENE_COPY.redo}
          disabled={!canRedo}
          onClick={onRedo}
        >
          <FaiscaIcon.redo />
        </button>
      ) : null}
      <span className="mld-fx-bar__divider" aria-hidden="true" />
      {tools ?? <FaiscaApoios />}
      {askHelp ? (
        <a
          className="mld-fx-help"
          href={askHelp.href}
          onClick={(event) => {
            if (!askHelp.onNavigate || !isPlainClick(event)) return
            event.preventDefault()
            askHelp.onNavigate()
          }}
        >
          <FaiscaIcon.help />
          {askHelp.label}
        </a>
      ) : null}
      {finish ?? null}
      {finish === undefined || doneAlso ? (
        <button
          type="button"
          className="mld-fx-done"
          aria-busy={doneBusy}
          disabled={doneBusy}
          onClick={onDone}
        >
          <FaiscaIcon.star />
          {copy.done}
        </button>
      ) : null}
    </header>
  )
}
