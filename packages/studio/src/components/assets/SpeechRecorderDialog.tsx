import { AvisoDeFalha, Botao, IconeParar, Ladrilho } from '@sistemazero/ui/kids'
import { Check, Mic, RotateCcw, Volume2 } from 'lucide-react'
import { type JSX, useEffect, useRef, useState } from 'react'
import type { ProjectAsset } from '#core'
import { Modal } from '#ui'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { SPEECH_MAX_MS, useSpeechRecorder } from './useSpeechRecorder'

/**
 * A janela do gravador das falas da Cena Viva (C5): os botões grandes do design system, com a figura
 * que a criança que ainda não lê reconhece. Gravar, parar, ouvir, guardar ou gravar de novo. Guardar põe o som no projeto como `fala-<n>`, o nome que o bloco
 * "falar" lista com o microfone e o número, com a marca `capture: 'microphone'` (proteção do
 * menor, 07/12/2026: um projeto com fala gravada não fica público; `core/studio/recorded-voice`).
 */
const RECORDING_NAME = /^fala-(\d{1,3})$/
const MAX_RECORDINGS = 999

/** O próximo nome livre de fala gravada (`fala-1`, `fala-2`…), ou null quando acabou a conta. */
export function nextRecordingName(assets: readonly ProjectAsset[]): string | null {
  let highest = 0
  for (const asset of assets) {
    const match = asset.kind === 'audio' ? RECORDING_NAME.exec(asset.name) : null
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return highest < MAX_RECORDINGS ? `fala-${highest + 1}` : null
}

export interface SpeechRecorderDialogProps {
  onClose: () => void
  /** O som foi guardado no projeto com este nome. */
  onSaved: (name: string) => void
}

export function SpeechRecorderDialog({ onClose, onSaved }: SpeechRecorderDialogProps): JSX.Element {
  const { state, start, stop, reset } = useSpeechRecorder()
  const assets = useProjectStore((s) => s.project?.assets ?? null)
  const store = useProjectStoreApi()
  const [problem, setProblem] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  // A prévia "Ouvir" não continua tocando depois de guardar ou fechar.
  useEffect(() => () => audioRef.current?.pause(), [])

  useEffect(() => {
    if (state.phase !== 'recording') return
    const id = window.setInterval(() => setElapsed(Date.now() - state.startedAt), 200)
    return () => window.clearInterval(id)
  }, [state])

  const save = () => {
    if (state.phase !== 'recorded') return
    const name = nextRecordingName(assets ?? [])
    if (!name) {
      setProblem(
        'Não cabe mais nenhuma fala neste projeto. As falas já gravadas continuam no bloco falar.',
      )
      return
    }
    const error = store.getState().addAsset({
      name,
      dataUrl: state.dataUrl,
      kind: 'audio',
      source: 'upload',
      // A marca da voz da criança: o servidor não deixa um projeto com ela ficar público.
      capture: 'microphone',
    })
    if (error) {
      setProblem(error)
      return
    }
    onSaved(name)
    onClose()
  }

  const errorText =
    state.phase === 'error'
      ? state.reason === 'denied'
        ? 'O microfone não foi liberado neste aparelho. Libere nas permissões do navegador.'
        : state.reason === 'unsupported'
          ? 'Este navegador não grava a voz.'
          : 'Não deu para gravar agora. Tente de novo.'
      : null

  const pronta = state.phase === 'recorded'
  return (
    <Modal
      open
      onClose={onClose}
      title="Gravar uma fala"
      footer={
        <>
          {state.phase === 'recording' ? (
            <Botao papel="tirar" grande icone={IconeParar} onClick={stop}>
              Parar
            </Botao>
          ) : null}
          {pronta ? (
            <>
              <Botao papel="terminar" grande icone={Check} onClick={save}>
                Guardar
              </Botao>
              <Botao
                papel="outro"
                grande
                icone={Volume2}
                onClick={() => {
                  audioRef.current?.pause()
                  audioRef.current = new Audio(state.dataUrl)
                  void audioRef.current.play().catch(() => {})
                }}
              >
                Ouvir
              </Botao>
              <Botao papel="outro" grande icone={RotateCcw} onClick={reset}>
                Gravar de novo
              </Botao>
            </>
          ) : null}
          {state.phase === 'recording' || pronta ? null : (
            <Botao
              papel="seguir"
              grande
              icone={Mic}
              disabled={state.phase === 'asking'}
              onClick={() => {
                setProblem(null)
                start()
              }}
            >
              Gravar
            </Botao>
          )}
        </>
      }
    >
      <div className="sz-gravar-fala" data-gravando={state.phase === 'recording' || undefined}>
        <Ladrilho icone={pronta ? Volume2 : Mic} cor="rosa" />
        {state.phase === 'recording' ? (
          <div
            className="sz-gravar-fala__tempo"
            role="progressbar"
            aria-label="Tempo da gravação"
            aria-valuemin={0}
            aria-valuemax={SPEECH_MAX_MS}
            aria-valuenow={Math.min(elapsed, SPEECH_MAX_MS)}
          >
            <span style={{ width: `${Math.min(100, (elapsed / SPEECH_MAX_MS) * 100)}%` }} />
          </div>
        ) : null}
        {errorText || problem ? <AvisoDeFalha>{problem ?? errorText}</AvisoDeFalha> : null}
      </div>
    </Modal>
  )
}
