import {
  type AgeAssessmentReview,
  AgeAssessmentReviewSchema,
  type AssurancePolicyDocument,
  type AssurancePurpose,
  AssurancePurposeSchema,
  type AssuranceQualification,
  AssuranceSubjectSchema,
  type RecordAgeAssessmentCommand,
  RecordAgeAssessmentCommandSchema,
  type RevokeAgeAssessmentCommand,
  RevokeAgeAssessmentCommandSchema,
} from '@sistemazero/core/assurance'
import {
  type AgeAssuranceDecision,
  AgeAssuranceDecisionSchema,
} from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { buildAgeAssessment } from '../../../domain/assurance/age-assessment'
import {
  AgeAssessmentConflictError,
  AgeAssessmentSubjectNotFoundError,
  AgeAssessmentUnavailableError,
} from '../../../domain/assurance/age-assessment.errors'
import { qualifyAge } from '../../../domain/assurance/age-qualification'
import { profileAgeBandAt as currentBand } from '../../../domain/assurance/profile-age-band'
import type { AgeAssessmentRepository } from '../../../domain/ports/age-assessment-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import { requireCurrentAdmin } from './administrative-authority-state'
import { readAssurancePolicyDocument } from './assurance-policy.repository'
import type { Database } from './db'
import {
  assuranceDecisionRevocations,
  assuranceDecisions,
  assuranceEvidence,
  assurancePolicies,
  auditLogs,
  profiles,
  users,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type ReadDb = Pick<Database, 'select'>
type AssessmentRow = {
  decision: typeof assuranceDecisions.$inferSelect
  evidence: typeof assuranceEvidence.$inferSelect
  policy: typeof assurancePolicies.$inferSelect
  revocation: typeof assuranceDecisionRevocations.$inferSelect | null
}

function subjectId(subject: AgeAssuranceDecision['subject']) {
  return subject.kind === 'profile' ? subject.profileId : subject.accountId
}
function evidenceSubject(
  row: typeof assuranceEvidence.$inferSelect,
): AgeAssuranceDecision['subject'] {
  if (row.profileId && !row.accountId) return { kind: 'profile', profileId: row.profileId }
  if (row.accountId && !row.profileId) return { kind: 'account', accountId: row.accountId }
  throw new AgeAssessmentUnavailableError()
}
function evidenceSelector(subject: AgeAssuranceDecision['subject']) {
  return subject.kind === 'profile'
    ? eq(assuranceEvidence.profileId, subject.profileId)
    : eq(assuranceEvidence.accountId, subject.accountId)
}
function view(row: AssessmentRow, at: Date): AgeAssuranceDecision {
  const verified =
    row.evidence.methodKind === 'manual_age_review' && row.evidence.outcome === 'verified'
  return AgeAssuranceDecisionSchema.parse({
    id: row.decision.id,
    subject: evidenceSubject(row.evidence),
    purpose: row.policy.purpose,
    methodRef: row.evidence.methodRef,
    evidenceRef: row.evidence.id,
    policyVersion: row.policy.policyVersion,
    state: row.revocation
      ? 'revoked'
      : row.decision.expiresAt.getTime() <= at.getTime()
        ? 'expired'
        : verified
          ? 'confirmed'
          : 'inconclusive',
    confidence: verified ? 'sufficient' : 'insufficient',
    ageBand: row.evidence.ageBand,
    assessedAt: row.decision.assessedAt.toISOString(),
    expiresAt: row.decision.expiresAt.toISOString(),
    guardianAuthorityDecisionRef: null,
  })
}
export async function assessmentById(db: ReadDb, id: string): Promise<AssessmentRow | null> {
  const [row] = await db
    .select({
      decision: assuranceDecisions,
      evidence: assuranceEvidence,
      policy: assurancePolicies,
      revocation: assuranceDecisionRevocations,
    })
    .from(assuranceDecisions)
    .innerJoin(assuranceEvidence, eq(assuranceEvidence.id, assuranceDecisions.evidenceId))
    .innerJoin(assurancePolicies, eq(assurancePolicies.id, assuranceEvidence.policyId))
    .leftJoin(
      assuranceDecisionRevocations,
      eq(assuranceDecisionRevocations.decisionId, assuranceDecisions.id),
    )
    .where(eq(assuranceDecisions.id, id))
    .limit(1)
  return row ?? null
}
async function lockAccounts(tx: Transaction, ids: string[]) {
  const sorted = [...new Set(ids)].sort()
  for (const id of sorted)
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${id}`}, 0))`)
  await tx
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.id, sorted))
    .orderBy(asc(users.id))
    .for('update')
}
export async function lockOperation(tx: Transaction, actor: string, requestId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`age-assessment-op:${actor}:${requestId}`}, 0))`,
  )
}
export async function lockSubject(
  tx: Transaction,
  subject: AgeAssuranceDecision['subject'],
  purpose: string,
) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`age-assessment:${subject.kind}:${subjectId(subject)}:${purpose}`}, 0))`,
  )
}
function clockNow(clock: () => Date) {
  const at = clock()
  if (!Number.isFinite(at.getTime())) throw new AgeAssessmentUnavailableError()
  return at
}
function completedAt(clock: () => Date, started: Date, deadline = Infinity) {
  const end = clockNow(clock)
  if (end < started || end.getTime() >= Math.min(started.getTime() + 2000, deadline))
    throw new AgeAssessmentUnavailableError()
  return end
}

