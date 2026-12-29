'use client'

import { CombinarCartao, CombinarJogo } from './i2-combinar'
import { MetroCartao, MetroJogo } from './i2-metro'
import { PesquisaCartao, PesquisaJogo } from './i2-pesquisa'
import { VoltasCartao, VoltasJogo } from './i2-voltas'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Intermediário · acampamento 2: Medir e organizar (I05–I08). Arquivo do agente deste
 * acampamento: só ele mexe aqui e nos `i2-*.tsx`. Cada mecânica liga o seu componente.
 */
export const I2_JOGOS: ExploradorJogos = {
  metro: MetroJogo,
  voltas: VoltasJogo,
  combinar: CombinarJogo,
  pesquisa: PesquisaJogo,
}

/** As figuras dos cartões A–E deste acampamento. */
export const I2_FIGURAS: ExploradorFiguras = {
  metro: (config) => (config.card ? <MetroCartao config={config} /> : null),
  voltas: (config) => (config.card ? <VoltasCartao config={config} /> : null),
  combinar: (config) => (config.card ? <CombinarCartao config={config} /> : null),
  pesquisa: (config) => (config.card ? <PesquisaCartao config={config} /> : null),
}
