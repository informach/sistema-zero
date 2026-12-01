import type { Logger } from '@sistemazero/core/logging'
import { and, asc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'
import {
  CHALLENGE_COURSE_REFS,
  type ChallengeAudience,
  challengeAudience,
} from '../../../domain/entitlement/challenge-courses'
import {
  CHALLENGE_BEHAVIOR_MESSAGE_KINDS,
  type ChallengeBehaviorMessageKind,
  type ChallengeLifecycleCandidate,
  type ChallengeLifecycleRepository,
} from '../../../domain/ports/challenge-lifecycle-repository.port'
import { CHALLENGE_MASTER_KEY_FOR_ROW } from './challenge-master-key'
import type { Database } from './db'
import { entitlementAccessWindowAt } from './entitlement-access.predicate'
import {
  courses,
  entitlementLifecycleMessagesSent,
  entitlements,
  learningAttempts,
  lessonBlockProgress,
  lessonCompletions,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  lessons,
  modules,
  studioSubmissions,
} from './schema'

type OwnerRow = { userId: string; accountId: string }

/**
 * Read-model do ciclo comportamental. A relação perfil→conta é a UNIÃO apenas
 * de colunas `account_id` autoritativas do Members; `lesson_progress` e
 * `lesson_completions` só entram depois que essa posse foi provada.
 */
export class DrizzleChallengeLifecycleRepository implements ChallengeLifecycleRepository {
  constructor(
    private readonly db: Database,
    private readonly logger?: Pick<Logger, 'warn'>,
  ) {}

  async listCandidates(now: Date, limit: number): Promise<ChallengeLifecycleCandidate[]> {
    const access = this.db
      .select({
        startsAt: sql<Date>`access_window.starts_at`
          .mapWith(entitlements.grantedAt)
          .as('access_started_at'),
        endsAt: sql<Date>`access_window.ends_at`
          .mapWith(entitlements.expiresAt)
          .as('access_ends_at'),
      })
      .from(sql`${entitlementAccessWindowAt(entitlements, now)} as access_window`)
      .where(sql`access_window.status = 'active' and access_window.ends_at is not null`)
      .as('current_challenge_access')
    const accessEnds = sql`"current_challenge_access"."access_ends_at"`
    // Onboarding compares access available now. A reserved future purchase must
    // not suppress the current enrollment; renewal notices use resource continuity.
    const strongerAccess = entitlementAccessWindowAt(
      { id: sql`stronger.id`, userId: sql`stronger.user_id` },
      now,
    )
    const rows = await this.db
      .select({
        entitlementId: entitlements.id,
        accountId: entitlements.userId,
        grantedAt: entitlements.grantedAt,
        accessStartedAt: sql<Date>`"current_challenge_access"."access_started_at"`.mapWith(
          entitlements.grantedAt,
        ),
        expiresAt: entitlements.expiresAt,
        courseRef: entitlements.courseRef,
      })
      .from(entitlements)
      .innerJoinLateral(access, sql`true`)
      .where(
        and(
          eq(entitlements.sourceKind, 'payment'),
          isNull(entitlements.subscriptionId),
          eq(entitlements.accessType, 'course'),
          inArray(entitlements.courseRef, CHALLENGE_COURSE_REFS),
          sql`${entitlements.snapshot} -> 'accessPolicy' ->> 'mode' = 'fixed'`,
          // Dias (os 30 dias de antes) ou meses (6 meses desde 27/11/2026): a cadência do Desafio
          // vale para qualquer prazo fixo.
          sql`${entitlements.snapshot} -> 'accessPolicy' ->> 'durationUnit' in ('days', 'months')`,
          // The receipt deadline is only the stable message/dedupe identity.
          // Current activity and comparison with another grant come from proved windows.
          isNotNull(entitlements.expiresAt),
          // A conclusão é o último aviso: quem já o recebeu não ocupa vaga do lote, senão as compras
          // novas (as dos avisos de 24h e 48h) ficam atrás das antigas quando o lote enche.
          sql`not exists (
            select 1
              from members.entitlement_lifecycle_messages_sent sent
             where sent.entitlement_id = ${entitlements.id}
               and sent.message_kind = 'completed'
          )`,
          sql`not exists (
            select 1
              from members.entitlements stronger
              cross join lateral ${strongerAccess} stronger_window
             where stronger.id <> ${entitlements.id}
               and stronger.user_id = ${entitlements.userId}
               and stronger_window.status = 'active'
               and (
                 (stronger.access_type = 'course' and stronger.course_ref = ${entitlements.courseRef})
                 or stronger.access_type::text = ${CHALLENGE_MASTER_KEY_FOR_ROW}
               )
               and (
                 stronger_window.ends_at is null
                 or stronger_window.ends_at > ${accessEnds}
                 or (
                   stronger_window.ends_at = ${accessEnds}
                   and (
                     stronger.source_kind = 'subscription'
                     or stronger.access_type::text = ${CHALLENGE_MASTER_KEY_FOR_ROW}
                     or stronger.id < ${entitlements.id}
                   )
                 )
               )
          )`,
        ),
      )
      .orderBy(asc(accessEnds), asc(entitlements.id))
      .limit(limit)

    const candidates = rows.filter(
      (row): row is typeof row & { grantedAt: Date; expiresAt: Date; courseRef: string } =>
        row.grantedAt != null && row.expiresAt != null && row.courseRef != null,
    )
    if (candidates.length === 0) return []

    // Cada curso do Desafio (Kids e adulto) tem as suas aulas: o progresso é calculado por curso.
    const result: ChallengeLifecycleCandidate[] = []
    for (const courseRef of CHALLENGE_COURSE_REFS) {
      const audience = challengeAudience(courseRef)
      const group = candidates.filter((candidate) => candidate.courseRef === courseRef)
      if (!audience || group.length === 0) continue
      result.push(...(await this.withProgress(group, courseRef, audience)))
    }
    return result
  }

  private async withProgress(
    candidates: Array<{
      entitlementId: string
      accountId: string
      grantedAt: Date
      accessStartedAt: Date
      expiresAt: Date
      courseRef: string
    }>,
    courseRef: string,
    audience: ChallengeAudience,
  ): Promise<ChallengeLifecycleCandidate[]> {
    const [course] = await this.db
      .select({ id: courses.id })
      .from(courses)
      .where(and(eq(courses.slug, courseRef), eq(courses.audience, audience)))
      .limit(1)
    if (!course) {
      // Compra ativa de um Desafio cujo curso não está importado no ambiente: sem ele não há
      // progresso nem aviso, e o log diz por quê.
      this.logger?.warn('challenge_lifecycle.course_missing', {
        courseRef,
        audience,
        candidates: candidates.length,
      })
      return []
    }

    const lessonRows = await this.db
      .select({ id: lessons.id })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(
        and(
          eq(lessons.courseId, course.id),
          eq(lessons.isPublished, true),
          isNull(lessons.archivedAt),
          isNull(modules.archivedAt),
        ),
      )
      .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder), asc(lessons.id))
    const lessonIds = lessonRows.map((lesson) => lesson.id)
    if (lessonIds.length === 0) return []

    const accountIds = [...new Set(candidates.map((candidate) => candidate.accountId))]
    const [ownerRows, navigationRows, sectionRows, blockRows, attemptRows, submissionRows] =
      await Promise.all([
        loadOwnerClaims(this.db, accountIds),
        this.db
          .select({ userId: lessonNavigation.userId, accountId: lessonNavigation.accountId })
          .from(lessonNavigation)
          .where(
            and(
              inArray(lessonNavigation.accountId, accountIds),
              inArray(lessonNavigation.lessonId, lessonIds),
            ),
          ),
        this.db
          .select({
            userId: lessonSectionProgress.userId,
            accountId: lessonSectionProgress.accountId,
          })
          .from(lessonSectionProgress)
          .where(
            and(
              inArray(lessonSectionProgress.accountId, accountIds),
              inArray(lessonSectionProgress.lessonId, lessonIds),
            ),
          ),
        this.db
          .select({ userId: lessonBlockProgress.userId, accountId: lessonBlockProgress.accountId })
          .from(lessonBlockProgress)
          .where(
            and(
              inArray(lessonBlockProgress.accountId, accountIds),
              inArray(lessonBlockProgress.lessonId, lessonIds),
            ),
          ),
        this.db
          .select({ userId: learningAttempts.userId, accountId: learningAttempts.accountId })
          .from(learningAttempts)
          .where(
            and(
              inArray(learningAttempts.accountId, accountIds),
              inArray(learningAttempts.lessonId, lessonIds),
            ),
          ),
        this.db
          .select({ userId: studioSubmissions.userId, accountId: studioSubmissions.accountId })
          .from(studioSubmissions)
          .where(
            and(
              inArray(studioSubmissions.accountId, accountIds),
              eq(studioSubmissions.courseId, course.id),
            ),
          ),
      ])

    const ownerClaims = new Map<string, Set<string>>()
    const claim = (row: OwnerRow) => {
      const claims = ownerClaims.get(row.userId) ?? new Set<string>()
      claims.add(row.accountId)
      ownerClaims.set(row.userId, claims)
    }
    for (const accountId of accountIds) claim({ userId: accountId, accountId })
    for (const row of ownerRows) claim(row)

    // Uma identidade ligada a duas contas é ambígua e fica de fora. Nunca
    // escolhemos “a mais recente” nem inferimos pelo e-mail.
    const accountByProfile = new Map<string, string>()
    for (const [profileId, claims] of ownerClaims) {
      if (claims.size === 1) accountByProfile.set(profileId, [...claims][0]!)
    }
    const safeProfileIds = [...accountByProfile.keys()]

    const [progressRows, completionRows, sentRows] = await Promise.all([
      this.db
        .select({ userId: lessonProgress.userId })
        .from(lessonProgress)
        .where(
          and(
            inArray(lessonProgress.userId, safeProfileIds),
            eq(lessonProgress.courseId, course.id),
          ),
        ),
      this.db
        .select({ userId: lessonCompletions.userId, lessonId: lessonCompletions.lessonId })
        .from(lessonCompletions)
        .where(
          and(
            inArray(lessonCompletions.userId, safeProfileIds),
            inArray(lessonCompletions.lessonId, lessonIds),
          ),
        ),
      this.db
        .select({
          entitlementId: entitlementLifecycleMessagesSent.entitlementId,
          expiresOn: entitlementLifecycleMessagesSent.expiresOn,
          messageKind: entitlementLifecycleMessagesSent.messageKind,
        })
        .from(entitlementLifecycleMessagesSent)
        .where(
          inArray(
            entitlementLifecycleMessagesSent.entitlementId,
            candidates.map((candidate) => candidate.entitlementId),
          ),
        ),
    ])

    const startedAccounts = new Set<string>()
    const directActivity = [
      ...navigationRows,
      ...sectionRows,
      ...blockRows,
      ...attemptRows,
      ...submissionRows.filter((row): row is OwnerRow => row.accountId != null),
    ]
    for (const row of directActivity) {
      if (accountByProfile.get(row.userId) === row.accountId) startedAccounts.add(row.accountId)
    }
    for (const row of progressRows) {
      const accountId = accountByProfile.get(row.userId)
      if (accountId) startedAccounts.add(accountId)
    }

    const completionsByProfile = new Map<string, Set<string>>()
    for (const row of completionRows) {
      const accountId = accountByProfile.get(row.userId)
      if (!accountId) continue
      startedAccounts.add(accountId)
      const completed = completionsByProfile.get(row.userId) ?? new Set<string>()
      completed.add(row.lessonId)
      completionsByProfile.set(row.userId, completed)
    }

    const firstLessonId = lessonIds[0]!
    const dayOneAccounts = new Set<string>()
    const completedAccounts = new Set<string>()
    for (const [profileId, completedLessons] of completionsByProfile) {
      const accountId = accountByProfile.get(profileId)
      if (!accountId) continue
      if (completedLessons.has(firstLessonId)) dayOneAccounts.add(accountId)
      if (lessonIds.every((lessonId) => completedLessons.has(lessonId))) {
        completedAccounts.add(accountId)
      }
    }

    const sentByEntitlement = new Map<string, ChallengeBehaviorMessageKind[]>()
    const candidateById = new Map(
      candidates.map((candidate) => [candidate.entitlementId, candidate] as const),
    )
    for (const row of sentRows) {
      if (!isBehaviorKind(row.messageKind)) continue
      const candidate = candidateById.get(row.entitlementId)
      if (!candidate) continue
      if (
        row.messageKind !== 'completed' &&
        row.expiresOn !== candidate.expiresAt.toISOString().slice(0, 10)
      )
        continue
      const kinds = sentByEntitlement.get(row.entitlementId) ?? []
      kinds.push(row.messageKind)
      sentByEntitlement.set(row.entitlementId, kinds)
    }

    return candidates.map((candidate) => ({
      ...candidate,
      audience,
      started: startedAccounts.has(candidate.accountId),
      dayOneComplete: dayOneAccounts.has(candidate.accountId),
      completed: completedAccounts.has(candidate.accountId),
      sentKinds: sentByEntitlement.get(candidate.entitlementId) ?? [],
    }))
  }

  async markMessageSent(
    entitlementId: string,
    expiresOn: string,
    messageKind: ChallengeBehaviorMessageKind,
    now: Date,
  ): Promise<void> {
    await this.db
      .insert(entitlementLifecycleMessagesSent)
      .values({ entitlementId, expiresOn, messageKind, sentAt: now })
      .onConflictDoNothing()
  }
}

