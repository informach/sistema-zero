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
  const [recording, toggle] = useState(false)
  const [failed, fail] = useState(false)
  const current = useRef<Dictation | null>(null)
  const pending = useRef(false)
  useEffect(
    () => () => {
      pending.current = false
      current.current?.abort()
      current.current = null
    },
    [],
  )
  const device = window as Window & {
    SpeechRecognition?: DeviceVoice
    webkitSpeechRecognition?: DeviceVoice
  }
  const Voice = device.SpeechRecognition ?? device.webkitSpeechRecognition
  if (!Voice?.available || !('processLocally' in Voice.prototype) || failed)
    return (
      <p role="status">
        {failed ? 'Não consegui ouvir. ' : ''}Escreva sua ideia ou use o microfone do teclado.
      </p>
    )
  async function speak() {
    if (current.current) {
      current.current.abort()
      current.current = null
      toggle(false)
      return
    }
    if (pending.current || !Voice?.available) return
    pending.current = true
    try {
      const lang = 'pt-BR'
      const status = await Voice.available({ langs: [lang], processLocally: true })
      if (!pending.current) return
      if (status !== 'available') {
        fail(true)
        return
      }
      window.speechSynthesis?.cancel()
      const voice = new Voice()
      voice.lang = lang
      voice.processLocally = true
      voice.onend = () => {
        if (current.current === voice) {
          current.current = null
          toggle(false)
        }
      }
      voice.onerror = () => {
        if (current.current === voice) fail(true)
      }
      voice.onresult = (e) => {
        const text = e.results[0]?.[0]?.transcript.trim()
        if (current.current === voice && text) write(text.slice(0, 80))
      }
      current.current = voice
      voice.start()
      toggle(true)
    } catch {
      fail(true)
    } finally {
      pending.current = false
    }
  }
  return (
    <button type="button" className="sz-btn-outline" onClick={speak}>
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
