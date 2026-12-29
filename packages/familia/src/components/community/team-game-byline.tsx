import { TeamGameBadge } from '@sistemazero/member-shell/components/mural-origin'

/** Mesma linha de autoria na grade e na prévia compacta da família. */
export function TeamGameByline({ detail }: { detail?: string | null }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 max-[360px]:gap-x-1 gap-y-1 text-[0.85rem] leading-[1.2]">
      <TeamGameBadge className="sz-chip sz-chip-acao max-[360px]:px-1 max-[360px]:gap-1 text-[0.85rem]" />
      {detail ? <span className="whitespace-nowrap">{detail}</span> : null}
    </span>
  )
}
