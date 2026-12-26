import { clsx } from 'clsx'
import { Flag, Star } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Desenho } from '../icone'
import type { Materia } from '../mapa'

/** Quantas estrelas a pessoa já tem na biblioteca. No Realizador, também os desafios finais. */
export function ContaDoMapa({
  materia,
  estrelas,
  total,
  finais,
}: {
  /** A matéria escrita, que no celular sai da placa e vem para cá. */
  materia: string
  /** `null` quando as estrelas não vieram: a conta some, em vez de zerar. */
  estrelas: number | null
  total: number
  finais?: { feitos: number; total: number }
}) {
  return (
    <span className="kz-conta-do-mapa">
      <b className="kz-conta-do-mapa__materia">{materia}</b>
      {estrelas === null ? null : (
        <b role="img" aria-label={`${estrelas} de ${total} estrelas`}>
          <span className="kz-estrelas">
            <Star strokeWidth={1.8} data-cheia aria-hidden />
          </span>
          {estrelas} de {total}
        </b>
      )}
      {finais && estrelas !== null ? (
        <b role="img" aria-label={`${finais.feitos} de ${finais.total} desafios finais`}>
          <span className="kz-conta-do-mapa__final">
            <Desenho icone={Flag} />
          </span>
          {finais.feitos} de {finais.total}
        </b>
      ) : null}
    </span>
  )
}

/**
 * A tela do mapa: a barra, o alto do mar (o convite de um lado e os níveis do outro) e o mapa. O que
 * a biblioteca tem a mais (as partes, a busca, a lista de paradas) vai nas linhas de baixo.
 */
export function TelaDoMapa({
  materia,
  barra,
  convite,
  aoLado,
  niveis,
  linhas = [],
  pe,
  className,
  children,
  ...resto
}: {
  materia: Materia
  barra: ReactNode
  convite?: ReactNode
  /** Na mesma linha do convite, quando a biblioteca só tem um botão a mais. */
  aoLado?: ReactNode
  niveis?: ReactNode
  /** As linhas de baixo. A que ficar vazia some. */
  linhas?: readonly (readonly ReactNode[])[]
  /** "Diagnósticos e simulados", quando a biblioteca tem. */
  pe?: ReactNode
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'section'>, 'children'>) {
  return (
    <section
      {...resto}
      data-ouvir="sempre"
      data-materia={materia}
      className={clsx('kz-jogo kz-mar', className)}
    >
      {barra}
      <div className="kz-alto-do-mapa">
        <div>
          {convite}
          {aoLado}
          {niveis ? <span className="kz-alto-do-mapa__niveis">{niveis}</span> : null}
        </div>
        {linhas.map((linha, i) => {
          const itens = linha.filter(Boolean)
          // biome-ignore lint/suspicious/noArrayIndexKey: a linha é a posição dela
          return itens.length ? <div key={i}>{itens}</div> : null
        })}
      </div>
      {children}
      {pe ? <div className="kz-pe-do-mapa">{pe}</div> : null}
    </section>
  )
}

/** "Todas as paradas": a mesma barra do mapa e, embaixo, a busca, os filtros e um cartão por lugar. */
export function TelaDasParadas({
  barra,
  filtros,
  children,
  ...resto
}: {
  barra: ReactNode
  filtros: ReactNode
  /** Os `ListaDoLugar` ou, quando a busca não acha nada, o recado. */
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'section'>, 'children' | 'className'>) {
  return (
    <section {...resto} data-ouvir="sempre" className="kz-jogo">
      {barra}
      <div className="kz-paradas-em-lista">
        <div className="kz-paradas-em-lista__filtros">{filtros}</div>
        {children}
      </div>
    </section>
  )
}
