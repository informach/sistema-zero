import * as P from '@sistemazero/core/pensa'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, or, sql } from 'drizzle-orm'
import { DemoPrivatePendingError } from '../../../domain/activity-demos/private-errors'
import { deterministicSourceId } from '../../../domain/gamification/source-id'
import type {
  UserDataPurgePreflightRepository,
  UserDataPurgeRepository,
} from '../../../domain/ports/user-data-purge-repository.port'
import { eraseActivityDemoLedgersOn } from './activity-demo-erasure'
import { DrizzleActivityDemoPrivateRepository } from './activity-demo-private.repository'
import { assertLegacyPurgeHasNoCanonicalLearners } from './canonical-learner-profile'
import {
  assertLegacyConversationPurgeAllowed,
  withLegacyConversationMutation,
} from './conversation-source-control'
import type { Database } from './db'
import {
  assertLegacyCreationErasureOwnerLimit,
  eraseAccountCreationsOn,
  readLegacyCreationOwners,
} from './legacy-creation-erasure'
import { purgeLiveAccount } from './live-purge'
import { DrizzlePensaProjectRepository } from './pensa-project.repository'
import { lockPensaAccount, releasePensaReservation } from './pensa-reservations'
import {
  accountDeletionFences,
  activityAssessmentGrades,
  activityAssessmentPlans,
  activityGuardianDemoRevisions,
  activityGuardianDemos,
  adultCourseHomeIdeas,
  adultCourseNextSteps,
  adultCourseTools,
  adultJourneyGrants,
  adultJourneyReached,
  adultProfiles,
  adultStudioBuilderProjectDeletions,
  aiUsageDaily,
  aiUsageReservations,
  avatarConfigs,
  avatarInventory,
  cenarioEspacos,
  certificatesIssued,
  coinEvents,
  courseRatings,
  creationCleanupJobs,
  creationExports,
  creationInventoryFloors,
  creations,
  creatorJourneyCourseGrants,
  entitlements,
  galleryCopyAttempts,
  gamificationProfiles,
  guardianCreationDrops,
  inviteGiftInviters,
  kidsJourneyEarned,
  kidsJourneyPreparationOwners,
  leagueMembership,
  learnerBandSnapshots,
  learnerLegacyJourneyCapabilities,
  learnerRetainedCapabilities,
  learningAttempts,
  learningLessonSubjects,
  learningPreferences,
  learningSavedCourses,
  lessonBlockProgress,
  lessonCompletions,
  lessonEvidence,
  lessonLearnerDrawings,
  lessonLearnerInvestigations,
  lessonLearnerNotes,
  lessonMaterialDownloads,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  masterySubmissions,
  missionClaims,
  moradaHouses,
  muralRequests,
  parentControls,
  parentReportPrefs,
  parentReportsSent,
  pedagogicalCreationEvents,
  pensaBoards,
  pensaExecutionEvents,
  pensaOperations,
  pensaProjectMembers,
  pensaProjectRoles,
  pensaProjects,
  pensaProviderUsage,
  pintaCausalObjects,
  pintaCausalUnits,
  privateNarrations,
  profileMergeRows,
  profileMergeRuns,
  profilePreferences,
  quizAttempts,
  renewalRemindersSent,
  roomInventory,
  roomState,
  studioAiAccounts,
  studioBlockGrants,
  studioBuilderJobs,
  studioBuilderProjectDeletions,
  studioGameMarks,
  studioLessonBindings,
  studioSealedHeads,
  studioSealedObjects,
  studioStudentTestRuns,
  studioSubmissions,
  teacherBroadcastRecipients,
  teacherThreads,
  usageTimeClocks,
  usageTimeDays,
  userBadges,
  xpEvents,
  zappyConversations,
} from './schema'

/**
 * Os donos da purga: a conta, a lista do Auth e todo dono de linha V1 da conta, em minúsculas e
 * ordenados. Lote V3b: a mesma leitura na purga e na conferência prévia.
 */
export async function readLegacyPurgeOwnersOn(
  tx: Pick<Database, 'execute'>,
  accountId: string,
  userIds: readonly string[],
) {
  return [
    ...new Set(
      [accountId, ...userIds, ...(await readLegacyCreationOwners(tx, accountId))].map((ownerId) =>
        ownerId.toLowerCase(),
      ),
    ),
  ].sort()
}

