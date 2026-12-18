import type { JSX, ReactNode } from 'react'

export function Acao({
  children,
  onClick,
  className,
  label,
  disabled,
}: {
  children: ReactNode
  onClick(): void
  className?: string
  label?: string
  disabled?: boolean
}): JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      className={className ? `mld-fx-acao ${className}` : 'mld-fx-acao'}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
