'use client'

import { type ReactNode, useSyncExternalStore } from 'react'
import { quandoFoi } from './quando-foi'

const nada = () => () => {}

/**
 * A data de uma criação no relógio de quem lê. A página que vem do servidor ainda não sabe qual é:
 * até o navegador responder, aparece só o que está em `sem`.
 */
export function Quando({
  de,
  hora,
  antes = '',
  depois = '',
  sem = null,
}: {
  de: string | number
  hora?: boolean
  /** "Você mexeu nele ". */
  antes?: string
  depois?: string
  sem?: ReactNode
}) {
  const dito = useSyncExternalStore(
    nada,
    () => quandoFoi(de, { hora }),
    () => '',
  )
  return dito ? (
    <>
      {antes}
      {dito}
      {depois}
    </>
  ) : (
    sem
  )
}
