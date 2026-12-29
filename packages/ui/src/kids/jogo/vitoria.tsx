import type { ReactNode } from 'react'
import { Taca } from './taca'

/** O desenho pronto, ou Dedé, Debinha e Zappy em volta da taça, na idade da faixa. */
export type CenaDaVitoria = { pronta: string } | { dede: string; debinha: string; zappy: ReactNode }

/** A cena da comemoração: o fim de um jogo e a trilha completa. A altura é `--kz-cena`. */
export function Vitoria({ cena }: { cena: CenaDaVitoria }) {
  if ('pronta' in cena) return <img src={cena.pronta} alt="" className="kz-vitoria" />
  return (
    <span className="kz-vitoria" aria-hidden>
      <img src={cena.dede} alt="" />
      <span>
        <span className="kz-vitoria__zappy">{cena.zappy}</span>
        <Taca />
      </span>
      <img src={cena.debinha} alt="" />
    </span>
  )
}

/** Dedé, Zappy e Debinha juntos, sem a taça: o começo e a pausa da prova. */
export function Turma({
  dede,
  debinha,
  zappy,
}: {
  dede: string
  debinha: string
  zappy: ReactNode
}) {
  return (
    <span className="kz-vitoria kz-turma" aria-hidden>
      <img src={dede} alt="" />
      <span className="kz-vitoria__zappy">{zappy}</span>
      <img src={debinha} alt="" />
    </span>
  )
}
