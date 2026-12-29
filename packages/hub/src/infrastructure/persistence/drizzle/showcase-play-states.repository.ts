import { and, desc, eq, inArray, isNull } from 'drizzle-orm'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import { requireHubGeneralStaff } from '../../../domain/identity/hub-general-context'
import type {
  ShowcasePlayState,
  ShowcasePlayStatesReader,
} from '../../../domain/ports/showcase-play-states.port'
import type { Database } from './db'
import { withGeneralHubOperation } from './general-subject-context'
import { channels, spaces, threads } from './schema'

/** Quantos posts por `playId`, no máximo, a fila lê (o mais recente primeiro). */
const POSTS_PER_PLAY = 4

/**
 * MP-48 (28/12/2026): o estado de revisão dos posts de vitrine pelo `playId`, na operação geral da
 * equipe (a mesma régua da fila de moderação: sessão de agora, papel da equipe e orçamento). Só o
 * Mural da plataforma: o mural da instituição é da escola, como na conferência do `/jogar`.
 */
export class DrizzleShowcasePlayStates implements ShowcasePlayStatesReader {
  constructor(private readonly db: Database) {}

  async read(
    playIds: readonly string[],
    context: HubActorIdentityContext,
  ): Promise<readonly ShowcasePlayState[]> {
    const current = requireHubGeneralStaff(context)
    const unique = [...new Set(playIds.map((id) => id.toLowerCase()))]
    if (!unique.length) return []
    return withGeneralHubOperation(this.db, current, current.identity.accountId, async (scope) => {
      await scope.budget()
      const rows = await scope.tx
        .select({
          playId: threads.playId,
          threadId: threads.id,
          status: threads.status,
          audience: spaces.audience,
          createdAt: threads.createdAt,
        })
        .from(threads)
        .innerJoin(channels, eq(channels.id, threads.channelId))
        .innerJoin(spaces, eq(spaces.id, channels.spaceId))
        .where(
          and(
            inArray(threads.playId, unique),
            eq(threads.isShowcase, true),
            isNull(spaces.institutionId),
          ),
        )
        .orderBy(desc(threads.createdAt), desc(threads.id))
        .limit(unique.length * POSTS_PER_PLAY)
      return rows.flatMap((row) =>
        row.playId
          ? [
              {
                playId: row.playId.toLowerCase(),
                threadId: row.threadId,
                status: row.status,
                audience: row.audience,
                createdAt: row.createdAt,
              },
            ]
          : [],
      )
    })
  }
}
