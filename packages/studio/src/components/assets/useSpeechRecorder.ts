import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * O gravador das falas da Cena Viva (C5): grava a voz pelo microfone do aparelho
 * (`MediaRecorder`) e devolve o som como `data:audio/...`, para entrar no projeto como um som.
 * A voz não é transcrita: fica no projeto como um som `fala-<n>` (e vai com ele para a nuvem, o
 * export e quem acompanha o projeto). É diferente do "falar em vez de escrever" do member-shell,
 * que manda a voz para virar texto e não guarda o áudio.
 */
export type SpeechRecorderState =
  | { phase: 'idle' }
  | { phase: 'asking' }
  | { phase: 'recording'; startedAt: number }
  | { phase: 'recorded'; dataUrl: string; ms: number }
  | { phase: 'error'; reason: 'unsupported' | 'denied' | 'failed' }

/** O bastante para uma fala de criança; cabe com folga no teto de som do projeto. */
export const SPEECH_MAX_MS = 15_000

/** Os formatos que o projeto aceita para som, na ordem de preferência do navegador. */
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']

export function speechRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder === 'function'
  )
}

function pickMime(): string | undefined {
  const recorder = window.MediaRecorder
  return MIME_CANDIDATES.find((mime) => recorder.isTypeSupported?.(mime))
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function useSpeechRecorder(): {
  state: SpeechRecorderState
  start: () => void
  stop: () => void
  reset: () => void
} {
  const [state, setState] = useState<SpeechRecorderState>({ phase: 'idle' })
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef(0)
  const aliveRef = useRef(true)

  const release = useCallback(() => {
    window.clearTimeout(timerRef.current)
    for (const track of streamRef.current?.getTracks() ?? []) track.stop()
    streamRef.current = null
    recorderRef.current = null
  }, [])

  const stop = useCallback(() => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') recorder.stop()
  }, [])

  const start = useCallback(() => {
    if (!speechRecordingSupported()) {
      setState({ phase: 'error', reason: 'unsupported' })
      return
    }
    setState({ phase: 'asking' })
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (!aliveRef.current) {
          for (const track of stream.getTracks()) track.stop()
          return
        }
        streamRef.current = stream
        const mime = pickMime()
        const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
        recorderRef.current = recorder
        const chunks: Blob[] = []
        const startedAt = Date.now()
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunks.push(event.data)
        }
        recorder.onstop = () => {
          const ms = Date.now() - startedAt
          const type = recorder.mimeType || mime || 'audio/webm'
          release()
          void blobToDataUrl(new Blob(chunks, { type: type.split(';')[0] }))
            .then((dataUrl) => {
              if (aliveRef.current) setState({ phase: 'recorded', dataUrl, ms })
            })
            .catch(() => {
              if (aliveRef.current) setState({ phase: 'error', reason: 'failed' })
            })
        }
        recorder.start()
        setState({ phase: 'recording', startedAt })
        timerRef.current = window.setTimeout(stop, SPEECH_MAX_MS)
      })
      .catch((error: unknown) => {
        const denied =
          error instanceof DOMException &&
          (error.name === 'NotAllowedError' || error.name === 'SecurityError')
        if (aliveRef.current) setState({ phase: 'error', reason: denied ? 'denied' : 'failed' })
      })
  }, [release, stop])

  const reset = useCallback(() => {
    stop()
    release()
    setState({ phase: 'idle' })
  }, [release, stop])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null
        recorder.stop()
      }
      release()
    }
  }, [release])

  return { state, start, stop, reset }
}
