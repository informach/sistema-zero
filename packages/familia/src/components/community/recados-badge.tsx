/** O nome falado de Recados com os não lidos ("Recados, 2 novos"). */
export function unreadLabel(count: number) {
  return count > 0 ? `Recados, ${count} ${count === 1 ? 'novo' : 'novos'}` : 'Recados'
}

export function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span
      aria-hidden
      className="ml-auto inline-grid h-[calc(1.4*var(--sz-community-rem,1rem))] min-w-[calc(1.4*var(--sz-community-rem,1rem))] place-items-center rounded-full bg-(--cta) px-1.5 font-bold text-(--cta-tinta) text-[calc(0.85*var(--sz-community-rem,1rem))]"
    >
      {count > 9 ? '9+' : count}
    </span>
  )
}

/** O ponto amarelo de "tem recado novo" sobre a foto da pessoa (o botão do menu do perfil). */
export function UnreadDot({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span
      aria-hidden
      className="absolute top-0 right-0 size-3 rounded-full bg-(--cta) ring-2 ring-(--topo)"
    />
  )
}