/**
 * Purga os dados do aluno numa única transação. Cobre as tabelas keyadas em
 * `user_id` (e as que também têm `account_id`, p/ os dados kids dos perfis sob a
 * conta). `processed_webhooks` e o CONTEÚDO (cursos/aulas/blocos) NÃO são tocados.
 */
export class DrizzleUserDataPurgeRepository
  implements UserDataPurgeRepository, UserDataPurgePreflightRepository
{
  constructor(private readonly db: Database) {}

  /**
   * Virada, lote V3b: as recusas determinísticas da purga, na mesma ordem e pelas mesmas funções,
   * numa transação só de leitura e sem trava (nada é gravado, nada é bloqueado):
   * 1. perfil canônico na conta (`ACCOUNT_REMOVAL_REQUIRED`, 409);
   * 2. donos demais para a intenção das criações (o mesmo erro sem código da purga, 500);
   * 3. a fonte de recados fora do `legacy` (`CONVERSATION_SOURCE_UNAVAILABLE`, 503): espelha o
   *    gatilho SQL `guard_legacy_conversation_source`, que recusa o DELETE de `teacher_threads`
   *    (a paridade está em `tests/db/user-data-purge-preflight.test.ts`).
   * Os perfis vêm do Auth (a lista que o `prepare` capturaria), como na purga.
   * Uma mudança entre esta conferência e a purga (uma criança que grava no caminho nativo e ganha
   * a linha canônica) ainda é recusada pela própria purga.
   */
  async preflightForUser({ userIds, accountId }: { userIds: string[]; accountId: string }) {
    if (userIds.length === 0) return
    await this.db.transaction(
      async (tx) => {
        await assertLegacyPurgeHasNoCanonicalLearners(tx, accountId, userIds)
        const owners = await readLegacyPurgeOwnersOn(tx, accountId, userIds)
        await assertLegacyPurgeHasNoCanonicalLearners(tx, accountId, owners)
        assertLegacyCreationErasureOwnerLimit(accountId, owners)
        await assertLegacyConversationPurgeAllowed(tx)
      },
      { accessMode: 'read only' },
    )
  }

  async isFenced(accountId: string): Promise<boolean> {
    const [fence] = await this.db
      .select({ accountId: accountDeletionFences.accountId })
      .from(accountDeletionFences)
      .where(eq(accountDeletionFences.accountId, accountId))
      .limit(1)
    return Boolean(fence)
  }

  async purgeForUser({
    userIds,
    accountId,
    cleanup,
  }: {
    userIds: string[]
    accountId: string
    cleanup: {
      id: string
      prefixes: string[]
      notBefore: Date
      createdAt: Date
    }
  }): Promise<void> {
    userIds = [...userIds]
    if (userIds.length === 0) return
    const privateObjects = new DrizzleActivityDemoPrivateRepository(this.db)
    const operationId = deterministicSourceId('63a61a86-8774-4bcd-8657-aea8b54adc19', accountId)
    const privatePending = await withLegacyConversationMutation(this.db, async (tx) => {
      const readScope = () =>
        tx
          .select({ id: pensaProjects.id })
          .from(pensaProjects)
          .where(
            or(
              inArray(pensaProjects.userId, userIds),
              eq(pensaProjects.accountId, accountId),
              inArray(
                pensaProjects.id,
                tx
                  .select({ id: pensaProjectMembers.projectId })
                  .from(pensaProjectMembers)
                  .where(
                    or(
                      eq(pensaProjectMembers.accountId, accountId),
                      inArray(pensaProjectMembers.profileId, userIds),
                    ),
                  ),
              ),
              inArray(
                pensaProjects.id,
                tx
                  .select({ id: pensaOperations.projectId })
                  .from(pensaOperations)
                  .where(eq(pensaOperations.accountId, accountId)),
              ),
            ),
          )
          .orderBy(pensaProjects.id)
      const affectedProjects = await readScope()
      const projectIds = affectedProjects.map((p) => p.id)
      const readPayers = () =>
        projectIds.length
          ? tx
              .select({ accountId: pensaOperations.accountId })
              .from(pensaOperations)
              .where(
                and(
                  inArray(pensaOperations.projectId, projectIds),
                  inArray(pensaOperations.status, ['queued', 'running', 'waiting', 'failed']),
                ),
              )
          : Promise.resolve([])
      const payers = await readPayers()
      const lockedAccounts = [...new Set([accountId, ...payers.map((p) => p.accountId)])].sort()
      for (const payerId of lockedAccounts) {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${payerId}`}, 0))`,
        )
        await lockPensaAccount(tx, payerId)
      }
      await assertLegacyPurgeHasNoCanonicalLearners(tx, accountId, userIds)
      if (
        (await readScope()).some((p) => !projectIds.includes(p.id)) ||
        (await readPayers()).some((p) => !lockedAccounts.includes(p.accountId))
      )
        throw new Error('Pensa account scope changed during purge; retry the transaction')
      // Capture locks this table before awards/XP. Fence first, before any delete:
      // otherwise capture can wait on our award deletion while we wait on its fence lock.
      await tx
        .insert(accountDeletionFences)
        .values({ accountId, createdAt: cleanup.createdAt })
        .onConflictDoNothing()
      // Keep the capture-table fence first, then drain all target owners before checking
      // canonical scope again. A materialization may have committed while this purge waited.
      // Virada, lote V2: a ordem única das criações (conta → perfil → quota), a mesma do
      // apagamento de um sujeito que a purga chama abaixo: todos os `learner-profile` antes de
      // qualquer `creation-quota` (nunca o perfil depois da quota). Os donos: a conta (o
      // apagamento trata o id dela também como o perfil-padrão legado), a lista do Auth e todo
      // dono de linha V1 da conta que a lista não trouxe (os DELETEs por `account_id` abaixo levam
      // as linhas dele, então ele também ganha o apagamento e a retirada das pastas). Em
      // minúsculas, como as chaves das travas do apagamento de um sujeito.
      const readOwners = () => readLegacyPurgeOwnersOn(tx, accountId, userIds)
      const owners = await readOwners()
      for (const ownerId of owners) {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${ownerId}`}, 0))`,
        )
      }
      for (const ownerId of owners) {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${ownerId}`}, 0))`,
        )
      }
      // Um dono novo gravou enquanto a purga esperava as travas: recomeça com ele na lista.
      if ((await readOwners()).some((ownerId) => !owners.includes(ownerId)))
        throw new Error('Creation owners changed during purge; retry the transaction')
      await assertLegacyPurgeHasNoCanonicalLearners(tx, accountId, owners)
      const privateBudget = async () => {
        await tx.execute(sql`select set_config('statement_timeout','30000ms',true)`)
      }
      const previousPrivate = await privateObjects.readOperation(tx, operationId, privateBudget)
      if (previousPrivate?.state === 'private_pending') return true
      const privateOperation = await privateObjects.retireInTransaction(
        tx,
        {
          operationId,
          accountId,
          kind: 'legacy_account',
          requestHash: sha256Hex(
            JSON.stringify({ accountId, purpose: 'legacy_account_private_removal_v1' }),
          ),
        },
        privateBudget,
      )
      // Virada, lote V2: as criações nos dois armazenamentos, em qualquer modo da fonte. A
      // intenção da purga (V1 fora do `legacy`), a cerca de cada perfil e o apagamento de cada
      // sujeito (o adulto e cada perfil), com o recibo e a retirada dos prefixos V1 e canônicos.
      await eraseAccountCreationsOn(
        tx,
        { operationId, accountId, userIds: owners, now: cleanup.createdAt },
        privateBudget,
      )
      if (projectIds.length)
        await tx
          .select({ id: pensaProjects.id })
          .from(pensaProjects)
          .where(inArray(pensaProjects.id, projectIds))
          .orderBy(pensaProjects.id)
          .for('update')
      if ((await readPayers()).some((p) => !lockedAccounts.includes(p.accountId)))
        throw new Error('Pensa payer changed during purge; retry the transaction')
      const operations = await tx
        .select()
        .from(pensaOperations)
        .where(
          and(
            eq(pensaOperations.accountId, accountId),
            inArray(pensaOperations.status, ['queued', 'running', 'waiting', 'failed']),
          ),
        )
      for (const operation of operations) {
        await releasePensaReservation(tx, operation.id, cleanup.createdAt)
        await tx
          .update(pensaOperations)
          .set({
            status: 'cancelled',
            leaseId: null,
            leaseUntil: null,
            updatedAt: cleanup.createdAt,
          })
          .where(eq(pensaOperations.id, operation.id))
      }
      await tx
        .delete(studioLessonBindings)
        .where(
          or(
            inArray(studioLessonBindings.userId, userIds),
            eq(studioLessonBindings.accountId, accountId),
          ),
        )
      await purgeLiveAccount(tx, accountId, userIds)
      // OAuth states cascade; no provider credential survives an account deletion.
      await tx.delete(studioAiAccounts).where(eq(studioAiAccounts.accountId, accountId))
      await tx.delete(studioBuilderJobs).where(eq(studioBuilderJobs.accountId, accountId))
      await tx
        .delete(studioBuilderProjectDeletions)
        .where(eq(studioBuilderProjectDeletions.accountId, accountId))
      await tx
        .delete(adultStudioBuilderProjectDeletions)
        .where(eq(adultStudioBuilderProjectDeletions.accountId, accountId))
      await tx
        .delete(teacherBroadcastRecipients)
        .where(
          or(
            eq(teacherBroadcastRecipients.accountId, accountId),
            inArray(teacherBroadcastRecipients.profileId, userIds),
          ),
        )
      // Same account -> owner -> gamification order as award; drain an in-flight
      // reward before erasing its ledger. Future deliveries observe the fence.
      for (const ownerId of [...userIds].sort()) {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${ownerId}`}, 0))`,
        )
      }
      await tx
        .delete(lessonEvidence)
        .where(or(eq(lessonEvidence.accountId, accountId), inArray(lessonEvidence.userId, userIds)))
      // Reviews and awards cascade from the immutable submission; the account lock also fences new writes.
      await tx
        .delete(masterySubmissions)
        .where(
          or(
            eq(masterySubmissions.accountId, accountId),
            inArray(masterySubmissions.userId, userIds),
          ),
        )
      // Cerca novas reservas e agenda a limpeza final antes de apagar o índice.
      // Tudo commita junto: nunca perdemos as chaves sem deixar um job durável.
      await tx
        .insert(creationCleanupJobs)
        .values({
          id: cleanup.id,
          accountId,
          userIds,
          prefixes: cleanup.prefixes,
          notBefore: cleanup.notBefore,
          createdAt: cleanup.createdAt,
          updatedAt: cleanup.createdAt,
        })
        .onConflictDoNothing({ target: creationCleanupJobs.accountId })
      // `renewal_reminders_sent` referencia a matrícula sem FK. Capture os ids
      // ANTES de apagá-las para não deixar rastros do vencimento de uma conta excluída.
      const ownedEntitlements = await tx
        .select({ id: entitlements.id })
        .from(entitlements)
        .where(inArray(entitlements.userId, userIds))
      const entitlementIds = ownedEntitlements.map((row) => row.id)
      if (entitlementIds.length > 0) {
        await tx
          .delete(renewalRemindersSent)
          .where(inArray(renewalRemindersSent.entitlementId, entitlementIds))
      }

      await tx
        .delete(lessonSectionProgress)
        .where(
          or(
            inArray(lessonSectionProgress.userId, userIds),
            eq(lessonSectionProgress.accountId, accountId),
          ),
        )
      await tx
        .delete(lessonNavigation)
        .where(
          or(inArray(lessonNavigation.userId, userIds), eq(lessonNavigation.accountId, accountId)),
        )
      await tx
        .delete(lessonBlockProgress)
        .where(
          or(
            inArray(lessonBlockProgress.userId, userIds),
            eq(lessonBlockProgress.accountId, accountId),
          ),
        )
      await tx
        .delete(learningAttempts)
        .where(
          or(inArray(learningAttempts.userId, userIds), eq(learningAttempts.accountId, accountId)),
        )
      // Tabelas só com `user_id`.
      await tx
        .delete(galleryCopyAttempts)
        .where(
          or(
            inArray(galleryCopyAttempts.userId, userIds),
            eq(galleryCopyAttempts.accountId, accountId),
          ),
        )
      await tx.delete(entitlements).where(inArray(entitlements.userId, userIds))
      // MP-47 (29/12/2026): o nome de quem convidou sai com a conta que recebeu o presente e com
      // a conta de quem convidou (a exclusão de qualquer uma das duas apaga a linha).
      await tx
        .delete(inviteGiftInviters)
        .where(
          or(
            inArray(inviteGiftInviters.userId, userIds),
            inArray(inviteGiftInviters.inviterAccountId, userIds),
          ),
        )
      await tx.delete(lessonCompletions).where(inArray(lessonCompletions.userId, userIds))
      await tx.delete(lessonProgress).where(inArray(lessonProgress.userId, userIds))
      // O que a criança escreveu ou falou na aula (a reflexão, a previsão e o "aprendi").
      await tx.delete(lessonLearnerNotes).where(inArray(lessonLearnerNotes.profileId, userIds))
      // Os pedidos do Mural do Explorador para um adulto.
      await tx.delete(muralRequests).where(inArray(muralRequests.profileId, userIds))
      // As imagens que a criança baixou das criações (só o formato e a data).
      await tx.delete(creationExports).where(inArray(creationExports.profileId, userIds))
      // O desenho como resposta na aula (a linha; o arquivo sai com `creations/<perfil>/`).
      await tx
        .delete(lessonLearnerDrawings)
        .where(inArray(lessonLearnerDrawings.profileId, userIds))
      // O diário de testes do Inventor (o caso, a hipótese e o resultado de cada teste).
      await tx
        .delete(lessonLearnerInvestigations)
        .where(inArray(lessonLearnerInvestigations.profileId, userIds))
      // Os arquivos que o responsável mandou para a criança (a linha; o arquivo sai com
      // `creations/<perfil>/`) e os que esta conta mandou como responsável.
      await tx
        .delete(guardianCreationDrops)
        .where(
          or(
            inArray(guardianCreationDrops.profileId, userIds),
            eq(guardianCreationDrops.createdBy, accountId),
          ),
        )
      // As marcas dos jogos do Estúdio das crianças da conta e os nomes novos que esta conta pediu
      // como responsável (o nome é autoria do adulto).
      await tx
        .delete(studioGameMarks)
        .where(
          or(inArray(studioGameMarks.profileId, userIds), eq(studioGameMarks.createdBy, accountId)),
        )
      // A nota do item c da 2ª fase da OBMEP: a das crianças da conta e a que esta conta deu como
      // responsável (a nota é autoria do adulto).
      await tx
        .delete(activityAssessmentGrades)
        .where(
          or(
            inArray(activityAssessmentGrades.profileId, userIds),
            eq(activityAssessmentGrades.gradedBy, accountId),
          ),
        )
      // O plano da prova do Arquiteto das crianças da conta (a FK também o levaria com a tentativa).
      await tx
        .delete(activityAssessmentPlans)
        .where(inArray(activityAssessmentPlans.profileId, userIds))
      // Quem baixou cada material (Saúde do curso, Lote 11 da melhoria do admin).
      await tx
        .delete(lessonMaterialDownloads)
        .where(inArray(lessonMaterialDownloads.userId, userIds))
      await tx.delete(quizAttempts).where(inArray(quizAttempts.userId, userIds))
      await tx.delete(courseRatings).where(inArray(courseRatings.userId, userIds))
      // Grants have no account column or cascading profile FK. Resolve ownership
      // while its durable records still exist, including profiles omitted by Auth.
      await tx
        .delete(studioBlockGrants)
        .where(
          or(
            inArray(studioBlockGrants.userId, userIds),
            inArray(
              studioBlockGrants.userId,
              tx
                .select({ userId: gamificationProfiles.userId })
                .from(gamificationProfiles)
                .where(eq(gamificationProfiles.accountId, accountId)),
            ),
            and(
              eq(studioBlockGrants.audience, 'kids'),
              inArray(
                studioBlockGrants.userId,
                tx
                  .select({ userId: kidsJourneyEarned.userId })
                  .from(kidsJourneyEarned)
                  .where(eq(kidsJourneyEarned.accountId, accountId)),
              ),
            ),
          ),
        )
      await tx.delete(xpEvents).where(inArray(xpEvents.userId, userIds))
      await tx.delete(adultProfiles).where(inArray(adultProfiles.userId, userIds))
      await tx.delete(adultJourneyGrants).where(inArray(adultJourneyGrants.userId, userIds))
      await tx
        .delete(creatorJourneyCourseGrants)
        .where(
          or(
            inArray(creatorJourneyCourseGrants.userId, userIds),
            eq(creatorJourneyCourseGrants.accountId, accountId),
          ),
        )
      await tx.delete(adultJourneyReached).where(inArray(adultJourneyReached.userId, userIds))
      await tx
        .delete(kidsJourneyPreparationOwners)
        .where(
          or(
            inArray(kidsJourneyPreparationOwners.userId, userIds),
            eq(kidsJourneyPreparationOwners.accountId, accountId),
          ),
        )
      await tx
        .delete(kidsJourneyEarned)
        .where(
          or(
            inArray(kidsJourneyEarned.userId, userIds),
            eq(kidsJourneyEarned.accountId, accountId),
          ),
        )
      // Trilhas por faixa (T4): o retrato da faixa de cada perfil da conta.
      await tx.delete(learnerBandSnapshots).where(inArray(learnerBandSnapshots.profileId, userIds))
      await tx
        .delete(learnerRetainedCapabilities)
        .where(inArray(learnerRetainedCapabilities.profileId, userIds))
      await tx
        .delete(learnerLegacyJourneyCapabilities)
        .where(inArray(learnerLegacyJourneyCapabilities.profileId, userIds))
      await tx.delete(userBadges).where(inArray(userBadges.userId, userIds))
      await tx.delete(coinEvents).where(inArray(coinEvents.userId, userIds))
      await tx.delete(avatarInventory).where(inArray(avatarInventory.userId, userIds))
      await tx.delete(missionClaims).where(inArray(missionClaims.userId, userIds))
      await tx.delete(roomInventory).where(inArray(roomInventory.userId, userIds))
      await tx.delete(moradaHouses).where(inArray(moradaHouses.userId, userIds))
      // Molda Cenários: o espaço da conta leva bibliotecas, modelos, mundos, cenários e o registro
      // dos arquivos (FK em cascata). Os arquivos em si saem pelo prefixo `cenarios/<conta>/` do job.
      await tx
        .delete(cenarioEspacos)
        .where(and(eq(cenarioEspacos.tipo, 'conta'), eq(cenarioEspacos.contaId, accountId)))
      await tx
        .delete(profilePreferences)
        .where(
          or(
            inArray(profilePreferences.userId, userIds),
            eq(profilePreferences.accountId, accountId),
          ),
        )
      // This legacy path has already refused every canonical child. Never infer child settings
      // from the historical creator account; only the explicit adult namespace belongs here.
      await tx
        .delete(learningPreferences)
        .where(
          and(
            eq(learningPreferences.subjectKind, 'adult_account'),
            eq(learningPreferences.subjectId, accountId),
          ),
        )
      await tx
        .delete(pensaBoards)
        .where(
          and(eq(pensaBoards.subjectKind, 'adult_account'), eq(pensaBoards.subjectId, accountId)),
        )
      // Metadata follows its explicit namespace; an equal UUID never classifies a child as adult.
      await tx
        .delete(pedagogicalCreationEvents)
        .where(
          and(
            eq(pedagogicalCreationEvents.subjectKind, 'adult_account'),
            eq(pedagogicalCreationEvents.subjectId, accountId),
          ),
        )
      await tx
        .delete(studioStudentTestRuns)
        .where(
          and(
            eq(studioStudentTestRuns.subjectKind, 'adult_account'),
            eq(studioStudentTestRuns.subjectId, accountId),
          ),
        )
      // "Minha lista" (Família 1.8): só o namespace adulto explícito, como as preferências.
      await tx
        .delete(learningSavedCourses)
        .where(
          and(
            eq(learningSavedCourses.subjectKind, 'adult_account'),
            eq(learningSavedCourses.subjectId, accountId),
          ),
        )
      // O próximo passo do adulto (Realizador, 12/12/2026): a frase de retomada de cada curso.
      await tx.delete(adultCourseNextSteps).where(eq(adultCourseNextSteps.accountId, accountId))
      // A ideia para casa de cada curso (Mesa da família, lote 4, 16/12/2026).
      await tx.delete(adultCourseTools).where(eq(adultCourseTools.accountId, accountId))
      await tx.delete(adultCourseHomeIdeas).where(eq(adultCourseHomeIdeas.accountId, accountId))
      // "Experimentar como adulto": a demonstração é só desta conta (as revisões antes, pela FK).
      await eraseActivityDemoLedgersOn(tx, accountId, privateBudget)
      const demoIds = tx
        .select({ id: activityGuardianDemos.id })
        .from(activityGuardianDemos)
        .where(eq(activityGuardianDemos.accountId, accountId))
      await tx
        .delete(activityGuardianDemoRevisions)
        .where(inArray(activityGuardianDemoRevisions.demoId, demoIds))
      await tx.delete(activityGuardianDemos).where(eq(activityGuardianDemos.accountId, accountId))
      await tx
        .delete(learningLessonSubjects)
        .where(
          and(
            eq(learningLessonSubjects.subjectKind, 'adult_account'),
            eq(learningLessonSubjects.subjectId, accountId),
          ),
        )
      const pensaStore = new DrizzlePensaProjectRepository(this.db, () => cleanup.createdAt)
      const ownedProjects = await tx
        .select()
        .from(pensaProjects)
        .where(or(inArray(pensaProjects.userId, userIds), eq(pensaProjects.accountId, accountId)))
        .orderBy(pensaProjects.id)
        .for('update')
      for (const project of ownedProjects) {
        const actor = { profileId: project.userId, accountId: project.accountId, privileged: false }
        const state = await pensaStore.load(tx, actor, project.id)
        await pensaStore.deleteData(tx, actor, state, cleanup.createdAt)
      }
      const joinedProjects = await tx
        .selectDistinct({ projectId: pensaProjectMembers.projectId })
        .from(pensaProjectMembers)
        .where(
          or(
            inArray(pensaProjectMembers.profileId, userIds),
            eq(pensaProjectMembers.accountId, accountId),
          ),
        )
      for (const { projectId } of joinedProjects.sort((a, b) =>
        a.projectId.localeCompare(b.projectId),
      )) {
        const [project] = await tx
          .select()
          .from(pensaProjects)
          .where(eq(pensaProjects.id, projectId))
          .for('update')
        if (!project) continue
        const state = await pensaStore.load(
          tx,
          { profileId: project.userId, accountId: project.accountId, privileged: false },
          projectId,
        )
        const affected = P.pensaAssetDependentsForProfiles(state.revision, state.progress, userIds)
        for (const p of P.invalidatePensaProgress(state.progress, [...affected]))
          if (
            affected.has(p.missionId) ||
            (p.assigneeProfileId && userIds.includes(p.assigneeProfileId))
          )
            await pensaStore.saveProgress(
              tx,
              projectId,
              {
                ...p,
                assigneeProfileId:
                  p.assigneeProfileId && userIds.includes(p.assigneeProfileId)
                    ? null
                    : p.assigneeProfileId,
                progressRevision: affected.has(p.missionId)
                  ? p.progressRevision
                  : p.progressRevision + 1,
              },
              cleanup.createdAt,
            )
        await tx
          .delete(pensaProjectRoles)
          .where(
            and(
              eq(pensaProjectRoles.projectId, projectId),
              inArray(pensaProjectRoles.profileId, userIds),
            ),
          )
        await tx
          .delete(pensaProjectMembers)
          .where(
            and(
              eq(pensaProjectMembers.projectId, projectId),
              inArray(pensaProjectMembers.profileId, userIds),
            ),
          )
        await tx
          .update(pensaProjects)
          .set({
            teamRevision: project.teamRevision + 1,
            executionRevision: project.executionRevision + 1,
            updatedAt: cleanup.createdAt,
          })
          .where(eq(pensaProjects.id, projectId))
      }
      await tx
        .delete(privateNarrations)
        .where(
          or(
            inArray(privateNarrations.profileId, userIds),
            eq(privateNarrations.accountId, accountId),
          ),
        )
      await tx
        .delete(teacherThreads)
        .where(or(inArray(teacherThreads.userId, userIds), eq(teacherThreads.accountId, accountId)))
      await tx
        .delete(zappyConversations)
        .where(
          or(
            inArray(zappyConversations.userId, userIds),
            eq(zappyConversations.accountId, accountId),
          ),
        )
      // Tabelas com `user_id` E `account_id` (dados kids ficam keyados na conta
      // responsável → `account_id = accountId` cobre todos os perfis de uma vez).
      await tx
        .delete(studioSubmissions)
        .where(
          or(
            inArray(studioSubmissions.userId, userIds),
            eq(studioSubmissions.accountId, accountId),
          ),
        )
      await tx
        .delete(pintaCausalObjects)
        .where(
          or(
            inArray(pintaCausalObjects.userId, userIds),
            eq(pintaCausalObjects.accountId, accountId),
          ),
        )
      await tx
        .delete(pintaCausalUnits)
        .where(
          or(inArray(pintaCausalUnits.userId, userIds), eq(pintaCausalUnits.accountId, accountId)),
        )
      await tx
        .delete(studioSealedObjects)
        .where(
          or(
            inArray(studioSealedObjects.userId, userIds),
            eq(studioSealedObjects.accountId, accountId),
          ),
        )
      await tx
        .delete(studioSealedHeads)
        .where(
          or(
            inArray(studioSealedHeads.userId, userIds),
            eq(studioSealedHeads.accountId, accountId),
          ),
        )
      await tx
        .delete(creationInventoryFloors)
        .where(
          or(
            inArray(creationInventoryFloors.userId, userIds),
            eq(creationInventoryFloors.accountId, accountId),
          ),
        )
      // Índice das criações "guardadas na conta" (Estúdio Completo/Pinta). ⚠️ Só o
      // ÍNDICE: os blobs no R2 UGC ficam para o job durável acima (a chave leva o
      // perfil no prefixo, `creations/<perfil>/…`, então dá para varrer por prefixo).
      // Fora do `legacy`, estes DELETEs V1 passam pela intenção da purga (lote V2).
      await tx
        .delete(creations)
        .where(or(inArray(creations.userId, userIds), eq(creations.accountId, accountId)))
      await tx
        .delete(gamificationProfiles)
        .where(
          or(
            inArray(gamificationProfiles.userId, userIds),
            eq(gamificationProfiles.accountId, accountId),
          ),
        )
      await tx
        .delete(avatarConfigs)
        .where(or(inArray(avatarConfigs.userId, userIds), eq(avatarConfigs.accountId, accountId)))
      await tx
        .delete(leagueMembership)
        .where(
          or(inArray(leagueMembership.userId, userIds), eq(leagueMembership.accountId, accountId)),
        )
      await tx
        .delete(roomState)
        .where(or(inArray(roomState.userId, userIds), eq(roomState.accountId, accountId)))
      await tx
        .delete(certificatesIssued)
        .where(
          or(
            inArray(certificatesIssued.userId, userIds),
            eq(certificatesIssued.accountId, accountId),
          ),
        )
      // Dados que pertencem exclusivamente à CONTA responsável (inclusive o uso
      // de IA compartilhado entre perfis e o opt-out/histórico dos relatórios).
      await tx.delete(aiUsageDaily).where(eq(aiUsageDaily.accountId, accountId))
      await tx
        .delete(aiUsageReservations)
        .where(
          or(
            eq(aiUsageReservations.accountId, accountId),
            inArray(aiUsageReservations.profileId, userIds),
          ),
        )
      await tx
        .delete(pensaExecutionEvents)
        .where(
          or(
            inArray(pensaExecutionEvents.profileId, userIds),
            eq(pensaExecutionEvents.accountId, accountId),
          ),
        )
      await tx.delete(pensaProviderUsage).where(eq(pensaProviderUsage.accountId, accountId))
      await tx.delete(parentReportsSent).where(eq(parentReportsSent.accountId, accountId))
      await tx.delete(parentReportPrefs).where(eq(parentReportPrefs.accountId, accountId))
      // Famílias e Escolas: as chaves dos pais (lote 2) e o tempo de uso (lote 4), por conta e
      // por perfil (o perfil-padrão das contas antigas tem o id da própria conta).
      await tx.delete(parentControls).where(inArray(parentControls.userId, userIds))
      await tx
        .delete(usageTimeDays)
        .where(or(eq(usageTimeDays.accountId, accountId), inArray(usageTimeDays.userId, userIds)))
      await tx
        .delete(usageTimeClocks)
        .where(
          or(eq(usageTimeClocks.accountId, accountId), inArray(usageTimeClocks.userId, userIds)),
        )
      // Lote M: o livro da junção do perfil da escola (as linhas inteiras dos dois perfis) sai com
      // qualquer perfil da conta, as linhas antes da junção (FK restrita). A junção só acontece com
      // perfis canônicos, que esta purga recusa acima; fica aqui para nenhum caminho deixar o livro.
      const merged = or(
        inArray(profileMergeRuns.sourceProfileId, userIds),
        inArray(profileMergeRuns.targetProfileId, userIds),
      )
      await tx
        .delete(profileMergeRows)
        .where(
          inArray(
            profileMergeRows.runId,
            tx.select({ runId: profileMergeRuns.runId }).from(profileMergeRuns).where(merged),
          ),
        )
      await tx.delete(profileMergeRuns).where(merged)
      return privateOperation.state === 'private_pending'
    })
    if (privatePending) throw new DemoPrivatePendingError()
  }
}
