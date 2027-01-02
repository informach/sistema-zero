import { useSceneVoice } from '@sistemazero/member-shell/components/use-scene-voice'
import { Check, Volume2 } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { names } from './names'
export function src(person: string, id: string, large = false) {
  return `/crises/${large ? 'cenas' : 'miniaturas'}/${person}/${id}.webp`
}
export function Picture({
  person,
  id,
  large = false,
}: {
  person: string
  id: string
  large?: boolean
}) {
  return <img className="cr-art" alt={names[id] ?? ''} src={src(person, id, large)} />
}
export function Speech({
  text,
  title = 'Chegue perto, abaixe e fale',
}: {
  text: string
  title?: string
}) {
  const voice = useSceneVoice()
  const stop = useRef(voice.parar)
  stop.current = voice.parar
  useEffect(
    () => () => {
      stop.current()
    },
    [text],
  )
  return (
    <div className="cr-hint">
      <strong>{title}</strong>
      <p>{text}</p>
      {voice.temVoz && (
        <button
          type="button"
          className="cr-link"
          onClick={() => (voice.falando ? voice.parar() : voice.falar([text]))}
        >
          <Volume2 size={18} />
          {voice.falando ? 'Parar' : 'Ouvir'}
        </button>
      )}
    </div>
  )
}
export function Option({
  on,
  label,
  click,
  children,
}: {
  on: boolean
  label: string
  click: () => void
  children?: ReactNode
}) {
  return (
    <button type="button" className="cr-option" aria-pressed={on} onClick={click}>
      {children}
      <span>{label}</span>
      {on && <Check size={18} aria-hidden />}
    </button>
  )
}
export function Full({ children, exit }: { children: ReactNode; exit: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      className="cr cr-full"
      onCancel={(event) => {
        event.preventDefault()
        exit()
      }}
    >
      {children}
    </dialog>,
    document.body,
  )
}
