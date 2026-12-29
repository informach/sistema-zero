'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CSSProperties, ReactNode } from 'react'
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

/**
 * O pedaço da tela na cor da criança (Início, Mesa da família, lote 2): põe `--faixa` e a classe
 * `sz-crianca`, que fazem `--parte` e `--parte-suave` seguirem a faixa (cabeçalho tingido, barra,
 * etiquetas, ladrilho). Ilha mínima: o que vai dentro pode ser do servidor.
 */
export function ChildTone({
  band,
  as: Tag = 'div',
  className,
  children,
  ...rest
}: {
  band: AgeBand | null | undefined
  as?: 'div' | 'article' | 'section' | 'span'
  className?: string
  children?: ReactNode
  'aria-labelledby'?: string
}) {
  const tone = useChildTone(band)
  return (
    <Tag style={tone} className={cn('sz-crianca', className)} {...rest}>
      {children}
    </Tag>
  )
}

/** "Explorador · 7 e 8 anos", pelos nomes da autoria; sem faixa, nada. */
export function BandLabel({
  band,
  className,
}: {
  band: AgeBand | null | undefined
  className?: string
}) {
  const names = useBandNames()
  if (!band) return null
  return (
    <span className={className}>
      {names.label(band)} · {names.ageLabel(band)}
    </span>
  )
}
