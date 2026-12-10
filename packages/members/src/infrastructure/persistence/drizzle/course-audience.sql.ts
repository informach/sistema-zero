import { eq, or, type SQL } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import { courses } from './schema'

/**
 * Jornada única (J7): o curso faz parte do público pedido nas consultas de fatos? O curso canônico
 * da Jornada (público Kids) também é do adulto, que o estuda com o próprio progresso. A mesma
 * regra de `courseMatchesAudience`, no SQL.
 */
export function courseInAudience(audience: CourseAudience): SQL {
  return audience === 'adult'
    ? (or(eq(courses.audience, 'adult'), eq(courses.origin, 'shared_journey')) as SQL)
    : eq(courses.audience, audience)
}
