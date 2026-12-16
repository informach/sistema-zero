'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { AvEmConstrucao, type FaiscaAvGameProps } from './faisca-av-kit'

/**
 * Faísca Avançado · grupo A: jogos 01–04 (Ninguém fica de fora, O elevador da Debinha, As balanças do mercado, A figura que cresce).
 * Arquivo do agente do grupo A: só ele mexe aqui (ver scratchpad/PLAYER-AV.md). O despacho
 * (`av-jogos.tsx`) chama estes componentes quando a rodada é do Avançado; as props são as de
 * sempre (`FaiscaGameProps`) mais `round` (placa, jeitos achados, “Achei todos”).
 */

/** Ninhos · carrinhos (o mínimo de carrinhos). */
export function CarrinhosGame(_props: FaiscaAvGameProps<'ninhos'>) {
  return <AvEmConstrucao nome="Ninhos · carrinhos (o mínimo de carrinhos)" />
}

/** Filas · ligar pares. */
export function FilasGame(_props: FaiscaAvGameProps<'filas'>) {
  return <AvEmConstrucao nome="Filas · ligar pares" />
}

/** Barquinho · elevador (criar e voltar o filme). */
export function ElevadorGame(_props: FaiscaAvGameProps<'barquinho'>) {
  return <AvEmConstrucao nome="Barquinho · elevador (criar e voltar o filme)" />
}

/** Balança · frutas e caixas (troca em cadeia, o mínimo). */
export function BalancaFrutasGame(_props: FaiscaAvGameProps<'balanca'>) {
  return <AvEmConstrucao nome="Balança · frutas e caixas (troca em cadeia, o mínimo)" />
}

/** Malha · a figura que cresce. */
export function MalhaGame(_props: FaiscaAvGameProps<'malha'>) {
  return <AvEmConstrucao nome="Malha · a figura que cresce" />
}

/** Colar · inventar o bloco. */
export function ColarCriarGame(_props: FaiscaAvGameProps<'colar'>) {
  return <AvEmConstrucao nome="Colar · inventar o bloco" />
}

/**
 * A figura parada do cartão de desafio (rodada 3) dos jogos deste grupo, quando o brinquedo parado
 * entregaria a resposta ou o cartão pede um desenho próprio. `null`: o cartão mostra o brinquedo parado
 * (ou é de outro grupo).
 */
export function avCardFigureA(_config: FaiscaGameConfig): ReactNode | null {
  return null
}
