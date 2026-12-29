'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { BalancaFrutasView } from './av-a-balanca'
import { cartaoDoGrupoA } from './av-a-cartoes'
import { ElevadorView } from './av-a-elevador'
import { ColarCriarView, MalhaView } from './av-a-figura'
import { CarrinhosView, FilasView } from './av-a-parque'
import type { FaiscaAvGameProps } from './faisca-av-kit'

/**
 * Faísca Avançado · grupo A: jogos 01–04 (Ninguém fica de fora, O elevador da Debinha, As balanças do mercado, A figura que cresce).
 * Arquivo do agente do grupo A: só ele mexe aqui (ver scratchpad/PLAYER-AV.md). O despacho
 * (`av-jogos.tsx`) chama estes componentes quando a rodada é do Avançado; as props são as de
 * sempre (`FaiscaGameProps`) mais `round` (placa, jeitos achados, “Achei todos”). Os desenhos
 * moram nos arquivos `av-a-*.tsx`, um por protótipo do canvas.
 */

/** Ninhos · carrinhos (o mínimo de carrinhos). */
export function CarrinhosGame(props: FaiscaAvGameProps<'ninhos'>) {
  return <CarrinhosView {...props} />
}

/** Filas · ligar pares. */
export function FilasGame(props: FaiscaAvGameProps<'filas'>) {
  return <FilasView {...props} />
}

/** Barquinho · elevador (criar e voltar o filme). */
export function ElevadorGame(props: FaiscaAvGameProps<'barquinho'>) {
  return <ElevadorView {...props} />
}

/** Balança · frutas e caixas (troca em cadeia, o mínimo). */
export function BalancaFrutasGame(props: FaiscaAvGameProps<'balanca'>) {
  return <BalancaFrutasView {...props} />
}

/** Malha · a figura que cresce. */
export function MalhaGame(props: FaiscaAvGameProps<'malha'>) {
  return <MalhaView {...props} />
}

/** Colar · inventar o bloco. */
export function ColarCriarGame(props: FaiscaAvGameProps<'colar'>) {
  return <ColarCriarView {...props} />
}

/**
 * A figura parada do cartão de desafio (rodada 3) dos jogos deste grupo, quando o brinquedo parado
 * entregaria a resposta ou o cartão pede um desenho próprio. `null`: o cartão mostra o brinquedo parado
 * (ou é de outro grupo).
 */
export function avCardFigureA(config: FaiscaGameConfig): ReactNode | null {
  return cartaoDoGrupoA(config)
}
