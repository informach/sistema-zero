import type {
  InstitutionGrade,
  InstitutionKind,
  InstitutionLinkRole,
} from '@sistemazero/core/institutions'
import type {
  InstitutionLinkRecord,
  InstitutionLinkSubject,
  InstitutionLinkSubjectKind,
} from '../institution-links/institution-link'

/** Gravar: cria ou atualiza o vínculo NÃO encerrado do mesmo sujeito, instituição e papel. */
export interface SaveInstitutionLinkInput {
  /** Usado só quando cria (o atualizado conserva o seu). */
  id: string
  subjectId: string
  subjectKind: InstitutionLinkSubjectKind
  institutionId: string
  institutionKind: InstitutionKind
  role: InstitutionLinkRole
  /** Ausente: ao criar `null`; ao atualizar, o gravado continua. `null` apaga. */
  grade?: InstitutionGrade | null
  /** Ausente: ao criar `active`; ao atualizar, o gravado continua. */
  status?: 'pending' | 'active'
  /** Ausente: ao criar vale `now`; ao atualizar, o início gravado continua. */
  startsAt?: Date
  /** Ausente: ao criar sem fim; ao atualizar, o fim gravado continua. `null` tira o fim. */
  endsAt?: Date | null
  now: Date
}

export interface FindInForceInput {
  subjectId: string
  /** Ausente: os dois tipos (ver o aviso do perfil-padrão legado em `InstitutionLinkSubjectKind`). */
  subjectKind?: InstitutionLinkSubjectKind
  institutionId: string
  role?: InstitutionLinkRole
  at: Date
}

export interface InstitutionLinkRepository {
  /**
   * Os vínculos ATIVOS e no prazo do sujeito (`status = 'active'`, `starts_at <= at`, `ends_at`
   * nulo ou depois de `at`), do mais antigo ao mais novo, no máximo `limit`. Lido em toda
   * emissão de token.
   */
  listInForce(
    subject: InstitutionLinkSubject,
    at: Date,
    limit: number,
  ): Promise<InstitutionLinkRecord[]>
  /** Os ativos e no prazo de um sujeito numa instituição (checar na hora). */
  findInForce(input: FindInForceInput): Promise<InstitutionLinkRecord[]>
  save(input: SaveInstitutionLinkInput): Promise<{ link: InstitutionLinkRecord; created: boolean }>
  /**
   * Encerra (`status = 'ended'`, `ends_at = at`). Idempotente: o já encerrado volta como está.
   * `null` = o id não existe.
   */
  end(id: string, at: Date): Promise<InstitutionLinkRecord | null>
}
