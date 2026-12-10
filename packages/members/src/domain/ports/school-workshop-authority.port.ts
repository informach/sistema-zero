import type { SchoolWorkshopAction, SchoolWorkshopFormat } from '@sistemazero/core/institutions'

/**
 * Oficinas da escola E-6: a autoridade de agora de quem conduz uma turma da escola, no serviço das
 * escolas (`POST /institutions/internal/school-workshops/authority`, HMAC `members`). `null` =
 * indisponível (nunca libera).
 */
export interface SchoolWorkshopAuthoritySource {
  allows(
    institutionId: string,
    query: {
      userId: string
      action: SchoolWorkshopAction
      classId: string
      format: SchoolWorkshopFormat
    },
  ): Promise<boolean | null>
}
