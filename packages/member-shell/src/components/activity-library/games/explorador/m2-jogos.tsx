'use client'

import { AlbumCartao, AlbumJogo } from './m2-album'
import { FitasCartao, FitasJogo } from './m2-fitas'
import { GraficoCartao, GraficoJogo } from './m2-grafico'
import { RoboCartao, RoboJogo } from './m2-robo'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Básico · acampamento 2. Arquivo do agente deste acampamento: só ele mexe aqui e nos
 * `m2-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo ainda não tem tela.
 */
export const M2_JOGOS: ExploradorJogos = {
  fitas: FitasJogo,
  robo: RoboJogo,
  album: AlbumJogo,
  grafico: GraficoJogo,
}

/** As figuras dos cartões A–E deste acampamento. */
export const M2_FIGURAS: ExploradorFiguras = {
  fitas: (config) => (config.card ? <FitasCartao config={config} /> : null),
  robo: (config) => (config.card ? <RoboCartao config={config} /> : null),
  album: (config) => (config.card ? <AlbumCartao config={config} /> : null),
  grafico: (config) => (config.card ? <GraficoCartao config={config} /> : null),
}
