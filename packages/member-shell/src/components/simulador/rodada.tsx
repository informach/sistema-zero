'use client'

import { fraseDaDigitacao, type SimConfig } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  aulaCerta,
  type Fala,
  juntas,
  pedidoDaRodada,
  rodadaCerta,
  teclasParaTreinar,
  umaFrase,
} from '@sistemazero/ui/kids/computador/fala'
import { ConfereSozinho } from '@sistemazero/ui/kids/jogo'
import { createContext, useEffect, useState } from 'react'
import { Botao } from '../kids'

/** O que a tela em volta diz à prática: a Dica está aberta e se é um "Fazer de novo". */
export const RodadaDoPrograma = createContext<
  Readonly<{
    ajuda: boolean
    /** Já valeu: esta vez é para treinar mais e não vai para o registro. */
    repetindo: boolean
    aoTerminar: () => void
    /** A resposta do Conferir, enquanto nada muda depois dela. */
    resultado?: 'certa' | 'quase'
  }>
>({ ajuda: false, repetindo: false, aoTerminar: () => {} })

export const fraseDe = (c: SimConfig) => (c.typing && fraseDaDigitacao(c.band, c.typing)) ?? ''
/** A pista curta da rodada: "Volte a F e J". */
export const pistaDe = (c: SimConfig) =>
  c.steps?.[0]?.app === 'Digitação' ? c.steps[0].title : undefined
export const pedidoDe = (c: SimConfig): Fala => pedidoDaRodada(c.band, fraseDe(c), pistaDe(c))
/** O que o Zappy diz quando a frase fica pronta. */
export const frasePronta = (c: SimConfig) => umaFrase(rodadaCerta(c.band, fraseDe(c)), '\n')
/** Na última da aula ele fala de todas. `undefined`: a aula mistura outros jogos. */
export function aulaPronta(missoes: readonly (SimConfig | null)[]): string | undefined {
  const digitadas = missoes.filter((c) => c !== null)
  const [primeira] = digitadas
  if (!primeira || digitadas.length < missoes.length) return
  return umaFrase(aulaCerta(primeira.band, digitadas.map(fraseDe)), '\n')
}

/** As teclas certas e trocadas de cada rodada desta visita. */
const contagens = new Map<string, Parameters<typeof teclasParaTreinar>[0][number]>()
export const guardarContagem = (
  c: SimConfig,
  contagem: Parameters<typeof teclasParaTreinar>[0][number],
) => void contagens.set(c.id, contagem)
/** No fim da atividade, as teclas que mais trocaram nas rodadas dela. `null`: nenhuma trocou. */
export function paraTreinarMais(ids: readonly string[]): string | null {
  const teclas = teclasParaTreinar(ids.map((id) => contagens.get(id) ?? {}))
  return teclas.length ? `Para treinar mais: ${juntas(teclas)}.` : null
}

/** A resposta costuma voltar antes disto: o botão não pisca na tela. */
const ESPERA_MS = 1200
/**
 * O lugar do Conferir quando a frase confere sozinha. O botão só aparece se ela ficou pronta e a
 * resposta não veio, por causa da internet.
 */
export function ConferirSozinho({
  faixa,
  pronta,
  conferindo,
  onConferir,
}: {
  faixa: AgeBand
  pronta: boolean
  conferindo: boolean
  onConferir: () => void
}) {
  const esperando = pronta && !conferindo
  const [demorou, demorar] = useState(false)
  useEffect(() => {
    if (!esperando) return demorar(false)
    const relogio = setTimeout(() => demorar(true), ESPERA_MS)
    return () => clearTimeout(relogio)
  }, [esperando])
  return demorou && esperando ? (
    <Botao papel="terminar" onClick={onConferir}>
      Conferir
    </Botao>
  ) : (
    <ConfereSozinho faixa={faixa} />
  )
}
