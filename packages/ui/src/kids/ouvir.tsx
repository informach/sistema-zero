import { clsx } from 'clsx'
import { LoaderCircle, Square, Volume2 } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'
import { Desenho } from './icone'

export type EstadoDoOuvir = 'parado' | 'carregando' | 'falando' | 'indisponivel'

const PALAVRA: Record<EstadoDoOuvir, string> = {
  parado: 'Ouvir',
  carregando: 'Carregando',
  falando: 'Parar',
  indisponivel: 'Tentar ouvir',
}

/**
 * O desenho do "Ouvir". A voz do Zappy mora no `ZappyOuvirButton` da member-shell, que usa esta
 * peça. Quem decide se a palavra aparece, e se o botão existe na faixa, é o `pecas.css`: com a
 * palavra até o Explorador, só o desenho até o Inventor, depois só com "Botão para ouvir" ligado.
 */
export function Ouvir({
  estado = 'parado',
  rotulo,
  redondo = false,
  className,
  ...resto
}: {
  estado?: EstadoDoOuvir
  /** Nome falado, quando há vários na mesma tela ("Ouvir a pergunta 2"). */
  rotulo?: string
  /** Só o desenho em qualquer faixa: dentro do balão e ao lado de um nome. */
  redondo?: boolean
} & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
  const icone = estado === 'carregando' ? LoaderCircle : estado === 'falando' ? Square : Volume2
  return (
    <button
      type="button"
      {...resto}
      aria-label={
        estado === 'parado' && rotulo
          ? rotulo
          : estado === 'indisponivel'
            ? 'Voz indisponível. Tentar ouvir novamente'
            : PALAVRA[estado]
      }
      aria-busy={estado === 'carregando' || undefined}
      data-estado={estado}
      className={clsx('kz-ouvir', redondo && 'kz-ouvir--redondo', className)}
    >
      <Desenho icone={icone} />
      {redondo ? null : <span className="kz-ouvir__palavra">{PALAVRA[estado]}</span>}
    </button>
  )
}
