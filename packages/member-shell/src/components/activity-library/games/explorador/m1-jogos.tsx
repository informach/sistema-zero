'use client'

import { FigurinhasCartao, FigurinhasView } from './m1-figurinhas'
import { FormasCartao, FormasView } from './m1-formas'
import { HistoriaCartao, HistoriaView } from './m1-historia'
import { TremCartao, TremView } from './m1-trem'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Básico · acampamento 1. Arquivo do agente deste acampamento: só ele mexe aqui e nos
 * `m1-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo ainda não tem tela.
 */
export const M1_JOGOS: ExploradorJogos = {
  figurinhas: FigurinhasView,
  trem: TremView,
  formas: FormasView,
  historia: HistoriaView,
}

/** As figuras dos cartões A–E deste acampamento. */
export const M1_FIGURAS: ExploradorFiguras = {
  figurinhas: (config) =>
    config.card ? (
      <FigurinhasCartao envelopes={config.full ?? 0} soltas={config.loose ?? 0} />
    ) : null,
  trem: (config) =>
    config.card && config.given ? (
      <TremCartao given={config.given} cars={config.cars ?? 12} />
    ) : null,
  formas: (config) => (config.card && config.model ? <FormasCartao model={config.model} /> : null),
  historia: (config) =>
    config.card && config.total !== undefined ? (
      <HistoriaCartao total={config.total} loose={config.loose ?? 0} boxes={config.boxes ?? 2} />
    ) : null,
}
