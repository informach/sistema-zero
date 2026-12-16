'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import { useBandNames } from './band-names-provider'

/**
 * A criança na cor da faixa dela (Mesa da família, 15/12/2026): a bolinha, o cabeçalho do cartão,
 * as etiquetas e os filtros. A cor é a autorada da faixa (`useBandNames().color`); sem faixa
 * conhecida, fica o marinho da moldura. A cor nunca é a única pista: o nome vem sempre junto.
 */
export function useChildTone(band: AgeBand | null | undefined): CSSProperties {
  const names = useBandNames()
  return band ? ({ '--faixa': names.color(band) } as CSSProperties) : {}
}

/** A inicial do nome, como a bolinha mostra ("Theo" → "T"). */
export function childInitial(name: string): string {
  return (name.trim().at(0) ?? '?').toLocaleUpperCase('pt-BR')
}

export function ChildAvatar({
  name,
  band,
  photoUrl = null,
  size = 'md',
  className,
}: {
  name: string
  band: AgeBand | null | undefined
  photoUrl?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const tone = useChildTone(band)
  return (
    <span
      aria-hidden
      style={tone}
      className={cn('sz-av', size === 'sm' && 'sz-av-sm', size === 'lg' && 'sz-av-lg', className)}
    >
      {photoUrl ? <img src={photoUrl} alt="" /> : childInitial(name)}
    </span>
  )
}
