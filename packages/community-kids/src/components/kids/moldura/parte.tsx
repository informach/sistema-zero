import { TituloDaParte, VerMais } from '@sistemazero/member-shell/components/kids'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Um pedaço da página: o título, o Ouvir dele, o caminho para a lista inteira e o conteúdo. */
export function Parte({
  id,
  titulo,
  ouvir = null,
  ver,
  lado,
  className,
  children,
}: {
  id: string
  titulo: string
  /** Só até o Explorador. */
  ouvir?: readonly string[] | null
  ver?: { href: string; nome: string } | null
  /** Outra coisa ao lado do título, no lugar do `ver`. */
  lado?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn('flex min-w-0 flex-col gap-[calc(var(--fx-vao)*0.6)]', className)}
    >
      <TituloDaParte
        id={id}
        ouvir={ouvir}
        lado={
          ver ? (
            <VerMais como={Link} href={ver.href} prefetch={false}>
              {ver.nome}
            </VerMais>
          ) : (
            lado
          )
        }
      >
        {titulo}
      </TituloDaParte>
      {children}
    </section>
  )
}
