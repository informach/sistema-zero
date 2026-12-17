'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { DiasdatasGame, diasdatasCartao } from './v5-diasdatas'
import { PerimetroGame, perimetroCartao } from './v5-perimetro'

/**
 * Explorador Avançado · acampamento 5: Tempo e extremos (V17–V18). Arquivo do agente deste acampamento: só
 * ele mexe aqui e nos `v5-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo
 * ainda não tem tela. Peças comuns do Avançado: `PlacaConferir` com os rótulos da placa
 * (`placa-conferir.tsx`: “Vale sempre” / “Não vale”) e `PainelPorque` (`porque.tsx`).
 */
export const V5_JOGOS: ExploradorJogos = {
  diasdatas: DiasdatasGame,
  perimetro: PerimetroGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const V5_FIGURAS: ExploradorFiguras = {
  diasdatas: diasdatasCartao,
  perimetro: perimetroCartao,
}
