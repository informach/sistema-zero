'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { AvEmConstrucao, type FaiscaAvGameProps } from './faisca-av-kit'

/**
 * Faísca Avançado · grupo C: jogos 09–13 (Quantas noites faltam?, A pista que falta, As meias no escuro, Todas as bandeiras, Visto de cima).
 * Arquivo do agente do grupo C: só ele mexe aqui (ver scratchpad/PLAYER-AV.md). O despacho
 * (`av-jogos.tsx`) chama estes componentes quando a rodada é do Avançado; as props são as de
 * sempre (`FaiscaGameProps`) mais `round` (placa, jeitos achados, “Achei todos”).
 */

/** Noites · a faixa dos dias. */
export function NoitesGame(_props: FaiscaAvGameProps<'noites'>) {
  return <AvEmConstrucao nome="Noites · a faixa dos dias" />
}

/** Pistas · escolher a pergunta. */
export function PistasPerguntasGame(_props: FaiscaAvGameProps<'pistas'>) {
  return <AvEmConstrucao nome="Pistas · escolher a pergunta" />
}

/** Casas · dois jeitos e as cadeiras. */
export function CasasAvGame(_props: FaiscaAvGameProps<'casas'>) {
  return <AvEmConstrucao nome="Casas · dois jeitos e as cadeiras" />
}

/** Sorteio · montar a caixa e o pior caso. */
export function SorteioAvGame(_props: FaiscaAvGameProps<'sorteio'>) {
  return <AvEmConstrucao nome="Sorteio · montar a caixa e o pior caso" />
}

/** Combinações · todas as bandeiras. */
export function BandeirasGame(_props: FaiscaAvGameProps<'combinacoes'>) {
  return <AvEmConstrucao nome="Combinações · todas as bandeiras" />
}

/** Fotos · as que o Zappy esqueceu. */
export function FotosGame(_props: FaiscaAvGameProps<'fotos'>) {
  return <AvEmConstrucao nome="Fotos · as que o Zappy esqueceu" />
}

/** Toca-aqui. */
export function TocaAquiGame(_props: FaiscaAvGameProps<'tocaaqui'>) {
  return <AvEmConstrucao nome="Toca-aqui" />
}

/** Cubos 3D · a vista de cima. */
export function VistaDeCimaGame(_props: FaiscaAvGameProps<'cubos3d'>) {
  return <AvEmConstrucao nome="Cubos 3D · a vista de cima" />
}

/** Moldes do cubo. */
export function MoldesGame(_props: FaiscaAvGameProps<'moldes'>) {
  return <AvEmConstrucao nome="Moldes do cubo" />
}

/**
 * A figura parada do cartão de desafio (rodada 3) dos jogos deste grupo, quando o brinquedo parado
 * entregaria a resposta ou o cartão pede um desenho próprio. `null`: o cartão mostra o brinquedo parado
 * (ou é de outro grupo).
 */
export function avCardFigureC(_config: FaiscaGameConfig): ReactNode | null {
  return null
}
