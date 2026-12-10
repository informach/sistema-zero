import {
  type ConsentDecision,
  ConsentDecisionSchema,
  ConsentPolicySchema,
  type ConsentSelection,
  ConsentSelectionSchema,
  CurrentConsentStateSchema,
  consentContextKey,
  ParentConsentReviewSchema,
  type RecordConsentCommand,
  RecordConsentCommandSchema,
  resolveCurrentConsent,
} from '@sistemazero/core/consents'
import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { ConsentCommandError } from '../../../domain/consents/consent.errors'
import {
  type ConsentRepository,
  type CurrentConsentState,
  type SupportProfileActor,
  SupportProfileActorSchema,
} from '../../../domain/ports/consent-repository.port'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import { ParentReauthenticationRequiredError } from '../../../domain/study-access/errors'
import { isRecentParentAuth } from '../../../domain/study-access/policy'
import { activeAccountPredicate } from './account-deletion-state'
import { readAdultLearnerStudyScope } from './adult-learner-study-state'
import type { Database } from './db'
import { readGuardian } from './family.repository'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import { guardianAuthorityMatchesActivation } from './guardian-authority-state'
import { readCurrentParentSession, readCurrentSupportSession } from './parent-session-state'
import {
  auditLogs,
  consentPolicies,
  guardianAuthorities,
  profileAdultOwners,
  profileConsentDecisions,
  profileGuardians,
  profiles,
  users,
} from './schema'

type DecisionRow = typeof profileConsentDecisions.$inferSelect
/** O responsável na própria sessão, ou o suporte em nome dele (só nega/retira). */
type ConsentAuthor =
  | { kind: 'parent'; userId: string; sessionId: string }
  | { kind: 'owner'; userId: string; sessionId: string }
  | { kind: 'support'; userId: string; impersonatorUserId: string }
function decisionView(row: DecisionRow): ConsentDecision {
  let context: ConsentSelection['context']
  if (row.contextKey === 'platform') context = { kind: 'platform' }
  else if (row.contextKey.startsWith('workshop_session:'))
    context = {
      kind: 'workshop_session',
      sessionId: row.contextKey.slice('workshop_session:'.length),
    }
  else if (row.contextKey.startsWith('institution:'))
    context = { kind: 'institution', institutionId: row.contextKey.slice('institution:'.length) }
  else throw new Error('Contexto de consentimento persistido inválido.')
  return ConsentDecisionSchema.parse({
    id: row.id,
    profileId: row.profileId,
    userId: row.userId,
    purpose: row.purpose,
    context,
    decision: row.decision,
    sequence: row.sequence,
    guardianAuthorizationVersion: row.guardianAuthorizationVersion,
    authorityDecisionRef: row.authorityDecisionRef,
    ...(row.authorKind === 'adult_learner'
      ? { ownerAuthorizationVersion: row.ownerAuthorizationVersion }
      : {}),
    policyId: row.policyId,
    policyVersion: row.policyVersion,
    textVersion: row.textVersion,
    textSha256: row.textSha256,
    replacesDecisionId: row.replacesDecisionId,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt?.toISOString() ?? null,
  })
}

