import { DomainError } from '@sistemazero/core/errors'
import type {
  InstitutionGrade,
  InstitutionKind,
  InstitutionLinkClaim,
  InstitutionLinkRole,
  InstitutionLinkStatus,
} from '@sistemazero/core/institutions'

/**
 * De quem é o vínculo: a CONTA do adulto (quem trabalha na instituição) ou o PERFIL da criança
 * (o aluno). ⚠️ O perfil-padrão legado tem o MESMO id da conta, então toda leitura filtra pelos
 * dois campos (id e tipo), nunca só pelo id.
 */
export const INSTITUTION_LINK_SUBJECT_KINDS = ['account', 'profile'] as const
export type InstitutionLinkSubjectKind = (typeof INSTITUTION_LINK_SUBJECT_KINDS)[number]

export interface InstitutionLinkSubject {
  id: string
  kind: InstitutionLinkSubjectKind
}

/** O aluno é sempre um perfil; quem trabalha na instituição, sempre uma conta. */
export function subjectKindForRole(role: InstitutionLinkRole): InstitutionLinkSubjectKind {
  return role === 'aluno' ? 'profile' : 'account'
}

export interface InstitutionLinkRecord {
  id: string
  subjectId: string
  subjectKind: InstitutionLinkSubjectKind
  institutionId: string
  institutionKind: InstitutionKind
  role: InstitutionLinkRole
  grade: InstitutionGrade | null
  status: InstitutionLinkStatus
  startsAt: Date
  endsAt: Date | null
  createdAt: Date
  updatedAt: Date
}

/** Ativo e no prazo: `active`, já começou e não terminou. É o que entra no token. */
export function isLinkInForce(link: InstitutionLinkRecord, at: Date): boolean {
  return (
    link.status === 'active' &&
    link.startsAt.getTime() <= at.getTime() &&
    (link.endsAt === null || link.endsAt.getTime() > at.getTime())
  )
}

/** O vínculo como viaja no token (claim `inst`). */
export function toInstitutionLinkClaim(link: InstitutionLinkRecord): InstitutionLinkClaim {
  return {
    i: link.institutionId,
    k: link.institutionKind,
    r: link.role,
    ...(link.role === 'aluno' && link.grade ? { g: link.grade } : {}),
  }
}

/** Vínculo inexistente (encerrar por id). → 404 */
export class InstitutionLinkNotFoundError extends DomainError {
  readonly code = 'INSTITUTION_LINK_NOT_FOUND'
  constructor() {
    super('Vínculo não encontrado')
  }
}
