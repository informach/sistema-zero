'use client'

import type { CreatorPresentationSupports } from '@sistemazero/core/creator-tools'
import { SlidersHorizontal, Square, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  type CreatorPresentationController,
  useCreatorPresentation,
  useCreatorPresentationController,
} from './creator-presentation'

const choices = [
  ['words', 'Palavras junto aos ícones'],
  ['largeControls', 'Controles maiores'],
  ['reducedMotion', 'Reduzir movimentos'],
  ['narration', 'Botão para ouvir a orientação'],
] as const

/** Access supports only: never an age, engine, level or entitlement selector. */
export function CreatorPresentationControls() {
  const presentation = useCreatorPresentation(),
    controller = useCreatorPresentationController()
  if (!presentation || !controller) return null
  return (
    <Controls
      key={controller.scopeKey}
      controller={controller}
      supports={presentation.supports}
      help={presentation.help}
    />
  )
}
function Controls({
  controller,
  supports,
  help,
}: {
  controller: CreatorPresentationController
  supports: Required<CreatorPresentationSupports>
  help: string
}) {
  const signature = JSON.stringify(supports),
    [draft, setDraft] = useState<{
      key: string
      value: Required<CreatorPresentationSupports>
    } | null>(null),
    selected = draft?.key === signature ? draft.value : supports
  const [audioAvailable, setAudioAvailable] = useState(false),
    [speaking, setSpeaking] = useState(false),
    [audioError, setAudioError] = useState('')
  const root = useRef<HTMLDivElement>(null),
    details = useRef<HTMLDetailsElement>(null),
    summary = useRef<HTMLElement>(null),
    alive = useRef(true),
    utterance = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    alive.current = true
    setAudioAvailable('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
    const close = (event: PointerEvent) => {
      if (
        details.current?.open &&
        event.target instanceof Node &&
        !root.current?.contains(event.target)
      )
        details.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => {
      alive.current = false
      document.removeEventListener('pointerdown', close)
      if (utterance.current) window.speechSynthesis?.cancel()
    }
  }, [])
  useEffect(() => {
    if (utterance.current && (!supports.narration || utterance.current.text !== help)) {
      utterance.current = null
      window.speechSynthesis?.cancel()
      setSpeaking(false)
    }
  }, [help, supports.narration])
  const disabled = controller.readOnly || !controller.canSave || controller.status === 'saving'
  async function save(reset = false) {
    const ok = await (reset ? controller.reset() : controller.save(selected))
    if (ok && alive.current) {
      setDraft(null)
      if (details.current) details.current.open = false
      summary.current?.focus()
    }
  }
  function listen() {
    if (!audioAvailable) return
    setAudioError('')
    if (speaking) {
      utterance.current = null
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const voice = new SpeechSynthesisUtterance(help)
    voice.lang = 'pt-BR'
    voice.onend = () => {
      if (utterance.current !== voice) return
      utterance.current = null
      if (alive.current) setSpeaking(false)
    }
    voice.onerror = () => {
      if (utterance.current !== voice) return
      utterance.current = null
      if (alive.current) {
        setSpeaking(false)
        setAudioError(
          'O áudio não abriu neste aparelho. A orientação continua disponível em texto.',
        )
      }
    }
    utterance.current = voice
    setSpeaking(true)
    window.speechSynthesis.speak(voice)
  }
  return (
    <div ref={root} className="sz-tool-supports">
      <details
        ref={details}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && details.current) {
            event.stopPropagation()
            details.current.open = false
            summary.current?.focus()
          }
        }}
      >
        <summary ref={summary} className="sz-tool-btn-menu" aria-label="Apoios de uso">
          <SlidersHorizontal aria-hidden="true" />
        </summary>
        <div className="sz-tool-supports__panel">
          <fieldset disabled={disabled}>
            <legend>Apoios de uso</legend>
            {choices.map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={selected[key]}
                  disabled={disabled || (key === 'narration' && !audioAvailable)}
                  onChange={(event) =>
                    setDraft({
                      key: signature,
                      value: { ...selected, [key]: event.target.checked },
                    })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          {controller.readOnly ? (
            <p>Esta sessão permite somente consultar.</p>
          ) : controller.status === 'loading' ? (
            <p role="status">Lendo seus apoios…</p>
          ) : null}
          {controller.error ? (
            <div role="alert">
              <p>{controller.error}</p>
              <button type="button" className="sz-tool-pill" onClick={controller.reload}>
                Tentar novamente
              </button>
            </div>
          ) : null}
          <div className="sz-tool-supports__actions">
            <button
              type="button"
              className="sz-tool-pill sz-tool-pill--primary"
              disabled={disabled || JSON.stringify(selected) === signature}
              onClick={() => void save()}
            >
              {controller.status === 'saving' ? 'Guardando…' : 'Guardar apoios'}
            </button>
            <button
              type="button"
              className="sz-tool-pill"
              disabled={disabled}
              onClick={() => void save(true)}
            >
              Usar padrão
            </button>
          </div>
        </div>
      </details>
      {supports.narration && audioAvailable ? (
        <button
          type="button"
          className="sz-tool-btn-menu"
          aria-label={speaking ? 'Parar orientação' : 'Ouvir orientação'}
          onClick={listen}
        >
          {speaking ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </button>
      ) : null}
      {audioError ? (
        <span role="status" className="sz-tool-supports__audio-error">
          {audioError}
        </span>
      ) : null}
    </div>
  )
}
