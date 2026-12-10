import 'server-only'
import type { LessonDetailView, NativeCourseDetailView } from '@sistemazero/member-shell/lib/types'
import { openLessonIds } from '@/lib/escola-course'
import { shell } from './shell-context'

/**
 * A4: o curso e a aula que a professora abre no Escola, de Server Component
 * (`gatewayFetchReadonly`, sem renovar o token: o proxy já renovou). As mesmas rotas do Members que
 * o Família lê (`/members/courses/:slug` e `/members/courses/:slug/lessons/:id`, com
 * `audience=adult`): quem decide é o Members, pelo app atestado (`x-auth-app: escola`), pelo
 * vínculo de equipe e pela licença do professor. A página precisa do status e do corpo como vieram
 * (409 do endereço movido, 423 da trava), então a leitura não interpreta nada além da forma.
 */
export interface CourseRead<T> {
  status: number
  body: T | null
  /** O corpo cru, para o 409 `COURSE_MOVED` e o 423 da trava. */
  raw: unknown
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,159}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isCourseSlug = (value: string) => SLUG.test(value)
export const isLessonId = (value: string) => UUID.test(value)

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

async function read<T>(
  path: string,
  shape: (body: Record<string, unknown>) => boolean,
): Promise<CourseRead<T>> {
  try {
    const res = await shell.gateway.gatewayFetchReadonly<unknown>(path, {
      query: { audience: 'adult' },
    })
    if (res.status !== 200) return { status: res.status, body: null, raw: res.body }
    return isObject(res.body) && shape(res.body)
      ? { status: 200, body: res.body as T, raw: res.body }
      : { status: 502, body: null, raw: res.body }
  } catch {
    return { status: 503, body: null, raw: null }
  }
}

/** O curso com os módulos, as aulas, o progresso da conta e a trava de cada aula. */
export function readCourse(slug: string): Promise<CourseRead<NativeCourseDetailView>> {
  return read<NativeCourseDetailView>(
    `/members/courses/${encodeURIComponent(slug)}`,
    (body) =>
      (body.viewMode === 'study' || body.viewMode === 'content_preview') &&
      typeof body.slug === 'string' &&
      Array.isArray(body.modules),
  )
}

/** A aula com os blocos, as partes, a posição do vídeo e o progresso da conta. */
export function readLesson(slug: string, lessonId: string): Promise<CourseRead<LessonDetailView>> {
  return read<LessonDetailView>(
    `/members/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`,
    (body) => typeof body.id === 'string' && Array.isArray(body.blocks),
  )
}

/**
 * Revisão da A4: as aulas que abrem para a conta agora, nos cursos pedidos (uma leitura do curso por
 * slug, a mesma da página do curso, com a trava de cada aula). O P1 e o P4 só levam à aula que está
 * aqui; o curso que não abre (403, 423) ou não carregou não entra, e o botão leva ao curso.
 */
export async function readOpenLessons(slugs: readonly string[]): Promise<string[]> {
  const reads = await Promise.all(
    [...new Set(slugs)].filter(isCourseSlug).map((slug) => readCourse(slug)),
  )
  return reads.flatMap((read) => (read.status === 200 && read.body ? openLessonIds(read.body) : []))
}
