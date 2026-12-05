import type { AccessAction, ResourceRef } from '@sistemazero/core/access-rights'
import type {
  SchoolStudentRecipientRequest,
  SchoolStudentRecipientView,
} from '@sistemazero/core/institutions'

/**
 * Lote K: quem recebeu a atividade da biblioteca no tablet, confirmado pelo serviço das escolas
 * (`POST /institutions/internal/school-student/recipient`, HMAC do consumidor `members`).
 * `'not_found'`: não recebeu (ou não está aberta, ou não é da biblioteca). `null`: não deu para
 * conferir agora (nunca libera).
 */
export interface SchoolRecipientSource {
  confirm(
    input: SchoolStudentRecipientRequest,
  ): Promise<SchoolStudentRecipientView | 'not_found' | null>
}

/** E6: os fatos da aula que o tablet da escola lê e grava para o perfil sem conta. */
export interface SchoolStudentLessonFacts {
  read(
    profileId: string,
    lessonId: string,
  ): Promise<{ completedAt: Date | null; positionSeconds: number | null }>
  savePosition(input: {
    profileId: string
    lessonId: string
    courseId: string
    seconds: number
    now: Date
  }): Promise<void>
  complete(input: {
    profileId: string
    lessonId: string
    courseId: string
    now: Date
  }): Promise<Date>
}

/**
 * E6: a vaga do aluno nesta escola cobre a Jornada (ou a biblioteca) para a ação, agora? Só as
 * fontes `institution_contract` da escola da sessão contam. A resposta traz as concessões usadas
 * (a licença da tentativa da biblioteca) e o fim da cobertura.
 */
export interface SchoolSeatAuthority {
  covers(input: {
    profileId: string
    institutionId: string
    resource: ResourceRef
    action: AccessAction
  }): Promise<{ grantIds: string[]; validUntil: Date | null } | null>
}
