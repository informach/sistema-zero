/**
 * Virada, lote V8: a compactação das lápides do armazenamento canônico (`learning_creations`), o
 * gêmeo de `CreationsRepository.compactTombstones` (que só conhece o V1). Só roda com a fonte das
 * criações em `canonical`: fora dela, recusa como os transportes canônicos (`legacy` com o 409 de
 * reabrir, `frozen` com o 503 da pausa) e quem chama para quieto.
 */
export interface CanonicalCreationTombstonesRepository {
  /**
   * Remove no máximo `limit` lápides apagadas antes de `cutoff` (a mesma retenção do V1), numa
   * transação, com `FOR UPDATE SKIP LOCKED` (o mesmo arrendamento do V1). Não remove nada enquanto a
   * ativação da fonte for mais nova que `activatedBefore`. Devolve quantas saíram.
   */
  compact(input: { cutoff: Date; limit: number; activatedBefore: Date }): Promise<number>
}
