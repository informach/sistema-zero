'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { CaminhoAv } from './av-b-caminho'
import { cartaoFiguraB } from './av-b-cartao'
import { DominosAv } from './av-b-dominos'
import { MoldurasAv } from './av-b-molduras'
import { ContornoAv, ReguaAv } from './av-b-regua'
import type { FaiscaAvGameProps } from './faisca-av-kit'

/**
 * Faísca Avançado · grupo B: jogos 05–08 (Quantos quadrados você vê?, O programa com defeito, Dá ou não dá?, A régua quebrada).
 * Arquivo do agente do grupo B: só ele mexe aqui (ver scratchpad/PLAYER-AV.md). O despacho
 * (`av-jogos.tsx`) chama estes componentes quando a rodada é do Avançado; as props são as de
 * sempre (`FaiscaGameProps`) mais `round` (placa, jeitos achados, “Achei todos”). Cada brinquedo
 * mora no seu arquivo `av-b-*.tsx`, com o visual dos protótipos do canvas (V05–V08).
 */

/** Molduras · achar todos os quadrados. */
export function MoldurasGame(props: FaiscaAvGameProps<'molduras'>) {
  return <MoldurasAv {...props} />
}

/** Caminho · consertar uma seta e achar todos os caminhos. */
export function CaminhoAvGame(props: FaiscaAvGameProps<'caminho'>) {
  return <CaminhoAv {...props} />
}

/** Dominós · cobrir ou mostrar que não dá. */
export function DominosGame(props: FaiscaAvGameProps<'dominos'>) {
  return <DominosAv {...props} />
}

/** Régua quebrada. */
export function ReguaGame(props: FaiscaAvGameProps<'regua'>) {
  return <ReguaAv {...props} />
}

/** Contorno · a volta da formiga. */
export function ContornoGame(props: FaiscaAvGameProps<'contorno'>) {
  return <ContornoAv {...props} />
}

/**
 * A figura parada do cartão de desafio (rodada 3) dos jogos deste grupo, quando o brinquedo parado
 * entregaria a resposta ou o cartão pede um desenho próprio. `null`: o cartão mostra o brinquedo parado
 * (ou é de outro grupo).
 */
export function avCardFigureB(config: FaiscaGameConfig): ReactNode | null {
  return cartaoFiguraB(config)
}
