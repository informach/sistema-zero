import type { GatewayResult } from './invitation'

/**
 * Trilhas por faixa (G1b, 07/12/2026): o ranking da turma. O contrato com o Members mora no core
 * (`SchoolClassRankingRequestSchema` e `SchoolClassRankingResponseSchema`); aqui ficam a porta da
 * borda, as vistas e o erro de quando o Members não responde.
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

/**
 * O ranking desligado pela escola (ou, no tablet, sem turma deste ano, ou o aluno fora do ranking
 * pela chave dos pais ou pelo padrão da faixa): nada da turma sai.
 */
export interface SchoolClassRankingOffView {
  enabled: false
}

/**
 * Uma linha do ranking. `firstName` é o apelido do crachá (`schoolBadgeNickname`: o primeiro nome
 * e a inicial do sobrenome), o mesmo nome que o mural do tablet mostra aos colegas.
 */
interface SchoolClassRankingEntryBase {
  position: number
  xp: number
  firstName: string
}

/** O tablet: sem id de ninguém; `isMe` marca a linha do próprio aluno. */
export interface SchoolClassRankingStudentEntry extends SchoolClassRankingEntryBase {
  isMe: boolean
}

/** O app Escola: a matrícula e o nome do cadastro, como na lista de alunos da turma (A3). */
export interface SchoolClassRankingStaffEntry extends SchoolClassRankingEntryBase {
  enrollmentId: string
  name: string
}

export interface SchoolClassRankingOnView<E> {
  enabled: true
  className: string
  /** O mês do ranking (`m:YYYY-MM`, São Paulo), o do Members. */
  monthKey: string
  /** Na ordem e com as posições do Members (empates dividem a posição). */
  entries: E[]
}

/** O app Escola sabe quantos alunos ficaram de fora (a escolha da família), sem saber quem. */
export interface SchoolClassRankingStaffOnView
  extends SchoolClassRankingOnView<SchoolClassRankingStaffEntry> {
  hiddenCount: number
}

export type SchoolClassRankingStudentView =
  | SchoolClassRankingOffView
  | SchoolClassRankingOnView<SchoolClassRankingStudentEntry>
export type SchoolClassRankingStaffView = SchoolClassRankingOffView | SchoolClassRankingStaffOnView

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
