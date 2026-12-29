'use client'

import type { FaiscaGameConfig, FaiscaGamePlay } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import {
  BalancaFrutasGame,
  CarrinhosGame,
  ColarCriarGame,
  ElevadorGame,
  FilasGame,
  MalhaGame,
} from './av-jogos-a'
import { CaminhoAvGame, ContornoGame, DominosGame, MoldurasGame, ReguaGame } from './av-jogos-b'
import {
  BandeirasGame,
  CasasAvGame,
  FotosGame,
  MoldesGame,
  NoitesGame,
  PistasPerguntasGame,
  SorteioAvGame,
  TocaAquiGame,
  VistaDeCimaGame,
} from './av-jogos-c'
import type { FaiscaRound } from './faisca-av-kit'
import type { DizerNoBalao, FaiscaGameMode } from './faisca-game-kit'

type Common = Readonly<{
  id: string
  disabled: boolean
  marks: ReadonlySet<string>
  mode: FaiscaGameMode
  onSay: DizerNoBalao
  onPlay: (play: FaiscaGamePlay) => void
  onDecide: (play: FaiscaGamePlay) => void
  round: FaiscaRound
}>

/**
 * Despacho do Faísca Avançado: as mecânicas novas e os modos novos das antigas vão para os
 * arquivos de cada grupo (`av-jogos-a/b/c.tsx`); o resto (Básico e Intermediário) devolve
 * `undefined` e segue para os componentes de sempre, que não mudam.
 */
export function faiscaAvGame(
  config: FaiscaGameConfig,
  play: FaiscaGamePlay,
  common: Common,
): ReactNode | undefined {
  // Grupo A · jogos 01–04.
  if (config.mechanic === 'ninhos' && play.mechanic === 'ninhos' && config.theme === 'carrinhos')
    return <CarrinhosGame {...common} config={config} play={play} />
  if (config.mechanic === 'filas' && play.mechanic === 'filas')
    return <FilasGame {...common} config={config} play={play} />
  if (
    config.mechanic === 'barquinho' &&
    play.mechanic === 'barquinho' &&
    config.theme === 'elevador'
  )
    return <ElevadorGame {...common} config={config} play={play} />
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca' && config.fruits)
    return <BalancaFrutasGame {...common} config={config} play={play} />
  if (config.mechanic === 'malha' && play.mechanic === 'malha')
    return <MalhaGame {...common} config={config} play={play} />
  if (config.mechanic === 'colar' && play.mechanic === 'colar' && config.create)
    return <ColarCriarGame {...common} config={config} play={play} />

  // Grupo B · jogos 05–08.
  if (config.mechanic === 'molduras' && play.mechanic === 'molduras')
    return <MoldurasGame {...common} config={config} play={play} />
  if (
    config.mechanic === 'caminho' &&
    play.mechanic === 'caminho' &&
    (config.fix || config.goal === 'todos')
  )
    return <CaminhoAvGame {...common} config={config} play={play} />
  if (config.mechanic === 'dominos' && play.mechanic === 'dominos')
    return <DominosGame {...common} config={config} play={play} />
  if (config.mechanic === 'regua' && play.mechanic === 'regua')
    return <ReguaGame {...common} config={config} play={play} />
  if (config.mechanic === 'contorno' && play.mechanic === 'contorno')
    return <ContornoGame {...common} config={config} play={play} />

  // Grupo C · jogos 09–13.
  if (config.mechanic === 'noites' && play.mechanic === 'noites')
    return <NoitesGame {...common} config={config} play={play} />
  if (config.mechanic === 'pistas' && play.mechanic === 'pistas' && config.choose)
    return <PistasPerguntasGame {...common} config={config} play={play} />
  if (
    config.mechanic === 'casas' &&
    play.mechanic === 'casas' &&
    (config.goal === 'criar' || config.mode === 'cadeiras')
  )
    return <CasasAvGame {...common} config={config} play={play} />
  if (
    config.mechanic === 'sorteio' &&
    play.mechanic === 'sorteio' &&
    (config.build || config.worst)
  )
    return <SorteioAvGame {...common} config={config} play={play} />
  if (
    config.mechanic === 'combinacoes' &&
    play.mechanic === 'combinacoes' &&
    config.theme === 'bandeiras'
  )
    return <BandeirasGame {...common} config={config} play={play} />
  if (config.mechanic === 'fotos' && play.mechanic === 'fotos')
    return <FotosGame {...common} config={config} play={play} />
  if (config.mechanic === 'tocaaqui' && play.mechanic === 'tocaaqui')
    return <TocaAquiGame {...common} config={config} play={play} />
  if (config.mechanic === 'cubos3d' && play.mechanic === 'cubos3d' && config.view)
    return <VistaDeCimaGame {...common} config={config} play={play} />
  if (config.mechanic === 'moldes' && play.mechanic === 'moldes')
    return <MoldesGame {...common} config={config} play={play} />
  return undefined
}
