import type {
  InstitutionIdentityCommand,
  InstitutionIdentityReceipt,
  InstitutionLinkRole,
} from '@sistemazero/core/institutions'
import type {
  InstitutionLinkRecord,
  InstitutionLinkSubject,
  InstitutionLinkSubjectKind,
} from '../institution-links/institution-link'

export interface FindInForceInput {
  subjectId: string
  /** Ausente: os dois tipos (ver o aviso do perfil-padrão legado em `InstitutionLinkSubjectKind`). */
  subjectKind?: InstitutionLinkSubjectKind
  institutionId: string
  role?: InstitutionLinkRole
  at: Date
}

export interface InstitutionLinkRepository {
  applySource(command: InstitutionIdentityCommand, now: Date): Promise<InstitutionIdentityReceipt>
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
  /**
   * Jornada única (J4b): a conta tem vínculo de equipe (qualquer papel que não `aluno`) ATIVO e no
   * prazo com alguma escola? Consulta direta, sem o teto de vínculos da claim `inst`.
   */
  hasInForceSchoolStaff(accountId: string, at: Date): Promise<boolean>
}
