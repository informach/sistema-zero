'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { ColarCartao, ColarView } from './v1-colar'
import { CubosCartao, CubosView } from './v1-cubos'
import { FilaCartao, FilaView } from './v1-fila'
import { NaoFaltaCartao, NaoFaltaView } from './v1-naofalta'

/**
 * Explorador Avançado · acampamento 1: Contar, comparar e transformar (V01–V04). Arquivo do
 * agente deste acampamento: só ele mexe aqui e nos `v1-*.tsx`. Cada mecânica liga o seu
 * componente (desenho largo e em pé, do protótipo do canvas). Peças comuns do Avançado:
 * `PlacaConferir` com os rótulos da placa (`placa-conferir.tsx`: “Vale sempre” / “Não vale”),
 * `PainelPorque` (`porque.tsx`) e as do acampamento em `v1-pecas.tsx`.
 */
export const V1_JOGOS: ExploradorJogos = {
  naofalta: NaoFaltaView,
  meucolar: ColarView,
  menoscubos: CubosView,
  duasvezes: FilaView,
}

/** As figuras dos cartões A–E deste acampamento. */
export const V1_FIGURAS: ExploradorFiguras = {
  naofalta: (config) =>
    config.card && config.digits ? <NaoFaltaCartao digits={config.digits} /> : null,
  meucolar: (config) =>
    config.card && config.padrao && config.janela ? (
      <ColarCartao padrao={config.padrao} janela={config.janela} />
    ) : null,
  menoscubos: (config) =>
    config.card && config.pecas ? <CubosCartao pecas={config.pecas} /> : null,
  duasvezes: (config) =>
    config.card && config.lugar && config.direita ? (
      <FilaCartao lugar={config.lugar} direita={config.direita} />
    ) : null,
}
