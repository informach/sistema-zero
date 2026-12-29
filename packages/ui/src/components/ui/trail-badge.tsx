'use client'

import {
  suggestedTrailBadge,
  TRAIL_BADGES,
  type TrailBadgeId,
  TrailBadgeSchema,
} from '@sistemazero/core/trail-badge'
import {
  Blocks,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Gamepad2,
  Laptop,
  type LucideIcon,
  Microscope,
  Palette,
  Rocket,
  Star,
  Target,
} from 'lucide-react'
import { useState } from 'react'

const icons: Partial<Record<TrailBadgeId, [LucideIcon, string]>> = {
  games: [Gamepad2, '#703abd'],
  code: [Laptop, '#0966bf'],
  maths: [Calculator, '#007d64'],
  art: [Palette, '#c43e7b'],
  books: [BookOpen, '#1479ab'],
  science: [Microscope, '#007d64'],
  goal: [Target, '#d8492c'],
  test: [ClipboardCheck, '#135ca9'],
  rocket: [Rocket, '#e05222'],
  blocks: [Blocks, '#8245bd'],
}

/** Também usado na prévia do Admin. O título da etapa é o nome acessível. */
export function TrailBadgeArt({
  item,
}: {
  item: { title: string; kind: 'activity' | 'course' | 'library'; trailBadge?: string | null }
}) {
  const [failed, setFailed] = useState<string[]>([])
  const choice = TrailBadgeSchema.safeParse(item.trailBadge).data
  const fallback = suggestedTrailBadge(item.title, item.kind)
  const id = choice && Object.hasOwn(TRAIL_BADGES, choice) ? (choice as TrailBadgeId) : fallback
  const custom = choice?.startsWith('https://') && !failed.includes(choice) ? choice : null
  const icon = icons[id]
  const src = custom ?? `/ilustra/fin-${id}.webp`
  if (!custom && (icon || failed.includes(src))) {
    const [Icon, color] = icon ?? [Star, '#c67700']
    return (
      <Icon
        aria-hidden
        className="size-[68%]"
        color={color}
        fill={color}
        fillOpacity={0.14}
        strokeWidth={2.1}
      />
    )
  }
  return (
    <img
      key={src}
      src={src}
      alt=""
      draggable={false}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setFailed((old) => [...old, src])}
      className={custom ? 'size-full rounded-full object-cover' : 'size-[86%] object-contain'}
    />
  )
}
