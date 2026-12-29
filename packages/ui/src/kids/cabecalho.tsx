import { clsx } from 'clsx'
import type { ReactNode, Ref } from 'react'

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
  numeros,
  children,
  ladoDesce = false,
  tituloRef,
  className,
}: {
  /** Sem ele, quem leva o `h1` é o destaque da página. */
  titulo?: ReactNode
  frase?: ReactNode
  voltar?: ReactNode
  ouvir?: ReactNode
  /** O botão dos Apoios de uso, sempre o último do alto. */
  apoios?: ReactNode
  /** Dias, moedas e XP. No celular não aparecem: os dias já ficam no alto do app. */
  numeros?: ReactNode
  /** A ação da página, à direita do título. */
  children?: ReactNode
  /** Uma ação só, de nome comprido: no tablet ela desce inteira, em vez de quebrar em linhas. */
  ladoDesce?: boolean
  /** Para levar o foco ao título quando a tela troca sem trocar de página. */
  tituloRef?: Ref<HTMLHeadingElement>
  className?: string
}) {
  return (
    <header className={clsx('kz-cabecalho', className)} data-desce={ladoDesce || undefined}>
      <div className="kz-linha">
        {voltar}
        <div className="kz-cabecalho__centro">
          {titulo ? (
            <div className="kz-cabecalho__titulo">
              <h1 ref={tituloRef} tabIndex={tituloRef ? -1 : undefined} className="kz-titulo">
                {titulo}
              </h1>
              {ouvir}
            </div>
          ) : null}
          {frase ? <p className="kz-apoio kz-cabecalho__frase">{frase}</p> : null}
        </div>
        {children ? <div className="kz-cabecalho__lado">{children}</div> : null}
        {numeros ? <div className="kz-cabecalho__numeros">{numeros}</div> : null}
        {apoios ? <span className="kz-cabecalho__apoios">{apoios}</span> : null}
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
