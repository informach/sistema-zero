import {
  canonicalLearnerRemovalConfirmation,
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalConfirmationRecord,
  LearnerRemovalConfirmationRecordSchema,
  type LearnerRemovalPurpose,
  type LearnerRemovalPurposeRequest,
  LearnerRemovalPurposeRequestSchema,
  LearnerRemovalPurposeSchema,
  type LearnerRemovalView,
  LearnerRemovalViewSchema,
  learnerRemovalCancelable,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import {
  LearnerRemovalConflictError,
  LearnerRemovalPrincipalRequiredError,
  LearnerRemovalPurposeUnavailableError,
  LearnerRemovalSchoolLinkedError,
} from '../../../domain/profile/learner-removal.errors'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import {
  institutionLinks,
  learnerRemovalOperations as operations,
  profileGuardians,
  profiles,
  studyCodes,
  studyGrants,
} from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof operations.$inferSelect
const LIVE = ['scheduled', 'erasing', 'review'] as const

function viewOf(row: Row): LearnerRemovalView {
  return LearnerRemovalViewSchema.parse({
    operationId: row.id,
    target: { kind: 'learner_profile', profileId: row.profileId },
    state: row.state,
    requestedAt: row.requestedAt.toISOString(),
    eraseAfter: row.eraseAfter.toISOString(),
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

/** A guarda principal ativa, lida sem exigir o perfil ativo (o perfil em exclusão está arquivado). */
async function principalOf(tx: Tx, userId: string, profileId: string) {
  const [row] = await tx
    .select({ userId: profileGuardians.userId })
    .from(profileGuardians)
    .where(
      and(
        eq(profileGuardians.profileId, profileId),
        eq(profileGuardians.userId, userId),
        eq(profileGuardians.role, 'principal'),
        eq(profileGuardians.state, 'active'),
      ),
    )
    .limit(1)
  return Boolean(row)
}

/**
 * Exclusão definitiva do perfil da criança, lado Auth (lote 2). A cerca é o perfil arquivado
 * (`status='archived'`, que todos os leitores já tratam como fora de uso; a criança canônica não
 * pode ser arquivada por outro caminho) mais a operação viva. Cancelar dentro do prazo devolve o
 * perfil a `active`. Os aparelhos e códigos de estudo são revogados na hora (desistindo, a família
 * autoriza de novo).
 */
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
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.actorId}`}, 0))`,
      )
      const [replay] = await tx.select().from(operations).where(eq(operations.id, operationId))
      if (replay) {
        if (replay.profileId !== profileId || replay.requestedBy !== actor.actorId)
          throw new LearnerRemovalConflictError()
        return viewOf(replay)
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
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now }) => {
          const authority = await readGuardianAuthority(
            tx,
            actor.actorId,
            profileId,
            'manage_consents',
            now,
            false,
          )
          if (!authority) throw new ProfileNotFoundError()
          if (authority.guardian.role !== 'principal')
            throw new LearnerRemovalPrincipalRequiredError()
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
              requestedBy: actor.actorId,
              requestedAt: now.toISOString(),
              eraseAfter: new Date(now.getTime() + LEARNER_REMOVAL_GRACE_MS).toISOString(),
            })
          const [row] = await tx
            .insert(operations)
            .values({
              id: operationId,
              profileId,
              requestedBy: actor.actorId,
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

  async cancel(
    input: VerifiedActor,
    profileId: string,
    operationId: string,
  ): Promise<LearnerRemovalView> {
    const actor = parentActor(input)
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.actorId}`}, 0))`,
      )
      const [row] = await tx
        .select()
        .from(operations)
        .where(and(eq(operations.id, operationId), eq(operations.profileId, profileId)))
        .for('update')
      if (!row) throw new ProfileNotFoundError()
      return withCurrentParentCommand(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now }) => {
          if (!(await principalOf(tx, actor.actorId, profileId)))
            throw new LearnerRemovalPrincipalRequiredError()
          if (row.state === 'cancelled') return viewOf(row)
          if (!learnerRemovalCancelable(viewOf(row), now))
            throw new LearnerRemovalConflictError(
              'O prazo para desistir já passou: a exclusão está em andamento.',
            )
          const [cancelled] = await tx
            .update(operations)
            .set({ state: 'cancelled', cancelledAt: now, cancelledBy: actor.actorId })
            .where(and(eq(operations.id, row.id), eq(operations.state, 'scheduled')))
            .returning()
          if (!cancelled) throw new LearnerRemovalConflictError()
          await tx
            .update(profiles)
            .set({ status: 'active', updatedAt: now })
            .where(and(eq(profiles.id, profileId), eq(profiles.status, 'archived')))
          return viewOf(cancelled)
        },
      )
    })
  }

  /** A exclusão mais recente do perfil, para quem tem a guarda (qualquer papel). */
  async read(input: VerifiedActor, profileId: string): Promise<LearnerRemovalView | null> {
    const actor = parentActor(input)
    return readForCurrentParent(this.db, this.clock, actor, this.clock(), async (tx, userId) => {
      const [guardian] = await tx
        .select({ userId: profileGuardians.userId })
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, profileId),
            eq(profileGuardians.userId, userId),
            eq(profileGuardians.state, 'active'),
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
      return { value: row ? viewOf(row) : null, validUntil: Number.POSITIVE_INFINITY }
    })
  }

  /**
   * O propósito relido pelos pares (janela de 2 s). Só confirma depois do prazo e com a operação
   * viva; cancelada, finalizada ou ainda no prazo, `confirmation: null`.
   */
  async purpose(input: LearnerRemovalPurposeRequest): Promise<LearnerRemovalPurpose> {
    const request = LearnerRemovalPurposeRequestSchema.parse(input),
      started = this.clock().getTime(),
      deadline = started + 2000,
      assertCurrent = () => {
        const at = this.clock().getTime()
        if (!Number.isFinite(at) || at < started || at >= deadline)
          throw new LearnerRemovalPurposeUnavailableError()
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
          const checkedAt = assertCurrent()
          const confirmation =
            row &&
            (row.state === 'scheduled' || row.state === 'erasing') &&
            row.eraseAfter.getTime() <= checkedAt
              ? {
                  record: LearnerRemovalConfirmationRecordSchema.parse(row.confirmationRecord),
                  purposeHash: row.purposeHash,
                }
              : null
          if (
            confirmation &&
            sha256Hex(canonicalLearnerRemovalConfirmation(confirmation.record)) !==
              confirmation.purposeHash
          )
            throw new LearnerRemovalPurposeUnavailableError()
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
}