type CurrentAgeFacts = {
  at: Date
  policy: AssurancePolicyDocument | null
  profile: typeof profiles.$inferSelect | null
  account: Pick<typeof users.$inferSelect, 'id' | 'firstName' | 'lastName'> | null
  rows: AssessmentRow[]
}
export async function readCurrentAgeFacts(
  db: ReadDb,
  subject: AgeAssuranceDecision['subject'],
  purpose: AssurancePurpose,
  clock: () => Date,
  at = clockNow(clock),
): Promise<CurrentAgeFacts> {
  const [policyRow] = await db
    .select({ id: assurancePolicies.id })
    .from(assurancePolicies)
    .where(
      and(
        eq(assurancePolicies.purpose, purpose),
        eq(assurancePolicies.subjectKind, subject.kind),
        eq(assurancePolicies.state, 'published'),
      ),
    )
    .limit(1)
  const policy = policyRow ? await readAssurancePolicyDocument(db, policyRow.id) : null
  const [profile] =
    subject.kind === 'profile'
      ? await db.select().from(profiles).where(eq(profiles.id, subject.profileId)).limit(1)
      : []
  const [account] =
    subject.kind === 'account'
      ? await db
          .select({ id: users.id, firstName: users.firstName, lastName: users.lastName })
          .from(users)
          .where(and(eq(users.id, subject.accountId), activeAccountPredicate()))
          .limit(1)
      : []
  const rows = await db
    .select({
      decision: assuranceDecisions,
      evidence: assuranceEvidence,
      policy: assurancePolicies,
      revocation: assuranceDecisionRevocations,
    })
    .from(assuranceDecisions)
    .innerJoin(assuranceEvidence, eq(assuranceEvidence.id, assuranceDecisions.evidenceId))
    .innerJoin(assurancePolicies, eq(assurancePolicies.id, assuranceEvidence.policyId))
    .leftJoin(
      assuranceDecisionRevocations,
      eq(assuranceDecisionRevocations.decisionId, assuranceDecisions.id),
    )
    .where(and(evidenceSelector(subject), eq(assurancePolicies.purpose, purpose)))
    .orderBy(
      desc(sql`${assuranceDecisionRevocations.id} is null`),
      desc(assuranceDecisions.assessedAt),
      desc(assuranceDecisions.id),
    )
    .limit(2)
  return { at, policy, profile: profile ?? null, account: account ?? null, rows }
}
function subjectPresent(facts: CurrentAgeFacts, subject: AgeAssuranceDecision['subject']) {
  return subject.kind === 'profile' ? facts.profile?.status === 'active' : Boolean(facts.account)
}
export function qualificationFromFacts(
  facts: CurrentAgeFacts,
  subject: AgeAssuranceDecision['subject'],
  purpose: AssurancePurpose,
  clock: () => Date,
): AssuranceQualification {
  const { at, policy, profile, rows } = facts
  if (!policy) return { status: 'temporarily_unavailable', reason: 'policy_unavailable' }
  if (!subjectPresent(facts, subject))
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  const row = rows[0]
  if (row && !row.revocation && rows[1] && !rows[1].revocation)
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  const result = qualifyAge({
    purpose,
    subject,
    policy,
    assessment: row ? view(row, at) : null,
    currentProfileAgeVersion: profile?.ageVersion ?? null,
    assessedProfileAgeVersion: row?.evidence.profileAgeVersion ?? null,
    currentProfileAgeBand: profile ? currentBand(profile.birthDate, at) : null,
    revoked: Boolean(row?.revocation),
    now: at,
  })
  const completed = clockNow(clock)
  if (
    completed < at ||
    completed.getTime() >= at.getTime() + 2000 ||
    ((result.status === 'confirmed' || result.status === 'restricted_education') &&
      completed.getTime() >= Date.parse(result.validUntil))
  )
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  return result
}

