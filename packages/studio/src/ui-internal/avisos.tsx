import {
  AvisoDeFalha,
  Botao,
  EsperaCurta,
  type PapelDoBotao,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import { RotateCw } from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import { Button } from './Button'

/** Uma parte pequena abrindo: a lista, a comparação, a conversa. Área inteira é `EditorSkeleton`. */
export function Abrindo({ children }: { children: string }): JSX.Element {
  return usePecasDoKids() ? (
    <EsperaCurta>{children.replace(/[.…]+$/, '')}</EsperaCurta>
  ) : (
    <p role="status" className="m-0 text-sm text-sz-fg-soft">
      {children}
    </p>
  )
}

/**
 * O recado curto de uma área, em cima dela ou no lugar dela: o que houve, "Tentar de novo" e as
 * outras saídas. O trabalho continua ali, por isso não é janela.
 */
export function AvisoDaArea({
  children,
  urgente = false,
  tentarDeNovo,
  acoes = [],
}: {
  children: ReactNode
  urgente?: boolean
  tentarDeNovo?: () => void
  acoes?: readonly { nome: string; papel?: PapelDoBotao; onClick: () => void }[]
}): JSX.Element {
  const kids = usePecasDoKids()
  if (kids)
    return (
      <div className="sz-aviso-da-area">
        {urgente ? (
          <AvisoDeFalha>{children}</AvisoDeFalha>
        ) : (
          <p role="status" className="kz-texto">
            {children}
          </p>
        )}
        {tentarDeNovo ? (
          <Botao papel="denovo" icone={RotateCw} onClick={tentarDeNovo}>
            Tentar de novo
          </Botao>
        ) : null}
        {acoes.map(({ nome, papel = 'outro', onClick }) => (
          <Botao key={nome} papel={papel} onClick={onClick}>
            {nome}
          </Botao>
        ))}
      </div>
    )
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3 p-3 text-sm">
      <p role={urgente ? 'alert' : 'status'} className="m-0">
        {children}
      </p>
      {tentarDeNovo ? (
        <Button size="sm" variant="ghost" onClick={tentarDeNovo}>
          Tentar novamente
        </Button>
      ) : null}
      {acoes.map(({ nome, onClick }) => (
        <Button key={nome} size="sm" variant="ghost" onClick={onClick}>
          {nome}
        </Button>
      ))}
    </div>
  )
}
