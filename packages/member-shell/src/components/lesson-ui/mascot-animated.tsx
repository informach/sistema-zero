'use client'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { EdiAnimation } from '@sistemazero/edisvg/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { useMenosMovimento } from '../../lib/use-menos-movimento'
import { useZappyFala } from '../zappy-fala-context'
import { tocandoDoZappy, type ZappyExpression } from './mascot'

/**
 * Speech is controlled by the existing voice context. Other expressions retain their own clock.
 * "Menos movimento" (menu Apoios ou sistema) deixa o Zappy parado no pôster (12/12/2026).
 */
export function ZappyAnimated({
  expression = 'happy',
  animated = true,
  className,
  stillClassName,
}: {
  animated?: boolean
  expression?: ZappyExpression
  className?: string
  stillClassName?: string
}) {
  const speech = useZappyFala()
  const menos = useMenosMovimento()
  const controlled = tocandoDoZappy(expression, speech)
  const art = BUILTIN_ART[expression]
  const inputs = useMemo(
    () => (expression === 'speaking' ? { falando: controlled !== false } : undefined),
    [expression, controlled],
  )
  return (
    <EdiAnimation
      src={art.url}
      poster={art.poster.url}
      width={48}
      height={48}
      className={cn('size-12 shrink-0 select-none', className)}
      posterClassName={stillClassName}
      animated={animated && !menos}
      playing={controlled !== false && !menos}
      inputs={inputs}
    />
  )
}
