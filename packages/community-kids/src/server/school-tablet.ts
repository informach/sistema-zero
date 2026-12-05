import 'server-only'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { cache } from 'react'
import { shell } from './shell'

/**
 * Lote K (Sistema Zero Escola): o tablet da escola nas páginas do Kids (`/escola/*`). As leituras
 * são deduplicadas por pedido (`cache`) e somente-leitura: o render não escreve cookie (o cookie
 * vencido sai na próxima ação, no Route Handler).
 */
export const tablet = shell.schoolTablet

/** A sessão do crachá deste tablet (só a claim `school`); `null` leva de volta ao crachá. */
export const readSchoolSession = cache(() => tablet.readSession())

/** O tablet no Auth (o nome, o lugar e a escola). */
export const readSchoolDevice = cache(() => tablet.recognize())

/** O apelido do crachá desta sessão (só para a tela). */
export const readSchoolNickname = cache(async (sessionId: string) => tablet.readNickname(sessionId))

/** As atividades abertas que o aluno recebeu; `null` quando a leitura não veio. */
export const readSchoolActivities = cache(async (): Promise<SchoolStudentActivityView[] | null> => {
  const response = await tablet.gatewayFetch<{ activities?: SchoolStudentActivityView[] }>(
    '/institutions/school-student/activities',
    {},
    { readonly: true },
  )
  return response.status === 200 && Array.isArray(response.body?.activities)
    ? response.body.activities
    : null
})

/** A aula da Jornada pela vaga da escola (`status` e o corpo cru, para a página decidir). */
export const readSchoolLesson = cache(async (lessonId: string) =>
  tablet.gatewayFetch<Record<string, unknown>>(
    `/members/school-student/lessons/${lessonId}`,
    {},
    { readonly: true },
  ),
)
