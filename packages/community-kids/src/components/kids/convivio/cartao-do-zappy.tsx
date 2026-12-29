import { Cartao, Figura, TituloDaParte, Zappy } from '@sistemazero/member-shell/components/kids'
import type { ReactNode } from 'react'

/**
 * O cartão do alto do Mural e do Clube: o Zappy, o que ele diz e as ações. No celular o Zappy fica
 * ao lado das palavras, e as ações ocupam a largura embaixo.
 */
export function CartaoDoZappy({
  id,
  titulo,
  frase,
  ouvir,
  children,
}: {
  /** Do título, que dá nome ao cartão. */
  id: string
  titulo: string
  frase: string
  ouvir: readonly string[] | null
  /** Os botões. */
  children: ReactNode
}) {
  return (
    <Cartao
      como="section"
      aria-labelledby={id}
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.7)]"
    >
      <Figura className="shrink-0 max-sm:[--kz-vezes:0.8]">
        <Zappy pose="happy" />
      </Figura>
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1 max-sm:basis-0">
        <TituloDaParte id={id} ouvir={ouvir}>
          {titulo}
        </TituloDaParte>
        <p className="kz-apoio m-0">{frase}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 max-sm:w-full max-sm:[&>.kz-botao]:flex-auto">
        {children}
      </div>
    </Cartao>
  )
}
