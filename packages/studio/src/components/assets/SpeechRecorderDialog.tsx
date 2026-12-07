import { type JSX, useEffect, useRef, useState } from 'react'
import type { ProjectAsset } from '#core'
import { Modal } from '#ui'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { SPEECH_MAX_MS, useSpeechRecorder } from './useSpeechRecorder'

/**
 * A janela do gravador das falas da Cena Viva (C5): botões grandes, só com figura (quem ainda não
 * lê entende pela figura; os rótulos servem ao leitor de tela e ao adulto). Gravar, parar, ouvir,
 * guardar ou gravar de novo. Guardar põe o som no projeto como `fala-<n>`, o nome que o bloco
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

const roundButton =
  'flex h-20 w-20 items-center justify-center rounded-full border-0 text-white shadow-[0_5px_0_rgba(0,0,0,0.25)] disabled:opacity-50'

function MicIcon(): JSX.Element {
  return (
    <svg
      viewBox="0 0 48 48"
      width="40"
      height="40"
      aria-hidden="true"
      fill="none"
      stroke="#fff"
      strokeWidth="4"
      strokeLinecap="round"
    >
      <rect x="18" y="6" width="12" height="22" rx="6" />
      <path d="M12 22a12 12 0 0 0 24 0M24 34v8" />
    </svg>
  )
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

  return (
    <Modal open onClose={onClose} title="Gravar uma fala">
      <div className="flex flex-col items-center gap-5 py-2">
        {state.phase === 'recording' ? (
          <div
            className="h-3 w-56 overflow-hidden rounded-full bg-sz-border"
            role="progressbar"
            aria-label="Tempo da gravação"
            aria-valuemin={0}
            aria-valuemax={SPEECH_MAX_MS}
            aria-valuenow={Math.min(elapsed, SPEECH_MAX_MS)}
          >
            <div
              className="h-full bg-[#c93d78] transition-[width]"
              style={{ width: `${Math.min(100, (elapsed / SPEECH_MAX_MS) * 100)}%` }}
            />
          </div>
        ) : null}
        <div className="flex items-center gap-5">
          {state.phase === 'idle' || state.phase === 'asking' || state.phase === 'error' ? (
            <button
              type="button"
              aria-label="Gravar"
              className={`${roundButton} bg-[#c93d78]`}
              disabled={state.phase === 'asking'}
              onClick={() => {
                setProblem(null)
                start()
              }}
            >
              <MicIcon />
            </button>
          ) : null}
          {state.phase === 'recording' ? (
            <button
              type="button"
              aria-label="Parar"
              className={`${roundButton} animate-pulse bg-[#a3271f]`}
              onClick={stop}
            >
              <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
                <rect x="10" y="10" width="28" height="28" rx="5" fill="#fff" />
              </svg>
            </button>
          ) : null}
          {state.phase === 'recorded' ? (
            <>
              <button
                type="button"
                aria-label="Ouvir"
                className={`${roundButton} bg-[#2f6fe0]`}
                onClick={() => {
                  audioRef.current?.pause()
                  audioRef.current = new Audio(state.dataUrl)
                  void audioRef.current.play().catch(() => {})
                }}
              >
                <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
                  <path d="M16 10l24 14-24 14z" fill="#fff" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Guardar"
                className={`${roundButton} bg-[#15935a]`}
                onClick={save}
              >
                <svg
                  viewBox="0 0 48 48"
                  width="38"
                  height="38"
                  aria-hidden="true"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10 25l9 9 19-20" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Gravar de novo"
                className={`${roundButton} bg-[#e0701a]`}
                onClick={reset}
              >
                <svg
                  viewBox="0 0 48 48"
                  width="36"
                  height="36"
                  aria-hidden="true"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="4"
                  strokeLinecap="round"
                >
                  <path d="M38 20a14 14 0 1 0 2 10" />
                  <path d="M40 8v12H28" />
                </svg>
              </button>
            </>
          ) : null}
        </div>
        {errorText || problem ? (
          <p role="alert" className="max-w-xs text-center text-sm text-sz-fg-soft">
            {problem ?? errorText}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}
