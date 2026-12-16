import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { CapaDeCurso } from '@/lib/inicio'

/** O tom de cada capa, na ordem (as pranchas alternam as cores das partes). */
const TONS = ['sz-parte-comunidade', 'sz-parte-criar', 'sz-parte-aprender'] as const

/**
 * As capas de curso da mesa (pranchas Inicio, InicioSemCurso e InicioSemCrianca): o bloco na cor
 * da parte com "N aulas" e o título; embaixo, "Na sua lista" quando o curso está salvo. ⚠️ O
 * catálogo não traz quem apresenta o curso: a linha "com <pessoa>" da prancha só aparece quando
 * houver o dado. Com `faixa` (o "Para você" do celular, prancha InicioCelularEmDia), abaixo de
 * 768 px as capas passam para o lado numa faixa que rola, e o "na sua lista" sobe para a capa.
 */
export function CapasDeCurso({
  capas,
  nota,
  faixa = false,
  tons = TONS,
}: {
  capas: readonly CapaDeCurso[]
  /** Uma nota extra por curso (o "segue o mesmo tema" do próximo curso). */
  nota?: (capa: CapaDeCurso, index: number) => string | null
  faixa?: boolean
  /** O tom de cada capa, na ordem. */
  tons?: readonly string[]
}) {
  return (
    <ul
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(min(10.5rem,100%),1fr))] gap-4',
        faixa &&
          'max-md:-mr-[0.8rem] max-md:flex max-md:gap-3 max-md:overflow-x-auto max-md:pr-[0.8rem]',
      )}
    >
      {capas.map((capa, index) => {
        const extra = [nota?.(capa, index), capa.salvo ? 'Na sua lista' : null].filter(Boolean)
        const aulas = capa.aulas ? `${capa.aulas} ${capa.aulas === 1 ? 'aula' : 'aulas'}` : null
        return (
          <li
            key={capa.courseId}
            className={cn('flex', faixa && 'max-md:w-[11.1rem] max-md:flex-none')}
          >
            <Link
              href={capa.href}
              prefetch={false}
              className={cn(
                'sz-card flex w-full flex-col gap-2.5 p-2.5 text-foreground hover:border-(--linha-forte)',
                faixa && 'max-md:border-0 max-md:bg-transparent max-md:p-0 max-md:shadow-none',
              )}
            >
              <div
                className={cn(
                  'sz-capa',
                  tons[index % tons.length],
                  faixa && 'max-md:min-h-[6.7rem] max-md:rounded-[14px] max-md:p-3.5',
                )}
              >
                {capa.coverImageUrl ? <img src={capa.coverImageUrl} alt="" loading="lazy" /> : null}
                {aulas || (faixa && capa.salvo) ? (
                  <span className="sz-kicker">
                    {aulas}
                    {faixa && capa.salvo ? (
                      <span className="md:hidden">
                        {aulas ? ' · na sua lista' : 'Na sua lista'}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span />
                )}
                <h3 className="sz-h3 [overflow-wrap:anywhere] max-md:text-[0.95rem]">
                  {capa.title}
                </h3>
              </div>
              {extra.length ? (
                <span
                  className={cn(
                    'px-1.5 pb-1.5 text-[0.85rem] text-muted-foreground',
                    faixa && 'max-md:hidden',
                  )}
                >
                  {extra.join(' · ')}
                </span>
              ) : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** O título de uma prateleira de capas, com o link à direita ("Ver todos os cursos"). */
export function CabecalhoDeCapas({
  id,
  titulo,
  link,
}: {
  id: string
  titulo: string
  link: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 id={id} className="sz-h2 max-md:text-[1.11rem]">
        {titulo}
      </h2>
      {link}
    </div>
  )
}

const LINK = 'inline-flex min-h-11 items-center font-bold text-(--link)'

/** "Para você": três capas e "Ver todos os cursos". Sem curso para sugerir, o bloco sai. */
export function ParaVoce({ capas }: { capas: readonly CapaDeCurso[] }) {
  if (!capas.length) return null
  return (
    <section aria-labelledby="para-voce" className="flex min-w-0 flex-col gap-3.5 max-md:gap-2.5">
      <CabecalhoDeCapas
        id="para-voce"
        titulo="Para você"
        link={
          <Link href={FAMILIA_ROUTES.aprender} prefetch={false} className={LINK}>
            <span>
              Ver todos<span className="max-md:hidden"> os cursos</span>
            </span>
          </Link>
        }
      />
      <CapasDeCurso capas={capas} faixa />
    </section>
  )
}
