import Link from 'next/link'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'

/** "Seu ritmo: você estudou em 2 dias nesta semana." + "Ver seu percurso"; sem o dado, sai. */
export function RitmoLinha({ rhythm }: { rhythm: HomeData['rhythm'] }) {
  const days = rhythm.state === 'ok' ? rhythm.value.daysThisWeek : null
  if (days === null) return null
  return (
    <p className="px-1 text-[0.85rem] text-muted-foreground">
      {days > 0
        ? `Seu ritmo: você estudou em ${days} ${days === 1 ? 'dia' : 'dias'} nesta semana. `
        : 'Seu ritmo: você ainda não estudou nesta semana. '}
      <Link
        href={FAMILIA_ROUTES.percurso}
        prefetch={false}
        className="inline-flex min-h-11 items-center font-bold text-(--link)"
      >
        Ver seu percurso
      </Link>
    </p>
  )
}
