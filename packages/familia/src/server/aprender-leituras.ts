import 'server-only'
import {
  type CourseNextStepEntry,
  CourseNextStepsResponseSchema,
} from '@sistemazero/core/learning-identity'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { shell } from '@/server/shell-context'

/**
 * As leituras comuns às telas de cursos (Mesa da família, lote 4), num módulo à parte: o Aprender
 * (`server/aprender.ts`) e o curso e a aula (`server/aprender-curso.ts`) não carregam um ao outro.
 */

/** Uma leitura em melhor esforço: o que lança ou não passa em `pick` vira `falhou`. */
export async function ler<R, T>(
  call: () => Promise<R>,
  pick: (result: R) => Read<T>,
): Promise<Read<T>> {
  try {
    return pick(await call())
  } catch {
    return FALHOU
  }
}

/** As anotações da pessoa em todos os cursos (`GET /members/courses/next-steps`). */
export async function readNextSteps(): Promise<Read<CourseNextStepEntry[]>> {
  return ler(
    () => shell.members.listCourseNextStepsReadonly(),
    (reply) => {
      if (reply.status !== 200) return FALHOU
      const parsed = CourseNextStepsResponseSchema.safeParse(reply.body)
      return parsed.success ? lido([...parsed.data.nextSteps]) : FALHOU
    },
  )
}
