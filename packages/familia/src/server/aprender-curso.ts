import 'server-only'
import { CourseNextStepResponseSchema } from '@sistemazero/core/learning-identity'
import { movedCourseFromBody } from '@sistemazero/member-shell/lib/course-view'
import type { CourseContentPreviewView } from '@sistemazero/member-shell/lib/types'
import { type AnotacoesDaAula, anotacoesDoCurso, type CursoData } from '@/lib/aprender-cursos'
import { coberturaCurso } from '@/lib/cobertura-curso'
import { getEnv } from '@/lib/env'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { ler, readNextSteps } from '@/server/aprender-leituras'
import { courseReads } from '@/server/course-reads'
import { getAvatarReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

/**
 * As leituras do curso e da aula (Mesa da família, lote 4), à parte de `server/aprender.ts` para a
 * página do Aprender não carregar a leitura do curso (`course-reads`).
 */

export type CursoRead =
  | { kind: 'curso'; data: CursoData }
  | { kind: 'previa'; course: CourseContentPreviewView }
  | { kind: 'mudou'; slug: string }
  | { kind: 'nao-encontrado' }

/**
 * O curso (prancha Curso): o detalhe (obrigatório), e em paralelo a lista (o "Na minha lista"), a
 * anotação do curso e a foto de quem avalia. A prévia da equipe não lê nada da pessoa.
 */
export async function readCurso(slug: string): Promise<CursoRead> {
  const [{ result, parents }, session] = await Promise.all([courseReads.course(slug), getSession()])
  if (result.status === 404 || result.status === 403) return { kind: 'nao-encontrado' }
  // Jornada única (J7): a cópia antiga `-adulto` mudou para o curso da Jornada.
  const moved = result.status === 409 ? movedCourseFromBody(result.body) : null
  if (moved) return { kind: 'mudou', slug: moved.courseSlug }
  if (result.status !== 200 || !result.body) throw new Error('Falha ao carregar o curso')
  const course = result.body
  if (course.viewMode === 'content_preview') return { kind: 'previa', course }
  if (course.viewMode !== 'study') throw new Error('Resposta de curso inválida.')

  const [avatar, saved, nota] = await Promise.all([
    getAvatarReadonly().catch(() => null),
    ler(
      () => shell.members.listSavedCoursesReadonly(),
      (reply) =>
        reply.status === 200 && Array.isArray(reply.body?.courses)
          ? lido(reply.body.courses.some((item) => item.courseId === course.id))
          : FALHOU,
    ),
    ler(
      () => shell.members.getCourseNextStepReadonly(course.slug),
      (reply) => {
        if (reply.status !== 200) return FALHOU
        const parsed = CourseNextStepResponseSchema.safeParse(reply.body)
        if (!parsed.success) return FALHOU
        const step = parsed.data.nextStep
        return lido(step ? { text: step.text, lessonId: step.lessonId } : null)
      },
    ),
  ])
  return {
    kind: 'curso',
    data: {
      course,
      parents,
      // Sem o id do curso (members antigo) não dá para dizer se está na lista.
      saved: saved.state === 'ok' && course.id ? saved.value : null,
      nota,
      viewer: {
        firstName: session?.firstName ?? null,
        lastName: session?.lastName ?? null,
        email: session?.email ?? null,
        avatarUrl: avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null,
      },
      shareUrl: course.salesPageUrl ?? getEnv().FUNNEL_URL ?? null,
      accessPeriod: coberturaCurso(course),
    },
  }
}

/**
 * As duas anotações do curso que a aula mostra ("Parar e anotar onde parei" e "Leve uma ideia para
 * casa"), da lista da pessoa. A falha vira `falhou` (o cartão avisa e não finge vazio).
 */
export async function readAnotacoesDaAula(course: {
  id?: string
  slug: string
}): Promise<Read<AnotacoesDaAula>> {
  const notes = await readNextSteps()
  if (notes.state !== 'ok') return FALHOU
  return lido(anotacoesDoCurso(notes.value, { courseId: course.id, courseSlug: course.slug }))
}
