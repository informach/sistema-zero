'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { BandeirasGameC, FotosGameC, TocaAquiCartaoFigura, TocaAquiGameC } from './av-c-combinar'
import { MoldesGameC, VistaCartaoFigura, VistaDeCimaGameC } from './av-c-cubos'
import { NoitesCartaoFigura, NoitesGameC } from './av-c-noites'
import { CadeirasCartaoFigura, CasasGameC, PistasGameC } from './av-c-pistas'
import { SorteioCartaoFigura, SorteioGameC } from './av-c-sorteio'
import type { FaiscaAvGameProps } from './faisca-av-kit'

/**
 * Faísca Avançado · grupo C: jogos 09–13 (Quantas noites faltam?, A pista que falta, As meias no escuro, Todas as bandeiras, Visto de cima).
 * Arquivo do agente do grupo C: só ele mexe aqui (ver scratchpad/PLAYER-AV.md). O despacho
 * (`av-jogos.tsx`) chama estes componentes quando a rodada é do Avançado; as props são as de
 * sempre (`FaiscaGameProps`) mais `round` (placa, jeitos achados, “Achei todos”).
 */

/** Noites · a faixa dos dias. */
export function NoitesGame(props: FaiscaAvGameProps<'noites'>) {
  return <NoitesGameC {...props} />
}

/** Pistas · escolher a pergunta. */
export function PistasPerguntasGame(props: FaiscaAvGameProps<'pistas'>) {
  return <PistasGameC {...props} />
}

/** Casas · dois jeitos e as cadeiras. */
export function CasasAvGame(props: FaiscaAvGameProps<'casas'>) {
  return <CasasGameC {...props} />
}

/** Sorteio · montar a caixa e o pior caso. */
export function SorteioAvGame(props: FaiscaAvGameProps<'sorteio'>) {
  return <SorteioGameC {...props} />
}

/** Combinações · todas as bandeiras. */
export function BandeirasGame(props: FaiscaAvGameProps<'combinacoes'>) {
  return <BandeirasGameC {...props} />
}

/** Fotos · as que o Zappy esqueceu. */
export function FotosGame(props: FaiscaAvGameProps<'fotos'>) {
  return <FotosGameC {...props} />
}

/** Toca-aqui. */
export function TocaAquiGame(props: FaiscaAvGameProps<'tocaaqui'>) {
  return <TocaAquiGameC {...props} />
}

/** Cubos 3D · a vista de cima. */
export function VistaDeCimaGame(props: FaiscaAvGameProps<'cubos3d'>) {
  return <VistaDeCimaGameC {...props} />
}

/** Moldes do cubo. */
export function MoldesGame(props: FaiscaAvGameProps<'moldes'>) {
  return <MoldesGameC {...props} />
}

/**
 * A figura parada do cartão de desafio (rodada 3) dos jogos deste grupo, quando o brinquedo parado
 * entregaria a resposta ou o cartão pede um desenho próprio. `null`: o cartão mostra o brinquedo parado
 * (ou é de outro grupo).
 */
export function avCardFigureC(config: FaiscaGameConfig): ReactNode | null {
  if (!config.card) return null
  if (config.mechanic === 'noites' && config.ask === 'dia')
    return <NoitesCartaoFigura ontem={config.days[config.today] ?? 0} passos={config.steps ?? 3} />
  if (config.mechanic === 'casas' && config.mode === 'cadeiras')
    return <CadeirasCartaoFigura config={config} />
  if (config.mechanic === 'sorteio' && config.worst) return <SorteioCartaoFigura config={config} />
  if (config.mechanic === 'tocaaqui') return <TocaAquiCartaoFigura people={config.people} />
  if (config.mechanic === 'cubos3d' && config.view) return <VistaCartaoFigura config={config} />
  return null
}
