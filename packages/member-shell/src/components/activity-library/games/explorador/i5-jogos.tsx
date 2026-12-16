'use client'

import { MelhorGame, melhorCartao } from './i5-melhor'
import { ViradaGame, viradaCartao } from './i5-virada'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Intermediário · acampamento 5: Tempo e extremos (I17–I18). Arquivo do agente deste acampamento: só ele
 * mexe aqui e nos `i5-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo ainda não
 * tem tela. Peças comuns do Intermediário: `PlacaConferir` (`placa-conferir.tsx`) e, do Avançado,
 * `FileiraDeAchados` e `BotaoAcheiTodos` (`../faisca-av-kit`).
 */
export const I5_JOGOS: ExploradorJogos = {
  virada: ViradaGame,
  melhor: MelhorGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const I5_FIGURAS: ExploradorFiguras = {
  virada: viradaCartao,
  melhor: melhorCartao,
}
