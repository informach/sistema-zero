import { randomUUID } from 'node:crypto'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import { canonicalJson } from '@sistemazero/core/creations'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type ConfirmProfileMergeStaffCase,
  ConfirmProfileMergeStaffCaseSchema,
  PROFILE_MERGE_STAFF_CASE_POLICY,
  PROFILE_MERGE_STAFF_CASE_TTL_MS,
  type PrepareProfileMergeStaffCase,
  PrepareProfileMergeStaffCaseSchema,
  type ProfileMergeStaffCaseView,
  ProfileMergeStaffCaseViewSchema,
  type ProfileMergeView,
  profileMergeStaffSummary,
} from '@sistemazero/core/profile-merge'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import {
  ProfileMergeConflictError,
  ProfileMergeConsentMismatchError,
  ProfileMergeNotFoundError,
} from '../../../domain/profile-merge/errors'
import { ParentReauthenticationRequiredError } from '../../../domain/study-access/errors'
import { PARENT_AUTH_MAX_AGE_SECONDS } from '../../../domain/study-access/policy'
import { readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import {
  type GuardianProfilesContext,
  type GuardianTransaction,
  writeGuardianProfiles,
} from './guardian-governance-state'
import { reviewStaffConflict } from './guardian-review-state'
import { profileAdultOwners, profileMergeRuns, profileMergeStaffCases, profiles } from './schema'
import { isSqlConstraintFailure, isSqlUniqueFailure } from './sql-window-failure'
import { readCurrentStaffSession } from './staff-session-state'

type Run = typeof profileMergeRuns.$inferSelect
type Case = typeof profileMergeStaffCases.$inferSelect
type Budget = () => Promise<void>
type Dependencies = {
  db: Database
  clock: () => Date
  lockScope(tx: GuardianTransaction, run: Run, budget: Budget): Promise<void>
  view(tx: GuardianTransaction, run: Run, budget: Budget): Promise<ProfileMergeView>
}

function digest(value: unknown) {
  // Os registros SQL contêm Date; ordenar o objeto diretamente perderia essas datas.
  const serialized = JSON.stringify(value)
  if (serialized === undefined) throw new ProfileMergeConsentMismatchError()
  const json: unknown = JSON.parse(serialized)
  return sha256Hex(canonicalJson(json))
}

/** Exceção nominal: não é um segundo caminho para o consentimento normal dos responsáveis. */
export class DrizzleProfileMergeStaffRepository {
  constructor(private readonly deps: Dependencies) {}

  private window() {
    return createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new FamilyAuthorityUnavailableError(),
    })
  }
  private actor(input: RegularSessionActor): RegularSessionActor {
    return {
      userId: IdentityUuidSchema.parse(input.userId),
      sessionId: IdentityUuidSchema.parse(input.sessionId),
    }
  }
  private async staff(
    tx: GuardianTransaction,
    actor: RegularSessionActor,
    window: AuthorityWindowClock,
    budget: Budget,
  ) {
    await budget()
    const now = window.current(),
      session = await readCurrentStaffSession(tx, { actor }, now)
    if (!session) throw new UnauthorizedError('Entre novamente com sua conta da equipe.')
    if (session.role !== 'superadmin')
      throw new ForbiddenError('Só o superadmin atual pode conferir esta reversão.')
    const authenticated = session.authenticatedAt?.getTime()
    if (
      authenticated === undefined ||
      !Number.isFinite(authenticated) ||
      authenticated > now.getTime() ||
      authenticated + PARENT_AUTH_MAX_AGE_SECONDS * 1000 <= now.getTime()
    )
      throw new ParentReauthenticationRequiredError(
        'Confirme sua identidade na conta da equipe antes de continuar.',
      )
    window.narrow(session.expiresAt)
    window.narrow(new Date(authenticated + PARENT_AUTH_MAX_AGE_SECONDS * 1000))
  }
  private async run(tx: GuardianTransaction, runId: string, budget: Budget, lock = false) {
    await budget()
    const query = tx.select().from(profileMergeRuns).where(eq(profileMergeRuns.id, runId)).limit(1)
    const [row] = await (lock ? query.for('update') : query)
    if (!row) throw new ProfileMergeNotFoundError()
    return row
  }
  private async personal(
    tx: GuardianTransaction,
    actor: RegularSessionActor,
    run: Run,
    budget: Budget,
  ) {
    await budget()
    const related = await tx
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(
          inArray(profiles.id, [run.sourceProfileId, run.targetProfileId]),
          reviewStaffConflict(actor.userId, profiles.id, profiles.familyId, profiles.accountUserId),
        ),
      )
      .limit(1)
    if (related.length)
      throw new ForbiddenError('Outro operador deve conferir este caso por haver vínculo pessoal.')
  }
  private async hint(actor: RegularSessionActor, runId: string, window: AuthorityWindowClock) {
    return readAuthSnapshot(
      this.deps.db,
      this.deps.clock,
      async (tx, { budget }) => {
        await this.staff(tx, actor, window, budget)
        return this.run(tx, runId, budget)
      },
      window,
    )
  }
  private async command<T>(
    actor: RegularSessionActor,
    runId: string,
    window: AuthorityWindowClock,
    execute: (tx: GuardianTransaction, run: Run, context: GuardianProfilesContext) => Promise<T>,
  ) {
    const hint = await this.hint(actor, runId, window)
    try {
      return await writeGuardianProfiles(
        this.deps.db,
        this.deps.clock,
        actor,
        async () => ({
          profileIds: [hint.sourceProfileId, hint.targetProfileId],
          parties: [hint.startedBy],
          beforeProfiles: (tx, budget) => this.deps.lockScope(tx, hint, budget),
        }),
        async (tx, context) => {
          await this.staff(tx, actor, window, context.budget)
          const row = await this.run(tx, runId, context.budget, true)
          if (
            row.sourceProfileId !== hint.sourceProfileId ||
            row.targetProfileId !== hint.targetProfileId ||
            row.institutionId !== hint.institutionId ||
            row.registrationId !== hint.registrationId ||
            row.ticketId !== hint.ticketId
          )
            throw new ProfileMergeConsentMismatchError()
          await this.personal(tx, actor, row, context.budget)
          return execute(tx, row, context)
        },
        ['active', 'archived'],
        window,
      )
    } catch (error) {
      if (
        isSqlConstraintFailure(error, [
          'profile_merge_staff_cases_request_uq',
          'profile_merge_staff_cases_nonce_uq',
          'profile_merge_staff_cases_pkey',
        ])
      )
        throw new ProfileMergeConsentMismatchError(
          'Este pedido já pertence a outra conferência. Abra um caso novo.',
        )
      if (isSqlUniqueFailure(error)) throw new ProfileMergeConflictError()
      throw error
    }
  }
  private eligible(row: Run) {
    if (
      (row.state !== 'done' && row.state !== 'failed') ||
      !row.preview ||
      !row.previewHash ||
      !row.consentHash
    )
      throw new ProfileMergeConsentMismatchError(
        'A junção não está disponível para esta reversão. Confira o estado atual.',
      )
  }
  private async scope(tx: GuardianTransaction, row: Run, context: GuardianProfilesContext) {
    const ids = [row.sourceProfileId, row.targetProfileId]
    await context.budget()
    const people = await tx
      .select()
      .from(profiles)
      .where(inArray(profiles.id, ids))
      .orderBy(profiles.id)
    await context.budget()
    const owners = await tx
      .select()
      .from(profileAdultOwners)
      .where(inArray(profileAdultOwners.profileId, ids))
      .orderBy(profileAdultOwners.profileId)
    const guardians = [...context.guardiansByProfile.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([profileId, entries]) => ({
        profileId,
        guardians: [...entries.values()]
          .map(({ row }) => row)
          .sort((a, b) => a.userId.localeCompare(b.userId)),
      }))
    return digest({
      policy: PROFILE_MERGE_STAFF_CASE_POLICY,
      run: row,
      profiles: people,
      owners,
      guardians,
    })
  }
  private async view(
    tx: GuardianTransaction,
    row: Case,
    run: Run,
    window: AuthorityWindowClock,
    budget: Budget,
  ): Promise<ProfileMergeStaffCaseView> {
    window.current()
    const current = profileMergeStaffSummary(await this.deps.view(tx, run, budget))
    const value = ProfileMergeStaffCaseViewSchema.parse({
      policy: row.policy,
      caseId: row.id,
      requestId: row.requestId,
      operator: { userId: row.operatorUserId, sessionId: row.operatorSessionId },
      state: row.state,
      reason: row.reason,
      note: row.note,
      reviewed: row.reviewed,
      current,
      nonce: row.nonce,
      inspectionHash: row.inspectionHash,
      preparedAt: row.preparedAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      confirmedAt: row.confirmedAt?.toISOString() ?? null,
      window: window.snapshot(),
    })
    window.current()
    return value
  }

  async prepare(
    input: RegularSessionActor,
    rawRunId: string,
    raw: PrepareProfileMergeStaffCase,
  ): Promise<ProfileMergeStaffCaseView> {
    const window = this.window(),
      actor = this.actor(input),
      runId = IdentityUuidSchema.parse(rawRunId),
      command = PrepareProfileMergeStaffCaseSchema.parse(raw),
      requestHash = digest({ policy: PROFILE_MERGE_STAFF_CASE_POLICY, actor, runId, command })
    return this.command(actor, runId, window, async (tx, run, context) => {
      await context.budget()
      const [existing] = await tx
        .select()
        .from(profileMergeStaffCases)
        .where(
          and(
            eq(profileMergeStaffCases.operatorUserId, actor.userId),
            eq(profileMergeStaffCases.requestId, command.requestId),
          ),
        )
        .for('update')
        .limit(1)
      if (existing) {
        if (
          existing.requestHash !== requestHash ||
          existing.runId !== runId ||
          existing.operatorSessionId !== actor.sessionId
        )
          throw new ProfileMergeConsentMismatchError()
        return this.view(tx, existing, run, window, context.budget)
      }
      this.eligible(run)
      const scopeHash = await this.scope(tx, run, context),
        id = randomUUID(),
        nonce = randomUUID(),
        preparedAt = context.now(),
        expiresAt = new Date(preparedAt.getTime() + PROFILE_MERGE_STAFF_CASE_TTL_MS),
        reviewed = profileMergeStaffSummary(await this.deps.view(tx, run, context.budget)),
        inspectionHash = digest({
          policy: PROFILE_MERGE_STAFF_CASE_POLICY,
          id,
          actor,
          runId,
          nonce,
          scopeHash,
          requestHash,
          preparedAt,
          expiresAt,
        })
      await context.budget()
      const [created] = await tx
        .insert(profileMergeStaffCases)
        .values({
          id,
          runId,
          requestId: command.requestId,
          operatorUserId: actor.userId,
          operatorSessionId: actor.sessionId,
          requestHash,
          state: 'prepared',
          reason: command.reason,
          note: command.note,
          nonce,
          scopeHash,
          inspectionHash,
          reviewed,
          preparedAt,
          expiresAt,
          confirmedAt: null,
        })
        .returning()
      if (!created) throw new ProfileMergeConsentMismatchError()
      return this.view(tx, created, run, window, context.budget)
    })
  }

  async read(
    input: RegularSessionActor,
    rawRunId: string,
    rawCaseId: string,
  ): Promise<ProfileMergeStaffCaseView> {
    const window = this.window(),
      actor = this.actor(input),
      runId = IdentityUuidSchema.parse(rawRunId),
      caseId = IdentityUuidSchema.parse(rawCaseId)
    return readAuthSnapshot(
      this.deps.db,
      this.deps.clock,
      async (tx, { budget }) => {
        await this.staff(tx, actor, window, budget)
        await budget()
        const [row] = await tx
          .select()
          .from(profileMergeStaffCases)
          .where(
            and(
              eq(profileMergeStaffCases.id, caseId),
              eq(profileMergeStaffCases.runId, runId),
              eq(profileMergeStaffCases.operatorUserId, actor.userId),
              eq(profileMergeStaffCases.operatorSessionId, actor.sessionId),
            ),
          )
          .limit(1)
        if (!row) throw new ProfileMergeNotFoundError()
        const run = await this.run(tx, runId, budget)
        await this.personal(tx, actor, run, budget)
        return this.view(tx, row, run, window, budget)
      },
      window,
    )
  }

  async confirm(
    input: RegularSessionActor,
    rawRunId: string,
    raw: ConfirmProfileMergeStaffCase,
  ): Promise<ProfileMergeStaffCaseView> {
    const window = this.window(),
      actor = this.actor(input),
      runId = IdentityUuidSchema.parse(rawRunId),
      command = ConfirmProfileMergeStaffCaseSchema.parse(raw)
    return this.command(actor, runId, window, async (tx, run, context) => {
      await context.budget()
      const [row] = await tx
        .select()
        .from(profileMergeStaffCases)
        .where(
          and(
            eq(profileMergeStaffCases.id, command.caseId),
            eq(profileMergeStaffCases.runId, runId),
            eq(profileMergeStaffCases.operatorUserId, actor.userId),
            eq(profileMergeStaffCases.operatorSessionId, actor.sessionId),
          ),
        )
        .for('update')
        .limit(1)
      if (!row) throw new ProfileMergeNotFoundError()
      if (row.nonce !== command.nonce || row.inspectionHash !== command.inspectionHash)
        throw new ProfileMergeConsentMismatchError()
      // Um recibo histórico não autoriza retomar uma nova falha do worker.
      if (row.state === 'confirmed') return this.view(tx, row, run, window, context.budget)
      if (context.now().getTime() >= row.expiresAt.getTime())
        throw new ProfileMergeConsentMismatchError('A conferência venceu. Abra um caso novo.')
      context.narrow(row.expiresAt)
      this.eligible(run)
      if ((await this.scope(tx, run, context)) !== row.scopeHash)
        throw new ProfileMergeConsentMismatchError(
          'Os perfis ou a junção mudaram. Confira de novo antes de pedir a reversão.',
        )
      const now = context.now()
      await context.budget()
      const [updatedRun] = await tx
        .update(profileMergeRuns)
        .set({
          state: 'reverting',
          reason: run.state === 'done' ? 'reverted_by_staff' : run.reason,
          revertRequestedBy: actor.userId,
          attempts: 0,
          lastError: null,
          nextAttemptAt: now,
          leaseUntil: null,
          leaseToken: null,
          finishedAt: null,
          updatedAt: now,
        })
        .where(eq(profileMergeRuns.id, runId))
        .returning()
      await context.budget()
      const [confirmed] = await tx
        .update(profileMergeStaffCases)
        .set({ state: 'confirmed', confirmedAt: now })
        .where(
          and(eq(profileMergeStaffCases.id, row.id), eq(profileMergeStaffCases.state, 'prepared')),
        )
        .returning()
      if (!updatedRun || !confirmed) throw new ProfileMergeConsentMismatchError()
      return this.view(tx, confirmed, updatedRun, window, context.budget)
    })
  }
}
