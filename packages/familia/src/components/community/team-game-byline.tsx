import { TeamGameBadge } from '@sistemazero/member-shell/components/mural-origin'

/** Mesma linha de autoria na grade e na prévia compacta da família. */
export function TeamGameByline({ detail }: { detail?: string | null }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem] leading-[1.2]">
      <TeamGameBadge className="sz-chip sz-chip-acao text-[0.85rem]" />
      {detail ? <span className="whitespace-nowrap">{detail}</span> : null}
    </span>
  )
}
