'use client'

import { DoisPassosCartao, DoisPassosView } from './i1-doispassos'
import { FabricaCartao, FabricaView } from './i1-fabrica'
import { TunelCartao, TunelView } from './i1-tunel'
import { VistasCartao, VistasView } from './i1-vistas'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Intermediário · acampamento 1: Contar, comparar e transformar (I01–I04). Arquivo do
 * agente deste acampamento: só ele mexe aqui e nos `i1-*.tsx`. Cada mecânica liga o seu
 * componente (desenho largo e em pé, do protótipo do canvas). Peças comuns do Intermediário:
 * `PlacaConferir` (`placa-conferir.tsx`) e as do acampamento em `i1-pecas.tsx`.
 */
export const I1_JOGOS: ExploradorJogos = {
  centenas: FabricaView,
  tunel: TunelView,
  vistas: VistasView,
  doispassos: DoisPassosView,
}

/** As figuras dos cartões A–E deste acampamento. */
export const I1_FIGURAS: ExploradorFiguras = {
  centenas: (config) =>
    config.card && config.digits ? <FabricaCartao digits={config.digits} /> : null,
  tunel: (config) =>
    config.card && config.pattern ? (
      <TunelCartao
        pattern={config.pattern}
        shown={config.shown ?? 6}
        ask={config.ask ?? 'quadrado'}
        tampados={config.card.options.flatMap((option) =>
          option.kind === 'numero' ? [option.value] : [],
        )}
      />
    ) : null,
  vistas: (config) => (config.card && config.plan ? <VistasCartao plan={config.plan} /> : null),
  doispassos: (config) =>
    config.card && config.boxes && config.total ? (
      <DoisPassosCartao boxes={config.boxes} loose={config.loose ?? 0} total={config.total} />
    ) : null,
}
