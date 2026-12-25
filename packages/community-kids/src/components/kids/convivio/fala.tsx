import { Cartao } from '@sistemazero/member-shell/components/kids'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Uma mensagem de uma conversa, no Mural, no Clube e nos Recados: o rosto, o nome e o que foi dito.
 * A de quem está lendo fica à direita, em azul claro.
 */
export function Fala({
  minha,
  rosto,
  nome,
  quando,
  lado,
  children,
}: {
  minha: boolean
  /** Só o de outra pessoa aparece. */
  rosto: ReactNode
  nome: ReactNode
  /** "ontem". */
  quando?: string | null
  /** O Ouvir e o escudo. */
  lado?: ReactNode
  children: ReactNode
}) {
  return (
    <li className={cn('flex items-start gap-3', minha && 'justify-end')}>
      {minha ? null : rosto}
      <Cartao
        className={cn(
          'flex min-w-0 max-w-[78%] items-center gap-3',
          minha ? 'bg-(--kz-acao-suave)' : 'kz-mensagem ms-1',
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <b className="kz-nome min-w-0">{nome}</b>
            {quando ? <span className="kz-apoio">{quando}</span> : null}
          </span>
          {children}
        </div>
        {lado ? <span className="flex flex-none gap-2">{lado}</span> : null}
      </Cartao>
    </li>
  )
}
