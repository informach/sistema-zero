'use client'

import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
} from 'react'

/** O ladrilho de Meus jogos, compartilhado pelas galerias da Faísca. A ferramenta fornece a
 * miniatura, a leitura e as ações para preservar as particularidades de cada tipo de projeto. */
export function FaiscaProjectCard({
  name,
  openLabel = name,
  openEvents,
  onOpen,
  openingLabel,
  thumbnail,
  listen,
  color,
  stepColor,
  attributes,
  menu,
}: {
  name: string
  openLabel?: string
  openEvents?: Pick<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onPointerDown' | 'onPointerUp' | 'onPointerEnter' | 'onPointerLeave' | 'onPointerCancel'
  >
  onOpen: () => void
  /** Rótulo mostrado enquanto abre. Nesse estado o botão fica indisponível. */
  openingLabel?: string
  thumbnail: ReactNode
  listen: ReactNode
  color: string
  stepColor: string
  attributes: Record<`data-${string}`, string>
  menu?: {
    label: string
    open: boolean
    onToggle: () => void
    onClose: () => void
    children: ReactNode
  }
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const open = menu?.open
  const close = menu?.onClose

  useEffect(() => {
    if (!open || !close) return
    function onDown(event: PointerEvent) {
      const target = event.target as Node | null
      if (target && (menuRef.current?.contains(target) || triggerRef.current?.contains(target)))
        return
      close?.()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close?.()
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  useEffect(() => {
    if (open) menuRef.current?.querySelector('button')?.focus()
  }, [open])

  return (
    <li
      {...attributes}
      className="fx-projeto"
      style={{ '--fx-cor': color, '--fx-degrau': stepColor } as CSSProperties}
    >
      <button
        {...openEvents}
        type="button"
        className="fx-bloco fx-projeto__foto"
        aria-label={openLabel}
        aria-busy={openingLabel ? true : undefined}
        disabled={Boolean(openingLabel)}
        onClick={onOpen}
      >
        {thumbnail}
        {openingLabel ? <span className="fx-projeto__abrindo">{openingLabel}</span> : null}
      </button>
      <div className="fx-projeto__linha">
        <span className="fx-projeto__nome">{name}</span>
        {listen}
        {menu ? (
          <button
            ref={triggerRef}
            type="button"
            className="fx-projeto__mais"
            aria-label={menu.label}
            aria-expanded={menu.open}
            onClick={menu.onToggle}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="2.2" />
              <circle cx="12" cy="12" r="2.2" />
              <circle cx="19" cy="12" r="2.2" />
            </svg>
          </button>
        ) : null}
        {open && menu ? (
          <div ref={menuRef} role="group" aria-label={menu.label} className="fx-projeto__menu">
            {menu.children}
          </div>
        ) : null}
      </div>
    </li>
  )
}
