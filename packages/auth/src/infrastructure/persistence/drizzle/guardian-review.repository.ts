import { randomUUID } from 'node:crypto'
import { familyDependentStage } from '@sistemazero/core/family-continuity'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import {
  AcceptGuardianReviewSchema,
  DecideGuardianReviewSchema,
  GUARDIAN_REVIEW_POLICY,
  GUARDIAN_REVIEW_TTL_MS,
  GuardianReviewPageQuerySchema,
  GuardianReviewPageSchema,
  GuardianReviewPreviewQuerySchema,
  GuardianReviewPreviewSchema,
  GuardianReviewProfileLabelSchema,
  GuardianReviewReferenceSchema,
  OpenGuardianDisputeSchema,
  OpenGuardianRecoverySchema,
  OwnGuardianReviewQuerySchema,
  OwnGuardianReviewViewSchema,
  PrepareGuardianReviewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, asc, eq, gt, ne, or, sql } from 'drizzle-orm'
import {
  FamilyStateConflictError,
  GuardianVersionConflictError,
} from '../../../domain/family/family.errors'
import type { GuardianReviewRepository } from '../../../domain/ports/guardian-review-repository.port'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { guardianParentalAgeDeadline } from './guardian-age-state'
import {
  type GuardianCommandContext,
  type GuardianTransaction,
  readGovernanceGuardiansOn,
  requireGovernanceGuardian,
  writeGuardianChange,
} from './guardian-governance-state'
import { lookupGuardianReviewSubjects } from './guardian-review-directory'
import { applyGuardianReviewEnding, requireGuardianReviewResult } from './guardian-review-effects'
import {
  type GuardianReviewRow,
  guardianReviewReceipt,
  readReviewSubject,
  requireReviewScope,
  requireReviewStaff,
  reviewHash,
  reviewInspection,
  reviewStaffConflict,
  reviewSubjectHash,
  reviewTargetLabel,
} from './guardian-review-state'
import { readForOwnRegularSession } from './own-regular-read'
import {
  auditLogs,
  guardianAuthorities,
  guardianReviewCases,
  profileGuardians,
  profiles,
} from './schema'

type Opening = {
  profileId: string
  targetUserId: string
  reason: GuardianReviewRow['reason']
  operation: GuardianReviewRow['operation']
  origin: GuardianReviewRow['origin']
  expectedGuardianVersion: number | null
  permissions: readonly ProfileGuardianPermission[]
  requestId: string
}

const participant = (userId: string) =>
  or(
    eq(guardianReviewCases.targetUserId, userId),
    and(eq(guardianReviewCases.openedByUserId, userId), ne(guardianReviewCases.origin, 'staff')),
  )

