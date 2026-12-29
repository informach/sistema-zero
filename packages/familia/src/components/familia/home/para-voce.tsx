import Link from 'next/link'
import type { ReactNode } from 'react'
import { CapaCheia } from '@/components/familia/capa-cheia'
import { cn } from '@/lib/cn'
import { entradaCurso } from '@/lib/entrada-curso'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { CapaDeCurso } from '@/lib/inicio'
import { CursoFamilia } from './curso-familia'
import { MarcadorDaCapa } from './marcador-da-capa'

/** O tom de cada capa, na ordem (as pranchas alternam as cores das partes). */
const TONS = ['sz-parte-comunidade', 'sz-parte-criar', 'sz-parte-aprender'] as const

/**
 * As capas de curso do Início ("Para você", "Escolha o seu próximo curso" e "Minha lista"). Desde
 * 17/12/2026 (pedido da dona, o mesmo do Aprender) são a `CapaCheia`: a ilustração no cartão
 * inteiro, "N aulas" na pílula, o título embaixo e o marcador da "Minha lista" por cima do canto
 * (cheio quando o curso está salvo; o "Na sua lista" escrito saiu). ⚠️ O catálogo não traz quem
 * apresenta o curso: a linha pequena é só a `nota`. Com `faixa` (o "Para você" do celular, prancha
 * InicioCelularEmDia), abaixo de 768 px as capas passam para o lado numa faixa que rola.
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
        'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(10.5rem,100%),1fr))] gap-4 p-0',
        faixa &&
          'max-md:-mr-[0.8rem] max-md:flex max-md:gap-3 max-md:overflow-x-auto max-md:pr-[0.8rem]',
      )}
    >
      {capas.map((capa, index) => (
        <li
          key={capa.courseId}
          className={cn('flex min-w-0', faixa && 'max-md:w-[11.1rem] max-md:flex-none')}
        >
          <CapaCheia
            href={capa.href}
            titulo={capa.title}
            capaUrl={capa.coverImageUrl ?? entradaCurso(capa.courseSlug)?.cover ?? null}
            aulas={capa.aulas ? `${capa.aulas} ${capa.aulas === 1 ? 'aula' : 'aulas'}` : null}
            linha={nota?.(capa, index) ?? null}
            tom={tons[index % tons.length] ?? TONS[0]}
            faixa={faixa}
            marcador={
              <MarcadorDaCapa
                courseSlug={capa.courseSlug}
                courseTitle={capa.title}
                salvo={capa.salvo}
              />
            }
          />
        </li>
      ))}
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
      {capas.length === 1 && capas[0] && entradaCurso(capas[0].courseSlug) ? (
        <CursoFamilia capa={capas[0]} unico sugestao />
      ) : (
        <CapasDeCurso capas={capas} faixa />
      )}
    </section>
  )
}
