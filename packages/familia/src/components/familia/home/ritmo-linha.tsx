import Link from 'next/link'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'

/** "Seu ritmo: você estudou em 2 dias nesta semana." + "Ver seu percurso"; sem o dado, sai. */
export function RitmoLinha({
  rhythm,
  cartao = false,
}: {
  rhythm: HomeData['rhythm']
  cartao?: boolean
}) {
  const days = rhythm.state === 'ok' ? rhythm.value.daysThisWeek : null
  if (days === null) return null
  return (
    <div
      className={
        cartao
          ? 'sz-card flex flex-col items-start gap-2 p-5 text-[0.85rem] text-muted-foreground'
          : 'px-1 text-[0.85rem] text-muted-foreground'
      }
    >
      {cartao ? <h3 className="sz-h3 text-foreground">Seu percurso</h3> : null}
      <span>
        {days > 0
          ? `Seu ritmo: você estudou em ${days} ${days === 1 ? 'dia' : 'dias'} nesta semana. `
          : 'Acompanhe seus dias de estudo e suas conquistas. '}
      </span>
      <Link
        href={FAMILIA_ROUTES.percurso}
        prefetch={false}
        className="inline-flex min-h-11 items-center font-bold text-(--link)"
      >
        Ver seu percurso
      </Link>
    </div>
  )
}
