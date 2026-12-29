import type {
  AssessmentShareLinkLevel,
  RealizadorPlacementInput,
} from '@sistemazero/core/activity-learning'

/** Um link vivo do resumo do Realizador (`activity_assessment_share_links`), sem o token. */
export interface AssessmentShareLinkRow {
  readonly id: string
  readonly level: AssessmentShareLinkLevel
  readonly createdAt: Date
  readonly expiresAt: Date
}

/** O link resolvido pelo hash do token: de quem é, a tentativa e o nível. */
export interface ResolvedAssessmentShareLink {
  readonly profileId: string
  readonly attemptId: string
  readonly level: AssessmentShareLinkLevel
  readonly firstName: string | null
  readonly expiresAt: Date
}

/**
 * Os links do resumo do Realizador. O dono já foi conferido pelo serviço; o repositório confere de
 * novo, na transação, o perfil vivo e a tentativa dele, encerrada, em modo avaliação e do
 * Realizador. O token nunca chega aqui, só o SHA-256 dele.
 */
export interface AssessmentShareLinksRepository {
  live(profileId: string, attemptId: string, now: Date): Promise<readonly AssessmentShareLinkRow[]>
  create(command: {
    readonly id: string
    readonly profileId: string
    readonly attemptId: string
    readonly tokenHash: string
    readonly level: AssessmentShareLinkLevel
    readonly firstName: string | null
    readonly at: Date
    readonly expiresAt: Date
    readonly max: number
  }): Promise<AssessmentShareLinkRow>
  /** Desfaz o link; `false` quando não existe, não é dele ou já não vale. */
  revoke(profileId: string, attemptId: string, linkId: string, at: Date): Promise<boolean>
  /** O link vivo pelo hash (perfil vivo, sem a cerca da exclusão); null em qualquer outro caso. */
  resolve(tokenHash: string, now: Date): Promise<ResolvedAssessmentShareLink | null>
}

/** A sondagem do Realizador (`realizador_placements`), uma por perfil. */
export interface RealizadorPlacementRow extends RealizadorPlacementInput {
  readonly updatedAt: Date
}
export interface RealizadorPlacementsRepository {
  read(profileId: string): Promise<RealizadorPlacementRow | null>
  write(
    profileId: string,
    input: RealizadorPlacementInput,
    at: Date,
  ): Promise<RealizadorPlacementRow>
}