export class DrizzleConsentRepository implements ConsentRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}
  async record(actorInput: ParentProfileActor, commandInput: RecordConsentCommand) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    return this.recordFor(
      { kind: 'parent', ...actor },
      RecordConsentCommandSchema.parse(commandInput),
    )
  }

  async recordAsOwner(actorInput: ParentProfileActor, commandInput: RecordConsentCommand) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    return this.recordFor(
      { kind: 'owner', ...actor },
      RecordConsentCommandSchema.parse(commandInput),
    )
  }

  /** Retirar é livre: o suporte não precisa do login recente, mas nunca concede. */
  async recordAsSupport(actorInput: SupportProfileActor, commandInput: RecordConsentCommand) {
    const actor = SupportProfileActorSchema.parse(actorInput),
      command = RecordConsentCommandSchema.parse(commandInput)
    if (command.decision === 'allow')
      throw new ConsentCommandError('CONSENT_SUPPORT_ALLOW_FORBIDDEN')
    return this.recordFor({ kind: 'support', ...actor }, command)
  }

  /** Lê a sessão do autor no instante; `null` quando ela já não vale. Recência só do responsável. */
  private async authorSession(
    tx: Pick<Database, 'select'>,
    actor: ConsentAuthor,
    at: Date,
  ): Promise<{ recent: boolean; authenticatedInFuture: boolean } | null> {
    if (actor.kind === 'support')
      return (await readCurrentSupportSession(tx, actor.userId, actor.impersonatorUserId, at))
        ? { recent: true, authenticatedInFuture: false }
        : null
    const session = await readCurrentParentSession(tx, actor.userId, actor.sessionId, at)
    if (!session) return null
    const authenticatedInFuture = session.authenticatedAt > Math.floor(at.getTime() / 1_000)
    return {
      recent: !authenticatedInFuture && isRecentParentAuth(session.authenticatedAt, at),
      authenticatedInFuture,
    }
  }

  private async recordFor(actor: ConsentAuthor, command: RecordConsentCommand) {
    const contextKey = consentContextKey(command.context)
    const authorKind = actor.kind === 'owner' ? 'adult_learner' : 'guardian'
    const supportActorUserId = actor.kind === 'support' ? actor.impersonatorUserId : null
    // O hash do responsável continua o de antes; o do suporte leva o ator real.
    const requestHash = sha256Hex(
      JSON.stringify(
        supportActorUserId
          ? { ...command, userId: actor.userId, supportActorUserId }
          : actor.kind === 'owner'
            ? { ...command, userId: actor.userId, authorKind }
            : { ...command, userId: actor.userId },
      ),
    )
    return this.db.transaction(async (tx) => {
      // Mesma ordem dos convites/retirada de guardião: ator, usuário, perfil; nenhuma chamada externa sob locks.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.userId}`}, 0))`,
      )
      const [user] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, actor.userId), activeAccountPredicate()))
        .limit(1)
        .for('update')
      const [profile] = await tx
        .select({ id: profiles.id, custodyKind: profiles.custodyKind })
        .from(profiles)
        .where(and(eq(profiles.id, command.profileId), eq(profiles.status, 'active')))
        .limit(1)
        .for('update')
      const now = this.clock()
      if (!Number.isFinite(now.getTime())) throw new Error('Relógio de consentimento inválido.')
      if (
        !user ||
        !profile ||
        !['family_account', 'recovery_pending'].includes(profile.custodyKind ?? '')
      )
        throw new ProfileNotFoundError()
      const session = await this.authorSession(tx, actor, now)
      if (!session) throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
      if (!session.recent) throw new ParentReauthenticationRequiredError()
      if (!(await this.authority(tx, actor, command.profileId, now)))
        throw new ProfileNotFoundError()
      const [replay] = await tx
        .select()
        .from(profileConsentDecisions)
        .where(
          and(
            eq(profileConsentDecisions.userId, actor.userId),
            eq(profileConsentDecisions.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (replay) {
        if (replay.requestHash !== requestHash)
          throw new ConsentCommandError('CONSENT_IDEMPOTENCY_CONFLICT')
        return decisionView(replay)
      }
      const [previous] = await tx
        .select()
        .from(profileConsentDecisions)
        .where(
          and(
            eq(profileConsentDecisions.profileId, command.profileId),
            eq(profileConsentDecisions.userId, actor.userId),
            eq(profileConsentDecisions.purpose, command.purpose),
            eq(profileConsentDecisions.contextKey, contextKey),
          ),
        )
        .orderBy(desc(profileConsentDecisions.sequence))
        .limit(1)
      if (
        (previous?.sequence ?? 0) !== command.expectedSequence ||
        (previous?.id ?? null) !== command.replacesDecisionId
      )
        throw new ConsentCommandError('CONSENT_VERSION_CONFLICT')
      if (previous?.decision === 'deny' && command.decision === 'allow')
        throw new ConsentCommandError('CONSENT_WITHDRAW_REQUIRED')
      if (command.decision === 'withdraw' && (!previous || previous.decision === 'withdraw'))
        throw new ConsentCommandError('CONSENT_VERSION_CONFLICT')
      let policy: typeof consentPolicies.$inferSelect | undefined
      if (command.decision === 'withdraw') {
        // Retirada própria continua disponível depois de uma troca/retirada da política antiga.
        if (!previous || command.policyId !== previous.policyId)
          throw new ConsentCommandError('CONSENT_VERSION_CONFLICT')
        ;[policy] = await tx
          .select()
          .from(consentPolicies)
          .where(eq(consentPolicies.id, previous.policyId))
          .limit(1)
          .for('share')
      } else {
        if (profile.custodyKind === 'recovery_pending' && command.decision === 'allow')
          throw new ConsentCommandError('CONSENT_POLICY_UNAVAILABLE')
        ;[policy] = await tx
          .select()
          .from(consentPolicies)
          .where(
            and(
              eq(consentPolicies.id, command.policyId),
              eq(consentPolicies.purpose, command.purpose),
              eq(consentPolicies.contextKind, command.context.kind),
              eq(consentPolicies.authorKind, authorKind),
              eq(consentPolicies.state, 'published'),
              lte(consentPolicies.publishedAt, now),
            ),
          )
          .limit(1)
          .for('share')
      }
      if (
        !policy ||
        policy.authorKind !== authorKind ||
        (command.decision !== 'withdraw' && sha256Hex(policy.textBody) !== policy.textSha256)
      )
        throw new ConsentCommandError('CONSENT_POLICY_UNAVAILABLE')
      const recordedAt = this.clock()
      if (
        !Number.isFinite(recordedAt.getTime()) ||
        recordedAt < now ||
        recordedAt.getTime() - now.getTime() >= 2_000
      )
        throw new Error('A gravação de consentimento ultrapassou a validade.')
      const currentSession = await this.authorSession(tx, actor, recordedAt)
      const authority = await this.authority(tx, actor, command.profileId, recordedAt)
      if (!currentSession || !authority) throw new ProfileNotFoundError()
      if (!currentSession.recent) throw new ParentReauthenticationRequiredError()
      const [record] = await tx
        .insert(profileConsentDecisions)
        .values({
          id: this.newId(),
          profileId: command.profileId,
          userId: actor.userId,
          purpose: command.purpose,
          contextKey,
          policyId: policy.id,
          decision: command.decision,
          sequence: command.expectedSequence + 1,
          authorKind,
          ...authority,
          policyVersion: policy.policyVersion,
          textVersion: policy.textVersion,
          textSha256: policy.textSha256,
          requestId: command.requestId,
          requestHash,
          replacesDecisionId: command.replacesDecisionId,
          supportActorUserId,
          createdAt: recordedAt,
          expiresAt: null,
        })
        .returning()
      if (!record) throw new Error('A decisão não retornou recibo.')
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor.userId,
        impersonatorId: supportActorUserId,
        action: 'auth.profile.consent.recorded',
        method: 'POST',
        path: `/auth/profiles/${command.profileId}/consents`,
        targetId: record.id,
        status: 201,
        requestId: command.requestId,
        createdAt: recordedAt,
      })
      return decisionView(record)
    })
  }

  async current(input: ConsentSelection): Promise<CurrentConsentState> {
    const selection = ConsentSelectionSchema.parse(input)
    return this.db.transaction(async (tx) => (await this.readState(tx, selection)).state, {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    })
  }

  async review(actorInput: ParentProfileActor, input: ConsentSelection) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    return this.reviewFor({ kind: 'parent', ...actor }, ConsentSelectionSchema.parse(input))
  }

  async reviewAsOwner(actorInput: ParentProfileActor, input: ConsentSelection) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    return this.reviewFor({ kind: 'owner', ...actor }, ConsentSelectionSchema.parse(input))
  }

  /** A prova do titular é própria; nunca é convertida em guarda parental. */
  private async authority(
    tx: Pick<Database, 'select'>,
    actor: ConsentAuthor,
    profileId: string,
    at: Date,
  ) {
    if (actor.kind === 'owner') {
      const own = await readAdultLearnerStudyScope(tx, actor.userId, profileId, at)
      return own
        ? {
            guardianAuthorizationVersion: null,
            authorityDecisionRef: null,
            ownerAuthorizationVersion: own.authorizationVersion,
          }
        : null
    }
    const guardian = await readGuardian(tx, actor.userId, profileId, 'manage_consents', at, false)
    return guardian
      ? {
          guardianAuthorizationVersion: guardian.authorizationVersion,
          authorityDecisionRef: guardian.authorityDecisionRef,
          ownerAuthorizationVersion: null,
        }
      : null
  }

  /** O suporte vê o estado para recusar ou retirar; a revisão nunca oferece autorizar. */
  async reviewAsSupport(actorInput: SupportProfileActor, input: ConsentSelection) {
    const actor = SupportProfileActorSchema.parse(actorInput)
    return this.reviewFor({ kind: 'support', ...actor }, ConsentSelectionSchema.parse(input))
  }

  private async reviewFor(actor: ConsentAuthor, selection: ConsentSelection) {
    return this.db.transaction(
      async (tx) => {
        const now = this.clock()
        if (!Number.isFinite(now.getTime())) throw new Error('Relógio de consentimento inválido.')
        const session = await this.authorSession(tx, actor, now)
        if (!session || session.authenticatedInFuture)
          throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
        if (!(await this.authority(tx, actor, selection.profileId, now)))
          throw new ProfileNotFoundError()
        const facts = await this.readState(tx, selection)
        if (!['family_account', 'recovery_pending'].includes(facts.custodyKind ?? ''))
          throw new ProfileNotFoundError()
        const ownDecision = facts.decisions.find(
          (record) =>
            record.userId === actor.userId &&
            consentContextKey(record.context) === consentContextKey(selection.context),
        )
        const completedAt = this.clock()
        const completedSession = await this.authorSession(tx, actor, completedAt)
        // Autorizar sempre pede o login recente do próprio responsável; o suporte nunca o tem.
        const reauthenticationRequired =
          actor.kind === 'support' || !(completedSession?.recent ?? false)
        if (
          !completedSession ||
          !(await this.authority(tx, actor, selection.profileId, completedAt))
        )
          throw new ProfileNotFoundError()
        return ParentConsentReviewSchema.parse({
          selection,
          policy: facts.policy
            ? {
                id: facts.policy.id,
                purpose: facts.policy.purpose,
                contextKind: facts.policy.contextKind,
                policyVersion: facts.policy.policyVersion,
                textVersion: facts.policy.textVersion,
                textSha256: facts.policy.textSha256,
                textBody: facts.policy.textBody,
              }
            : null,
          ownDecision: ownDecision
            ? {
                id: ownDecision.id,
                decision: ownDecision.decision,
                sequence: ownDecision.sequence,
                policyId: ownDecision.policyId,
                policyVersion: ownDecision.policyVersion,
                textVersion: ownDecision.textVersion,
                createdAt: ownDecision.createdAt,
                expiresAt: ownDecision.expiresAt,
              }
            : null,
          effective: { state: facts.state.state, reason: facts.state.reason },
          custody: facts.custodyKind,
          reauthenticationRequired,
          canAllow: Boolean(
            actor.kind !== 'support' &&
              facts.policy &&
              facts.custodyKind === 'family_account' &&
              ownDecision?.decision !== 'deny' &&
              !reauthenticationRequired,
          ),
          blockedByGeneralDecision:
            selection.context.kind !== 'platform' &&
            facts.decisions.some(
              (record) => record.context.kind === 'platform' && record.decision === 'deny',
            ),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  private async readState(
    tx: Pick<Database, 'select' | 'selectDistinctOn'>,
    selection: ConsentSelection,
  ) {
    const contextKey = consentContextKey(selection.context)
    const now = this.clock()
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de consentimento inválido.')
    const [profile] = await tx
      .select({
        status: profiles.status,
        custodyKind: profiles.custodyKind,
        birthDate: profiles.birthDate,
        parentalContext: guardianMinorAgePredicate(now),
      })
      .from(profiles)
      .where(eq(profiles.id, selection.profileId))
      .limit(1)
    if (profile?.status !== 'active') throw new ProfileNotFoundError()
    const authorKind = profile.parentalContext ? 'guardian' : 'adult_learner'
    const [owner] = profile.parentalContext
      ? []
      : await tx
          .select({
            userId: profileAdultOwners.userId,
            authorizationVersion: profileAdultOwners.version,
          })
          .from(profileAdultOwners)
          .innerJoin(users, eq(users.id, profileAdultOwners.userId))
          .where(
            and(
              eq(profileAdultOwners.profileId, selection.profileId),
              lte(profileAdultOwners.confirmedAt, now),
              activeAccountPredicate(),
            ),
          )
          .limit(1)
    const [row] = await tx
      .select()
      .from(consentPolicies)
      .where(
        and(
          eq(consentPolicies.purpose, selection.purpose),
          eq(consentPolicies.contextKind, selection.context.kind),
          eq(consentPolicies.authorKind, authorKind),
          eq(consentPolicies.state, 'published'),
          lte(consentPolicies.publishedAt, now),
        ),
      )
      .limit(1)
    const policy =
      row && sha256Hex(row.textBody) === row.textSha256
        ? ConsentPolicySchema.parse({
            id: row.id,
            purpose: row.purpose,
            contextKind: row.contextKind,
            ...(row.authorKind === 'adult_learner' ? { authorKind: row.authorKind } : {}),
            policyVersion: row.policyVersion,
            textVersion: row.textVersion,
            textSha256: row.textSha256,
            state: row.state,
          })
        : null
    const records =
      profile.parentalContext || owner
        ? await tx
            .selectDistinctOn([profileConsentDecisions.userId, profileConsentDecisions.contextKey])
            .from(profileConsentDecisions)
            .where(
              and(
                eq(profileConsentDecisions.profileId, selection.profileId),
                eq(profileConsentDecisions.purpose, selection.purpose),
                eq(profileConsentDecisions.authorKind, authorKind),
                owner ? eq(profileConsentDecisions.userId, owner.userId) : undefined,
                inArray(profileConsentDecisions.contextKey, [...new Set([contextKey, 'platform'])]),
              ),
            )
            .orderBy(
              profileConsentDecisions.userId,
              profileConsentDecisions.contextKey,
              desc(profileConsentDecisions.sequence),
            )
            .limit(1_001)
        : []
    if (records.length > 1_000)
      throw new Error('Revisão necessária para o histórico de consentimentos.')
    const guardians =
      profile.parentalContext && profile.custodyKind === 'family_account'
        ? await tx
            .select({
              userId: profileGuardians.userId,
              authorizationVersion: profileGuardians.authorizationVersion,
              authorityDecisionRef: profileGuardians.authorityDecisionRef,
              endsAt: profileGuardians.endsAt,
              proofEnd: guardianAuthorities.expiresAt,
            })
            .from(profileGuardians)
            .innerJoin(users, eq(users.id, profileGuardians.userId))
            .innerJoin(
              guardianAuthorities,
              eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
            )
            .where(
              and(
                eq(profileGuardians.profileId, selection.profileId),
                eq(profileGuardians.state, 'active'),
                activeAccountPredicate(),
                lte(profileGuardians.startsAt, now),
                or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
                guardianAuthorityMatchesActivation(),
                eq(guardianAuthorities.state, 'confirmed'),
                lte(guardianAuthorities.assessedAt, now),
                or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
                sql`'manage_consents' = any(${profileGuardians.permissions})`,
              ),
            )
        : []
    const decisions = records.map(decisionView)
    const result = resolveCurrentConsent({
      selection,
      policy,
      authorKind,
      owner,
      decisions,
      guardians: guardians.map(({ userId, authorizationVersion, authorityDecisionRef }) => ({
        userId,
        authorizationVersion,
        authorityDecisionRef,
      })),
      now,
    })
    let until = Math.min(
      now.getTime() + 2_000,
      profile.parentalContext
        ? (guardianParentalAgeDeadline(profile.birthDate, now, null)?.getTime() ?? Infinity)
        : Infinity,
    )
    if (result.state === 'allowed')
      for (const decision of decisions.filter((record) =>
        result.decisionRefs.includes(record.id),
      )) {
        const author = guardians.find((guardian) => guardian.userId === decision.userId)
        if (decision.expiresAt) until = Math.min(until, Date.parse(decision.expiresAt))
        if (author?.endsAt) until = Math.min(until, author.endsAt.getTime())
        if (author?.proofEnd) until = Math.min(until, author.proofEnd.getTime())
      }
    const completed = this.clock().getTime()
    if (!Number.isFinite(completed) || completed < now.getTime() || completed >= until)
      throw new Error('A consulta de consentimento ultrapassou a validade.')
    const state = CurrentConsentStateSchema.parse({
      ...result,
      selection,
      validUntil: new Date(until).toISOString(),
    })
    return { state, policy: policy ? row : null, decisions, custodyKind: profile.custodyKind }
  }
}
