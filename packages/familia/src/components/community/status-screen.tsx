import { SystemLogo } from '@sistemazero/ui/system-logo'
import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * A tela inteira de recado, usada pela página que não existe (404) e pela de erro (Mesa da família,
 * lote 7, prancha `Estados`, padrão 8): o chão azul-claro da mesa, a barra marinho com a logo (a
 * estrela) e o recado num cartão, com tom adulto, sem culpa, e a saída. Serve a quem está ou não
 * logado (não depende da sessão nem da moldura do `(app)`).
 */
export function StatusScreen({
  big,
  icon: Icon,
  tom = 'neutro',
  title,
  text,
  children,
}: {
  /** O número grande do recado (o 404), em marinho. */
  big?: string
  /** O ladrilho do ícone (o erro). */
  icon?: LucideIcon
  /** `erro` pinta o ladrilho do ícone com o tom de erro. */
  tom?: 'neutro' | 'erro'
  title: string
  text: ReactNode
  /** Os botões. */
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-(--chao) text-foreground">
      <header className="bg-(--parte-conta) text-(--pen-cartao)">
        <div className="sz-page flex min-h-18 items-center py-3">
          <Link
            href="/"
            aria-label="Sistema Zero Família: ir para o início"
            className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-3 focus-visible:outline-(--estrela) focus-visible:outline-offset-2"
          >
            <SystemLogo
              system="familia"
              surface="escuro"
              label="Sistema Zero Família"
              className="h-[22px] w-auto"
            />
          </Link>
        </div>
      </header>
      <main className="sz-page flex flex-1 items-center justify-center py-14 max-md:py-8">
        <section
          aria-labelledby="recado-titulo"
          className="sz-card flex w-full max-w-[34rem] flex-col items-start gap-3 p-7 max-md:p-5"
        >
          {big ? (
            <span
              aria-hidden="true"
              className="font-black text-(--parte-conta) text-[2.6rem] leading-none [font-family:var(--font-display)]"
            >
              {big}
            </span>
          ) : null}
          {Icon ? (
            <span
              aria-hidden="true"
              className={cn(
                'grid size-12 place-items-center rounded-[14px]',
                tom === 'erro'
                  ? 'bg-(--erro-suave) text-(--erro)'
                  : 'bg-(--parte-conta-suave) text-(--parte-conta)',
              )}
            >
              <Icon className="size-6" />
            </span>
          ) : null}
          <h1 id="recado-titulo" className="sz-h2">
            {title}
          </h1>
          <p className="text-muted-foreground">{text}</p>
          <div className="mt-1 flex flex-wrap gap-3">{children}</div>
        </section>
      </main>
    </div>
  )
}
