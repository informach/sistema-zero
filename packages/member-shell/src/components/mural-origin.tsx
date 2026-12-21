import { BadgeCheck } from 'lucide-react'

export const muralOrigins = [
  { value: 'all', label: 'Todos' },
  { value: 'community', label: 'Comunidade' },
  { value: 'team', label: 'Equipe' },
] as const
export type MuralOrigin = (typeof muralOrigins)[number]['value']

export function TeamGameBadge({ className }: { className: string }) {
  return (
    <span className={className}>
      <BadgeCheck aria-hidden className="size-4 shrink-0" />
      Equipe Sistema Zero
    </span>
  )
}
