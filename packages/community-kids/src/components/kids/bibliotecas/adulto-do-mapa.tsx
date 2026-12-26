'use client'

import {
  Botao,
  Interruptor,
  Janela,
  Lembrete,
  Lista,
  Recolhivel,
} from '@sistemazero/member-shell/components/kids'
import { BookOpen, Users, Volume2 } from 'lucide-react'

export interface TextoDoAdulto {
  /** "Para 7 e 8 anos. São 32 paradas, com três rodadas em cada uma." */
  abertura: string
  acompanhar: readonly string[]
  paradas: readonly {
    nome: string
    /** O que a parada treina. */
    treina?: string
    /** O que fazer junto, fora da tela. */
    emCasa?: string
  }[]
  /** O que fica guardado, e onde. */
  guardado: string
}

/** "Para o adulto", no mapa: quem acompanha lê antes de a criança começar, sem interromper o jogo. */
export function AdultoDoMapa({
  biblioteca,
  texto,
  narracao,
  bncc,
  onFechar,
}: {
  biblioteca: string
  texto: TextoDoAdulto
  narracao?: { ligada: boolean; mudar: (ligada: boolean) => void }
  /** Abre a página das habilidades da BNCC, onde ela existe. */
  bncc?: () => void
  onFechar: () => void
}) {
  return (
    <Janela
      titulo="Para o adulto"
      largura="larga"
      ouvir={null}
      onFechar={onFechar}
      acoes={
        bncc
          ? () => (
              <Botao papel="outro" icone={BookOpen} onClick={bncc}>
                Conferir as habilidades da BNCC
              </Botao>
            )
          : undefined
      }
    >
      <Lembrete icone={Users} tom="mudou">
        <b>{biblioteca}.</b> {texto.abertura}
      </Lembrete>
      <section className="grid gap-2">
        <h3 className="kz-nome">Como acompanhar</h3>
        {texto.acompanhar.map((frase) => (
          <p key={frase}>{frase}</p>
        ))}
      </section>
      {narracao ? (
        <Lista>
          <Interruptor
            icone={Volume2}
            cor="azul"
            nome="Narração automática"
            ligado={narracao.ligada}
            onMudar={narracao.mudar}
          />
        </Lista>
      ) : null}
      <section className="grid gap-2">
        <h3 className="kz-nome">O que cada parada treina</h3>
        {texto.paradas.map(({ nome, treina, emCasa }, i) => (
          <Recolhivel key={nome} titulo={`${i + 1}. ${nome}`}>
            {treina ? <p>{treina}</p> : null}
            {emCasa ? <p>{emCasa}</p> : null}
          </Recolhivel>
        ))}
      </section>
      <p className="kz-apoio">{texto.guardado}</p>
    </Janela>
  )
}
