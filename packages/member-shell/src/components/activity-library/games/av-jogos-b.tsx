'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { AvEmConstrucao, type FaiscaAvGameProps } from './faisca-av-kit'

/**
 * Faísca Avançado · grupo B: jogos 05–08 (Quantos quadrados você vê?, O programa com defeito, Dá ou não dá?, A régua quebrada).
 * Arquivo do agente do grupo B: só ele mexe aqui (ver scratchpad/PLAYER-AV.md). O despacho
 * (`av-jogos.tsx`) chama estes componentes quando a rodada é do Avançado; as props são as de
 * sempre (`FaiscaGameProps`) mais `round` (placa, jeitos achados, “Achei todos”).
 */

/** Molduras · achar todos os quadrados. */
export function MoldurasGame(_props: FaiscaAvGameProps<'molduras'>) {
  return <AvEmConstrucao nome="Molduras · achar todos os quadrados" />
}

/** Caminho · consertar uma seta e achar todos os caminhos. */
export function CaminhoAvGame(_props: FaiscaAvGameProps<'caminho'>) {
  return <AvEmConstrucao nome="Caminho · consertar uma seta e achar todos os caminhos" />
}

/** Dominós · cobrir ou mostrar que não dá. */
export function DominosGame(_props: FaiscaAvGameProps<'dominos'>) {
  return <AvEmConstrucao nome="Dominós · cobrir ou mostrar que não dá" />
}

/** Régua quebrada. */
export function ReguaGame(_props: FaiscaAvGameProps<'regua'>) {
  return <AvEmConstrucao nome="Régua quebrada" />
}

/** Contorno · a volta da formiga. */
export function ContornoGame(_props: FaiscaAvGameProps<'contorno'>) {
  return <AvEmConstrucao nome="Contorno · a volta da formiga" />
}

/**
 * A figura parada do cartão de desafio (rodada 3) dos jogos deste grupo, quando o brinquedo parado
 * entregaria a resposta ou o cartão pede um desenho próprio. `null`: o cartão mostra o brinquedo parado
 * (ou é de outro grupo).
 */
export function avCardFigureB(_config: FaiscaGameConfig): ReactNode | null {
  return null
}
