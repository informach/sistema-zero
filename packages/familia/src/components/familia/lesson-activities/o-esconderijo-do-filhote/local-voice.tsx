import { Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// Nunca cair no reconhecimento remoto. É uma partida no aparelho do responsável.
interface Dictation {
  lang: string
  processLocally: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start(): void
  abort(): void
}
interface DeviceVoice {
  new (): Dictation
  available?: (options: { langs: string[]; processLocally: true }) => Promise<string>
}
export function LocalVoice({ write }: { write: (text: string) => void }) {
  const [available, set] = useState(false)
  const [recording, toggle] = useState(false)
  const [failed, fail] = useState(false)
  const current = useRef<Dictation | null>(null)
  useEffect(() => {
    const device = window as Window & {
      SpeechRecognition?: DeviceVoice
      webkitSpeechRecognition?: DeviceVoice
    }
    const Voice = device.SpeechRecognition ?? device.webkitSpeechRecognition
    if (!Voice?.available || !('processLocally' in Voice.prototype)) return
    let active = true
    const lang = 'pt-BR'
    void Voice.available({ langs: [lang], processLocally: true })
      .then((status) => {
        if (!active || status !== 'available') return
        const voice = new Voice()
        voice.processLocally = true
        voice.lang = lang
        voice.onend = () => toggle(false)
        voice.onerror = () => {
          toggle(false)
          fail(true)
        }
        voice.onresult = (e) => {
          const text = e.results[0]?.[0]?.transcript.trim()
          if (text) write(text.slice(0, 80))
        }
        current.current = voice
        set(true)
      })
      .catch(() => {})
    return () => {
      active = false
      const voice = current.current
      if (voice) {
        voice.onresult = null
        voice.onend = null
        voice.onerror = null
        voice.abort()
        current.current = null
      }
    }
  }, [write])
  if (!available || failed)
    return (
      <p role="status">
        {failed ? 'Não consegui ouvir. ' : ''}Escreva sua ideia ou use o microfone do teclado.
      </p>
    )
  return (
    <button
      className="sz-btn-outline"
      type="button"
      onClick={() => {
        if (recording) {
          current.current?.abort()
          toggle(false)
          return
        }
        try {
          window.speechSynthesis?.cancel()
          current.current?.start()
          toggle(true)
        } catch {
          fail(true)
        }
      }}
    >
      {recording ? (
        <>
          <Square size={18} />
          Parar
        </>
      ) : (
        <>
          <Mic size={18} />
          Falar minha ideia
        </>
      )}
    </button>
  )
}
