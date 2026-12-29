import type { FaiscaCatalogRound } from '../../src/activity-games/catalog'
import rodadas from './explorador-rodadas-antigas.json'

/**
 * Rodadas do Explorador que saíram do catálogo em 25/12/2026 (deram lugar ao conteúdo do ano que
 * faltava). A mecânica delas continua no ar nas versões já publicadas e nas aulas, então os testes
 * da regra seguem com estas cópias.
 */
export const rodadaAntiga = (chave: keyof typeof rodadas) =>
  rodadas[chave] as unknown as FaiscaCatalogRound

/** As mecânicas de um jogo: a da parada ou, numa rodada, o quadro do conteúdo do ano. */
export const mecanicasDaParada = (
  rodadasDoJogo: readonly FaiscaCatalogRound[],
  daParada: string | undefined,
) =>
  rodadasDoJogo.some(({ config }) => config.mechanic === daParada) &&
  rodadasDoJogo.every(({ config }) => [daParada, 'aula_exp_ano'].includes(config.mechanic))

/** O passo de cada rodada (objeto, desenho, brinquedo); o quadro do conteúdo do ano não tem. */
export const passosDasRodadas = (rodadasDoJogo: readonly FaiscaCatalogRound[]) =>
  rodadasDoJogo.map(({ config }, i) =>
    'stage' in config ? config.stage : ['objeto', 'desenho', 'brinquedo'][i],
  )
