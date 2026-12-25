import type { FaiscaCatalogRound } from '../../src/activity-games/catalog'
import rodadas from './faisca-rodadas-antigas.json'

/**
 * Rodadas da Faísca que saíram do catálogo em 25/12/2026 (deram lugar aos assuntos do 1º ano que
 * faltavam). A mecânica delas continua no ar nas versões já publicadas e nas aulas, então os testes
 * da regra seguem com estas cópias.
 */
export const rodadaAntigaDaFaisca = (chave: keyof typeof rodadas) =>
  rodadas[chave] as unknown as FaiscaCatalogRound
