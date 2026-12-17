'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { figuraMetade, MetadeGame } from './v3-metade'
import { figuraPraca, PracaGame } from './v3-praca'
import { figuraToques, ToquesGame } from './v3-toques'
import { figuraTriplo, TriploGame } from './v3-triplo'

/**
 * Explorador Avançado · acampamento 3: Igualdades e caminhos (V09–V12). Arquivo do agente deste acampamento: só
 * ele mexe aqui e nos `v3-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo
 * ainda não tem tela. Peças comuns do Avançado: `PlacaConferir` com os rótulos da placa
 * (`placa-conferir.tsx`: “Vale sempre” / “Não vale”) e `PainelPorque` (`porque.tsx`).
 */
export const V3_JOGOS: ExploradorJogos = {
  triplo: TriploGame,
  praca: PracaGame,
  metade: MetadeGame,
  toques: ToquesGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const V3_FIGURAS: ExploradorFiguras = {
  triplo: figuraTriplo,
  praca: figuraPraca,
  metade: figuraMetade,
  toques: figuraToques,
}
