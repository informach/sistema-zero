import { and, eq, or, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { AwardXpEventInput } from '../../../domain/ports/gamification-repository.port'
import type { Database } from './db'
import { xpEvents } from './schema'

/** A audiência persistida é um fato; colisão não atribui o registro antigo ao novo sujeito. */
export async function hasForeignRewardAudience(
  store: Pick<Database, 'select'>,
  userId: string,
  audience: CourseAudience,
  events: readonly Pick<AwardXpEventInput, 'sourceType' | 'sourceId'>[],
) {
  if (!events.length) return false
  const [conflict] = await store
    .select({ id: xpEvents.id })
    .from(xpEvents)
    .where(
      and(
        eq(xpEvents.userId, userId),
        sql`${xpEvents.audience} is distinct from ${audience}`,
        or(
          ...events.map((event) =>
            and(eq(xpEvents.sourceType, event.sourceType), eq(xpEvents.sourceId, event.sourceId)),
          ),
        ),
      ),
    )
    .limit(1)
  return conflict !== undefined
}
