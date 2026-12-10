import type { GatewayResult } from './invitation'

/**
 * Trilhas por faixa (G1b, 07/12/2026): o ranking da turma. O contrato com o Members mora no core
 * (`SchoolClassRankingRequestSchema` e `SchoolClassRankingResponseSchema`), com as vistas; aqui
 * ficam a porta da borda e o erro de quando o Members não responde.
 */

/** A borda pelo serviço: `POST /members/internal/class-ranking` (consumidor HMAC `institutions`). */
export interface SchoolClassRankingGateway {
  /**
   * 200 `{monthKey, entries, hiddenCount, viewerShown}`: só quem pode aparecer, já ordenado. No
   * tablet vai quem vê (`viewerProfileId`).
   */
  classRanking(input: {
    profileIds: readonly string[]
    viewerProfileId?: string
  }): Promise<GatewayResult>
}

// As vistas (o app Escola e o tablet) moram no core, com os schemas que as telas conferem.
export type {
  SchoolClassRankingOffView,
  SchoolClassRankingStaffEntry,
  SchoolClassRankingStaffOnView,
  SchoolClassRankingStaffView,
  SchoolClassRankingStudentEntry,
  SchoolClassRankingStudentView,
} from '@sistemazero/core/institutions'

/**
 * O Members fora do ar, lento, recusando ou com a resposta torta: o ranking fica indisponível (503
 * `CLASS_RANKING_UNAVAILABLE`), nunca uma lista vazia que finge que ninguém pontuou.
 */
export class SchoolClassRankingUnavailableError extends Error {
  constructor(message = 'O ranking da turma não abriu agora. Tente de novo daqui a pouco.') {
    super(message)
    this.name = 'SchoolClassRankingUnavailableError'
  }
}
