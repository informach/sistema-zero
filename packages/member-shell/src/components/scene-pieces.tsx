'use client'

import { Cartao, usePecasDoKids } from '@sistemazero/ui/kids'
import { Check, Star } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'

/** O palpite e a conclusão enviam uma tentativa. Só escolher por clique, Enter ou Espaço. */
export function OpcaoDaCena({ className, children, ...props }: ComponentPropsWithoutRef<'button'>) {
  if (!usePecasDoKids())
    return (
      <button className={className} {...props}>
        {children}
      </button>
    )
  return (
    <Cartao como="button" solto className="kz-cena-opcao" {...props}>
      <span className="kz-cena-marca" aria-hidden>
        {props['aria-current'] && <Check />}
      </span>
      <span>{children}</span>
    </Cartao>
  )
}

/** O valor acompanha a cena sem encolher junto com o SVG do palco. */
export function PlacarDaCena({ tipo, valor }: { tipo: 'estrelas' | 'achados'; valor: number }) {
  return (
    <span className="sz-placar-da-cena" data-placar={tipo}>
      {tipo === 'estrelas' ? (
        <>
          <Star aria-hidden /> Estrelas
        </>
      ) : (
        'Achados'
      )}
      <strong>{valor}</strong>
    </span>
  )
}
