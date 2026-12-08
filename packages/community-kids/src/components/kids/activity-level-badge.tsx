import { type ActivityLevelRange, activityLevelsLabel } from '@sistemazero/core/activity-library'
import type { CSSProperties } from 'react'

/**
 * Cor de cada nível da ficha (estudo "Jogos que a criança constrói", seção 6: "na tela da criança
 * o nível aparece com número e cor"). Só tokens do tema, todos com texto branco legível. A cor
 * acompanha o número escrito, nunca o substitui; a referência BNCC fica só para os adultos.
 */
export const ACTIVITY_LEVEL_COLORS = [
  'var(--sz-kids-verde-profundo)',
  'var(--sz-kids-azul-texto)',
  'var(--sz-kids-laranja-profunda)',
  'var(--level-explorer)',
  'var(--level-elite)',
  'var(--level-architect)',
  'var(--level-champion)',
  'var(--sz-kids-rosa-funda)',
  'var(--sz-kids-tinta)',
  'color-mix(in oklab, var(--level-god) 62%, black)',
  'var(--sz-kids-azul-profundo)',
  'color-mix(in oklab, var(--sz-kids-verde-profundo) 70%, black)',
  'color-mix(in oklab, var(--level-elite) 70%, black)',
] as const

export function ActivityLevelBadge({ levels }: { levels: ActivityLevelRange }) {
  const style = {
    backgroundColor: ACTIVITY_LEVEL_COLORS[levels.from] ?? ACTIVITY_LEVEL_COLORS[0],
  } satisfies CSSProperties
  return (
    <span
      data-activity-level={levels.from}
      className="inline-flex w-fit items-center rounded-full px-3 py-0.5 text-sm font-bold text-white"
      style={style}
    >
      {activityLevelsLabel(levels)}
    </span>
  )
}
