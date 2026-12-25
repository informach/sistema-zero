import { clsx } from 'clsx'
import type { ReactNode } from 'react'

/**
 * Diz onde a pessoa está, no mesmo lugar em todas as páginas: Voltar (se houver), título e Ouvir; à
 * direita, os números ou uma ação, e Apoios. A frase só aparece do Construtor em diante.
 */
export function Cabecalho({
  titulo,
  frase,
  voltar,
  ouvir,
  apoios,
  children,
  className,
}: {
  titulo: ReactNode
  frase?: ReactNode
  voltar?: ReactNode
  ouvir?: ReactNode
  /** O botão dos Apoios de uso, sempre o último do alto. */
  apoios?: ReactNode
  /** Os números ou a ação da página, à direita do título. */
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={clsx('kz-cabecalho', className)}>
      <div className="kz-linha">
        {voltar}
        <div className="kz-cabecalho__centro">
          <div className="kz-cabecalho__titulo">
            <h1 className="kz-titulo">{titulo}</h1>
            {ouvir}
          </div>
          {frase ? <p className="kz-apoio kz-cabecalho__frase">{frase}</p> : null}
        </div>
        {children ? <div className="kz-cabecalho__lado">{children}</div> : null}
        {apoios ? <span className={children ? undefined : 'kz-solto'}>{apoios}</span> : null}
      </div>
    </header>
  )
}

/** O título de uma parte da página, com o Ouvir e uma ação à direita. */
export function TituloDaParte({
  id,
  ouvir,
  children,
  lado,
}: {
  id?: string
  ouvir?: ReactNode
  children: ReactNode
  lado?: ReactNode
}) {
  return (
    <div className="kz-linha">
      <h2 id={id} className="kz-secao">
        {children}
      </h2>
      {ouvir}
      {lado ? <span className="kz-solto">{lado}</span> : null}
    </div>
  )
}
