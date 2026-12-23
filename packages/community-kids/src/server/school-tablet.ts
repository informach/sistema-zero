import 'server-only'
import {
  type SchoolClassRankingStudentView,
  SchoolClassRankingStudentViewSchema,
  type SchoolStudentActivityView,
} from '@sistemazero/core/institutions'
import {
  type SchoolClassRooms,
  SchoolClassRoomsSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { cache } from 'react'
import type { LessonDetailView, NativeCourseDetailView, StudyCourseDetailView } from '@/lib/types'
import { shell } from './shell-context'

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

/**
 * Trilhas por faixa (U3, prancha GE-Tablet): o ranking do mês da turma do aluno. `{enabled: false}`
 * quando a escola desligou, quando o aluno está fora do ranking (a chave da família ou o padrão da
 * faixa) ou sem turma deste ano; `null` quando a leitura não veio (nunca uma lista vazia inventada).
 */
export const readSchoolClassRanking = cache(
  async (): Promise<SchoolClassRankingStudentView | null> => {
    const response = await tablet.gatewayFetch<unknown>(
      '/institutions/school-student/class-ranking',
      {},
      { readonly: true },
    )
    if (response.status !== 200) return null
    const parsed = SchoolClassRankingStudentViewSchema.safeParse(response.body)
    return parsed.success ? parsed.data : null
  },
)

/**
 * Multiplayer na escola (23/12/2026): as salas de jogo abertas agora na turma do aluno. `{enabled:
 * false}` com o combinado da turma desligado (o cartão do Início e a página não aparecem); `null`
 * quando a leitura não veio (o cartão também não aparece).
 */
export const readSchoolClassRooms = cache(async (): Promise<SchoolClassRooms | null> => {
  const response = await tablet.gatewayFetch<unknown>(
    '/multiplayer/v1/school/class-rooms',
    {},
    { readonly: true },
  )
  if (response.status !== 200) return null
  const parsed = SchoolClassRoomsSchema.safeParse(response.body)
  return parsed.success ? parsed.data : null
})

/**
 * C2: o curso e a aula da Jornada para o player comum do tablet, pelos caminhos nativos que a borda
 * abre ao crachá (a vaga da escola decide no Members). O curso vem pelo id da atividade da escola, e
 * a aula pelo slug que o Members devolveu. Ler nunca admite o perfil nem grava nada.
 *
 * Revisão do C2: `locked` é a trava de sequência (423). O Members só a tira quando o serviço das
 * escolas confirma que a professora mandou esta aula ao aluno; a tela diz que a aula abre depois
 * das anteriores, nunca "tente de novo".
 */
export const readSchoolPlayer = cache(
  async (
    courseId: string,
    lessonId: string,
  ): Promise<
    | { state: 'ready'; course: StudyCourseDetailView; lesson: LessonDetailView }
    | { state: 'refused' | 'missing' | 'locked' | 'unavailable' }
  > => {
    const verdict = (status: number) =>
      status === 404
        ? ({ state: 'missing' } as const)
        : status === 403
          ? ({ state: 'refused' } as const)
          : status === 423
            ? ({ state: 'locked' } as const)
            : ({ state: 'unavailable' } as const)
    // A vista nativa que o `schoolDetail` do Members devolve: o tablet só abre a de estudo.
    const course = await tablet.gatewayFetch<NativeCourseDetailView>(
      `/members/courses/${courseId}`,
      {},
      { readonly: true },
    )
    if (course.status !== 200 || course.body?.viewMode !== 'study' || !course.body.slug)
      return verdict(course.status === 200 ? 502 : course.status)
    const lesson = await tablet.gatewayFetch<LessonDetailView>(
      `/members/courses/${encodeURIComponent(course.body.slug)}/lessons/${lessonId}`,
      {},
      { readonly: true },
    )
    if (lesson.status !== 200 || !lesson.body || lesson.body.id !== lessonId)
      return verdict(lesson.status === 200 ? 502 : lesson.status)
    return { state: 'ready', course: course.body, lesson: lesson.body }
  },
)
