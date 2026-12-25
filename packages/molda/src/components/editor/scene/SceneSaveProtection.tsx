import { AvisoDaBarra, Botao } from '@sistemazero/ui/kids'
import { JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Download } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useStore } from 'zustand'
import { COPY } from '../../../core/copy'
import { triggerDownload } from '../../../export/download'
import type { MoldaSceneDocument } from '../../../scene/document'
import { sceneToJson } from '../../../scene/documentJson'
import type { EditorStore } from '../../../state/editorStore'
import {
  EMPTY_RECOVERY,
  type SceneRecoveryCandidate,
  type SceneRecoveryController,
} from '../../../state/sceneRecoveryController'

const emptySubscribe = () => () => {}
const emptySnapshot = () => EMPTY_RECOVERY

/** Immediate rescue actions; the compact notice stays visible after acknowledging the dialog. */
export function SceneSaveProtection({
  editor,
  recovery,
  backup,
}: {
  editor: EditorStore<MoldaSceneDocument>
  recovery?: SceneRecoveryController
  backup(): boolean
}) {
  const saveState = useStore(editor, (state) => state.saveState)
  const saveError = useStore(editor, (state) => state.saveError)
  const contentRevision = useStore(editor, (state) => state.contentRevision)
  const rescue = useSyncExternalStore(
    recovery?.subscribe ?? emptySubscribe,
    recovery?.getSnapshot ?? emptySnapshot,
    emptySnapshot,
  )
  const [acknowledged, setAcknowledged] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [closedRecovery, setClosedRecovery] = useState<SceneRecoveryCandidate | null>(null)
  const [discarding, setDiscarding] = useState<SceneRecoveryCandidate | null>(null)
  const failure =
    saveError !== null && saveError !== COPY.scene.conflict
      ? saveError
      : rescue.phase === 'error'
        ? `recovery:${rescue.error}`
        : null
  const protectedNow =
    rescue.protectedContentRevision === contentRevision &&
    rescue.protectedDocument?.id === editor.getState().asset.id
  useEffect(() => {
    let active = true
    const beforeUnload = (event: BeforeUnloadEvent) => {
      const state = editor.getState()
      if (state.saveSnapshot() === state.savedAsset) return
      event.preventDefault()
      event.returnValue = ''
    }
    const hidden = () => {
      if (document.visibilityState !== 'hidden') return
      void editor
        .getState()
        .flush()
        .catch(() => {
          if (active)
            setActionError('Não consegui terminar o salvamento. Guarde uma cópia antes de sair.')
        })
    }
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      active = false
      window.removeEventListener('beforeunload', beforeUnload)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [editor])
  async function act(action: () => Promise<unknown>) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
    } catch {
      setActionError('Não consegui terminar esta ação. Sua criação continua aberta.')
    } finally {
      setBusy(false)
    }
  }
  async function tentar() {
    await recovery?.flush()
    await editor.getState().flush()
  }
  function guardarCopia() {
    if (backup()) setAcknowledged(failure)
    else setActionError('Não consegui baixar a cópia. Deixe esta janela aberta e tente de novo.')
  }
  const candidate = rescue.available
  const conflict = candidate?.conflict || contentRevision !== 0
  function downloadFound() {
    if (!candidate) return
    try {
      if (
        !triggerDownload(
          JSON.stringify(sceneToJson(candidate.document)),
          `${candidate.document.id}-recuperado.molda.json`,
          'application/json',
        )
      )
        throw new Error('Download unavailable')
    } catch {
      setActionError('Não consegui baixar a cópia encontrada. Tente de novo.')
    }
  }
  return (
    <>
      {(failure || rescue.error || actionError) && (
        <AvisoDaBarra
          estado="falhou"
          titulo={
            actionError ??
            (failure
              ? protectedNow
                ? 'Suas últimas mudanças ainda não foram para o projeto.'
                : 'Ainda não guardei as últimas mudanças.'
              : (rescue.error ?? ''))
          }
          acao={
            <>
              <Botao
                papel="denovo"
                disabled={busy || saveState === 'saving'}
                onClick={() => void act(tentar)}
              >
                Tentar de novo
              </Botao>
              <Botao papel="outro" icone={Download} onClick={guardarCopia}>
                Guardar uma cópia
              </Botao>
            </>
          }
        >
          {actionError
            ? null
            : protectedNow
              ? 'Há uma cópia delas neste aparelho.'
              : 'A sua criação continua aqui na tela.'}
        </AvisoDaBarra>
      )}
      {candidate && closedRecovery === candidate && (
        <AvisoDaBarra
          estado="aqui"
          titulo="A cópia que encontrei continua guardada."
          acao={
            <Botao papel="outro" icone={null} onClick={() => setClosedRecovery(null)}>
              Ver a cópia
            </Botao>
          }
        />
      )}
      {failure && acknowledged !== failure && !candidate ? (
        <JanelaDoZappy
          titulo="Vamos proteger sua criação"
          frase={
            actionError ??
            (protectedNow
              ? 'Não consegui guardar no projeto. Já há uma cópia das suas mudanças neste aparelho.'
              : 'Não consegui guardar as suas mudanças. Deixe esta janela aberta e guarde uma cópia.')
          }
          alerta={actionError !== null}
          onFechar={() => setAcknowledged(failure)}
          acoes={
            <>
              <Botao papel="seguir" icone={Download} onClick={guardarCopia}>
                Guardar uma cópia
              </Botao>
              <Botao
                papel="denovo"
                disabled={busy || saveState === 'saving'}
                onClick={() => void act(tentar)}
              >
                Tentar de novo
              </Botao>
              <Botao papel="outro" icone={null} onClick={() => setAcknowledged(failure)}>
                Voltar à criação
              </Botao>
            </>
          }
        />
      ) : null}
      {candidate && closedRecovery !== candidate && !discarding ? (
        <JanelaDoZappy
          titulo="Encontramos suas últimas mudanças"
          frase={
            actionError ??
            rescue.error ??
            (conflict
              ? 'Há outra versão desta criação. Guarde a cópia encontrada para ficar com as duas.'
              : 'Elas não chegaram ao projeto guardado. Quer continuar de onde parou?')
          }
          alerta={Boolean(actionError ?? rescue.error)}
          onFechar={() => setClosedRecovery(candidate)}
          acoes={
            <>
              {conflict ? null : (
                <Botao
                  papel="seguir"
                  disabled={busy}
                  onClick={() =>
                    void act(async () => {
                      if (!(await recovery?.restore()))
                        setActionError(
                          'Não consegui recuperar aqui. Baixe a cópia encontrada para guardá-la.',
                        )
                    })
                  }
                >
                  Continuar minha criação
                </Botao>
              )}
              <Botao papel="outro" icone={Download} onClick={downloadFound}>
                Baixar cópia encontrada
              </Botao>
              <Botao
                papel="outro"
                icone={null}
                disabled={busy}
                onClick={() => setDiscarding(candidate)}
              >
                Manter criação aberta
              </Botao>
            </>
          }
        >
          <p className="kz-nome">{candidate.document.name}</p>
        </JanelaDoZappy>
      ) : null}
      {discarding ? (
        <JanelaDoZappy
          titulo="Usar a versão guardada?"
          frase={
            actionError ??
            'As mudanças da cópia encontrada saem. Você pode baixar a cópia antes de escolher.'
          }
          alerta={actionError !== null}
          onFechar={() => setDiscarding(null)}
          acoes={
            <>
              <Botao papel="outro" icone={Download} onClick={downloadFound}>
                Baixar cópia encontrada
              </Botao>
              <Botao papel="outro" icone={null} disabled={busy} onClick={() => setDiscarding(null)}>
                Voltar
              </Botao>
              <Botao
                papel="tirar"
                icone={null}
                disabled={busy}
                onClick={() =>
                  void act(async () => {
                    if (await recovery?.keepCurrent(discarding)) setDiscarding(null)
                  })
                }
              >
                Usar versão guardada
              </Botao>
            </>
          }
        />
      ) : null}
    </>
  )
}
