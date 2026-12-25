import { clsx } from 'clsx'
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { etiqueta, type Icone } from './tipos'

/**
 * Uma linha do menu: o quadrado na cor do lugar e o nome. É a mesma no menu do lado, na barra do
 * celular, na gaveta de um grupo e no menu da conta, sempre dentro de um `.kz-menu` marinho. Sem
 * `icone`, é a página de dentro de um grupo.
 */
export function ItemDoMenu<C extends ElementType = 'a'>({
  como,
  icone,
  cor = 'azul',
  figura,
  atual = false,
  lado,
  className,
  children,
  ...resto
}: {
  como?: C
  icone?: Icone
  cor?: CorDeFuncao
  /** No lugar do quadrado: o rosto de quem está usando. */
  figura?: ReactNode
  /** A página de agora. */
  atual?: boolean
  /** No fim da linha: a seta do grupo, os recados novos, "abre em outra aba". */
  lado?: ReactNode
  className?: string
  children: ReactNode
} & Omit<
  ComponentPropsWithoutRef<C>,
  'como' | 'icone' | 'cor' | 'figura' | 'atual' | 'lado' | 'className' | 'children'
>) {
  const Etiqueta = etiqueta(como, 'a')
  return (
    <Etiqueta
      {...(como === 'button' ? { type: 'button' } : {})}
      {...resto}
      aria-current={atual ? 'page' : undefined}
      className={clsx('kz-menu__item', className)}
    >
      {figura ?? (icone ? <Ladrilho icone={icone} cor={cor} /> : null)}
      <span className="kz-menu__nome">{children}</span>
      {lado}
    </Etiqueta>
  )
}
