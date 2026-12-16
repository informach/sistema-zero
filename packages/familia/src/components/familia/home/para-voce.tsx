import Link from 'next/link'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { CapaDeCurso } from '@/lib/inicio'

/** O tom de cada capa, na ordem (as pranchas alternam as cores das partes). */
const TONS = ['sz-parte-comunidade', 'sz-parte-criar', 'sz-parte-aprender'] as const

/**
 * As capas de curso da mesa (pranchas Inicio e InicioSemCurso): o bloco na cor da parte com
 * "N aulas" e o título; embaixo, "Na sua lista" quando o curso está salvo. ⚠️ O catálogo não traz
 * quem apresenta o curso: a linha "com <pessoa>" da prancha só aparece quando houver o dado.
 */
export function CapasDeCurso({
  capas,
  nota,
}: {
  capas: readonly CapaDeCurso[]
  /** Uma nota extra por curso (o "segue o mesmo tema" do próximo curso). */
  nota?: (capa: CapaDeCurso, index: number) => string | null
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {capas.map((capa, index) => {
        const extra = [nota?.(capa, index), capa.salvo ? 'Na sua lista' : null].filter(Boolean)
        return (
          <li key={capa.courseId} className="flex">
            <Link
              href={capa.href}
              prefetch={false}
              className="sz-card flex w-full flex-col gap-2.5 p-2.5 text-foreground hover:border-(--linha-forte)"
            >
              <div className={cn('sz-capa', TONS[index % TONS.length])}>
                {capa.coverImageUrl ? <img src={capa.coverImageUrl} alt="" loading="lazy" /> : null}
                {capa.aulas ? (
                  <span className="sz-kicker">
                    {capa.aulas} {capa.aulas === 1 ? 'aula' : 'aulas'}
                  </span>
                ) : (
                  <span />
                )}
                <h3 className="sz-h3 [overflow-wrap:anywhere]">{capa.title}</h3>
              </div>
              {extra.length ? (
                <span className="px-1.5 pb-1.5 text-[0.85rem] text-muted-foreground">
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

/** "Para você": três capas e "Ver todos os cursos". Sem curso para sugerir, o bloco sai. */
export function ParaVoce({ capas }: { capas: readonly CapaDeCurso[] }) {
  if (!capas.length) return null
  return (
    <section aria-labelledby="para-voce" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-x-4">
        <h2 id="para-voce" className="sz-h2">
          Para você
        </h2>
        <Link
          href={FAMILIA_ROUTES.aprender}
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold text-(--link)"
        >
          Ver todos os cursos
        </Link>
      </div>
      <CapasDeCurso capas={capas} />
    </section>
  )
}
