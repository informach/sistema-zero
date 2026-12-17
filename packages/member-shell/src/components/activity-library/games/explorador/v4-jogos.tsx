'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { PiorcasoGame, piorcasoCartao } from './v4-piorcaso'
import { ProvarGame, provarCartao } from './v4-provar'
import { RestoGame, restoCartao } from './v4-resto'
import { UnidadeGame, unidadeCartao } from './v4-unidade'

/**
 * Explorador Avançado · acampamento 4: Garantir e operar (V13–V16). Arquivo do agente deste acampamento: só
 * ele mexe aqui e nos `v4-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo
 * ainda não tem tela. Peças comuns do Avançado: `PlacaConferir` com os rótulos da placa
 * (`placa-conferir.tsx`: “Vale sempre” / “Não vale”) e `PainelPorque` (`porque.tsx`).
 */
export const V4_JOGOS: ExploradorJogos = {
  piorcaso: PiorcasoGame,
  provar: ProvarGame,
  resto: RestoGame,
  unidade: UnidadeGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const V4_FIGURAS: ExploradorFiguras = {
  piorcaso: piorcasoCartao,
  provar: provarCartao,
  resto: restoCartao,
  unidade: unidadeCartao,
}
