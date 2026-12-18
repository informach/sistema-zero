/**
 * Dois pedaços pequenos que as partes do Visionário (18/12/2026) repetem: o rótulo de bloco e a
 * chave liga/desliga (a mesma pele das chaves dos Apoios do Inventor). Só desenham.
 */
import type { JSX, ReactNode } from 'react'

export function VisionarioRotulo({ children }: { children: ReactNode }): JSX.Element {
  return <p className="mld-inv-rotulo">{children}</p>
}

export function VisionarioChave({
  nome,
  texto,
  on,
  onToggle,
}: {
  nome: string
  texto?: string
  on: boolean
  onToggle(): void
}): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="mld-fx-switch"
      onClick={onToggle}
    >
      <span className="mld-fx-switch__texto">
        <b>{nome}</b>
        {texto ? <span className="mld-fx-sub">{texto}</span> : null}
      </span>
      <span className="mld-fx-switch__trilho" aria-hidden="true" />
    </button>
  )
}
