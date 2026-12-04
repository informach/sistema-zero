import { and, count, eq, inArray, isNotNull, isNull, max, sql } from 'drizzle-orm'
import type { CreationTool } from '../../../domain/creations/creation'
import {
  PALETTE_LIBRARY_ITEM_ID,
  PALETTE_LIBRARY_KIND,
  PALETTE_LIBRARY_TOOL,
} from '../../../domain/creations/palette-library'
import type {
  LearnerCreationsUsage,
  LearnerDeliveriesUsage,
  LearnerPensaUsage,
  ToolUsageRepository,
} from '../../../domain/ports/tool-usage-repository.port'
import type { Database } from './db'
import {
  creations,
  lessonBlocks,
  pensaExecutionEvents,
  pensaProjects,
  studioSubmissions,
} from './schema'

/**
 * Agregações de USO por aprendiz (ficha admin), sempre em LOTE (GROUP BY
 * user_id). Índices que cobrem: `pensa_projects_user_idx`,
 * `creations_user_tool_idx` e `studio_submissions_user_subject_block_uq`.
 */
export class DrizzleToolUsageRepository implements ToolUsageRepository {
  constructor(private readonly db: Database) {}

  async pensaUsageByUsers(userIds: string[]): Promise<Map<string, LearnerPensaUsage>> {
    if (userIds.length === 0) return new Map()
    const [projects, completedProjects] = await Promise.all([
      this.db
        .select({
          userId: pensaProjects.userId,
          projects: count(),
          lastActivityAt: max(pensaProjects.updatedAt),
        })
        .from(pensaProjects)
        .where(inArray(pensaProjects.userId, userIds))
        .groupBy(pensaProjects.userId),
      this.db
        .select({ userId: pensaProjects.userId, done: count() })
        .from(pensaExecutionEvents)
        .innerJoin(pensaProjects, eq(pensaExecutionEvents.projectKey, pensaProjects.id))
        .where(
          and(
            inArray(pensaProjects.userId, userIds),
            eq(pensaExecutionEvents.kind, 'project_verified'),
          ),
        )
        .groupBy(pensaProjects.userId),
    ])
    const doneBy = new Map(completedProjects.map((r) => [r.userId, r.done]))
    const out = new Map<string, LearnerPensaUsage>()
    for (const r of projects) {
      out.set(r.userId, {
        projects: r.projects,
        projectsCompleted: doneBy.get(r.userId) ?? 0,
        lastActivityAt: r.lastActivityAt ?? null,
      })
    }
    return out
  }

  async creationsUsageByUsers(
    userIds: string[],
    tool: CreationTool,
  ): Promise<Map<string, LearnerCreationsUsage>> {
    if (userIds.length === 0) return new Map()
    const rows = await this.db
      .select({
        userId: creations.userId,
        c: count(),
        lastActivityAt: max(creations.itemUpdatedAt),
      })
      .from(creations)
      // Viva E CONFIRMADA — o predicado do índice parcial `creations_usage_idx`
      // (uma reserva nunca-commitada tem `storage_ref` null e não é uma criação).
      // A biblioteca "Minhas paletas" só é especial quando a identidade
      // tool+itemId+kind é exata. Um kind isolado continua sendo criação.
      .where(
        and(
          inArray(creations.userId, userIds),
          eq(creations.tool, tool),
          isNull(creations.deletedAt),
          isNotNull(creations.storageRef),
          sql`not (
            ${creations.tool} = ${PALETTE_LIBRARY_TOOL}
            and ${creations.itemId} = ${PALETTE_LIBRARY_ITEM_ID}
            and ${creations.kind} = ${PALETTE_LIBRARY_KIND}
          )`,
        ),
      )
      .groupBy(creations.userId)
    return new Map(
      rows.map((r) => [r.userId, { count: r.c, lastActivityAt: r.lastActivityAt ?? null }]),
    )
  }

  async submissionsUsageByUsers(
    userIds: string[],
    kind: 'studio' | 'pinta' | 'molda',
  ): Promise<Map<string, LearnerDeliveriesUsage>> {
    if (userIds.length === 0) return new Map()
    // O kind AUTORITATIVO da entrega é o do BLOCO (mesma tabela p/ Estúdio, Pinta e Molda).
    const rows = await this.db
      .select({
        userId: studioSubmissions.userId,
        c: count(),
        lastActivityAt: max(studioSubmissions.submittedAt),
      })
      .from(studioSubmissions)
      .innerJoin(lessonBlocks, eq(studioSubmissions.blockId, lessonBlocks.id))
      .where(and(inArray(studioSubmissions.userId, userIds), eq(lessonBlocks.kind, kind)))
      .groupBy(studioSubmissions.userId)
    return new Map(
      rows.map((r) => [r.userId, { count: r.c, lastActivityAt: r.lastActivityAt ?? null }]),
    )
  }
}
