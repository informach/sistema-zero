import { Lock } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { textoDoPacote } from '@/lib/estados'

/**
 * "Recurso fechado" (prancha `Estados`, padrão 4): a pessoa abriu algo que o plano dela não inclui.
 * Só para o que de fato não foi adquirido, nunca no meio de uma aula. O texto do pacote e o preço
 * vêm do Core (`textoDoPacote`, sobre `FAMILY_PACKAGE_BOARD_TEXT`); "Ver o pacote" leva ao
 * `/pacote` com a origem (`packageLockHref`/`lockedCourseLink`), que continua sendo a página
 * inteira do pacote.
 */
export function RecursoFechado({
  titulo = 'Este curso faz parte do pacote da família',
  texto,
  pacoteHref,
  voltarHref,
  voltarRotulo = 'Voltar ao curso',
  nivel = 3,
  className,
  children,
}: {
  titulo?: ReactNode
  /** Uma frase antes do texto do pacote (o motivo da ferramenta, por exemplo). */
  texto?: ReactNode
  pacoteHref: string
  voltarHref?: string
  voltarRotulo?: string
  nivel?: 1 | 2 | 3
  className?: string
  children?: ReactNode
}) {
  const Titulo = nivel === 1 ? 'h1' : nivel === 2 ? 'h2' : 'h3'
  return (
    <section
      data-sz-recurso-fechado=""
      className={cn('sz-card flex min-w-0 flex-col items-start gap-3 p-5 max-md:p-4', className)}
    >
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-(--parte-conta-suave) text-(--parte-conta)"
      >
        <Lock className="size-6" />
      </span>
      <Titulo className="sz-h3 [overflow-wrap:anywhere]">{titulo}</Titulo>
      {texto ? <p className="text-[0.9rem]">{texto}</p> : null}
      <p className="text-[0.9rem] text-muted-foreground">{textoDoPacote()}</p>
      <div className="flex flex-wrap gap-2.5">
        <Link href={pacoteHref} prefetch={false} className="sz-btn min-h-11 px-4 text-[0.85rem]">
          Ver o pacote
        </Link>
        {voltarHref ? (
          <Link
            href={voltarHref}
            prefetch={false}
            className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
          >
            {voltarRotulo}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  )
}
