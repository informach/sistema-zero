import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Botao, Janela, usePecasDoKids } from '@sistemazero/ui/kids'
import { Dizer, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Download, LogOut } from 'lucide-react'
import { type JSX, useLayoutEffect, useMemo, useState } from 'react'
import { COPY } from '../../../core/copy'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { EditorStore } from '../../../state/editorStore'
import { ArrowLeft } from '../../ui/icons'

export type SceneExitMode = 'saved' | 'discard'

/**
 * O fluxo de sair (salvar, conferir e só então `onExit`) e o diálogo dele, sem o botão: a seta do
 * `SceneExitControl` e o "Meus modelos" da moldura do Família disparam o MESMO caminho. O
 * diálogo devolve o foco a quem estava focado ao abrir.
 */
export function useSceneExit({
  editor,
  cancelPreview,
  backup,
  onExit,
  beforeExit,
}: {
  editor: EditorStore<MoldaSceneDocument>
  cancelPreview(): void
  backup(): boolean
  onExit(mode: SceneExitMode): void
  beforeExit?(): Promise<boolean>
}): { leave(): void; dialog: JSX.Element | null } {
  const copy = COPY.scene.exit
  const kids = usePecasDoKids()
  const faixa = useCreatorPresentation()?.band
  const session = useMemo(
    () => ({
      editor,
      onExit,
      active: false,
      serial: 0,
      busy: false,
      resume: null as (() => void) | null,
    }),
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
      session.resume?.()
      session.resume = null
      session.active = false
      session.serial++
      session.busy = false
    }
  }, [session])
  function close() {
    session.resume?.()
    session.resume = null
    session.serial++
    session.busy = false
    setState({ session, open: false, pending: false, error: null })
  }
  async function saveAndLeave() {
    if (session.busy || !session.active) return
    session.resume?.()
    session.resume = null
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
  const modelo = current.open && kids ? editor.getState().asset : null
  const aguardando = Boolean(session.resume)
  const perguntar = modelo && (current.error || aguardando)
  const frase = current.error ?? (current.pending ? copy.saving : copy.hint)
  const titulo = perguntar ? 'Quer guardar antes de sair?' : copy.title
  function descartar() {
    if ((!current.error && !session.resume) || session.busy || !session.active) return
    // Outra ação pode ter pedido a gravação enquanto a janela estava aberta.
    if (session.resume && session.editor.getState().saveState !== 'dirty') {
      void saveAndLeave()
      return
    }
    session.resume = null
    session.serial++
    session.editor.getState().dispose()
    setState({ session, open: false, pending: false, error: null })
    session.onExit('discard')
  }
  const sairSemGuardar = (
    <Botao papel="tirar" icone={LogOut} onClick={descartar}>
      {copy.discard}
    </Botao>
  )
  const acoes = (
    <>
      {aguardando && faixa !== 'faisca' ? sairSemGuardar : null}
      <Botao
        papel={kids ? 'terminar' : 'seguir'}
        disabled={current.pending}
        onClick={() => void saveAndLeave()}
      >
        {kids ? 'Guardar e sair' : copy.save}
      </Botao>
      <Botao papel="outro" icone={null} onClick={close}>
        {copy.stay}
      </Botao>
      {aguardando && faixa === 'faisca' ? sairSemGuardar : null}
      {current.error ? (
        <>
          <Botao
            papel="outro"
            icone={Download}
            onClick={() => {
              if (!backup())
                setState({ session, open: true, pending: false, error: COPY.scene.backupError })
            }}
          >
            {COPY.scene.backup}
          </Botao>
          {sairSemGuardar}
        </>
      ) : null}
    </>
  )
  const dialog = !current.open ? null : modelo && perguntar ? (
    <Janela
      titulo={titulo}
      figuraEhZappy={false}
      figura={
        modelo.thumb ? (
          <span className="kz-janela__foto">
            <img alt="" src={modelo.thumb} />
          </span>
        ) : null
      }
      frase={
        faixa === 'faisca'
          ? undefined
          : faixa === 'explorador'
            ? 'Você mudou o seu modelo.'
            : `${modelo.name} tem mudanças que ainda não foram guardadas.`
      }
      ouvir={<Dizer daCrianca frases={[titulo, current.error]} />}
      semX
      alerta={Boolean(current.error)}
      onFechar={close}
      acoes={acoes}
    >
      {current.error ? <p className="kz-apoio">{current.error}</p> : null}
    </Janela>
  ) : (
    <JanelaDoZappy
      titulo={titulo}
      frase={frase}
      alerta={current.error !== null}
      onFechar={close}
      acoes={acoes}
    />
  )
  function leave() {
    if (!session.active || session.busy || session.resume) return
    if (kids) session.resume = session.editor.getState().holdPendingSave()
    if (session.resume) setState({ session, open: true, pending: false, error: null })
    else void saveAndLeave()
  }
  return { leave, dialog }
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
  /** O nome da seta (padrão "Meus projetos"). */
  label?: string
  className?: string
}) {
  const copy = COPY.scene.exit
  const exit = useSceneExit({
    editor,
    cancelPreview,
    backup,
    onExit,
    beforeExit,
  })
  return (
    <>
      {/*
       * A seta de voltar é o QUADRADO quieto das barras da plataforma (a do editor do Pinta e a
       * dos prints de 14/10): o nome "Meus projetos" segue no texto escondido e no `title`.
       */}
      <button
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
