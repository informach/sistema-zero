'use client'

import { Check } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'

/**
 * "Sucesso calmo" (prancha `Estados`, padrão 6): um fluxo terminou (aparelho autorizado, convite
 * pronto, perfil criado). Sem festa: diz o que ficou pronto e o próximo passo. O foco vai ao
 * título quando aparece (`focar`), para o leitor de tela começar dali.
 */
export function SucessoCalmo({
  titulo,
  texto,
  acoes,
  nivel = 3,
  focar = true,
  cartao = true,
  className,
  children,
}: {
  titulo: ReactNode
  texto?: ReactNode
  /** Os botões (o principal primeiro). */
  acoes?: ReactNode
  nivel?: 2 | 3
  focar?: boolean
  /** Num cartão próprio; sem ele (dentro de um diálogo ou de outro cartão), só o conteúdo. */
  cartao?: boolean
  className?: string
  /** O que vai entre o texto e os botões (o link do convite, por exemplo). */
  children?: ReactNode
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focar) ref.current?.focus()
  }, [focar])
  const Titulo = nivel === 2 ? 'h2' : 'h3'
  return (
    <section
      data-sz-sucesso=""
      className={cn(
        'flex min-w-0 flex-col items-start gap-3',
        cartao && 'sz-card p-5 max-md:p-4',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-(--ok-suave) text-(--ok)"
      >
        <Check className="size-6" />
      </span>
      <Titulo ref={ref} tabIndex={-1} className="sz-h3 outline-none [overflow-wrap:anywhere]">
        {titulo}
      </Titulo>
      {texto ? <p className="text-[0.9rem] text-muted-foreground">{texto}</p> : null}
      {children}
      {acoes ? <div className="flex flex-wrap gap-2.5">{acoes}</div> : null}
    </section>
  )
}
