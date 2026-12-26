'use client'

import {
  type ActivityInvestigate,
  investigateActivity,
} from '@sistemazero/core/activity-interactions'
import { Botao } from '@sistemazero/ui/kids'
import { BarrasDeValor, Pilulas, Topico, ValorParaMexer } from '@sistemazero/ui/kids/jogo'
import { House, List, Scale, Search, Sparkles } from 'lucide-react'
import type { porQueAsOutras } from '../modelo-arquiteto-telas'
import { tituloDoInvestigue } from '../modelo-visionario'

/** Os assuntos da correção que entram do Arquiteto em diante, cada um na sua caixinha. */

/** "Por que as outras não": o engano de cada alternativa. */
export function PorQueAsOutras({
  titulo,
  outras,
}: Readonly<Omit<ReturnType<typeof porQueAsOutras>, 'outras'>> &
  Readonly<{ outras: ReturnType<typeof porQueAsOutras>['outras'] }>) {
  if (!outras.length) return null
  return (
    <Topico role="region" aria-label={titulo} icone={List} cor="cinza" titulo={titulo}>
      {outras.map((outra) => (
        <p key={outra.letra}>
          <b>{`${outra.letra} · ${outra.label.replace(/\.$/, '')}:`}</b> {outra.porque}{' '}
          {outra.tipo ? <span className="kz-apoio">{outra.tipo}</span> : null}
        </p>
      ))}
    </Topico>
  )
}

/** O "E se…?": a pergunta e, depois de pensar, a resposta curta. */
export type ESeDaCorrecao = Readonly<{
  prompt: string
  answer: string
  aberto: boolean
  onAbrir: () => void
}>

export function ESe({ prompt, answer, aberto, onAbrir }: ESeDaCorrecao) {
  return (
    <Topico icone={Sparkles} cor="roxo" titulo="E se…?">
      <p>{prompt}</p>
      {aberto ? (
        <p aria-live="polite">{answer}</p>
      ) : (
        <Botao papel="outro" onClick={onAbrir}>
          Pensei. Ver a resposta
        </Botao>
      )}
    </Topico>
  )
}

const COR_DA_SERIE = ['azul', 'verde', 'amarelo'] as const

/** Mexer num valor da questão e ver as linhas e as barras mudarem. A conta é do core. */
export function Investigue({
  spec,
  valor,
  onMexer,
}: Readonly<{
  spec: ActivityInvestigate
  /** O valor de agora (null = o da questão). */
  valor: number | null
  onMexer: (valor: number) => void
}>) {
  const visto = investigateActivity(spec, valor ?? spec.value)
  return (
    <Topico
      role="region"
      aria-label="Investigue"
      data-investigue={spec.kind}
      icone={Search}
      cor="roxo"
      titulo={tituloDoInvestigue(spec.kind)}
    >
      <ValorParaMexer
        rotulo={spec.label}
        valor={visto.value}
        de={spec.min}
        ate={spec.max}
        onMexer={onMexer}
        data-investigue-valor=""
      />
      <BarrasDeValor
        itens={visto.bars.map((barra) => ({
          nome: barra.label,
          valor: `${barra.value}${barra.beyond ? ' →' : ''}`,
          parte: barra.share,
          cor: COR_DA_SERIE[barra.series],
        }))}
      />
      {visto.lines.map((linha) => (
        <p key={linha}>{linha}</p>
      ))}
    </Topico>
  )
}

/** Realizador: "Onde isso aparece", no dia a dia. */
export function OndeAparece({ texto }: Readonly<{ texto: string }>) {
  return (
    <Topico icone={House} cor="roxo" titulo="Onde isso aparece:" data-onde-aparece="">
      <p>{texto}</p>
    </Topico>
  )
}

/** Duas respostas do item c lado a lado: qual cumpre mais critérios? */
export function CompareDuasRespostas({
  respostas,
  melhor,
  porque,
  escolhida,
  onEscolher,
}: Readonly<{
  respostas: readonly [string, string]
  melhor: 0 | 1
  porque: string
  escolhida: 0 | 1 | null
  onEscolher: (qual: 0 | 1) => void
}>) {
  return (
    <Topico
      role="region"
      aria-label="Compare duas respostas"
      icone={Scale}
      cor="azul"
      titulo="Compare duas respostas: qual cumpre mais critérios?"
    >
      {respostas.map((texto, k) => (
        <p key={texto}>
          <b>{`Resposta ${k + 1}.`}</b> {`“${texto}”`}
        </p>
      ))}
      <Pilulas
        rotulo="Qual resposta cumpre mais critérios"
        itens={[
          { id: 0, nome: 'A resposta 1' },
          { id: 1, nome: 'A resposta 2' },
        ]}
        valor={escolhida ?? undefined}
        onEscolher={(qual) => onEscolher(qual === 0 ? 0 : 1)}
      />
      {escolhida === null ? null : (
        <p aria-live="polite" data-comparacao="">
          {escolhida === melhor ? `Isso. ${porque}` : `Olhe de novo os critérios. ${porque}`}
        </p>
      )}
    </Topico>
  )
}
