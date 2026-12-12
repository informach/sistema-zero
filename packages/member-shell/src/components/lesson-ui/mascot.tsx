import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import type { ZappyFalaInfo } from '@sistemazero/member-shell/components/zappy-fala-context'
import { cn } from '../../lib/cn'

export type ZappyExpression = 'happy' | 'celebrating' | 'thinking' | 'sleeping' | 'speaking'
export const ZAPPY_POSE_DA_FALA: ZappyExpression = 'speaking'
export const ZAPPY_SRC: Record<ZappyExpression, string> = {
  happy: BUILTIN_ART.happy.poster.url,
  celebrating: BUILTIN_ART.celebrating.poster.url,
  thinking: BUILTIN_ART.thinking.poster.url,
  sleeping: BUILTIN_ART.sleeping.poster.url,
  speaking: BUILTIN_ART.speaking.poster.url,
}

export function tocandoDoZappy(
  expression: ZappyExpression,
  fala: ZappyFalaInfo | null,
): boolean | undefined {
  if (!fala?.podeFalar || expression !== ZAPPY_POSE_DA_FALA) return undefined
  return fala.falando
}

/** Export-derived static pose. No player or animation clock is loaded. */
export function ZappyStill({
  expression = 'happy',
  className,
}: {
  expression?: ZappyExpression
  className?: string
}) {
  return (
    <img
      src={ZAPPY_SRC[expression]}
      alt=""
      width={48}
      height={48}
      aria-hidden="true"
      // A figura parada do Zappy: o Realizador (18+) não mostra mascote nas páginas (Marco C, C5).
      data-zappy=""
      draggable={false}
      fetchPriority="low"
      className={cn('size-12 shrink-0 select-none object-contain', className)}
    />
  )
}
