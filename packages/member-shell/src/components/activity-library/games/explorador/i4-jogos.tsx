'use client'

import { AgruparGame, agruparCartao } from './i4-agrupar'
import { CertezaGame, certezaCartao } from './i4-certeza'
import { CofreGame, cofreCartao } from './i4-cofre'
import { QuiloGame, quiloCartao } from './i4-quilo'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Intermediário · acampamento 4: Garantir e operar (I13–I16). Arquivo do agente deste
 * acampamento: só ele mexe aqui e nos `i4-*.tsx`. Os desenhos ficam nos `i4-*.tsx` (largo e em
 * retrato, como nos protótipos do canvas); as figuras dos cartões A–E também.
 */
export const I4_JOGOS: ExploradorJogos = {
  certeza: CertezaGame,
  cofre: CofreGame,
  agrupar: AgruparGame,
  quilo: QuiloGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const I4_FIGURAS: ExploradorFiguras = {
  certeza: certezaCartao,
  cofre: cofreCartao,
  agrupar: agruparCartao,
  quilo: quiloCartao,
}
