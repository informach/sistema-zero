'use client'

import {
  Botao,
  Interruptor,
  Janela,
  Lembrete,
  Lista,
  Recolhivel,
} from '@sistemazero/member-shell/components/kids'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import { BookOpen, Users, Volume2 } from 'lucide-react'
import { useContext } from 'react'
import { ILHA_DO_LABORATORIO, Laboratorios } from './ilha-do-laboratorio'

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
  materia,
  biblioteca,
  texto,
  narracao,
  bncc,
  onFechar,
}: {
  materia: Materia
  biblioteca: string
  texto: TextoDoAdulto
  narracao?: { ligada: boolean; mudar: (ligada: boolean) => void }
  /** Abre a página das habilidades da BNCC, onde ela existe. */
  bncc?: () => void
  onFechar: () => void
}) {
  const missoes = useContext(Laboratorios)
  const ilha = ILHA_DO_LABORATORIO[materia]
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
      {missoes.length ? (
        <section className="grid gap-2">
          <h3 className="kz-nome">Na ilha {ilha.nome}</h3>
          <p>
            São mais {missoes.length} paradas, com os programas de um computador. Cada uma tem três
            rodadas.
          </p>
          {missoes.map(({ title }, i) => (
            <Recolhivel key={title} titulo={title}>
              <p>{ilha.treina[i]}.</p>
            </Recolhivel>
          ))}
        </section>
      ) : null}
      <p className="kz-apoio">{texto.guardado}</p>
    </Janela>
  )
}
