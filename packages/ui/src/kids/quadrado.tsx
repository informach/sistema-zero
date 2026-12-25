import { clsx } from 'clsx'
import { ArrowLeft, X } from 'lucide-react'
import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { Desenho } from './icone'
import type { Icone } from './tipos'

type Props<C extends ElementType> = {
  como?: C
  /** O que o leitor de tela diz: "Voltar para Aprender", "Desfazer". */
  rotulo: string
  icone: Icone
  /** Ao lado de um nome (as opções do cartão), na altura do Ouvir. */
  menor?: boolean
  className?: string
}

/** O quadrado branco só com desenho: Desfazer, Refazer, Mais opções. Voltar e Fechar saem daqui. */
export function BotaoDeDesenho<C extends ElementType = 'button'>({
  como,
  rotulo,
  icone,
  menor = false,
  className,
  ...resto
}: Props<C> & Omit<ComponentPropsWithoutRef<C>, keyof Props<C>>) {
  const Etiqueta: ElementType = como ?? 'button'
  return (
    <Etiqueta
      {...(como ? {} : { type: 'button' })}
      {...resto}
      aria-label={rotulo}
      className={clsx('kz-quadrado', menor && 'kz-quadrado--menor', className)}
    >
      <Desenho icone={icone} traco={3} />
    </Etiqueta>
  )
}

type PropsDoVoltar<C extends ElementType> = {
  como?: C
  /** O nome do lugar: "Voltar para {para}". */
  para: string
  className?: string
}

/**
 * Leva para a tela de cima, sempre no alto à esquerda, antes do título. Um só desenho na
 * plataforma, nas bibliotecas e nas ferramentas.
 */
export function Voltar<C extends ElementType = 'a'>({
  como,
  para,
  className,
  ...resto
}: PropsDoVoltar<C> & Omit<ComponentPropsWithoutRef<C>, keyof PropsDoVoltar<C>>) {
  const Etiqueta: ElementType = como ?? 'a'
  return (
    <Etiqueta
      {...(como === 'button' ? { type: 'button' } : {})}
      {...resto}
      aria-label={`Voltar para ${para}`}
      className={clsx('kz-quadrado', className)}
    >
      <Desenho icone={ArrowLeft} traco={3} />
    </Etiqueta>
  )
}

/** Fecha o que está por cima da tela ou sai da aula. O mesmo quadrado do Voltar, com X. */
export function Fechar<C extends ElementType = 'button'>({
  como,
  rotulo = 'Fechar',
  className,
  ...resto
}: {
  como?: C
  rotulo?: string
  className?: string
} & Omit<ComponentPropsWithoutRef<C>, 'como' | 'rotulo' | 'className'>) {
  const Etiqueta: ElementType = como ?? 'button'
  return (
    <Etiqueta
      {...(como ? {} : { type: 'button' })}
      {...resto}
      aria-label={rotulo}
      className={clsx('kz-quadrado', className)}
    >
      <Desenho icone={X} traco={3} />
    </Etiqueta>
  )
}