/** Shared current qualification, also usable inside another Auth-owned transaction. */
export async function readCurrentProfileEducationQualification(
  db: ReadDb,
  profileId: string,
  clock: () => Date,
) {
  const subject = { kind: 'profile' as const, profileId },
    purpose = 'educational_access' as const
  return qualificationFromFacts(
    await readCurrentAgeFacts(db, subject, purpose, clock),
    subject,
    purpose,
    clock,
  )
}

export class DrizzleAgeAssessmentRepository implements AgeAssessmentRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  async recordReviewed(actorInput: string, input: RecordAgeAssessmentCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = RecordAgeAssessmentCommandSchema.parse(input)
    const hash = sha256Hex(JSON.stringify({ operation: 'manual-age-assessment', actor, command }))
    return this.db.transaction(async (tx) => {
      await lockAccounts(
        tx,
        command.subject.kind === 'account' ? [actor, command.subject.accountId] : [actor],
      )
      await requireCurrentAdmin(tx, actor)
      const [profile] =
        command.subject.kind === 'profile'
          ? await tx
              .select()
              .from(profiles)
              .where(eq(profiles.id, command.subject.profileId))
              .limit(1)
              .for('update')
          : []
      if (command.subject.kind === 'account') {
        const [account] = await tx
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.id, command.subject.accountId), activeAccountPredicate()))
          .limit(1)
        if (!account) throw new AgeAssessmentConflictError()
      } else if (
        profile?.status !== 'active' ||
        profile.ageVersion !== command.expectedProfileAgeVersion
      )
        throw new AgeAssessmentConflictError()
      await lockOperation(tx, actor, command.requestId)
      const found = await readAssurancePolicyDocument(tx, command.policyId)
      if (!found) throw new AgeAssessmentConflictError()
      await lockSubject(tx, command.subject, found.purpose)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`assurance-policy:${found.purpose}:${found.subjectKind}`}, 0))`,
      )
      const policy = await readAssurancePolicyDocument(tx, found.id)
      if (
        policy?.state !== 'published' ||
        policy.subjectKind !== command.subject.kind ||
        policy.methods.find((method) => method.id === command.methodRef)?.kind !==
          'manual_age_review'
      )
        throw new AgeAssessmentConflictError()
      const at = clockNow(this.clock)
      if (profile && currentBand(profile.birthDate, at) !== command.ageBand)
        throw new AgeAssessmentConflictError()
      const [replay] = await tx
        .select()
        .from(assuranceEvidence)
        .where(
          and(
            eq(assuranceEvidence.recordedBy, actor),
            eq(assuranceEvidence.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (replay) {
        if (replay.requestHash !== hash) throw new AgeAssessmentConflictError()
        const [decision] = await tx
          .select({ id: assuranceDecisions.id })
          .from(assuranceDecisions)
          .where(eq(assuranceDecisions.evidenceId, replay.id))
          .limit(1)
        const row = decision ? await assessmentById(tx, decision.id) : null
        if (!row) throw new AgeAssessmentUnavailableError()
        return view(row, completedAt(this.clock, at))
      }
      const [priorRevocation] = await tx
        .select({ id: assuranceDecisionRevocations.id })
        .from(assuranceDecisionRevocations)
        .where(
          and(
            eq(assuranceDecisionRevocations.revokedBy, actor),
            eq(assuranceDecisionRevocations.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (priorRevocation) throw new AgeAssessmentConflictError()
      const decision = buildAgeAssessment({
        command,
        policy,
        assessmentId: this.newId(),
        evidenceId: this.newId(),
        now: at,
      })
      // A nova revisão substitui também resultados positivos anteriores; nunca procurar um antigo mais favorável.
      const previous = await tx
        .select({ id: assuranceDecisions.id, assessedAt: assuranceDecisions.assessedAt })
        .from(assuranceDecisions)
        .innerJoin(assuranceEvidence, eq(assuranceEvidence.id, assuranceDecisions.evidenceId))
        .innerJoin(assurancePolicies, eq(assurancePolicies.id, assuranceEvidence.policyId))
        .leftJoin(
          assuranceDecisionRevocations,
          eq(assuranceDecisionRevocations.decisionId, assuranceDecisions.id),
        )
        .where(
          and(
            evidenceSelector(command.subject),
            eq(assurancePolicies.purpose, policy.purpose),
            isNull(assuranceDecisionRevocations.id),
          ),
        )
      if (previous.some((prior) => prior.assessedAt > at)) throw new AgeAssessmentUnavailableError()
      for (const prior of previous)
        await tx.insert(assuranceDecisionRevocations).values({
          id: this.newId(),
          decisionId: prior.id,
          requestId: this.newId(),
          requestHash: hash,
          revokedBy: actor,
          revokedAt: at,
          reason: 'policy_review',
        })
      await tx.insert(assuranceEvidence).values({
        id: decision.evidenceRef,
        profileId: command.subject.kind === 'profile' ? command.subject.profileId : null,
        accountId: command.subject.kind === 'account' ? command.subject.accountId : null,
        profileAgeVersion: command.expectedProfileAgeVersion,
        policyId: policy.id,
        methodRef: command.methodRef,
        methodKind: 'manual_age_review',
        outcome: command.outcome,
        ageBand: command.ageBand,
        recordedBy: actor,
        recordedAt: at,
        reviewNote: command.reviewNote,
        requestId: command.requestId,
        requestHash: hash,
      })
      await tx.insert(assuranceDecisions).values({
        id: decision.id,
        evidenceId: decision.evidenceRef,
        assessedAt: at,
        expiresAt: new Date(decision.expiresAt),
      })
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor,
        targetId: decision.id,
        requestId: command.requestId,
        action: 'auth.age_assessment.recorded',
        method: 'POST',
        path: '/auth/admin/age-assessments',
        status: 201,
        createdAt: at,
      })
      completedAt(this.clock, at, Date.parse(decision.expiresAt))
      return decision
    })
  }

  async revoke(actorInput: string, input: RevokeAgeAssessmentCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = RevokeAgeAssessmentCommandSchema.parse(input)
    const hash = sha256Hex(JSON.stringify({ operation: 'revoke-age-assessment', actor, command }))
    return this.db.transaction(async (tx) => {
      await lockAccounts(tx, [actor])
      await requireCurrentAdmin(tx, actor)
      await lockOperation(tx, actor, command.requestId)
      const found = await assessmentById(tx, command.assessmentId)
      if (!found) throw new AgeAssessmentConflictError()
      await lockSubject(tx, evidenceSubject(found.evidence), found.policy.purpose)
      const row = await assessmentById(tx, command.assessmentId)
      if (!row) throw new AgeAssessmentConflictError()
      const [replay] = await tx
        .select()
        .from(assuranceDecisionRevocations)
        .where(
          and(
            eq(assuranceDecisionRevocations.revokedBy, actor),
            eq(assuranceDecisionRevocations.requestId, command.requestId),
          ),
        )
        .limit(1)
      const at = clockNow(this.clock)
      if (replay) {
        if (replay.requestHash !== hash || replay.decisionId !== command.assessmentId)
          throw new AgeAssessmentConflictError()
        return view(row, completedAt(this.clock, at))
      }
      const [recorded] = await tx
        .select({ id: assuranceEvidence.id })
        .from(assuranceEvidence)
        .where(
          and(
            eq(assuranceEvidence.recordedBy, actor),
            eq(assuranceEvidence.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (row.revocation || recorded || at < row.decision.assessedAt)
        throw new AgeAssessmentConflictError()
      const [revocation] = await tx
        .insert(assuranceDecisionRevocations)
        .values({
          id: this.newId(),
          decisionId: command.assessmentId,
          requestId: command.requestId,
          requestHash: hash,
          revokedBy: actor,
          revokedAt: at,
          reason: command.reason,
        })
        .returning()
      if (!revocation) throw new AgeAssessmentUnavailableError()
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor,
        targetId: command.assessmentId,
        requestId: command.requestId,
        action: 'auth.age_assessment.revoked',
        method: 'POST',
        path: '/auth/admin/age-assessments/:id/revoke',
        status: 200,
        createdAt: at,
      })
      return view({ ...row, revocation }, completedAt(this.clock, at))
    })
  }

  async reviewSubject(
    actorInput: string,
    subjectInput: AgeAssuranceDecision['subject'],
    purposeInput: AssurancePurpose,
  ): Promise<AgeAssessmentReview> {
    const actor = IdentityUuidSchema.parse(actorInput),
      subject = AssuranceSubjectSchema.parse(subjectInput),
      purpose = AssurancePurposeSchema.parse(purposeInput)
    return this.db.transaction(
      async (tx) => {
        const startedAt = clockNow(this.clock)
        await requireCurrentAdmin(tx, actor)
        const facts = await readCurrentAgeFacts(tx, subject, purpose, this.clock, startedAt)
        if (!subjectPresent(facts, subject)) throw new AgeAssessmentSubjectNotFoundError()
        const row = facts.rows[0]
        const result = AgeAssessmentReviewSchema.parse({
          subject,
          purpose,
          readAt: facts.at.toISOString(),
          label:
            facts.profile?.name ??
            `${facts.account?.firstName ?? ''} ${facts.account?.lastName ?? ''}`.trim(),
          profileAgeVersion: facts.profile?.ageVersion ?? null,
          declaredAgeBand: facts.profile ? currentBand(facts.profile.birthDate, facts.at) : null,
          policy: facts.policy,
          qualification: qualificationFromFacts(facts, subject, purpose, this.clock),
          latest: row
            ? {
                assessment: view(row, facts.at),
                policyId: row.policy.id,
                profileAgeVersion: row.evidence.profileAgeVersion,
                recordedBy: row.evidence.recordedBy,
                requestId: row.evidence.requestId,
              }
            : null,
        })
        completedAt(
          this.clock,
          facts.at,
          result.qualification.status === 'confirmed' ||
            result.qualification.status === 'restricted_education'
            ? Date.parse(result.qualification.validUntil)
            : Infinity,
        )
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async qualify(
    subjectInput: AgeAssuranceDecision['subject'],
    purposeInput: AssurancePurpose,
  ): Promise<AssuranceQualification> {
    const subject = AssuranceSubjectSchema.parse(subjectInput),
      purpose = AssurancePurposeSchema.parse(purposeInput)
    return this.db.transaction(
      async (tx) => {
        const facts = await readCurrentAgeFacts(tx, subject, purpose, this.clock)
        return qualificationFromFacts(facts, subject, purpose, this.clock)
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
