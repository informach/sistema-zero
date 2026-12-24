import {
  type ConsentDecision,
  ConsentDecisionSchema,
  ConsentPolicySchema,
  type ConsentSelection,
  ConsentSelectionSchema,
  CurrentConsentStateSchema,
  consentContextKey,
  ParentConsentChangesSchema,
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
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { ConsentCommandError } from '../../../domain/consents/consent.errors'
import {
  buildConsentOverview,
  type PublishedConsentPolicy,
} from '../../../domain/consents/consent-overview'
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
import type { Database, DbTransaction } from './db'
import { readGuardian } from './family.repository'
import { guardianAuthorityMatchesActivation } from './guardian-authority-state'
import { readCurrentParentSession, readCurrentSupportSession } from './parent-session-state'
import {
  auditLogs,
  consentPolicies,
  guardianAuthorities,
  institutionAccessTickets,
  institutionBadges,
  institutionLearnerProfiles,
  institutionLinks,
  profileConsentDecisions,
  profileGuardians,
  profiles,
  users,
} from './schema'

type DecisionRow = typeof profileConsentDecisions.$inferSelect
/** O responsável na própria sessão, ou o suporte em nome dele (só nega/retira). */
type ConsentAuthor =
  | { kind: 'parent'; userId: string; sessionId: string }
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
    const supportActorUserId = actor.kind === 'support' ? actor.impersonatorUserId : null
    // O hash do responsável continua o de antes; o do suporte leva o ator real.
    const requestHash = sha256Hex(
      JSON.stringify(
        supportActorUserId
          ? { ...command, userId: actor.userId, supportActorUserId }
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
      const guardian = await readGuardian(
        tx,
        actor.userId,
        command.profileId,
        'manage_consents',
        now,
        false,
      )
      if (!guardian) throw new ProfileNotFoundError()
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
              eq(consentPolicies.state, 'published'),
              lte(consentPolicies.publishedAt, now),
            ),
          )
          .limit(1)
          .for('share')
      }
      if (
        !policy ||
        (command.decision !== 'withdraw' && sha256Hex(policy.textBody) !== policy.textSha256)
      )
        throw new ConsentCommandError('CONSENT_POLICY_UNAVAILABLE')
      const recordedAt = this.clock()
      const currentSession = await this.authorSession(tx, actor, recordedAt)
      const currentGuardian = await readGuardian(
        tx,
        actor.userId,
        command.profileId,
        'manage_consents',
        recordedAt,
        false,
      )
      if (!currentSession || !currentGuardian) throw new ProfileNotFoundError()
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
          guardianAuthorizationVersion: currentGuardian.authorizationVersion,
          authorityDecisionRef: currentGuardian.authorityDecisionRef,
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

  async current(input: ConsentSelection, tx?: DbTransaction): Promise<CurrentConsentState> {
    const selection = ConsentSelectionSchema.parse(input)
    if (tx) return (await this.readState(tx, selection)).state
    return this.db.transaction(async (tx) => (await this.readState(tx, selection)).state, {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    })
  }

  async review(actorInput: ParentProfileActor, input: ConsentSelection) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    return this.reviewFor({ kind: 'parent', ...actor }, ConsentSelectionSchema.parse(input))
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
        const guardian = await readGuardian(
          tx,
          actor.userId,
          selection.profileId,
          'manage_consents',
          now,
          false,
        )
        if (!guardian) throw new ProfileNotFoundError()
        const facts = await this.readState(tx, selection)
        if (!['family_account', 'recovery_pending'].includes(facts.custodyKind ?? ''))
          throw new ProfileNotFoundError()
        const ownDecision = facts.decisions.find(
          (record) =>
            record.userId === actor.userId &&
            consentContextKey(record.context) === consentContextKey(selection.context),
        )
        const previous =
          facts.policy &&
          ownDecision?.decision === 'allow' &&
          ownDecision.policyId !== facts.policy.id
            ? await this.readPreviousText(tx, ownDecision)
            : null
        const completedAt = this.clock()
        const completedSession = await this.authorSession(tx, actor, completedAt)
        // Autorizar sempre pede o login recente do próprio responsável; o suporte nunca o tem.
        const reauthenticationRequired =
          actor.kind === 'support' || !(completedSession?.recent ?? false)
        if (
          !completedSession ||
          !(await readGuardian(
            tx,
            actor.userId,
            selection.profileId,
            'manage_consents',
            completedAt,
            false,
          ))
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
                changeSummary: facts.policy.changeSummary ?? null,
              }
            : null,
          // Realizador (12/12/2026): a pessoa permitiu numa versão anterior e o texto mudou.
          versionChange:
            facts.policy && previous && ownDecision
              ? {
                  previousPolicyVersion: ownDecision.policyVersion,
                  previousTextVersion: ownDecision.textVersion,
                  changeSummary: facts.policy.changeSummary ?? null,
                  // Mesa da família, lote 3 (16/12/2026): o "antes e agora" lado a lado.
                  previousTextBody: previous.textBody,
                  previousPublishedAt: previous.publishedAt,
                  publishedAt: facts.policy.publishedAt?.toISOString() ?? null,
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
            actor.kind === 'parent' &&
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

  /**
   * As autorizações da criança, no contexto da plataforma, que mudaram depois que esta pessoa
   * permitiu (o "Precisa de você" do Família, 12/12/2026): a última decisão própria por finalidade
   * é `allow` e aponta para uma versão que não é a publicada agora. Mesma porta da conferência:
   * sessão do responsável e `manage_consents`.
   */
  async changes(actorInput: ParentProfileActor, profileInput: string) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    const profileId = IdentityUuidSchema.parse(profileInput)
    return this.db.transaction(
      async (tx) => {
        const now = this.clock()
        if (!Number.isFinite(now.getTime())) throw new Error('Relógio de consentimento inválido.')
        const session = await this.authorSession(tx, { kind: 'parent', ...actor }, now)
        if (!session || session.authenticatedInFuture)
          throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
        if (!(await readGuardian(tx, actor.userId, profileId, 'manage_consents', now, false)))
          throw new ProfileNotFoundError()
        const latest = await tx
          .selectDistinctOn([profileConsentDecisions.purpose], {
            purpose: profileConsentDecisions.purpose,
            decision: profileConsentDecisions.decision,
            policyId: profileConsentDecisions.policyId,
            policyVersion: profileConsentDecisions.policyVersion,
          })
          .from(profileConsentDecisions)
          .where(
            and(
              eq(profileConsentDecisions.profileId, profileId),
              eq(profileConsentDecisions.userId, actor.userId),
              eq(profileConsentDecisions.contextKey, 'platform'),
            ),
          )
          .orderBy(profileConsentDecisions.purpose, desc(profileConsentDecisions.sequence))
          .limit(100)
        const allowed = latest.filter((row) => row.decision === 'allow')
        if (!allowed.length) return ParentConsentChangesSchema.parse({ profileId, changes: [] })
        const published = await tx
          .select({
            id: consentPolicies.id,
            purpose: consentPolicies.purpose,
            policyVersion: consentPolicies.policyVersion,
            changeSummary: consentPolicies.changeSummary,
          })
          .from(consentPolicies)
          .where(
            and(
              inArray(
                consentPolicies.purpose,
                allowed.map((row) => row.purpose),
              ),
              eq(consentPolicies.contextKind, 'platform'),
              eq(consentPolicies.state, 'published'),
              lte(consentPolicies.publishedAt, now),
            ),
          )
        const current = new Map(published.map((row) => [row.purpose, row]))
        const changes = allowed.flatMap((row) => {
          const policy = current.get(row.purpose)
          return policy && policy.id !== row.policyId
            ? [
                {
                  purpose: row.purpose,
                  previousPolicyVersion: row.policyVersion,
                  policyVersion: policy.policyVersion,
                  changeSummary: policy.changeSummary ?? null,
                },
              ]
            : []
        })
        return ParentConsentChangesSchema.parse({ profileId, changes: changes.slice(0, 50) })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  /**
   * Tudo o que a criança pode fazer (aba Autorizações do Família, Mesa da família, lote 3,
   * 16/12/2026): plataforma, sessões de oficina e escolas numa leitura só. Mesma porta da
   * conferência: sessão do responsável e `manage_consents` no começo e no fim, custódia familiar.
   * O nome da escola sai do bilhete ou do crachá quando o Auth o tem; a oficina fica só com o tipo.
   */
  async overview(actorInput: ParentProfileActor, profileInput: string) {
    const actor = ParentProfileActorSchema.parse(actorInput)
    const profileId = IdentityUuidSchema.parse(profileInput)
    return this.db.transaction(
      async (tx) => {
        const now = this.clock()
        if (!Number.isFinite(now.getTime())) throw new Error('Relógio de consentimento inválido.')
        const author = { kind: 'parent' as const, ...actor }
        const session = await this.authorSession(tx, author, now)
        if (!session || session.authenticatedInFuture)
          throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
        if (!(await readGuardian(tx, actor.userId, profileId, 'manage_consents', now, false)))
          throw new ProfileNotFoundError()
        const [profile] = await tx
          .select({ status: profiles.status, custodyKind: profiles.custodyKind })
          .from(profiles)
          .where(eq(profiles.id, profileId))
          .limit(1)
        if (
          profile?.status !== 'active' ||
          !['family_account', 'recovery_pending'].includes(profile.custodyKind ?? '')
        )
          throw new ProfileNotFoundError()
        const policyRows = await tx
          .select()
          .from(consentPolicies)
          .where(and(eq(consentPolicies.state, 'published'), lte(consentPolicies.publishedAt, now)))
        const policies: PublishedConsentPolicy[] = policyRows.flatMap((row) =>
          row.publishedAt && sha256Hex(row.textBody) === row.textSha256
            ? [
                {
                  ...ConsentPolicySchema.parse({
                    id: row.id,
                    purpose: row.purpose,
                    contextKind: row.contextKind,
                    policyVersion: row.policyVersion,
                    textVersion: row.textVersion,
                    textSha256: row.textSha256,
                    state: row.state,
                  }),
                  state: 'published' as const,
                  publishedAt: row.publishedAt.toISOString(),
                },
              ]
            : [],
        )
        const records = await tx
          .selectDistinctOn([
            profileConsentDecisions.userId,
            profileConsentDecisions.purpose,
            profileConsentDecisions.contextKey,
          ])
          .from(profileConsentDecisions)
          .where(eq(profileConsentDecisions.profileId, profileId))
          .orderBy(
            profileConsentDecisions.userId,
            profileConsentDecisions.purpose,
            profileConsentDecisions.contextKey,
            desc(profileConsentDecisions.sequence),
          )
          .limit(2_001)
        if (records.length > 2_000)
          throw new Error('Revisão necessária para o histórico de consentimentos.')
        const guardians = await this.readConsentGuardians(tx, profileId, profile.custodyKind, now)
        const links = await tx
          .select({ institutionId: institutionLinks.institutionId })
          .from(institutionLinks)
          .where(
            and(
              eq(institutionLinks.subjectId, profileId),
              eq(institutionLinks.subjectKind, 'profile'),
              eq(institutionLinks.status, 'active'),
            ),
          )
        const learners = await tx
          .select({ institutionId: institutionLearnerProfiles.institutionId })
          .from(institutionLearnerProfiles)
          .where(
            and(
              eq(institutionLearnerProfiles.profileId, profileId),
              isNull(institutionLearnerProfiles.endedAt),
            ),
          )
        const decisions = records.map(decisionView)
        const linkedInstitutionIds = [
          ...new Set([...links, ...learners].map((row) => row.institutionId)),
        ].sort()
        const institutionIds = [
          ...new Set([
            ...linkedInstitutionIds,
            ...decisions.flatMap((record) =>
              record.context.kind === 'institution' ? [record.context.institutionId] : [],
            ),
          ]),
        ]
        const institutionNames = new Map<string, string>()
        if (institutionIds.length) {
          // O nome mais recente que a escola mandou no crachá ou no bilhete (nome público dela).
          const named = [
            ...(await tx
              .select({
                institutionId: institutionBadges.institutionId,
                name: institutionBadges.institutionName,
                at: institutionBadges.createdAt,
              })
              .from(institutionBadges)
              .where(inArray(institutionBadges.institutionId, institutionIds))
              .orderBy(desc(institutionBadges.createdAt))
              .limit(500)),
            ...(await tx
              .select({
                institutionId: institutionAccessTickets.institutionId,
                name: institutionAccessTickets.institutionName,
                at: institutionAccessTickets.createdAt,
              })
              .from(institutionAccessTickets)
              .where(inArray(institutionAccessTickets.institutionId, institutionIds))
              .orderBy(desc(institutionAccessTickets.createdAt))
              .limit(500)),
          ].sort((left, right) => right.at.getTime() - left.at.getTime())
          for (const row of named)
            if (!institutionNames.has(row.institutionId))
              institutionNames.set(row.institutionId, row.name)
        }
        const overview = buildConsentOverview({
          profileId,
          viewerUserId: actor.userId,
          policies,
          decisions,
          supportDecisionIds: new Set(
            records.filter((row) => row.supportActorUserId !== null).map((row) => row.id),
          ),
          guardians: guardians.map(({ userId, authorizationVersion, authorityDecisionRef }) => ({
            userId,
            authorizationVersion,
            authorityDecisionRef,
          })),
          linkedInstitutionIds,
          institutionNames,
          now,
        })
        const completedAt = this.clock()
        if (completedAt.getTime() >= now.getTime() + 2_000)
          throw new Error('A consulta de consentimento ultrapassou a validade.')
        if (
          !(await this.authorSession(tx, author, completedAt)) ||
          !(await readGuardian(tx, actor.userId, profileId, 'manage_consents', completedAt, false))
        )
          throw new ProfileNotFoundError()
        return overview
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  /**
   * O texto da versão que a pessoa permitiu (o "antes" da revisão, Mesa da família, lote 3): a
   * versão antiga continua em `consent_policies` (retirada ou substituída, nunca apagada). O texto
   * só sai quando confere com o hash guardado e com o da decisão; senão vai `null`, sem inventar.
   */
  private async readPreviousText(tx: Pick<Database, 'select'>, decision: ConsentDecision) {
    const [row] = await tx
      .select({
        textBody: consentPolicies.textBody,
        textSha256: consentPolicies.textSha256,
        publishedAt: consentPolicies.publishedAt,
      })
      .from(consentPolicies)
      .where(eq(consentPolicies.id, decision.policyId))
      .limit(1)
    if (!row) return { textBody: null, publishedAt: null }
    const intact =
      row.textSha256 === decision.textSha256 && sha256Hex(row.textBody) === row.textSha256
    return {
      textBody: intact ? row.textBody : null,
      publishedAt: row.publishedAt?.toISOString() ?? null,
    }
  }

  /** Os responsáveis com `manage_consents` em vigor agora (aceite de quem saiu não conta). */
  private async readConsentGuardians(
    tx: Pick<Database, 'select'>,
    profileId: string,
    custodyKind: string | null,
    now: Date,
  ) {
    return custodyKind === 'family_account'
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
              eq(profileGuardians.profileId, profileId),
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
  }

  private async readState(
    tx: Pick<Database, 'select' | 'selectDistinctOn'>,
    selection: ConsentSelection,
  ) {
    const contextKey = consentContextKey(selection.context)
    const now = this.clock()
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de consentimento inválido.')
    const [profile] = await tx
      .select({ status: profiles.status, custodyKind: profiles.custodyKind })
      .from(profiles)
      .where(eq(profiles.id, selection.profileId))
      .limit(1)
    if (profile?.status !== 'active') throw new ProfileNotFoundError()
    const [row] = await tx
      .select()
      .from(consentPolicies)
      .where(
        and(
          eq(consentPolicies.purpose, selection.purpose),
          eq(consentPolicies.contextKind, selection.context.kind),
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
            policyVersion: row.policyVersion,
            textVersion: row.textVersion,
            textSha256: row.textSha256,
            state: row.state,
          })
        : null
    const records = await tx
      .selectDistinctOn([profileConsentDecisions.userId, profileConsentDecisions.contextKey])
      .from(profileConsentDecisions)
      .where(
        and(
          eq(profileConsentDecisions.profileId, selection.profileId),
          eq(profileConsentDecisions.purpose, selection.purpose),
          inArray(profileConsentDecisions.contextKey, [...new Set([contextKey, 'platform'])]),
        ),
      )
      .orderBy(
        profileConsentDecisions.userId,
        profileConsentDecisions.contextKey,
        desc(profileConsentDecisions.sequence),
      )
      .limit(1_001)
    if (records.length > 1_000)
      throw new Error('Revisão necessária para o histórico de consentimentos.')
    const guardians = await this.readConsentGuardians(
      tx,
      selection.profileId,
      profile.custodyKind,
      now,
    )
    const decisions = records.map(decisionView)
    const result = resolveCurrentConsent({
      selection,
      policy,
      decisions,
      guardians: guardians.map(({ userId, authorizationVersion, authorityDecisionRef }) => ({
        userId,
        authorizationVersion,
        authorityDecisionRef,
      })),
      now,
    })
    let until = now.getTime() + 2_000
    if (result.state === 'allowed')
      for (const decision of decisions.filter((record) =>
        result.decisionRefs.includes(record.id),
      )) {
        const author = guardians.find((guardian) => guardian.userId === decision.userId)
        if (decision.expiresAt) until = Math.min(until, Date.parse(decision.expiresAt))
        if (author?.endsAt) until = Math.min(until, author.endsAt.getTime())
        if (author?.proofEnd) until = Math.min(until, author.proofEnd.getTime())
      }
    if (this.clock().getTime() >= until)
      throw new Error('A consulta de consentimento ultrapassou a validade.')
    const state = CurrentConsentStateSchema.parse({
      ...result,
      selection,
      validUntil: new Date(until).toISOString(),
    })
    return { state, policy: policy ? row : null, decisions, custodyKind: profile.custodyKind }
  }
}
