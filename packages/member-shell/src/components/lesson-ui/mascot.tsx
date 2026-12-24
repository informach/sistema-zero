import type { ZappyFalaInfo } from '@sistemazero/member-shell/components/zappy-fala-context'
import { cn } from '../../lib/cn'

export type ZappyExpression = 'happy' | 'celebrating' | 'thinking' | 'sleeping' | 'speaking'
export const ZAPPY_POSE_DA_FALA: ZappyExpression = 'speaking'
/**
 * O Zappy PARADO, em flat 2D como nos cursos (24/12/2026). Os arquivos saem de `assets/lesson` pelo
 * `sync-lesson-assets` (Kids, Família e Escola). O Zappy animado e o pôster dele continuam no
 * `BUILTIN_ART` (`mascot-animated.tsx`): trocar o pôster faria o Zappy mudar de desenho ao se mexer.
 */
export const ZAPPY_SRC: Record<ZappyExpression, string> = {
  happy: '/zappy/happy.webp',
  celebrating: '/zappy/celebrating.webp',
  thinking: '/zappy/thinking.webp',
  sleeping: '/zappy/sleeping.webp',
  speaking: '/zappy/speaking.webp',
}

export function tocandoDoZappy(
  expression: ZappyExpression,
  fala: ZappyFalaInfo | null,
): boolean | undefined {
  if (!fala?.podeFalar || expression !== ZAPPY_POSE_DA_FALA) return undefined
  return fala.falando
}

/** A pose parada: só a imagem, sem o player nem o relógio da animação. */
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