/**
 * Descobre os perfis ligados às contas candidatas e, em uma segunda consulta,
 * carrega TODAS as alegações de posse desses perfis. Filtrar a segunda etapa
 * pelas contas candidatas esconderia justamente uma relação conflitante.
 */
export async function loadOwnerClaims(db: Database, accountIds: string[]): Promise<OwnerRow[]> {
  const accountRows = sql.join(
    accountIds.map((accountId) => sql`(${accountId}::uuid)`),
    sql`, `,
  )
  const discovered = await db.execute<{ userId: string }>(sql`
    with candidate_accounts(id) as (values ${accountRows})
    select source.user_id as "userId" from members.gamification_profiles source
      join candidate_accounts candidate on candidate.id = source.account_id
    union
    select source.user_id as "userId" from members.profile_preferences source
      join candidate_accounts candidate on candidate.id = source.account_id
    union
    select source.user_id as "userId" from members.lesson_navigation source
      join candidate_accounts candidate on candidate.id = source.account_id
    union
    select source.user_id as "userId" from members.lesson_section_progress source
      join candidate_accounts candidate on candidate.id = source.account_id
    union
    select source.user_id as "userId" from members.lesson_block_progress source
      join candidate_accounts candidate on candidate.id = source.account_id
    union
    select source.user_id as "userId" from members.learning_attempts source
      join candidate_accounts candidate on candidate.id = source.account_id
    union
    select source.user_id as "userId" from members.studio_submissions source
      join candidate_accounts candidate on candidate.id = source.account_id
  `)
  if (discovered.length === 0) return []

  const profileRows = sql.join(
    discovered.map(({ userId }) => sql`(${userId}::uuid)`),
    sql`, `,
  )
  return db.execute<OwnerRow>(sql`
    with candidate_profiles(id) as (values ${profileRows})
    select source.user_id as "userId", source.account_id as "accountId"
      from members.gamification_profiles source
      join candidate_profiles candidate on candidate.id = source.user_id
    union
    select source.user_id as "userId", source.account_id as "accountId"
      from members.profile_preferences source
      join candidate_profiles candidate on candidate.id = source.user_id
    union
    select source.user_id as "userId", source.account_id as "accountId"
      from members.lesson_navigation source
      join candidate_profiles candidate on candidate.id = source.user_id
    union
    select source.user_id as "userId", source.account_id as "accountId"
      from members.lesson_section_progress source
      join candidate_profiles candidate on candidate.id = source.user_id
    union
    select source.user_id as "userId", source.account_id as "accountId"
      from members.lesson_block_progress source
      join candidate_profiles candidate on candidate.id = source.user_id
    union
    select source.user_id as "userId", source.account_id as "accountId"
      from members.learning_attempts source
      join candidate_profiles candidate on candidate.id = source.user_id
    union
    select source.user_id as "userId", source.account_id as "accountId"
      from members.studio_submissions source
      join candidate_profiles candidate on candidate.id = source.user_id
      where source.account_id is not null
  `)
}

function isBehaviorKind(value: string): value is ChallengeBehaviorMessageKind {
  return (CHALLENGE_BEHAVIOR_MESSAGE_KINDS as readonly string[]).includes(value)
}
