import { CalendarDays, Check } from 'lucide-react'
import Link from 'next/link'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { ChildTone } from '@/components/familia/child-tone'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { ProximoDia } from '@/lib/inicio'

/**
 * "Nos próximos dias" (Mesa da família, lote 2; pranchas InicioEmDia e InicioUmaCrianca): até três
 * linhas com o ladrilho da data (as oficinas na cor da criança, o resumo por e-mail no tom de
 * Aprender), "Ver agenda" e, no pé, a linha verde quando a leitura das decisões disse que não há
 * nenhuma (`semDecisoes`). Leitura que falhou não vira "nada".
 */
export function ProximosDias({
  itens,
  semDecisoes,
  agendaFalhou,
  className,
}: {
  itens: readonly ProximoDia[]
  semDecisoes: boolean
  /** As oficinas não deram para ler: a agenda diz isso, nunca "nada marcado". */
  agendaFalhou: boolean
  className?: string
}) {
  return (
    <section
      aria-labelledby="proximos-dias"
      className={cn('sz-card flex flex-col gap-1.5 p-5 max-md:gap-1 max-md:p-4', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2
          id="proximos-dias"
          className="sz-h2 flex items-center gap-2.5 max-md:gap-2 max-md:text-[1.11rem]"
        >
          <CalendarDays className="size-[1.2rem] text-(--parte-familia)" aria-hidden />
          Nos próximos dias
        </h2>
        <Link
          href={FAMILIA_ROUTES.fazerJunto}
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold text-(--link) text-[0.85rem] max-md:hidden"
        >
          Ver agenda
        </Link>
      </div>
      {itens.length ? (
        <ul className="mt-1 flex flex-col">
          {itens.map((item) => (
            <li
              key={item.key}
              className="flex items-center gap-3.5 border-border border-t py-3 first:border-t-0 max-md:py-2.5"
            >
              {item.kind === 'oficina' ? (
                <ChildTone band={item.band} className="sz-data max-md:size-[2.67rem]">
                  <Ladrilho dia={item.dia} semana={item.semana} />
                </ChildTone>
              ) : (
                <span className="sz-data sz-parte-aprender max-md:size-[2.67rem]">
                  <Ladrilho dia={item.dia} semana={item.semana} />
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-[0.85rem]">
                {item.kind === 'oficina' ? (
                  <>
                    <p className="[overflow-wrap:anywhere]">
                      <b>{item.name}</b> · {item.titulo}
                    </p>
                    <span className="text-muted-foreground">{item.detalhe}</span>
                  </>
                ) : (
                  <>
                    <p className="[overflow-wrap:anywhere]">
                      <b>Resumo da semana</b> de {item.nomes} no seu e-mail
                    </p>
                    <span className="text-muted-foreground">
                      {item.detalhe} ·{' '}
                      <Link
                        href={childHref(item.childId)}
                        prefetch={false}
                        className="py-3 font-bold text-(--link)"
                      >
                        mudar
                      </Link>
                    </span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : agendaFalhou ? (
        <FalhaParcial parte="a agenda" compacta className="my-2" />
      ) : semDecisoes ? null : (
        <p className="py-2 text-[0.85rem] text-muted-foreground">
          Nada marcado para os próximos 7 dias.
        </p>
      )}
      {semDecisoes ? (
        <p className="[body:has(#pedidos-kids)_&]:hidden [body:has([data-escolha-kids])_&]:hidden sz-linha-ok mt-2 flex items-center gap-2.5 px-3.5 py-3 font-extrabold text-[0.85rem] max-md:mt-1.5 max-md:px-3 max-md:py-2.5">
          <Check className="size-5 shrink-0" aria-hidden />
          Nenhuma decisão esperando por você.
        </p>
      ) : null}
    </section>
  )
}

function Ladrilho({ dia, semana }: { dia: number; semana: string }) {
  return (
    <>
      <span className="text-[1.22rem] max-md:text-[1rem]">{dia}</span>
      <span className="text-[0.85rem]">{semana}</span>
    </>
  )
}
