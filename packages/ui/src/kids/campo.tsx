import { clsx } from 'clsx'
import { type ComponentPropsWithRef, type ReactNode, useId } from 'react'

type Base = {
  /** A pergunta, em cima da caixa. */
  rotulo: ReactNode
  /** Frase de ajuda embaixo. */
  ajuda?: ReactNode
  /** O que fazer para dar certo: "Escreva um nome com até 40 letras." */
  erro?: ReactNode
  /** Ao lado da caixa: o Falar da Faísca e do Explorador. */
  lado?: ReactNode
  className?: string
}

type PropsDoCampo = Base &
  (
    | ({ linhas: number } & Omit<ComponentPropsWithRef<'textarea'>, keyof Base | 'rows'>)
    | ({ linhas?: undefined } & Omit<ComponentPropsWithRef<'input'>, keyof Base>)
  )

/** Recebe um nome, uma busca ou um recado. */
export function Campo(props: PropsDoCampo) {
  const id = useId()
  return <CampoComId {...props} id={props.id ?? id} />
}

/** O mesmo campo para quem já tem o nome dele: a moldura dos jogos, que não é React. */
export function CampoComId({
  id,
  rotulo,
  ajuda,
  erro,
  lado,
  className,
  ...resto
}: PropsDoCampo & { id: string }) {
  const nota = erro || ajuda ? `${id}-nota` : undefined
  const comuns = {
    id,
    'aria-invalid': erro ? true : undefined,
    'aria-describedby': nota,
    className: 'kz-campo__caixa',
  }
  return (
    <div className={clsx('kz-campo', className)}>
      <label htmlFor={id}>{rotulo}</label>
      <span className="kz-linha">
        {resto.linhas === undefined ? (
          <input {...(resto as ComponentPropsWithRef<'input'>)} {...comuns} />
        ) : (
          (() => {
            const { linhas, ...area } = resto
            return (
              <textarea
                {...(area as ComponentPropsWithRef<'textarea'>)}
                rows={linhas}
                {...comuns}
              />
            )
          })()
        )}
        {lado}
      </span>
      {nota ? (
        <span id={nota} className="kz-campo__ajuda" data-erro={erro ? '' : undefined}>
          {erro || ajuda}
        </span>
      ) : null}
    </div>
  )
}

type PropsDaLista = Pick<Base, 'rotulo' | 'ajuda' | 'className'> & ComponentPropsWithRef<'select'>

/** Escolhe uma coisa de uma lista comprida, que não cabe em botões: a peça, a parte, o critério. */
export function CampoDeLista(props: PropsDaLista) {
  const id = useId()
  return <CampoDeListaComId {...props} id={props.id ?? id} />
}

export function CampoDeListaComId({
  id,
  rotulo,
  ajuda,
  className,
  ...resto
}: PropsDaLista & { id: string }) {
  const nota = ajuda ? `${id}-nota` : undefined
  return (
    <div className={clsx('kz-campo', className)}>
      <label htmlFor={id}>{rotulo}</label>
      <select {...resto} id={id} aria-describedby={nota} className="kz-campo__caixa" />
      {nota ? (
        <span id={nota} className="kz-campo__ajuda">
          {ajuda}
        </span>
      ) : null}
    </div>
  )
}
