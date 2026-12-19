import {
  type AssessmentShareLinkLevel,
  REALIZADOR_SIMULADO_FAMILY_PREFIX,
  type RealizadorPlacementInput,
} from '@sistemazero/core/activity-learning'
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm'
import { attemptErrors } from '../../../domain/activity-attempts/attempt'
import { AssessmentShareLinksLimitError } from '../../../domain/activity-attempts/realizador-summary.errors'
import type {
  AssessmentShareLinkRow,
  AssessmentShareLinksRepository,
  RealizadorPlacementRow,
  RealizadorPlacementsRepository,
  ResolvedAssessmentShareLink,
} from '../../../domain/ports/realizador-summary.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import type { Database } from './db'
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { withPrivateLearningStorage } from './private-learning-storage'
import { activityAssessmentShareLinks, activityAttempts, realizadorPlacements } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

const linkColumns = {
  id: activityAssessmentShareLinks.id,
  level: activityAssessmentShareLinks.level,
  createdAt: activityAssessmentShareLinks.createdAt,
  expiresAt: activityAssessmentShareLinks.expiresAt,
}
const asRow = (row: {
  id: string
  level: string
  createdAt: Date
  expiresAt: Date
}): AssessmentShareLinkRow => ({ ...row, level: row.level as AssessmentShareLinkLevel })

/** A tentativa é uma prova do Realizador (pela família da revisão fixada). */
const realizadorAttempt = sql<boolean>`exists (select 1 from members.activity_revisions r
  cross join lateral jsonb_array_elements(r.content->'variants') v
  cross join lateral jsonb_array_elements(v->'steps') s
  where r.id=${activityAttempts.revisionId} and v->>'id'=${activityAttempts.variantId}::text
    and starts_with(s->'learning'->>'problemFamilyKey', ${REALIZADOR_SIMULADO_FAMILY_PREFIX}))`

/** O perfil está vivo: sem a cerca da exclusão e sem `deleted_at`. */
async function liveProfile(tx: Tx, profileId: string) {
  if (await hasLearnerProfileErasureFence(tx, profileId, async () => {})) return false
  const [profile] = await tx
    .select({ deletedAt: canonicalLearnerProfiles.deletedAt })
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, profileId))
    .limit(1)
  return !profile?.deletedAt
}

/**
 * Os links do resumo do Realizador (19/12/2026, migration 0344). Criar é uma transação: o perfil
 * vivo, a tentativa travada `for share` (dela, encerrada, prova do Realizador) e o teto de links
 * vivos. Guarda só o hash do token.
 */
export class DrizzleAssessmentShareLinksRepository implements AssessmentShareLinksRepository {
  constructor(private readonly db: Database) {}

  live(profileId: string, attemptId: string, now: Date) {
    return withPrivateLearningStorage(async () => {
      const rows = await this.db
        .select(linkColumns)
        .from(activityAssessmentShareLinks)
        .where(
          and(
            eq(activityAssessmentShareLinks.profileId, profileId),
            eq(activityAssessmentShareLinks.attemptId, attemptId),
            isNull(activityAssessmentShareLinks.revokedAt),
            gt(activityAssessmentShareLinks.expiresAt, now),
          ),
        )
        .orderBy(asc(activityAssessmentShareLinks.createdAt))
      return rows.map(asRow)
    })
  }

