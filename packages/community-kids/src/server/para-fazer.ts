import type { ParaFazerView } from '@sistemazero/member-shell/lib/para-fazer'
import { readParaFazer } from '@sistemazero/member-shell/server/para-fazer'
import { listMyCourses } from './members'
import { shell } from './shell-context'

/**
 * Marco B (B3): o "Para fazer" de casa pela sessão do perfil (o BFF do member-shell, só GET). O
 * Realizador não lê as sugestões da família.
 */
export function readKidsParaFazer(opts: { withFamily: boolean }): Promise<ParaFazerView> {
  return readParaFazer((path) => shell.gateway.gatewayFetchReadonly(path), opts)
}

/**
 * Os cursos da criança por id (para abrir em casa a aula da Jornada que a escola passou). Falha =
 * mapa vazio: a atividade só não ganha o botão.
 */
export async function readMyCourseSlugs(): Promise<Map<string, string>> {
  try {
    const response = await listMyCourses()
    if (response.status !== 200 || response.body.viewMode !== 'study') return new Map()
    return new Map(response.body.courses.map((course) => [course.courseId, course.courseSlug]))
  } catch {
    return new Map()
  }
}
