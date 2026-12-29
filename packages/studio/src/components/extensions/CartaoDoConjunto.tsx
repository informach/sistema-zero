import { Selo, usePecasDoKids } from '@sistemazero/ui/kids'
import type { JSX, ReactNode } from 'react'
import { Badge } from '#ui'

/**
 * Um conjunto de blocos (JavaScript) ou de comandos (Python) da janela "Mais blocos": o nome, se já
 * está no jogo, o que ele traz e o botão de pôr ou tirar.
 */
export function CartaoDoConjunto({
  nome,
  versao,
  noJogo,
  acao,
  frase,
  children,
}: {
  nome: string
  versao?: string
  /** "No meu jogo", quando já está. */
  noJogo?: string | false
  acao: ReactNode
  frase: string
  /** O que ele pode usar, os exemplos, o aviso de que não combina com outro. */
  children?: ReactNode
}): JSX.Element {
  const kids = usePecasDoKids()
  if (kids)
    return (
      <li className="sz-conjunto">
        <div className="sz-conjunto__alto">
          <strong className="kz-nome">{nome}</strong>
          {noJogo ? <Selo tipo="feito">{noJogo}</Selo> : null}
          <span className="sz-conjunto__acao">{acao}</span>
        </div>
        <p className="kz-apoio m-0">{frase}</p>
        {children}
      </li>
    )
  return (
    <li className="rounded-md border border-sz-border bg-sz-panel-soft p-3">
      {/* Linha única: identidade à esquerda, ação à direita (card enxuto). */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <strong className="truncate text-sm text-sz-fg">{nome}</strong>
          {versao ? <span className="shrink-0 text-xs text-sz-fg-mute">v{versao}</span> : null}
          {noJogo ? <Badge tone="success">{noJogo}</Badge> : null}
        </div>
        <div className="shrink-0">{acao}</div>
      </div>
      <p className="mt-1 text-xs text-sz-fg-soft">{frase}</p>
      {children}
    </li>
  )
}
