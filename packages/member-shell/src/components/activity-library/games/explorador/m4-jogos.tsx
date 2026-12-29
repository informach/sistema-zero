'use client'

import { BandejasGame, bandejasFigura } from './m4-bandejas'
import { CodigoGame, codigoFigura } from './m4-codigo'
import { JarrasGame, jarrasFigura } from './m4-jarras'
import { SemOlharGame, semolharFigura } from './m4-semolhar'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Básico · acampamento 4 (“Garantir e operar”, laranja): E13 Tirar sem olhar, E14 O
 * código dos símbolos, E15 As caixas da fábrica e E16 A unidade importa. Os desenhos ficam nos
 * `m4-*.tsx`; as figuras dos cartões A–E são as do protótipo (o brinquedo só aparece no “Testar”).
 */
export const M4_JOGOS: ExploradorJogos = {
  semolhar: SemOlharGame,
  codigo: CodigoGame,
  bandejas: BandejasGame,
  jarras: JarrasGame,
}

/** As figuras dos cartões A–E deste acampamento (só a rodada do cartão chega aqui com `card`). */
export const M4_FIGURAS: ExploradorFiguras = {
  semolhar: (config) => (config.card ? semolharFigura(config) : null),
  codigo: (config) => (config.card ? codigoFigura(config) : null),
  bandejas: (config) => (config.card ? bandejasFigura(config) : null),
  jarras: (config) => (config.card ? jarrasFigura(config) : null),
}
