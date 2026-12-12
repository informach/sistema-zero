import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ParentLessonInvestigationsSchema } from '@sistemazero/core/learning/lesson-learner-investigations'
import { ParentLessonNotesSchema } from '@sistemazero/core/learning/lesson-learner-notes'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import { createParentReportRoute } from './parent-report-source'

/**
 * "O que contou nas aulas" no acompanhamento do Família (11/12/2026): os registros recentes do que
 * a criança escreveu ou falou na aula. Mesma sessão e mesmo transporte dos outros dados do
 * acompanhamento; a resposta de outro perfil ou fora do contrato vira indisponível.
 */
export function createParentLessonNotesRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return createParentReportRoute(session, gateway, (params: { id: string }) => {
    const profile = IdentityUuidSchema.safeParse(params.id)
    if (!profile.success) return null
    return {
      path: `/members/parents/children/${profile.data}/lesson-notes`,
      parse(body: unknown) {
        const parsed = ParentLessonNotesSchema.safeParse(body)
        return parsed.success && parsed.data.profileId === profile.data ? parsed.data : null
      },
    }
  })
}

/**
 * O diário de testes do Inventor no acompanhamento do Família (11/12/2026): os testes recentes (o
 * caso, a hipótese com o rótulo e o resultado), com a aula e a parte. Mesma sessão, mesmo transporte
 * e mesma recusa dos registros acima.
 */
export function createParentLessonInvestigationsRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return createParentReportRoute(session, gateway, (params: { id: string }) => {
    const profile = IdentityUuidSchema.safeParse(params.id)
    if (!profile.success) return null
    return {
      path: `/members/parents/children/${profile.data}/investigations`,
      parse(body: unknown) {
        const parsed = ParentLessonInvestigationsSchema.safeParse(body)
        return parsed.success && parsed.data.profileId === profile.data ? parsed.data : null
      },
    }
  })
}
