'use client'

import { createContext, type ReactNode, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

const Lugar = createContext<{
  lugar: HTMLElement | null
  marcar: (lugar: HTMLElement | null) => void
} | null>(null)

/**
 * Quem hospeda uma ferramenta põe em volta dela, para o painel da plataforma (a ajuda) abrir no
 * lugar que a ferramenta marcou por dentro, embaixo da barra e ao lado do trabalho.
 */
export function LugaresDoPainel({ children }: { children: ReactNode }) {
  const [lugar, marcar] = useState<HTMLElement | null>(null)
  const valor = useMemo(() => ({ lugar, marcar }), [lugar])
  return <Lugar.Provider value={valor}>{children}</Lugar.Provider>
}

/** A ferramenta põe no fim da linha do trabalho. Sem painel aberto, não ocupa nada. */
export function LugarDoPainel() {
  return <div ref={useContext(Lugar)?.marcar} className="kz-lugar-do-painel" />
}

/**
 * Leva o painel de quem hospeda até o `LugarDoPainel`. Sem lugar marcado, ele fica preso no lado
 * direito da tela.
 */
export function PainelDaPlataforma({ children }: { children: ReactNode }) {
  const lugar = useContext(Lugar)?.lugar
  return lugar ? (
    createPortal(children, lugar)
  ) : (
    <div className="kz-lugar-do-painel kz-lugar-do-painel--preso">{children}</div>
  )
}
