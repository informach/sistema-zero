import type { ReactNode } from 'react'

/**
 * Uma prateleira do Aprender (proposta Família 1.8, tela "Aprender"): o título com a contagem, a
 * ação à direita ("Ver trilha", "Ver tudo") e os cartões numa fileira que rola para o lado, com
 * encaixe. No celular cada cartão ocupa quase a largura toda e o próximo aparece na borda.
 */
export function Shelf({
  id,
  title,
  count,
  action,
  children,
}: {
  id: string
  title: ReactNode
  count?: number
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="sz-h3 flex flex-wrap items-baseline gap-x-3">
          {title}
          {count !== undefined ? (
            <span className="font-sans text-[0.95rem] font-normal text-muted-foreground">
              {count} {count === 1 ? 'curso' : 'cursos'}
            </span>
          ) : null}
        </h2>
        {action}
      </div>
      <ul className="flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto p-1 pb-3 -m-1 [scrollbar-width:thin] md:gap-5">
        {children}
      </ul>
    </section>
  )
}

/** Um lugar na prateleira: largura fixa, encaixa no começo. */
export function ShelfItem({ children }: { children: ReactNode }) {
  return <li className="w-[min(82vw,19rem)] shrink-0 snap-start md:w-[19rem]">{children}</li>
}
