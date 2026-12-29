import { Inbox, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** O próximo passo do vazio: um link (`href`) ou um botão (`onClick`, só em componente cliente). */
export type AcaoDoVazio =
  | { rotulo: string; href: string; onClick?: never }
  | { rotulo: string; onClick: () => void; href?: never }

/**
 * "Vazio com caminho" (prancha `Estados`, padrão 2): a leitura deu certo e não há nada ainda. Diz o
 * que vai aparecer ali e oferece o próximo passo. Nunca no lugar de uma leitura que falhou (essa é
 * a `FalhaParcial`).
 */
export function Vazio({
  titulo,
  texto,
  acao,
  icone: Icone = Inbox,
  nivel = 3,
  cartao = false,
  className,
  children,
}: {
  titulo: ReactNode
  texto?: ReactNode
  acao?: AcaoDoVazio | null
  icone?: LucideIcon
  /** O título é `h2`, `h3` ou só um parágrafo forte (`p`), conforme a página em volta. */
  nivel?: 2 | 3 | 'p'
  /** Num cartão próprio (`sz-card`); sem ele, dentro do cartão de quem chama. */
  cartao?: boolean
  className?: string
  /** Mais ações ou um complemento, depois do botão. */
  children?: ReactNode
}) {
  const Titulo = nivel === 2 ? 'h2' : nivel === 3 ? 'h3' : 'p'
  const botao =
    'sz-btn-outline min-h-11 max-w-full whitespace-normal text-center [overflow-wrap:anywhere] px-4 text-[0.85rem]'
  return (
    <div
      data-sz-vazio=""
      className={cn(
        'flex min-w-0 flex-col items-start gap-3',
        cartao && 'sz-card p-5 max-md:p-4',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-(--parte-conta-suave) text-(--parte-conta)"
      >
        <Icone className="size-6" />
      </span>
      <Titulo className="sz-h3 [overflow-wrap:anywhere]">{titulo}</Titulo>
      {texto ? <p className="text-[0.9rem] text-muted-foreground">{texto}</p> : null}
      {acao ? (
        acao.href !== undefined ? (
          <Link href={acao.href} prefetch={false} className={botao}>
            {acao.rotulo}
          </Link>
        ) : (
          <button type="button" className={botao} onClick={acao.onClick}>
            {acao.rotulo}
          </button>
        )
      ) : null}
      {children}
    </div>
  )
}
