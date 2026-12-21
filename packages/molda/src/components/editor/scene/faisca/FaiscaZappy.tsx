/**
 * O Zappy da Faísca com o balão e o "Ouvir" (16/12/2026). A voz é a da plataforma
 * (`renderPlatformListen`, o Zappy do ElevenLabs no Kids); sem ela (playground, testes), um
 * "Ouvir" com a voz do aparelho, como o `CreatorPresentationControls` faz.
 */
import { type JSX, useEffect, useRef, useState } from 'react'
import { FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaPlatformListen } from '../../../appContext'
import { FaiscaIcon } from './FaiscaIcons'

/** A imagem que o host serve (o kids tem `/zappy/happy.webp`, a mesma da galeria por faixa). */
export const FAISCA_ZAPPY_SRC = '/zappy/happy.webp'

function DeviceListen({ text }: { text: string }): JSX.Element | null {
  const [available, setAvailable] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    setAvailable('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
    return () => {
      if (current.current) window.speechSynthesis?.cancel()
    }
  }, [])
  useEffect(() => {
    // A frase mudou: a fala antiga para.
    if (!current.current || current.current.text === text) return
    current.current = null
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [text])
  if (!available) return null
  return (
    <button
      type="button"
      className="mld-fx-ouvir"
      aria-pressed={speaking}
      onClick={() => {
        if (speaking) {
          current.current = null
          window.speechSynthesis.cancel()
          setSpeaking(false)
          return
        }
        const voice = new SpeechSynthesisUtterance(text)
        voice.lang = 'pt-BR'
        voice.onend = voice.onerror = () => {
          if (current.current !== voice) return
          current.current = null
          setSpeaking(false)
        }
        current.current = voice
        setSpeaking(true)
        window.speechSynthesis.speak(voice)
      }}
    >
      <FaiscaIcon.speaker />
      <span className="mld-fx-ouvir__rotulo">{FAISCA_SCENE_COPY.listen}</span>
    </button>
  )
}

export function FaiscaListen({
  text,
  listen,
}: {
  text: string
  listen?: MoldaPlatformListen
}): JSX.Element | null {
  if (listen) return <>{listen({ textos: [text], rotulo: FAISCA_SCENE_COPY.listen })}</>
  return <DeviceListen text={text} />
}

export function FaiscaZappy({
  text,
  listen,
  className,
}: {
  text: string
  listen?: MoldaPlatformListen
  className?: string
}): JSX.Element {
  const [missing, setMissing] = useState(false)
  return (
    <div className={className ?? 'mld-fx-zappy'}>
      {missing ? null : (
        <img
          src={FAISCA_ZAPPY_SRC}
          alt={FAISCA_SCENE_COPY.zappy}
          width={96}
          height={96}
          className="mld-fx-zappy__img"
          onError={() => setMissing(true)}
        />
      )}
      <div className="mld-fx-balao">
        <p aria-live="polite" className="mld-fx-balao__fala">
          {text}
        </p>
        <FaiscaListen text={text} listen={listen} />
      </div>
    </div>
  )
}
