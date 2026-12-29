/**
 * Artes prontas da Cena Viva: os personagens e cenários do palco. Desde 15/12/2026 (proposta
 * "Pensa Faísca") o desenho mora em `@sistemazero/core/cena-art`, porque o quadro da Faísca no
 * Pensa desenha as mesmas figuras e o plano da criança vira cena com o mesmo `pronta:<id>`.
 * Este módulo só reexporta: os imports da extensão continuam iguais.
 *
 * Módulo puro: o catálogo do servidor e o motor do palco importam sem o editor.
 */
export {
  CENA_READY_ART,
  type CenaReadyArt,
  type CenaReadyKind,
  cenaReadyArt,
  cenaReadyArtById,
  cenaReadyArtOfKind,
  svgDataUrl,
} from '@sistemazero/core/cena-art'
// O Zappy da criação nova (16/12/2026): fora das artes prontas, porque não entra no motor.
export {
  CENA_ZAPPY_FRAME,
  CENA_ZAPPY_MODEL_SHA,
  CENA_ZAPPY_POSES,
  CENA_ZAPPY_SHEET,
  isCenaZappyModel,
} from './zappyArt'
