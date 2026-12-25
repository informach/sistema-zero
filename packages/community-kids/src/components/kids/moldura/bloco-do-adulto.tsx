'use client'

import type { CSSProperties, ReactNode } from 'react'
import { ChamarAdulto } from './chamar-adulto'

/** Um bloco inteiro que chama o adulto (a ferramenta que a conta não abre), para telas do servidor. */
export function BlocoDoAdulto({
  className,
  style,
  children,
}: {
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <ChamarAdulto
      gatilho={(abrir) => (
        <button type="button" onClick={abrir} className={className} style={style}>
          {children}
        </button>
      )}
    />
  )
}
