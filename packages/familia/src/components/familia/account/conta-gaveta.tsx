'use client'

import { ChevronRight } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'

/**
 * Uma linha de "Outras partes da conta" (Mesa da família, lote 6, prancha `Conta`): o nome, a frase
 * de apoio e a seta; tocar abre a parte ali mesmo. O `id` é a âncora do menu lateral: chegar por
 * ele (`#senha`, inclusive no endereço aberto de fora) abre a gaveta.
 */
export function ContaGaveta({
  id,
  titulo,
  apoio,
  children,
}: {
  id: string
  titulo: string
  apoio: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const abrirSeForAqui = () => {
      if (
        (window.location.hash === `#${id}` ||
          (id === 'assistentes' &&
            !window.location.hash &&
            ['connected', 'failed'].includes(
              new URLSearchParams(window.location.search).get('openrouter') ?? '',
            ))) &&
        ref.current
      ) {
        ref.current.open = true
        ref.current.scrollIntoView({ block: 'start' })
      }
    }
    abrirSeForAqui()
    window.addEventListener('hashchange', abrirSeForAqui)
    return () => window.removeEventListener('hashchange', abrirSeForAqui)
  }, [id])
  return (
    <details ref={ref} id={id} className="group scroll-mt-28 [&+&]:border-border [&+&]:border-t">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[12px] px-3.5 py-2.5 hover:bg-(--chao-2) [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col">
          <span className="font-bold text-[0.85rem]">{titulo}</span>
          <span className="font-semibold text-[0.85rem] text-muted-foreground">{apoio}</span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-5 flex-none transition-transform group-open:rotate-90"
        />
      </summary>
      <div id={`conteudo-${id}`} className="flex scroll-mt-36 flex-col gap-5 px-3.5 pt-2 pb-5">
        {children}
      </div>
    </details>
  )
}