  create(command: Parameters<AssessmentShareLinksRepository['create']>[0]) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('lock_timeout', '3000ms', true)`)
        if (!(await liveProfile(tx, command.profileId))) throw attemptErrors.notFound()
        const [attempt] = await tx
          .select({
            profileId: activityAttempts.profileId,
            state: activityAttempts.state,
            mode: sql<string | null>`${activityAttempts.policy}->>'interactionMode'`,
            realizador: realizadorAttempt,
          })
          .from(activityAttempts)
          .where(eq(activityAttempts.id, command.attemptId))
          .limit(1)
          .for('share')
        if (
          !attempt ||
          attempt.profileId !== command.profileId ||
          attempt.state !== 'completed' ||
          attempt.mode !== 'assessment' ||
          !attempt.realizador
        )
          throw attemptErrors.notFound()
        const [count] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(activityAssessmentShareLinks)
          .where(
            and(
              eq(activityAssessmentShareLinks.attemptId, command.attemptId),
              isNull(activityAssessmentShareLinks.revokedAt),
              gt(activityAssessmentShareLinks.expiresAt, command.at),
            ),
          )
        if ((count?.n ?? 0) >= command.max) throw new AssessmentShareLinksLimitError()
        const [row] = await tx
          .insert(activityAssessmentShareLinks)
          .values({
            id: command.id,
            attemptId: command.attemptId,
            profileId: command.profileId,
            tokenHash: command.tokenHash,
            level: command.level,
            firstName: command.firstName,
            createdAt: command.at,
            expiresAt: command.expiresAt,
          })
          .returning(linkColumns)
        if (!row) throw attemptErrors.notFound()
        return asRow(row)
      }),
    )
  }

  revoke(profileId: string, attemptId: string, linkId: string, at: Date) {
    return withPrivateLearningStorage(async () => {
      const rows = await this.db
        .update(activityAssessmentShareLinks)
        .set({ revokedAt: at })
        .where(
          and(
            eq(activityAssessmentShareLinks.id, linkId),
            eq(activityAssessmentShareLinks.profileId, profileId),
            eq(activityAssessmentShareLinks.attemptId, attemptId),
            isNull(activityAssessmentShareLinks.revokedAt),
            gt(activityAssessmentShareLinks.expiresAt, at),
          ),
        )
        .returning({ id: activityAssessmentShareLinks.id })
      return rows.length > 0
    })
  }

  resolve(tokenHash: string, now: Date) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx): Promise<ResolvedAssessmentShareLink | null> => {
          const [row] = await tx
            .select({
              profileId: activityAssessmentShareLinks.profileId,
              attemptId: activityAssessmentShareLinks.attemptId,
              level: activityAssessmentShareLinks.level,
              firstName: activityAssessmentShareLinks.firstName,
              expiresAt: activityAssessmentShareLinks.expiresAt,
            })
            .from(activityAssessmentShareLinks)
            .where(
              and(
                eq(activityAssessmentShareLinks.tokenHash, tokenHash),
                isNull(activityAssessmentShareLinks.revokedAt),
                gt(activityAssessmentShareLinks.expiresAt, now),
              ),
            )
            .limit(1)
          if (!row || !(await liveProfile(tx, row.profileId))) return null
          return { ...row, level: row.level as AssessmentShareLinkLevel }
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }

  /** Uma leitura só de leitura para a página pública do link (sem sessão de estudo). */
  inPublicRead<T>(work: (tx: Tx, budget: () => Promise<void>) => Promise<T>): Promise<T> {
    return withPrivateLearningStorage(() =>
      this.db.transaction((tx) => work(tx, async () => {}), {
        isolationLevel: 'repeatable read',
        accessMode: 'read only',
      }),
    )
  }
}

const placementColumns = {
  objective: realizadorPlacements.objective,
  suggested: realizadorPlacements.suggested,
  chosen: realizadorPlacements.chosen,
  updatedAt: realizadorPlacements.updatedAt,
}

/** A sondagem do Realizador (0344): o objetivo, a sugestão e a escolha; nunca as respostas. */
export class DrizzleRealizadorPlacementsRepository implements RealizadorPlacementsRepository {
  constructor(private readonly db: Database) {}

  read(profileId: string) {
    return withPrivateLearningStorage(async () => {
      const [row] = await this.db
        .select(placementColumns)
        .from(realizadorPlacements)
        .where(eq(realizadorPlacements.profileId, profileId))
        .limit(1)
      return (row as RealizadorPlacementRow | undefined) ?? null
    })
  }

  write(profileId: string, input: RealizadorPlacementInput, at: Date) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        if (!(await liveProfile(tx, profileId))) throw attemptErrors.notFound()
        const values = { ...input, updatedAt: at }
        const [row] = await tx
          .insert(realizadorPlacements)
          .values({ profileId, ...values })
          .onConflictDoUpdate({ target: realizadorPlacements.profileId, set: values })
          .returning(placementColumns)
        if (!row) throw attemptErrors.notFound()
        return row as RealizadorPlacementRow
      }),
    )
  }
}
