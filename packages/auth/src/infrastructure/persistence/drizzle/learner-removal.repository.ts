import {
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalConfirmationRecord,
  LearnerRemovalConfirmationRecordSchema,
  type LearnerRemovalNamespace,
  type LearnerRemovalPeerReceipt,
  LearnerRemovalPeerReceiptSchema,
  type LearnerRemovalPurpose,
  type LearnerRemovalPurposeRequest,
  LearnerRemovalPurposeRequestSchema,
  LearnerRemovalPurposeSchema,
  type LearnerRemovalView,
  LearnerRemovalViewSchema,
  learnerRemovalCancelable,
  learnerRemovalConsentScopeHash,
  learnerRemovalFinalizable,
  learnerRemovalPeerReceiptMatches,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import {
  type GuardianActionConsent,
  GuardianActionConsentSchema,
  guardianActionConsentComplete,
  guardianActionConsentSummary,
  guardianActionRosterMatches,
} from '@sistemazero/core/family-identity/guardian-action-consent'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  lte,
  ne,
  or,
  type SQL,
  type SQLWrapper,
  sql,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import {
  LearnerRemovalConflictError,
  LearnerRemovalPrincipalRequiredError,
  LearnerRemovalPurposeUnavailableError,
  LearnerRemovalSchoolLinkedError,
} from '../../../domain/profile/learner-removal.errors'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import { adultLearnerOwnerPredicate } from './adult-learner-study-state'
import type { Database } from './db'
import { guardianActionRoster } from './guardian-action-state'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import {
  currentGuardianAuthorityPredicate,
  guardianAuthorityDeadline,
} from './guardian-authority-state'
import {
  type GuardianCommandContext,
  readCurrentGuardiansOn,
  writeGuardianChange,
} from './guardian-governance-state'
import { readForOwnRegularSession } from './own-regular-read'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import {
  PROFILE_MERGE_HOLDING_STATES,
  PROFILE_MERGE_TERMINAL_STATES,
  profileMergeRunsOf,
} from './profile-merge.repository'
import { readCurrentRegularSession } from './regular-session-state'
import {
  guardianAuthorities,
  guardianChanges,
  guardianCreationDeclarations,
  guardianInvitations,
  guardianReviewCases,
  institutionAccessTickets,
  institutionBadges,
  institutionLearnerProfiles,
  institutionLinks,
  institutionSchoolSessions,
  learnerRemovalOperations as operations,
  profileAdultOwners,
  profileCreationIntents,
  profileGuardians,
  profileMergeRuns,
  profiles,
  studyCodes,
  studyGrants,
  users,
} from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof operations.$inferSelect
const LIVE = ['awaiting_consents', 'scheduled', 'erasing', 'review'] as const
type RemovalAuthor = { kind: 'parent' | 'owner'; userId: string; sessionId: string }
type RemovalOwner = RemovalAuthor & { kind: 'owner' }
function ownerActor(input: RegularSessionActor): RemovalOwner {
  return {
    kind: 'owner',
    userId: IdentityUuidSchema.parse(input.userId),
    sessionId: IdentityUuidSchema.parse(input.sessionId),
  }
}

/** Também lê perfil arquivado, exclusivamente para pedir/rever/cancelar sua própria exclusão. */
async function ownerForRemoval(
  tx: Pick<Database, 'select'>,
  userId: string,
  profileId: string,
  now: Date,
) {
  const [owner] = await tx
    .select({ version: profileAdultOwners.version })
    .from(profiles)
    .innerJoin(profileAdultOwners, eq(profileAdultOwners.profileId, profiles.id))
    .where(
      and(
        eq(profiles.id, profileId),
        eq(profileAdultOwners.userId, userId),
        adultLearnerOwnerPredicate(userId, now),
      ),
    )
    .limit(1)
  return owner ?? null
}

function removalConfirmation(row: Row): LearnerRemovalConfirmationRecord | null {
  const parsed = LearnerRemovalConfirmationRecordSchema.safeParse(row.confirmationRecord)
  if (
    !parsed.success ||
    parsed.data.operationId !== row.id ||
    parsed.data.target.profileId !== row.profileId ||
    parsed.data.requestedBy !== row.requestedBy ||
    Date.parse(parsed.data.requestedAt) !== row.requestedAt.getTime() ||
    Date.parse(parsed.data.eraseAfter) !== row.eraseAfter.getTime() ||
    learnerRemovalPurposeHash(parsed.data) !== row.purposeHash
  )
    return null
  return parsed.data
}

function parentalRemovalConsent(
  row: Row,
): { valid: true; parties: GuardianActionConsent | null } | { valid: false } {
  if (row.parentalConsent === null) return { valid: true, parties: null }
  const parsed = GuardianActionConsentSchema.safeParse(row.parentalConsent)
  if (!parsed.success || parsed.data.length > 100 || row.confirmationRecord.author)
    return { valid: false }
  const scopeHash = learnerRemovalConsentScopeHash(row.id, row.profileId)
  const finalizedScope = ['scheduled', 'erasing', 'review', 'finalized'].includes(row.state)
  if (
    !parsed.data.some((party) => party.userId === row.requestedBy) ||
    parsed.data.some(
      (party) =>
        party.profileId !== row.profileId ||
        (party.approval &&
          (party.approval.scopeHash !== scopeHash ||
            Date.parse(party.approval.consentedAt) > row.eraseAfter.getTime() ||
            (finalizedScope &&
              Date.parse(party.approval.consentedAt) > row.requestedAt.getTime()))),
    )
  )
    return { valid: false }
  return { valid: true, parties: parsed.data }
}

function pendingRemovalConsentView(row: Row, userId?: string) {
  const consent = parentalRemovalConsent(row)
  if (!consent.valid || !consent.parties) throw new LearnerRemovalPurposeUnavailableError()
  return guardianActionConsentSummary(consent.parties, userId)
}

function requireRemovalGuardian(context: GuardianCommandContext, userId: string, manages = false) {
  const guardian = context.guardians.get(userId)
  if (!guardian || (manages && !guardian.row.permissions.includes('manage_consents'))) {
    if (manages) throw new ProfileNotFoundError()
    throw new LearnerRemovalPrincipalRequiredError()
  }
  context.narrow(guardian.until)
  context.now()
  return guardian
}

/** A confirmação própria não vira guarda. A operação parental conserva seu formato histórico. */
async function removalAuthority(tx: Pick<Database, 'select'>, row: Row, now: Date) {
  const confirmation = removalConfirmation(row)
  if (!confirmation)
    return { allowed: false, until: null, canRestore: false, reason: 'invalid_confirmation' }
  const consent = parentalRemovalConsent(row)
  if (!consent.valid)
    return { allowed: false, until: null, canRestore: false, reason: 'invalid_confirmation' }
  if (confirmation.author) {
    // Depois da confirmação, bloquear o login não cancela o pedido já registrado. Recuperação
    // muda a versão do vínculo; o pedido anterior então deixa de autorizar os pares.
    const [owner] = await tx
      .select({ id: profileAdultOwners.profileId })
      .from(profileAdultOwners)
      .where(
        and(
          eq(profileAdultOwners.profileId, row.profileId),
          eq(profileAdultOwners.userId, row.requestedBy),
          eq(profileAdultOwners.version, confirmation.author.ownershipVersion),
          lte(profileAdultOwners.confirmedAt, row.requestedAt),
        ),
      )
      .limit(1)
    return { allowed: Boolean(owner), until: null, canRestore: false, reason: 'ownership_changed' }
  }
  const guardians = await readCurrentGuardiansOn(tx, row.profileId, now, ['active', 'archived'])
  const current = guardianActionRoster(row.profileId, guardians)
  const agreed = consent.parties
    ? guardianActionConsentComplete(consent.parties) &&
      guardianActionRosterMatches(consent.parties, current)
    : guardians.size === 1 && guardians.has(row.requestedBy)
  if (!agreed || !guardians.get(row.requestedBy)?.row.permissions.includes('manage_consents'))
    return {
      allowed: false,
      until: null,
      canRestore: true,
      reason: consent.parties ? 'guardian_consensus_changed' : 'parental_authority_ended',
    }
  const guardian = await removalGuardianAuthority(
    tx,
    row.requestedBy,
    row.profileId,
    now,
    row.requestedAt,
  )
  return {
    allowed: guardian !== null,
    until: [...guardians.values()].reduce<Date | null>(
      (until, item) => (item.until && (!until || item.until < until) ? item.until : until),
      guardian?.until ?? null,
    ),
    canRestore: true,
    reason: 'parental_authority_ended',
  }
}

function viewOf(row: Row, userId?: string): LearnerRemovalView {
  return LearnerRemovalViewSchema.parse({
    operationId: row.id,
    target: { kind: 'learner_profile', profileId: row.profileId },
    state: row.state,
    requestedAt: row.requestedAt.toISOString(),
    eraseAfter: row.state === 'awaiting_consents' ? null : row.eraseAfter.toISOString(),
    ...(row.state === 'awaiting_consents'
      ? {
          consent: pendingRemovalConsentView(row, userId),
        }
      : {}),
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
    finalizedAt: row.finalizedAt?.toISOString() ?? null,
  })
}

function parentActor(input: VerifiedActor) {
  const actor = VerifiedActorSchema.parse(input)
  if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
    throw new LearnerRemovalPrincipalRequiredError()
  return actor
}

function parentalRemovalGuardianPredicate(
  userId: string | SQLWrapper,
  profileId: string | SQLWrapper,
  now: Date,
  requestedAt?: Date | SQLWrapper,
) {
  return and(
    currentGuardianAuthorityPredicate(userId, profileId, now),
    sql`'manage_consents' = any(${profileGuardians.permissions})`,
    guardianMinorAgePredicate(now),
    inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
    requestedAt === undefined
      ? undefined
      : and(
          lte(profileGuardians.startsAt, requestedAt),
          lte(guardianAuthorities.assessedAt, requestedAt),
        ),
  )
}

function removalGuardianDeadline(
  row: { birthDate: string | null; guardianUntil: Date | null; proofUntil: Date | null },
  now: Date,
) {
  const deadlines = [
    row.guardianUntil,
    row.proofUntil,
    guardianParentalAgeDeadline(row.birthDate, now, null),
  ].filter((date): date is Date => date !== null)
  return deadlines.length ? new Date(Math.min(...deadlines.map((date) => date.getTime()))) : null
}

/** Perfil arquivado por pedido de exclusão continua sujeito à MESMA prova nominal corrente. */
async function removalGuardianAuthority(
  tx: Pick<Database, 'select'>,
  userId: string,
  profileId: string,
  now: Date,
  requestedAt?: Date,
) {
  const [row] = await tx
    .select({
      birthDate: profiles.birthDate,
      guardianUntil: profileGuardians.endsAt,
      proofUntil: guardianAuthorityDeadline(),
    })
    .from(profileGuardians)
    .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
    .innerJoin(users, eq(users.id, profileGuardians.userId))
    .innerJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .where(parentalRemovalGuardianPredicate(userId, profileId, now, requestedAt))
    .limit(1)
  if (!row) return null
  return { until: removalGuardianDeadline(row, now) }
}

/** O JSON persistido só vira recibo após conferir formato, alvo, operação, propósito e hash. */
function removalReceipts(row: Row): Record<string, LearnerRemovalPeerReceipt> | null {
  const receipts: Record<string, LearnerRemovalPeerReceipt> = {}
  for (const [namespace, value] of Object.entries(row.receipts)) {
    const parsed = LearnerRemovalPeerReceiptSchema.safeParse(value)
    if (
      !parsed.success ||
      namespace !== parsed.data.namespace ||
      !learnerRemovalPeerReceiptMatches(parsed.data, {
        purpose: 'learner_removal_peer_v1',
        namespace: parsed.data.namespace,
        operationId: row.id,
        target: { kind: 'learner_profile', profileId: row.profileId },
        expectedPurposeHash: row.purposeHash,
      })
    )
      return null
    receipts[namespace] = parsed.data
  }
  return receipts
}

/**
 * Exclusão definitiva do perfil da criança, lado Auth (lote 2). A cerca é o perfil arquivado
 * (`status='archived'`, que todos os leitores já tratam como fora de uso; a criança canônica não
 * pode ser arquivada por outro caminho) mais a operação viva. Cancelar dentro do prazo devolve o
 * perfil a `active`. Os aparelhos e códigos de estudo são revogados na hora (desistindo, a família
 * autoriza de novo).
 */
/**
 * Histórico escolar da criança no Auth (vínculo, perfil da escola, ingresso, crachá, sessão). Os
 * registros da escola não são apagados (decisão de 06/12/2026): com histórico, a operação vai à
 * revisão da equipe ANTES de qualquer par apagar, para a equipe conferir com a escola.
 */
async function schoolHistory(tx: Tx, profileId: string) {
  const [row] = await tx.execute<{ count: number }>(
    sql`select (select count(*) from ${institutionLinks} where subject_kind='profile' and subject_id=${profileId}::uuid) + (select count(*) from ${institutionLearnerProfiles} where profile_id=${profileId}::uuid or provisional_profile_id=${profileId}::uuid) + (select count(*) from ${institutionAccessTickets} where profile_id=${profileId}::uuid or redeemed_profile_id=${profileId}::uuid) + (select count(*) from ${institutionBadges} where profile_id=${profileId}::uuid) + (select count(*) from ${institutionSchoolSessions} where profile_id=${profileId}::uuid) as count`,
  )
  return Number(row?.count ?? 0)
}

/**
 * Lote M: uma junção do perfil da escola que ainda prende este perfil (viva ou `failed`, como S ou
 * como F). Nada é apagado no meio de uma junção: a operação vai à revisão da equipe.
 */
async function holdingMerges(tx: Tx, profileId: string) {
  const [row] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(profileMergeRuns)
    .where(
      and(
        inArray(profileMergeRuns.state, [...PROFILE_MERGE_HOLDING_STATES]),
        profileMergeRunsOf([profileId]),
      ),
    )
  return Number(row?.count ?? 0)
}

/**
 * Perfil-padrão legado com o mesmo UUID de uma conta adulta: nos outros serviços, o que é do
 * adulto tem a mesma chave (inclusive `creations/<id>/` no R2) e não se distingue. Vai à revisão
 * antes de qualquer par apagar (06/12/2026).
 */
async function sharesAccountId(tx: Tx, profileId: string) {
  const [row] = await tx.execute<{ count: number }>(
    sql`select count(*)::int as count from auth.users where id=${profileId}::uuid`,
  )
  return Number(row?.count ?? 0) > 0
}

export class DrizzleLearnerRemovalRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async request(
    input: VerifiedActor,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    const actor = parentActor(input)
    try {
      return await this.requestParental(actor, profileId, operationId)
    } catch (cause) {
      if (!(cause instanceof ProfileNotFoundError)) throw cause
      // Um recibo já finalizado conserva só a leitura nominal, sem recriar o perfil ou a guarda.
      return readForCurrentParent(this.db, this.clock, actor, this.clock(), async (tx, userId) => {
        const [row] = await tx
          .select()
          .from(operations)
          .where(
            and(
              eq(operations.id, operationId),
              eq(operations.profileId, profileId),
              eq(operations.state, 'finalized'),
            ),
          )
          .limit(1)
        const record = row ? removalConfirmation(row) : null
        const consent = row ? parentalRemovalConsent(row) : null
        if (
          !row ||
          !record ||
          !consent?.valid ||
          record.author ||
          (row.requestedBy !== userId &&
            !consent.parties?.some((party) => party.userId === userId && party.approval !== null))
        )
          throw cause
        return { value: viewOf(row), validUntil: Infinity }
      })
    }
  }

  private requestParental(actor: VerifiedActor, profileId: string, operationId: string) {
    const regular = { userId: actor.actorId, sessionId: actor.sessionId }
    return writeGuardianChange(
      this.db,
      this.clock,
      regular,
      async () => ({ profileId, parties: [] }),
      async (tx, context) => {
        await context.budget()
        const [prior] = await tx
          .select()
          .from(operations)
          .where(eq(operations.id, operationId))
          .for('update')
        const own = requireRemovalGuardian(context, regular.userId, !prior)
        const consent = prior ? parentalRemovalConsent(prior) : null
        if (prior && (prior.profileId !== profileId || prior.confirmationRecord.author))
          throw new LearnerRemovalConflictError()
        if (prior && (!removalConfirmation(prior) || !consent?.valid))
          throw new LearnerRemovalConflictError()
        if (prior && prior.state !== 'awaiting_consents') {
          if (
            !(
              consent?.valid && consent.parties?.some((party) => party.userId === regular.userId)
            ) &&
            prior.requestedBy !== regular.userId
          )
            throw new LearnerRemovalConflictError()
          return viewOf(prior, regular.userId)
        }
        await context.budget()
        const [profile] = await tx
          .select({ status: profiles.status })
          .from(profiles)
          .where(eq(profiles.id, profileId))
          .limit(1)
        if (profile?.status !== 'active') throw new ProfileNotFoundError()
        const current = guardianActionRoster(profileId, context.guardians)
        if (
          prior &&
          (!consent?.valid ||
            !consent.parties ||
            !guardianActionRosterMatches(consent.parties, current))
        )
          throw new LearnerRemovalConflictError(
            'Os responsáveis ou suas permissões mudaram. Cancele este pedido e confira um novo pedido com todos os afetados.',
          )
        const now = context.now()
        if (prior && prior.eraseAfter <= now)
          throw new LearnerRemovalConflictError(
            'O pedido de concordância venceu. Cancele-o e faça um novo pedido.',
          )
        for (const guardian of context.guardians.values()) {
          if (
            guardian.until &&
            guardian.until.getTime() <= now.getTime() + LEARNER_REMOVAL_GRACE_MS
          )
            throw new LearnerRemovalConflictError(
              'A comprovação de cada responsável precisa cobrir os sete dias para desistir.',
            )
        }
        context.narrow(own.until)
        await context.budget()
        if (await holdingMerges(tx, profileId))
          throw new LearnerRemovalConflictError(
            'Conclua ou encerre a junção deste perfil antes de pedir a exclusão.',
          )
        if (!prior) {
          await context.budget()
          const [live] = await tx
            .select({ id: operations.id })
            .from(operations)
            .where(and(eq(operations.profileId, profileId), inArray(operations.state, [...LIVE])))
            .limit(1)
          if (live) throw new LearnerRemovalConflictError('A exclusão deste perfil já foi pedida.')
          await context.budget()
          const [school] = await tx
            .select({ id: institutionLinks.id })
            .from(institutionLinks)
            .where(
              and(
                eq(institutionLinks.subjectId, profileId),
                eq(institutionLinks.subjectKind, 'profile'),
                ne(institutionLinks.status, 'ended'),
              ),
            )
            .limit(1)
          if (school) throw new LearnerRemovalSchoolLinkedError()
        }
        const guardians = (consent?.valid ? (consent.parties ?? current) : current).map((party) =>
          party.userId === regular.userId && party.approval === null
            ? {
                ...party,
                approval: {
                  sessionId: regular.sessionId,
                  consentedAt: now.toISOString(),
                  scopeHash: learnerRemovalConsentScopeHash(operationId, profileId),
                },
              }
            : party,
        )
        const complete = guardianActionConsentComplete(guardians)
        const requestedAt = complete ? now : (prior?.requestedAt ?? now)
        const record = LearnerRemovalConfirmationRecordSchema.parse({
          operationId,
          target: { kind: 'learner_profile', profileId },
          requestedBy: prior?.requestedBy ?? regular.userId,
          requestedAt: requestedAt.toISOString(),
          eraseAfter: new Date(requestedAt.getTime() + LEARNER_REMOVAL_GRACE_MS).toISOString(),
        })
        const values = {
          state: complete ? ('scheduled' as const) : ('awaiting_consents' as const),
          requestedAt,
          eraseAfter: new Date(record.eraseAfter),
          confirmationRecord: record,
          parentalConsent: guardians,
          purposeHash: learnerRemovalPurposeHash(record),
        }
        await context.budget()
        const [saved] = prior
          ? await tx
              .update(operations)
              .set(values)
              .where(and(eq(operations.id, operationId), eq(operations.state, 'awaiting_consents')))
              .returning()
          : await tx
              .insert(operations)
              .values({ id: operationId, profileId, requestedBy: regular.userId, ...values })
              .returning()
        if (!saved) throw new LearnerRemovalConflictError()
        if (complete) {
          await context.budget()
          await tx
            .update(profiles)
            .set({ status: 'archived', updatedAt: now })
            .where(eq(profiles.id, profileId))
          await context.budget()
          await tx
            .update(studyGrants)
            .set({ revokedAt: now })
            .where(and(eq(studyGrants.profileId, profileId), isNull(studyGrants.revokedAt)))
          await context.budget()
          await tx
            .update(studyCodes)
            .set({ revokedAt: now })
            .where(and(eq(studyCodes.profileId, profileId), isNull(studyCodes.revokedAt)))
        }
        return viewOf(saved, regular.userId)
      },
      ['active', 'archived'],
    )
  }

  requestOwn(
    input: RegularSessionActor,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    return this.requestFor(ownerActor(input), profileId, operationId)
  }

  private async ownerCommand(
    tx: Tx,
    actor: RemovalAuthor,
    profileId: string,
    now: Date,
    limitUntil: (until: Date | null) => void,
  ) {
    const regular = await readCurrentRegularSession(tx, { actor }, now)
    if (!regular || regular.app === 'escola')
      throw new UnauthorizedError('Entre na sua própria conta para continuar.')
    const own = await ownerForRemoval(tx, actor.userId, profileId, now)
    if (!own) throw new ProfileNotFoundError()
    limitUntil(regular.expiresAt)
    return own
  }

  private requestFor(
    actor: RemovalOwner,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.userId}`}, 0))`,
      )
      const [replay] = await tx.select().from(operations).where(eq(operations.id, operationId))
      if (replay) {
        if (
          replay.profileId !== profileId ||
          replay.requestedBy !== actor.userId ||
          !replay.confirmationRecord.author
        )
          throw new LearnerRemovalConflictError()
        return withCurrentParentCommand(
          tx,
          actor.userId,
          actor.sessionId,
          this.clock,
          true,
          async ({ now, limitUntil }) => {
            // O recibo mínimo sobrevive ao perfil apagado; não reconstrói guarda ou titularidade.
            if (replay.state === 'finalized') return viewOf(replay)
            await this.ownerCommand(tx, actor, profileId, now, limitUntil)
            return viewOf(replay)
          },
        )
      }
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .for('update')
      if (
        profile?.status !== 'active' ||
        !['family_account', 'recovery_pending'].includes(profile.custodyKind ?? '')
      )
        throw new ProfileNotFoundError()
      return withCurrentParentCommand(
        tx,
        actor.userId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          const own = await this.ownerCommand(tx, actor, profileId, now, limitUntil)
          if (await holdingMerges(tx, profileId))
            throw new LearnerRemovalConflictError(
              'Conclua ou encerre a junção deste perfil antes de pedir a exclusão.',
            )
          const [live] = await tx
            .select({ id: operations.id })
            .from(operations)
            .where(and(eq(operations.profileId, profileId), inArray(operations.state, [...LIVE])))
            .limit(1)
          if (live) throw new LearnerRemovalConflictError('A exclusão deste perfil já foi pedida.')
          // A escola encerra o vínculo dela antes (o ciclo do perfil escolar é da escola).
          const [school] = await tx
            .select({ id: institutionLinks.id })
            .from(institutionLinks)
            .where(
              and(
                eq(institutionLinks.subjectId, profileId),
                eq(institutionLinks.subjectKind, 'profile'),
                ne(institutionLinks.status, 'ended'),
              ),
            )
            .limit(1)
          if (school) throw new LearnerRemovalSchoolLinkedError()
          const record: LearnerRemovalConfirmationRecord =
            LearnerRemovalConfirmationRecordSchema.parse({
              operationId,
              target: { kind: 'learner_profile', profileId },
              requestedBy: actor.userId,
              requestedAt: now.toISOString(),
              eraseAfter: new Date(now.getTime() + LEARNER_REMOVAL_GRACE_MS).toISOString(),
              author: { kind: 'adult_learner', ownershipVersion: own.version },
            })
          const [row] = await tx
            .insert(operations)
            .values({
              id: operationId,
              profileId,
              requestedBy: actor.userId,
              state: 'scheduled',
              requestedAt: now,
              eraseAfter: new Date(record.eraseAfter),
              purposeHash: learnerRemovalPurposeHash(record),
              confirmationRecord: record,
            })
            .returning()
          if (!row) throw new LearnerRemovalConflictError()
          await tx
            .update(profiles)
            .set({ status: 'archived', updatedAt: now })
            .where(eq(profiles.id, profileId))
          await tx
            .update(studyGrants)
            .set({ revokedAt: now })
            .where(and(eq(studyGrants.profileId, profileId), isNull(studyGrants.revokedAt)))
          await tx
            .update(studyCodes)
            .set({ revokedAt: now })
            .where(and(eq(studyCodes.profileId, profileId), isNull(studyCodes.revokedAt)))
          return viewOf(row)
        },
      )
    })
  }

  cancel(
    input: VerifiedActor,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    const actor = parentActor(input)
    const regular = { userId: actor.actorId, sessionId: actor.sessionId }
    return writeGuardianChange(
      this.db,
      this.clock,
      regular,
      async () => ({ profileId, parties: [] }),
      async (tx, context) => {
        requireRemovalGuardian(context, regular.userId)
        await context.budget()
        const [row] = await tx
          .select()
          .from(operations)
          .where(and(eq(operations.id, operationId), eq(operations.profileId, profileId)))
          .for('update')
        if (!row || row.confirmationRecord.author) throw new LearnerRemovalPrincipalRequiredError()
        if (row.state === 'cancelled') return viewOf(row, regular.userId)
        if (!learnerRemovalCancelable(viewOf(row, regular.userId), context.now()))
          throw new LearnerRemovalConflictError(
            'O prazo para desistir já passou: a exclusão está em andamento.',
          )
        const now = context.now()
        await context.budget()
        const [cancelled] = await tx
          .update(operations)
          .set({ state: 'cancelled', cancelledAt: now, cancelledBy: regular.userId })
          .where(
            and(
              eq(operations.id, row.id),
              inArray(operations.state, ['awaiting_consents', 'scheduled']),
            ),
          )
          .returning()
        if (!cancelled) throw new LearnerRemovalConflictError()
        if (row.state === 'scheduled') {
          await context.budget()
          await tx
            .update(profiles)
            .set({ status: 'active', updatedAt: now })
            .where(and(eq(profiles.id, profileId), eq(profiles.status, 'archived')))
        }
        return viewOf(cancelled, regular.userId)
      },
      ['active', 'archived'],
    )
  }

  cancelOwn(
    input: RegularSessionActor,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    return this.cancelFor(ownerActor(input), profileId, operationId)
  }

  private cancelFor(
    actor: RemovalOwner,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.userId}`}, 0))`,
      )
      const [row] = await tx
        .select()
        .from(operations)
        .where(and(eq(operations.id, operationId), eq(operations.profileId, profileId)))
        .for('update')
      if (!row) throw new ProfileNotFoundError()
      return withCurrentParentCommand(
        tx,
        actor.userId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          await this.ownerCommand(tx, actor, profileId, now, limitUntil)
          if (!row.confirmationRecord.author) throw new LearnerRemovalConflictError()
          if (row.state === 'cancelled') return viewOf(row, actor.userId)
          if (!learnerRemovalCancelable(viewOf(row, actor.userId), now))
            throw new LearnerRemovalConflictError(
              'O prazo para desistir já passou: a exclusão está em andamento.',
            )
          const [cancelled] = await tx
            .update(operations)
            .set({ state: 'cancelled', cancelledAt: now, cancelledBy: actor.userId })
            .where(
              and(
                eq(operations.id, row.id),
                inArray(operations.state, ['awaiting_consents', 'scheduled']),
              ),
            )
            .returning()
          if (!cancelled) throw new LearnerRemovalConflictError()
          await tx
            .update(profiles)
            .set({ status: 'active', updatedAt: now })
            .where(and(eq(profiles.id, profileId), eq(profiles.status, 'archived')))
          return viewOf(cancelled, actor.userId)
        },
      )
    })
  }

  async readOwn(input: RegularSessionActor, profileId: string): Promise<LearnerRemovalView | null> {
    const actor = ownerActor(input)
    const target = IdentityUuidSchema.parse(profileId)
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, { now, budget }) => {
      await budget()
      const owner = await ownerForRemoval(tx, actor.userId, target, now)
      await budget()
      const [row] = await tx
        .select()
        .from(operations)
        .where(eq(operations.profileId, target))
        .orderBy(desc(operations.requestedAt), desc(operations.id))
        .limit(1)
      // O finalizador apaga perfil e titularidade. Só a confirmação própria íntegra
      // conserva acesso ao recibo mínimo; ela não restaura o vínculo nem o conteúdo.
      if (
        !owner &&
        (row?.state !== 'finalized' ||
          row.requestedBy !== actor.userId ||
          !row.finalizedAt ||
          row.finalizedAt < row.eraseAfter ||
          row.finalizedAt > now ||
          removalConfirmation(row)?.author?.kind !== 'adult_learner')
      )
        throw new ProfileNotFoundError()
      return row ? viewOf(row) : null
    })
  }

  /**
   * As exclusões em andamento das crianças de quem pede (qualquer guarda ativa), com o nome: o
   * perfil está arquivado e some da lista da família; é daqui que a família desiste.
   */
  async listMine(input: VerifiedActor): Promise<{ removal: LearnerRemovalView; name: string }[]> {
    const actor = parentActor(input),
      now = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const rows = await tx
        .select({
          operation: operations,
          name: profiles.name,
          birthDate: profiles.birthDate,
          guardianUntil: profileGuardians.endsAt,
          proofUntil: guardianAuthorityDeadline(),
        })
        .from(operations)
        .innerJoin(
          profileGuardians,
          and(
            eq(profileGuardians.profileId, operations.profileId),
            eq(profileGuardians.userId, userId),
          ),
        )
        .innerJoin(profiles, eq(profiles.id, operations.profileId))
        .innerJoin(users, eq(users.id, profileGuardians.userId))
        .innerJoin(
          guardianAuthorities,
          eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
        )
        .where(
          and(
            inArray(operations.state, [...LIVE]),
            currentGuardianAuthorityPredicate(userId, operations.profileId, now),
            guardianMinorAgePredicate(now),
          ),
        )
        .orderBy(asc(operations.eraseAfter))
        .limit(20)
      return {
        value: rows.map((row) => ({ removal: viewOf(row.operation, userId), name: row.name })),
        validUntil: Math.min(
          Infinity,
          ...rows.map((row) => removalGuardianDeadline(row, now)?.getTime() ?? Infinity),
        ),
      }
    })
  }

  /** A exclusão mais recente do perfil, para quem tem a guarda (qualquer papel). */
  async read(input: VerifiedActor, profileId: string): Promise<LearnerRemovalView | null> {
    const actor = parentActor(input),
      now = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const [guardian] = await tx
        .select({
          birthDate: profiles.birthDate,
          guardianUntil: profileGuardians.endsAt,
          proofUntil: guardianAuthorityDeadline(),
        })
        .from(profileGuardians)
        .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
        .innerJoin(users, eq(users.id, profileGuardians.userId))
        .innerJoin(
          guardianAuthorities,
          eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
        )
        .where(
          and(
            currentGuardianAuthorityPredicate(userId, profileId, now),
            guardianMinorAgePredicate(now),
          ),
        )
        .limit(1)
      if (!guardian) throw new ProfileNotFoundError()
      const [row] = await tx
        .select()
        .from(operations)
        .where(eq(operations.profileId, profileId))
        .orderBy(desc(operations.requestedAt))
        .limit(1)
      return {
        value: row ? viewOf(row, userId) : null,
        validUntil: removalGuardianDeadline(guardian, now)?.getTime() ?? Infinity,
      }
    })
  }

  /**
   * O propósito relido pelos pares (janela de 2 s). Só confirma depois do prazo e com a operação
   * viva; cancelada, finalizada ou ainda no prazo, `confirmation: null`.
   */
  async purpose(input: LearnerRemovalPurposeRequest): Promise<LearnerRemovalPurpose> {
    const request = LearnerRemovalPurposeRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000,
      lastTime = started
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < lastTime || at >= deadline)
        throw new LearnerRemovalPurposeUnavailableError()
      lastTime = at
      return at
    }
    assertCurrent()
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const [row] = await tx
            .select()
            .from(operations)
            .where(
              and(
                eq(operations.id, request.operationId),
                eq(operations.profileId, request.target.profileId),
              ),
            )
          const authority = row ? await removalAuthority(tx, row, new Date(assertCurrent())) : null
          if (authority?.reason === 'invalid_confirmation')
            throw new LearnerRemovalPurposeUnavailableError()
          if (authority?.allowed && authority.until)
            deadline = Math.min(deadline, authority.until.getTime())
          const checkedAt = assertCurrent()
          const confirmation =
            row &&
            authority?.allowed &&
            (row.state === 'scheduled' || row.state === 'erasing') &&
            row.eraseAfter.getTime() <= checkedAt
              ? {
                  record: LearnerRemovalConfirmationRecordSchema.parse(row.confirmationRecord),
                  purposeHash: row.purposeHash,
                }
              : null
          const result = LearnerRemovalPurposeSchema.safeParse({
            source: 'auth-learner-removal-purpose-v1',
            request,
            confirmation,
            checkedAt: new Date(checkedAt).toISOString(),
            validUntil: new Date(deadline).toISOString(),
          })
          if (!result.success) throw new LearnerRemovalPurposeUnavailableError()
          assertCurrent()
          return result.data
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new LearnerRemovalPurposeUnavailableError()
      throw cause
    }
  }

  // ── Lote 4: o trabalhador ───────────────────────────────────────────────────────────────────

  /** As operações vencidas e livres, com lease de 2 minutos (uma réplica de cada vez). */
  async claimDue(limit: number): Promise<
    {
      operationId: string
      profileId: string
      purposeHash: string
      receipts: Record<string, LearnerRemovalPeerReceipt>
    }[]
  > {
    const now = this.clock()
    return this.db.transaction(async (tx) => {
      const candidates = alias(operations, 'removal_candidate')
      const rows = await tx
        .select({ operation: candidates })
        .from(candidates)
        .leftJoin(profiles, eq(profiles.id, candidates.profileId))
        .where(
          and(
            inArray(candidates.state, ['scheduled', 'erasing']),
            or(
              lte(candidates.eraseAfter, now),
              and(
                eq(candidates.state, 'scheduled'),
                sql`${candidates.confirmationRecord}->'author' is null`,
                sql`not exists (select 1 from ${profileGuardians}
                join ${users} on ${users.id} = ${profileGuardians.userId}
                join ${guardianAuthorities} on ${guardianAuthorities.id} = ${profileGuardians.authorityDecisionRef}
                where ${parentalRemovalGuardianPredicate(candidates.requestedBy, candidates.profileId, now, candidates.requestedAt)})`,
              ),
            ),
            or(isNull(candidates.leaseUntil), lte(candidates.leaseUntil, now)),
            or(isNull(candidates.nextAttemptAt), lte(candidates.nextAttemptAt, now)),
          ),
        )
        .orderBy(asc(candidates.eraseAfter), asc(candidates.id))
        .limit(limit)
        .for('update', { of: candidates, skipLocked: true })
      const due: { row: Row; receipts: Record<string, LearnerRemovalPeerReceipt> }[] = []
      for (const { operation: row } of rows) {
        const authority = await removalAuthority(tx, row, now)
        const receipts = removalReceipts(row)
        if (!authority.allowed || !receipts) {
          if (
            authority.canRestore &&
            receipts !== null &&
            row.state === 'scheduled' &&
            Object.keys(receipts).length === 0
          ) {
            await tx
              .update(operations)
              .set({
                state: 'cancelled',
                cancelledAt: now,
                cancelledBy: null,
                leaseUntil: null,
                lastError: authority.reason,
              })
              .where(eq(operations.id, row.id))
            await tx
              .update(profiles)
              .set({ status: 'active', updatedAt: now })
              .where(and(eq(profiles.id, row.profileId), eq(profiles.status, 'archived')))
          } else {
            await tx
              .update(operations)
              .set({
                state: 'review',
                leaseUntil: null,
                lastError: receipts ? authority.reason : 'invalid_peer_receipt',
              })
              .where(eq(operations.id, row.id))
          }
          continue
        }
        // Com histórico escolar ou com o UUID de uma conta, nada é apagado: revisão antes dos pares.
        if (
          (await schoolHistory(tx, row.profileId)) > 0 ||
          (await sharesAccountId(tx, row.profileId)) ||
          (await holdingMerges(tx, row.profileId)) > 0
        ) {
          await tx
            .update(operations)
            .set({ state: 'review', leaseUntil: null })
            .where(eq(operations.id, row.id))
          continue
        }
        await tx
          .update(operations)
          .set({ state: 'erasing', leaseUntil: new Date(now.getTime() + 120_000) })
          .where(eq(operations.id, row.id))
        due.push({ row, receipts })
      }
      return due.map(({ row, receipts }) => ({
        operationId: row.id,
        profileId: row.profileId,
        purposeHash: row.purposeHash,
        receipts,
      }))
    })
  }

  async recordReceipt(operationId: string, receipt: LearnerRemovalPeerReceipt) {
    const parsed = LearnerRemovalPeerReceiptSchema.parse(receipt)
    await this.db
      .update(operations)
      .set({
        receipts: sql`${operations.receipts} || ${JSON.stringify({ [parsed.namespace]: parsed })}::jsonb`,
      })
      .where(and(eq(operations.id, operationId), eq(operations.state, 'erasing')))
  }

  /** Espera crescente (1 min, dobrando, até 1 h). O lease cai para a próxima volta. */
  async fail(operationId: string, error: string) {
    const now = this.clock()
    await this.db
      .update(operations)
      .set({
        attempts: sql`${operations.attempts} + 1`,
        lastError: error.slice(0, 200),
        leaseUntil: null,
        nextAttemptAt: sql`${now.toISOString()}::timestamptz + least(interval '1 hour', interval '1 minute' * power(2, least(${operations.attempts}, 6)))`,
      })
      .where(eq(operations.id, operationId))
  }

  /**
   * Com os recibos de todos os pares ligados: apaga o que o Auth guarda da criança (guarda,
   * autoridades, convites, consentimentos, declarações e o perfil; o resto cai em cascata) e
   * finaliza. Recibo com algo retido, ou vínculo escolar no Auth, leva à revisão da equipe.
   */
  async finalize(
    operationId: string,
    enabled: readonly LearnerRemovalNamespace[],
  ): Promise<'finalized' | 'review' | 'incomplete'> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(operations)
        .where(eq(operations.id, operationId))
        .for('update')
      if (row?.state !== 'erasing') return 'incomplete'
      const receipts = removalReceipts(row)
      if (!receipts) {
        await tx
          .update(operations)
          .set({ state: 'review', leaseUntil: null, lastError: 'invalid_peer_receipt' })
          .where(eq(operations.id, row.id))
        return 'review'
      }
      const decision = learnerRemovalFinalizable(Object.values(receipts), enabled)
      if (decision === 'incomplete') return 'incomplete'
      const now = this.clock()
      const profileId = row.profileId
      await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .for('update')
      const authority = await removalAuthority(tx, row, now)
      if (
        !authority.allowed ||
        decision === 'review' ||
        (await schoolHistory(tx, profileId)) > 0 ||
        (await holdingMerges(tx, profileId)) > 0
      ) {
        await tx
          .update(operations)
          .set({
            state: 'review',
            leaseUntil: null,
            lastError: authority.allowed ? null : authority.reason,
          })
          .where(eq(operations.id, operationId))
        return 'review'
      }
      // As cadeias (autoridade anterior, decisão substituída, tentativa anterior) saem do fim para
      // o começo: a FK é RESTRICT, então cada volta tira só quem ninguém mais aponta.
      const chain = async (table: string, self: string) => {
        for (let round = 0; round < 200; round++) {
          const deleted = await tx.execute<{ id: string }>(
            sql`delete from ${sql.raw(table)} t where t.profile_id=${profileId}::uuid and not exists (select 1 from ${sql.raw(table)} r where r.profile_id=${profileId}::uuid and r.${sql.raw(self)}=t.id) returning t.id`,
          )
          if (deleted.length === 0) return
        }
        throw new LearnerRemovalConflictError('A cadeia de registros da criança não fechou.')
      }
      const plain = async (query: SQL) => {
        await tx.execute(query)
      }
      // A admissão aponta para a tentativa atual e o histórico de mudanças para cada tentativa, as
      // duas com RESTRICT: saem antes das tentativas (a admissão cairia só com o perfil, no fim).
      await plain(
        sql`delete from auth.profile_admission_changes where profile_id=${profileId}::uuid`,
      )
      await plain(sql`delete from auth.profile_admissions where profile_id=${profileId}::uuid`)
      await chain('auth.profile_admission_attempts', 'predecessor_id')
      await plain(sql`delete from ${guardianReviewCases} where profile_id=${profileId}::uuid`)
      await plain(sql`delete from ${guardianChanges} where profile_id=${profileId}::uuid`)
      await plain(sql`delete from ${profileGuardians} where profile_id=${profileId}::uuid`)
      await plain(sql`delete from ${guardianInvitations} where profile_id=${profileId}::uuid`)
      await chain('auth.profile_consent_decisions', 'replaces_decision_id')
      await plain(sql`delete from ${profileCreationIntents} where profile_id=${profileId}::uuid`)
      await chain('auth.guardian_authorities', 'parent_authority_id')
      await plain(
        sql`delete from ${guardianCreationDeclarations} where profile_id=${profileId}::uuid`,
      )
      // Lote M: as junções terminadas do perfil (como S ou como F) saem antes dele (FK RESTRICT); as
      // que ainda prendem o perfil já levaram a operação à revisão acima.
      await tx
        .delete(profileMergeRuns)
        .where(
          and(
            inArray(profileMergeRuns.state, [...PROFILE_MERGE_TERMINAL_STATES]),
            profileMergeRunsOf([profileId]),
          ),
        )
      await plain(sql`delete from ${profiles} where id=${profileId}::uuid`)
      const completed = this.clock().getTime()
      if (
        !Number.isFinite(completed) ||
        completed < now.getTime() ||
        completed >= Math.min(now.getTime() + 2000, authority.until?.getTime() ?? Infinity)
      )
        throw new LearnerRemovalPurposeUnavailableError()
      await tx
        .update(operations)
        .set({ state: 'finalized', finalizedAt: now, leaseUntil: null })
        .where(eq(operations.id, operationId))
      return 'finalized'
    })
  }
}
