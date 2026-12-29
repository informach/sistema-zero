import { clsx } from 'clsx'
import type { ComponentPropsWithRef, ReactNode } from 'react'

/**
 * Marcar o que já foi conferido ou combinado: "Os desenhos e sons são meus". Para ligar uma
 * preferência que vale na hora, use `Interruptor`; para escolher uma opção, `Escolhas`.
 */
export function Caixinha({
  children,
  ajuda,
  className,
  ...resto
}: {
  children: ReactNode
  /** Uma frase curta embaixo do nome. */
  ajuda?: ReactNode
  className?: string
} & Omit<ComponentPropsWithRef<'input'>, 'type' | 'children' | 'className'>) {
  return (
    <label className={clsx('kz-caixinha', className)}>
      <input type="checkbox" {...resto} />
      <span>
        {children}
        {ajuda ? <span className="kz-apoio">{ajuda}</span> : null}
      </span>
    </label>
  )
}
