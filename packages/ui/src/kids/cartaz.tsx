import { clsx } from 'clsx'
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { etiqueta } from './tipos'

/**
 * Um curso, um pedido ou uma ideia para começar: a arte em cima, o nome e, se houver, o andamento e
 * a ação. Com `como`, o cartão inteiro abre pelo nome, e o Ouvir continua sendo outro botão. O que
 * a pessoa criou é o `CartaoDeCriacao`.
 */
export function Cartaz<C extends ElementType = 'a'>({
  como,
  foto,
  selo,
  marca,
  nivel: Nome = 'h3',
  nome,
  frase,
  lado,
  acao,
  className,
  children,
  ...resto
}: {
  /** O link que abre o cartão inteiro. Sem ele, quem abre é a `acao`. */
  como?: C
  foto: ReactNode
  selo?: ReactNode
  /** Antes do nome: o número da aula, o visto da que já foi feita. */
  marca?: ReactNode
  nivel?: 'h2' | 'h3'
  nome: ReactNode
  frase?: ReactNode
  /** O Ouvir. */
  lado?: ReactNode
  /** O botão do pé, na largura toda. */
  acao?: ReactNode
  className?: string
  children?: ReactNode
} & Omit<
  ComponentPropsWithoutRef<C>,
  | 'como'
  | 'foto'
  | 'selo'
  | 'marca'
  | 'nivel'
  | 'nome'
  | 'frase'
  | 'lado'
  | 'acao'
  | 'className'
  | 'children'
>) {
  const Abre = etiqueta(como, 'a')
  return (
    <article className={clsx('kz-carta kz-cartaz', className)}>
      {foto}
      <div className="kz-linha kz-cartaz__pe">
        {marca}
        <div className="kz-cartaz__texto">
          {selo}
          <Nome className="kz-nome">
            {como ? (
              <Abre {...resto} className="kz-cartaz__abre">
                {nome}
              </Abre>
            ) : (
              nome
            )}
          </Nome>
          {frase ? <p className="kz-apoio">{frase}</p> : null}
          {children}
        </div>
        {lado}
      </div>
      {acao}
    </article>
  )
}
