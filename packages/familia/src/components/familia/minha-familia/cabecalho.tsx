import Link from 'next/link'
import type { ReactNode } from 'react'
import { familyHref } from '@/app/(app)/minha-familia/parent-routes'

/**
 * O cabeçalho das telas de dentro de Minha família (Mesa da família, lote 3; pranchas
 * Responsaveis, NovaCrianca e FazerJunto): o caminho "Minha família / X", o sobretítulo na cor da
 * parte, o título e a frase de apoio.
 */
export function CabecalhoDaFamilia({
  atual,
  titulo,
  lead,
  acoes,
}: {
  /** O nome da tela no caminho. */
  atual: string
  titulo: string
  lead?: ReactNode
  acoes?: ReactNode
}) {
  return (
    <header className="sz-parte-familia flex flex-col gap-2">
      <nav
        aria-label="Caminho"
        className="flex flex-wrap items-center gap-2 font-bold text-[0.85rem] text-muted-foreground"
      >
        <Link
          href={familyHref()}
          prefetch={false}
          className="inline-flex min-h-11 items-center text-(--link) hover:underline"
        >
          Minha família
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{atual}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 max-w-3xl flex-1 basis-80 flex-col gap-1.5">
          <span className="sz-kicker text-(--parte)">Minha família</span>
          <h1 className="sz-h1 [overflow-wrap:anywhere] max-md:text-[1.45rem]">{titulo}</h1>
          {lead ? <p className="sz-lead">{lead}</p> : null}
        </div>
        {acoes}
      </div>
    </header>
  )
}