/** Caso legítimo próprio, decisão factual da equipe e aceite nominal em transações cercadas. */
export class DrizzleGuardianReviewRepository implements GuardianReviewRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  lookup(actor: RegularSessionActor, query: Parameters<GuardianReviewRepository['lookup']>[1]) {
    return lookupGuardianReviewSubjects(this.db, this.clock, actor, query)
  }
  preview(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['preview']>[1]) {
    const query = GuardianReviewPreviewQuerySchema.parse(input)
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      async () => ({ profileId: query.profileId, parties: [query.targetUserId] }),
      async (tx, context) => {
        const subject = await readReviewSubject(tx, context, query.targetUserId)
        await requireReviewStaff(tx, context, actor, subject)
        if (!subject.target.active && !subject.guardian) throw new ProfileNotFoundError()
        const stage = familyDependentStage(subject.profile.birthDate, saoPauloDayKey(context.now()))
        return GuardianReviewPreviewSchema.parse({
          ...query,
          profileLabel: subject.profile.name,
          targetLabel: reviewTargetLabel(subject),
          birthDate: subject.profile.birthDate,
          parentalStage: stage === 'minor' || stage === 'unknown' ? stage : 'adult',
          expectedGuardianVersion: subject.guardian?.authorizationVersion ?? null,
          targetActive: subject.target.active,
          currentGuardian: context.guardians.has(query.targetUserId),
          hasConfirmedAuthority: subject.authority?.state === 'confirmed',
          permissions: subject.guardian?.permissions ?? [],
        })
      },
    )
  }

  dispute(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['dispute']>[1]) {
    const command = OpenGuardianDisputeSchema.parse(input)
    return this.open(actor, reviewHash('guardian-dispute-v1', actor, command), {
      ...command,
      reason: 'dispute',
      origin: 'guardian_dispute',
      permissions: [],
    })
  }
  recover(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['recover']>[1]) {
    const command = OpenGuardianRecoverySchema.parse(input)
    return this.open(actor, reviewHash('guardian-recovery-v1', actor, command), {
      ...command,
      targetUserId: actor.userId,
      reason: 'recovery',
      operation: 'recognize_guardianship',
      origin: 'self_recovery',
      permissions: [],
    })
  }
  prepare(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['prepare']>[1]) {
    const command = PrepareGuardianReviewSchema.parse(input)
    return this.open(actor, reviewHash('guardian-review-prepare-v1', actor, command), {
      ...command,
      origin: 'staff',
    })
  }

  own(actor: RegularSessionActor, input: string) {
    const { caseId } = GuardianReviewReferenceSchema.parse({ caseId: input })
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, window) => {
      const row = await this.find(tx, caseId, window.budget, false, actor.userId)
      if (!row) throw new ProfileNotFoundError()
      const view = this.ownView(row, actor.userId, window.now)
      if (view.canAccept) window.narrow(row.expiresAt)
      window.validUntil()
      return view
    })
  }
  ownPage(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['ownPage']>[1]) {
    const query = OwnGuardianReviewQuerySchema.parse(input)
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, window) => {
      await window.budget()
      const rows = await tx
        .select()
        .from(guardianReviewCases)
        .where(
          and(
            query.profileId ? eq(guardianReviewCases.profileId, query.profileId) : undefined,
            participant(actor.userId),
            query.after ? gt(guardianReviewCases.id, query.after) : undefined,
          ),
        )
        .orderBy(asc(guardianReviewCases.id))
        .limit(query.limit + 1)
      window.validUntil()
      const selected = rows.slice(0, query.limit)
      return GuardianReviewPageSchema.parse({
        cases: selected.map((row) => {
          const view = this.ownView(row, actor.userId, window.now)
          if (view.canAccept) window.narrow(row.expiresAt)
          return view
        }),
        nextCursor: rows.length > query.limit ? (selected.at(-1)?.id ?? null) : null,
      })
    })
  }
  queue(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['queue']>[1]) {
    const query = GuardianReviewPageQuerySchema.parse(input)
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, window) => {
      await requireReviewStaff(
        tx,
        {
          now: () => {
            window.validUntil()
            return window.now
          },
          narrow: window.narrow,
          budget: window.budget,
        },
        actor,
      )
      await window.budget()
      const rows = await tx
        .select({ row: guardianReviewCases })
        .from(guardianReviewCases)
        .innerJoin(profiles, eq(profiles.id, guardianReviewCases.profileId))
        .where(
          and(
            eq(guardianReviewCases.state, 'pending_review'),
            gt(guardianReviewCases.expiresAt, window.now),
            eq(profiles.status, 'active'),
            ne(guardianReviewCases.targetUserId, actor.userId),
            sql`not (${reviewStaffConflict(actor.userId, profiles.id, profiles.familyId, profiles.accountUserId)})`,
            query.after ? gt(guardianReviewCases.id, query.after) : undefined,
          ),
        )
        .orderBy(asc(guardianReviewCases.id))
        .limit(query.limit + 1)
      window.validUntil()
      const selected = rows.slice(0, query.limit)
      for (const { row } of selected) window.narrow(row.expiresAt)
      return GuardianReviewPageSchema.parse({
        cases: selected.map(({ row }) => ({
          receipt: guardianReviewReceipt(row, window.now),
          canAccept: false,
        })),
        nextCursor: rows.length > query.limit ? (selected.at(-1)?.row.id ?? null) : null,
      })
    })
  }
  inspect(actor: RegularSessionActor, input: string) {
    const { caseId } = GuardianReviewReferenceSchema.parse({ caseId: input })
    return this.withCase(actor, caseId, async (tx, context, row) => {
      const subject = await readReviewSubject(tx, context, row.targetUserId)
      await requireReviewStaff(tx, context, actor, subject)
      return reviewInspection(row, context, subject)
    })
  }

  decide(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['decide']>[1]) {
    const command = DecideGuardianReviewSchema.parse(input)
    const hash = reviewHash('guardian-review-decision-v1', actor, command)
    return this.withCase(actor, command.caseId, async (tx, context, row) => {
      const subject = await readReviewSubject(tx, context, row.targetUserId)
      await requireReviewStaff(tx, context, actor, subject)
      if (row.reviewRequestId !== null) {
        if (
          row.reviewedByUserId !== actor.userId ||
          row.reviewRequestId !== command.requestId ||
          row.reviewHash !== hash
        )
          throw new GuardianVersionConflictError()
        await requireGuardianReviewResult(tx, context, row, subject)
        return guardianReviewReceipt(row, context.now())
      }
      if (
        row.state !== 'pending_review' ||
        row.version !== command.expectedVersion ||
        row.version >= 2147483647 ||
        row.expiresAt <= context.now() ||
        reviewInspection(row, context, subject).inspectionHash !== command.inspectionHash
      )
        throw new GuardianVersionConflictError()
      context.narrow(row.expiresAt)
      let profileLabel = row.profileLabel
      if (command.decision === 'approve') {
        requireReviewScope(row, context, subject)
        if (row.operation === 'recognize_guardianship' && !subject.target.active)
          throw new GuardianVersionConflictError()
        if (row.operation === 'recognize_guardianship') {
          const reviewedLabel = GuardianReviewProfileLabelSchema.safeParse(subject.profile.name)
          if (!reviewedLabel.success) throw new FamilyStateConflictError()
          profileLabel = reviewedLabel.data
        }
      }
      const at = context.now()
      const result =
        command.decision === 'approve' && row.operation !== 'recognize_guardianship'
          ? await applyGuardianReviewEnding(tx, context, row, subject, at)
          : null
      await context.budget()
      const [updated] = await tx
        .update(guardianReviewCases)
        .set({
          state:
            command.decision === 'decline'
              ? 'declined'
              : result
                ? 'approved'
                : 'awaiting_acceptance',
          profileLabel,
          version: row.version + 1,
          reviewedByUserId: actor.userId,
          reviewedBySessionId: actor.sessionId,
          reviewedAt: at,
          inspectionHash: command.inspectionHash,
          reviewDecision: command.decision,
          reviewRequestId: command.requestId,
          reviewHash: hash,
          completedAt: command.decision === 'decline' || result ? at : null,
          resultAuthorityRef: result?.authorityRef ?? null,
          resultGuardianVersion: result?.version ?? null,
          effects: result?.effects ?? [],
        })
        .where(
          and(
            eq(guardianReviewCases.id, row.id),
            eq(guardianReviewCases.version, row.version),
            eq(guardianReviewCases.state, 'pending_review'),
          ),
        )
        .returning()
      if (!updated) throw new GuardianVersionConflictError()
      await this.audit(tx, context, actor, row.id, command.requestId, command.decision)
      return guardianReviewReceipt(updated, context.now())
    })
  }

  accept(actor: RegularSessionActor, input: Parameters<GuardianReviewRepository['accept']>[1]) {
    const command = AcceptGuardianReviewSchema.parse(input)
    const hash = reviewHash('guardian-review-acceptance-v1', actor, command)
    return this.withCase(actor, command.caseId, async (tx, context, row) => {
      if (actor.userId !== row.targetUserId) throw new ProfileNotFoundError()
      const subject = await readReviewSubject(tx, context, row.targetUserId)
      if (row.acceptanceRequestId !== null) {
        if (
          row.acceptanceRequestId !== command.requestId ||
          row.acceptanceHash !== hash ||
          row.acceptedByUserId !== actor.userId
        )
          throw new GuardianVersionConflictError()
        await requireGuardianReviewResult(tx, context, row, subject)
        return guardianReviewReceipt(row, context.now())
      }
      if (
        row.state !== 'awaiting_acceptance' ||
        row.operation !== 'recognize_guardianship' ||
        row.version !== command.expectedVersion ||
        row.version >= 2147483647 ||
        row.reviewDecision !== 'approve' ||
        !row.reviewedByUserId ||
        !row.reviewedBySessionId ||
        !row.reviewHash ||
        !row.inspectionHash ||
        !row.reviewedAt ||
        !subject.target.active ||
        (subject.guardian?.authorizationVersion ?? 0) >= 2147483647
      )
        throw new GuardianVersionConflictError()
      requireReviewScope(row, context, subject)
      const at = context.now(),
        proofId = randomUUID(),
        version = (subject.guardian?.authorizationVersion ?? 0) + 1
      await context.budget()
      await tx.insert(guardianAuthorities).values({
        id: proofId,
        profileId: row.profileId,
        userId: actor.userId,
        method: 'manual_review',
        purpose: 'profile_guardianship',
        state: 'confirmed',
        policyVersion: GUARDIAN_REVIEW_POLICY,
        evidenceRef: row.id,
        verifiedBy: row.reviewedByUserId,
        assessedAt: at,
        version: 1,
      })
      const guardian = {
        role: subject.guardian?.state === 'active' ? subject.guardian.role : ('companion' as const),
        state: 'active' as const,
        permissions: [...row.proposedPermissions],
        authorityDecisionRef: proofId,
        activationBasis: 'verified_transfer' as const,
        acceptedAt: at,
        startsAt: at,
        endsAt: null,
        authorizationVersion: version,
      }
      await context.budget()
      await tx
        .insert(profileGuardians)
        .values({ profileId: row.profileId, userId: actor.userId, ...guardian })
        .onConflictDoUpdate({
          target: [profileGuardians.profileId, profileGuardians.userId],
          set: guardian,
        })
      await context.budget()
      const [updated] = await tx
        .update(guardianReviewCases)
        .set({
          state: 'approved',
          version: row.version + 1,
          completedAt: at,
          acceptedByUserId: actor.userId,
          acceptedBySessionId: actor.sessionId,
          acceptedAt: at,
          acceptanceRequestId: command.requestId,
          acceptanceHash: hash,
          resultAuthorityRef: proofId,
          resultGuardianVersion: version,
        })
        .where(
          and(
            eq(guardianReviewCases.id, row.id),
            eq(guardianReviewCases.version, row.version),
            eq(guardianReviewCases.state, 'awaiting_acceptance'),
          ),
        )
        .returning()
      if (!updated) throw new GuardianVersionConflictError()
      const current = await readGovernanceGuardiansOn(
        tx,
        context.profileId,
        context.now(),
        context.budget,
      )
      const accepted = current.get(actor.userId)
      if (!accepted || accepted.row.authorityDecisionRef !== proofId)
        throw new GuardianVersionConflictError()
      context.narrow(accepted.until)
      await this.audit(tx, context, actor, row.id, command.requestId, 'accepted')
      return guardianReviewReceipt(updated, context.now())
    })
  }

  private open(actor: RegularSessionActor, hash: string, command: Opening) {
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      async () => ({ profileId: command.profileId, parties: [command.targetUserId] }),
      async (tx, context) => {
        const subject = await readReviewSubject(tx, context, command.targetUserId)
        let requester: typeof profileGuardians.$inferSelect | null = null
        if (command.origin === 'staff') await requireReviewStaff(tx, context, actor, subject)
        else if (command.origin === 'guardian_dispute') {
          if (actor.userId === command.targetUserId) throw new GuardianVersionConflictError()
          requester = requireGovernanceGuardian(context, actor.userId, 'manage_consents').row
        } else {
          if (actor.userId !== command.targetUserId || !subject.guardian)
            throw new ProfileNotFoundError()
          requester = subject.guardian
        }
        const prior = await this.find(tx, command.requestId, context.budget)
        if (prior) {
          if (
            prior.openedByUserId !== actor.userId ||
            prior.requestHash !== hash ||
            prior.profileId !== command.profileId ||
            prior.targetUserId !== command.targetUserId
          )
            throw new GuardianVersionConflictError()
          return command.origin === 'self_recovery'
            ? this.ownView(prior, actor.userId, context.now()).receipt
            : guardianReviewReceipt(prior, context.now())
        }
        if (
          (subject.guardian?.authorizationVersion ?? null) !== command.expectedGuardianVersion ||
          (subject.guardian?.authorizationVersion ?? 0) >= 2147483647
        )
          throw new GuardianVersionConflictError()
        const stage = familyDependentStage(subject.profile.birthDate, saoPauloDayKey(context.now()))
        if (stage !== 'minor' && stage !== 'unknown') throw new GuardianVersionConflictError()
        if (command.operation === 'end_guardianship')
          requireGovernanceGuardian(context, command.targetUserId)
        if (
          command.operation === 'invalidate_authority' &&
          subject.authority?.state !== 'confirmed'
        )
          throw new GuardianVersionConflictError()
        if (command.operation === 'recognize_guardianship' && !subject.target.active)
          throw new ProfileNotFoundError()
        const permissions =
          command.origin === 'self_recovery'
            ? (subject.guardian?.permissions ?? [])
            : [...command.permissions]
        if (command.operation === 'recognize_guardianship' && permissions.length === 0)
          throw new GuardianVersionConflictError()
        const at = context.now(),
          autonomy = guardianParentalAgeDeadline(subject.profile.birthDate, at, null)
        const profileLabel = GuardianReviewProfileLabelSchema.safeParse(subject.profile.name)
        if (!profileLabel.success) throw new FamilyStateConflictError()
        context.narrow(autonomy)
        const expiresAt = new Date(
          Math.min(at.getTime() + GUARDIAN_REVIEW_TTL_MS, autonomy?.getTime() ?? Infinity),
        )
        await context.budget()
        const [created] = await tx
          .insert(guardianReviewCases)
          .values({
            id: command.requestId,
            profileId: command.profileId,
            profileLabel: profileLabel.data,
            targetUserId: command.targetUserId,
            operation: command.operation,
            reason: command.reason,
            origin: command.origin,
            openedByUserId: actor.userId,
            openedBySessionId: actor.sessionId,
            requesterAuthorityRef: requester?.authorityDecisionRef ?? null,
            requesterGuardianVersion: requester?.authorizationVersion ?? null,
            targetGuardianVersion: subject.guardian?.authorizationVersion ?? null,
            targetAuthorityRef: subject.guardian?.authorityDecisionRef ?? null,
            proposedPermissions: [...permissions].sort(),
            requestHash: hash,
            subjectHash: reviewSubjectHash(subject, permissions),
            state: 'pending_review',
            version: 1,
            createdAt: at,
            expiresAt,
          })
          .returning()
        if (!created) throw new GuardianVersionConflictError()
        await this.audit(tx, context, actor, created.id, command.requestId, 'opened')
        return command.origin === 'self_recovery'
          ? this.ownView(created, actor.userId, context.now()).receipt
          : guardianReviewReceipt(created, context.now())
      },
    )
  }

  private ownView(row: GuardianReviewRow, userId: string, now: Date) {
    const receipt = guardianReviewReceipt(row, now)
    const participantReceipt =
      row.operation === 'recognize_guardianship' && row.reviewDecision !== 'approve'
        ? { ...receipt, profileLabel: 'Responsabilidade em análise' }
        : receipt
    return OwnGuardianReviewViewSchema.parse({
      receipt: participantReceipt,
      canAccept:
        row.targetUserId === userId &&
        receipt.state === 'awaiting_acceptance' &&
        row.operation === 'recognize_guardianship',
    })
  }
  private async find(
    tx: GuardianTransaction,
    caseId: string,
    budget: () => Promise<void>,
    lock = false,
    participantUserId?: string,
  ) {
    await budget()
    const query = tx
      .select()
      .from(guardianReviewCases)
      .where(
        and(
          eq(guardianReviewCases.id, caseId),
          participantUserId ? participant(participantUserId) : undefined,
        ),
      )
      .limit(1)
    const [row] = lock ? await query.for('update') : await query
    return row ?? null
  }
  private withCase<T>(
    actor: RegularSessionActor,
    caseId: string,
    execute: (
      tx: GuardianTransaction,
      context: GuardianCommandContext,
      row: GuardianReviewRow,
    ) => Promise<T>,
  ) {
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      async (tx, budget) => {
        const row = await this.find(tx, caseId, budget)
        if (!row) throw new ProfileNotFoundError()
        return { profileId: row.profileId, parties: [row.targetUserId, row.openedByUserId] }
      },
      async (tx, context) => {
        const row = await this.find(tx, caseId, context.budget, true)
        if (!row || row.profileId !== context.profileId) throw new ProfileNotFoundError()
        return execute(tx, context, row)
      },
    )
  }
  private async audit(
    tx: GuardianTransaction,
    context: GuardianCommandContext,
    actor: RegularSessionActor,
    caseId: string,
    requestId: string,
    action: string,
  ) {
    await context.budget()
    await tx.insert(auditLogs).values({
      id: randomUUID(),
      actorId: actor.userId,
      action: `auth.guardian.review.${action}`,
      method: 'POST',
      path: '/auth/guardian-review-cases',
      targetId: caseId,
      requestId,
      status: 200,
      createdAt: context.now(),
    })
  }
}
