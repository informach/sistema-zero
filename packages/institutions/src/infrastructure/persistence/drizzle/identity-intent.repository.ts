import {
  type InstitutionIdentityReceipt,
  institutionReceivesPeople,
  sameInstitutionIdentityScope,
} from '@sistemazero/core/institutions'
import { and, asc, eq, lte, ne, sql } from 'drizzle-orm'
import type {
  BeginIdentityIntent,
  IdentityIntent,
  IdentityIntentRepository,
} from '../../../domain/identity-sync'
import type { Database } from './db'
import { writePlan } from './enrollment.repository'
import { markMuralSync } from './institution.repository'
import {
  enrollmentAuthorizationDecisions,
  enrollments,
  identityIntents,
  institutions,
  invitations,
} from './schema'
import { withStaff } from './tenant'

type Row = typeof identityIntents.$inferSelect
function record(row: Row): IdentityIntent {
  return {
    sourceRef: row.sourceRef,
    version: row.version,
    state: row.state,
    scope: {
      subjectId: row.subjectId,
      subjectKind: row.subjectKind,
      institutionId: row.institutionId,
      institutionKind: row.institutionKind,
      role: row.role,
      grade: row.grade,
    },
    entityKind: row.entityKind,
    entityId: row.entityId,
    payload: row.payload,
    acknowledgedVersion: row.acknowledgedVersion,
    linkId: row.linkId,
    attempts: row.attempts,
  }
}

export class DrizzleIdentityIntentRepository implements IdentityIntentRepository {
  constructor(private readonly db: Database) {}

  begin(input: BeginIdentityIntent, now: Date): Promise<IdentityIntent | null> {
    return withStaff(this.db, async (tx) => {
      if (input.payload.kind === 'invitation') {
        const [source] = await tx
          .select()
          .from(invitations)
          .where(
            and(
              eq(invitations.id, input.entityId),
              eq(invitations.institutionId, input.scope.institutionId),
            ),
          )
          .for('update')
          .limit(1)
        if (
          !source ||
          source.role !== input.scope.role ||
          (source.status !== 'pending' &&
            !(source.status === 'accepted' && source.acceptedUserId === input.payload.userId))
        )
          return null
        if (source.status === 'pending') {
          if (source.tokenHash !== input.payload.tokenHash || source.expiresAt <= now) return null
          const [institution] = await tx
            .select({ status: institutions.status })
            .from(institutions)
            .where(eq(institutions.id, input.scope.institutionId))
            .limit(1)
          if (!institution || !institutionReceivesPeople(institution.status)) return null
        }
      } else {
        const [source] = await tx
          .select()
          .from(enrollments)
          .where(
            and(
              eq(enrollments.id, input.entityId),
              eq(enrollments.institutionId, input.scope.institutionId),
              eq(enrollments.accountId, input.payload.accountId),
            ),
          )
          .for('update')
          .limit(1)
        if (
          !source ||
          !['aguardando_pagamento', 'aguardando_crianca', 'confirmada'].includes(source.status)
        )
          return null
        if (source.status === 'confirmada' && source.profileId !== input.payload.profileId)
          return null
        if (
          source.status !== 'confirmada' &&
          source.authorizationText !== input.payload.expectedAuthorizationText
        )
          return null
      }
      const [before] = await tx
        .select()
        .from(identityIntents)
        .where(eq(identityIntents.sourceRef, input.sourceRef))
        .for('update')
        .limit(1)
      if (before && !sameInstitutionIdentityScope(record(before).scope, input.scope)) return null
      if (before && before.state !== 'ended') return record(before)
      const [other] = await tx
        .select({ ref: identityIntents.sourceRef })
        .from(identityIntents)
        .where(
          and(
            eq(identityIntents.entityKind, input.entityKind),
            eq(identityIntents.entityId, input.entityId),
            ne(identityIntents.state, 'ended'),
          ),
        )
        .limit(1)
      if (other) return null
      const values = {
        ...input.scope,
        sourceRef: input.sourceRef,
        entityKind: input.entityKind,
        entityId: input.entityId,
        payload: input.payload,
        state: 'prepared' as const,
        version: (before?.version ?? 0) + 1,
        attempts: 0,
        nextAttemptAt: now,
        updatedAt: now,
      }
      const [saved] = await tx
        .insert(identityIntents)
        .values(values)
        .onConflictDoUpdate({
          target: identityIntents.sourceRef,
          set: values,
        })
        .returning()
      return saved ? record(saved) : null
    })
  }

  find(sourceRef: string): Promise<IdentityIntent | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select()
        .from(identityIntents)
        .where(eq(identityIntents.sourceRef, sourceRef))
        .limit(1)
      return row ? record(row) : null
    })
  }

  acknowledge(
    intent: IdentityIntent,
    receipt: InstitutionIdentityReceipt,
    now: Date,
  ): Promise<void> {
    return withStaff(this.db, async (tx) => {
      // Ordem de locks igual à reserva/retirada: fonte antes da intenção.
      const invitation =
        intent.entityKind === 'invitation'
          ? (
              await tx
                .select()
                .from(invitations)
                .where(eq(invitations.id, intent.entityId))
                .for('update')
                .limit(1)
            )[0]
          : null
      const enrollment =
        intent.entityKind === 'enrollment'
          ? (
              await tx
                .select()
                .from(enrollments)
                .where(eq(enrollments.id, intent.entityId))
                .for('update')
                .limit(1)
            )[0]
          : null
      const [row] = await tx
        .select()
        .from(identityIntents)
        .where(eq(identityIntents.sourceRef, intent.sourceRef))
        .for('update')
        .limit(1)
      if (!row || row.version !== intent.version || row.state !== intent.state) return
      if (intent.state !== 'prepared') {
        // Uma projeção legada pode ganhar outro ID ao reconstruir o agregado. Atualiza a referência
        // canônica somente se a fonte ainda está aceita/confirmada e esta é a versão corrente.
        if (intent.state === 'active' && receipt.linkId) {
          if (invitation?.status === 'accepted')
            await tx
              .update(invitations)
              .set({ authLinkId: receipt.linkId })
              .where(eq(invitations.id, invitation.id))
          if (enrollment?.status === 'confirmada')
            await tx
              .update(enrollments)
              .set({ authLinkId: receipt.linkId })
              .where(eq(enrollments.id, enrollment.id))
        }
        await tx
          .update(identityIntents)
          .set({
            acknowledgedVersion: intent.version,
            linkId: receipt.linkId ?? row.linkId,
            attempts: 0,
            lastStatus: 200,
            updatedAt: now,
          })
          .where(eq(identityIntents.sourceRef, intent.sourceRef))
        return
      }
      const payload = row.payload
      let valid = false
      if (payload.kind === 'invitation' && invitation) {
        const [institution] = await tx
          .select({ status: institutions.status })
          .from(institutions)
          .where(eq(institutions.id, row.institutionId))
          .limit(1)
        valid =
          (invitation.status === 'accepted' && invitation.acceptedUserId === payload.userId) ||
          (invitation.status === 'pending' &&
            invitation.tokenHash === payload.tokenHash &&
            invitation.expiresAt > now &&
            Boolean(institution && institutionReceivesPeople(institution.status)))
        if (valid && receipt.linkId)
          await tx
            .update(invitations)
            .set({
              status: 'accepted',
              acceptedAt: invitation.acceptedAt ?? now,
              acceptedUserId: payload.userId,
              acceptedName: payload.name,
              authLinkId: receipt.linkId,
            })
            .where(eq(invitations.id, invitation.id))
      }
      if (payload.kind === 'enrollment' && enrollment) {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`identity-child:${row.institutionId}:${payload.profileId}`}, 0))`,
        )
        const [other] = await tx
          .select({ id: enrollments.id })
          .from(enrollments)
          .where(
            and(
              eq(enrollments.institutionId, row.institutionId),
              eq(enrollments.accountId, payload.accountId),
              eq(enrollments.childRef, `profile:${payload.profileId}`),
              ne(enrollments.id, enrollment.id),
              sql`${enrollments.status} in ('aguardando_pagamento','aguardando_crianca','confirmada')`,
            ),
          )
          .limit(1)
        valid =
          !other &&
          ((enrollment.status === 'confirmada' && enrollment.profileId === payload.profileId) ||
            (['aguardando_pagamento', 'aguardando_crianca'].includes(enrollment.status) &&
              enrollment.authorizationText === payload.expectedAuthorizationText))
        if (valid && receipt.linkId) {
          const authorization = payload.authorization
          await tx
            .update(enrollments)
            .set({
              status: 'confirmada',
              profileId: payload.profileId,
              childName: payload.childName,
              childRef: `profile:${payload.profileId}`,
              childBirthDate: null,
              authLinkId: receipt.linkId,
              confirmedAt: enrollment.confirmedAt ?? now,
              updatedAt: now,
              ...(authorization
                ? {
                    authorizationVersion: authorization.version,
                    authorizationText: authorization.text,
                    authorizedAt: new Date(authorization.at),
                  }
                : {}),
            })
            .where(eq(enrollments.id, enrollment.id))
          if (authorization)
            await tx.insert(enrollmentAuthorizationDecisions).values({
              institutionId: enrollment.institutionId,
              enrollmentId: enrollment.id,
              profileId: payload.profileId,
              actorId: authorization.actorId,
              version: authorization.version,
              text: authorization.text,
              decidedAt: new Date(authorization.at),
            })
          if (payload.plan) await writePlan(tx, enrollment, payload.plan)
        }
      }
      await tx
        .update(identityIntents)
        .set({
          state: valid ? 'active' : 'ended',
          version: intent.version + 1,
          acknowledgedVersion: intent.version,
          linkId: receipt.linkId,
          attempts: 0,
          lastStatus: 200,
          nextAttemptAt: now,
          updatedAt: now,
        })
        .where(eq(identityIntents.sourceRef, intent.sourceRef))
    })
  }

  rejectMissingSubject(intent: IdentityIntent, now: Date): Promise<void> {
    return withStaff(this.db, async (tx) => {
      const invitation =
        intent.entityKind === 'invitation'
          ? (
              await tx
                .select()
                .from(invitations)
                .where(eq(invitations.id, intent.entityId))
                .for('update')
                .limit(1)
            )[0]
          : null
      const enrollment =
        intent.entityKind === 'enrollment'
          ? (
              await tx
                .select()
                .from(enrollments)
                .where(eq(enrollments.id, intent.entityId))
                .for('update')
                .limit(1)
            )[0]
          : null
      const [row] = await tx
        .select()
        .from(identityIntents)
        .where(eq(identityIntents.sourceRef, intent.sourceRef))
        .for('update')
        .limit(1)
      if (
        !row ||
        row.version !== intent.version ||
        row.state !== intent.state ||
        row.state === 'ended'
      )
        return
      if (row.state === 'active') {
        if (invitation?.status === 'accepted' && invitation.acceptedUserId === row.subjectId) {
          await tx
            .update(invitations)
            .set({ status: 'ended', endedAt: now })
            .where(eq(invitations.id, invitation.id))
        }
        if (enrollment?.status === 'confirmada' && enrollment.profileId === row.subjectId) {
          await tx
            .update(enrollments)
            .set({
              status: 'aguardando_crianca',
              profileId: null,
              authLinkId: null,
              childBirthDate: null,
              muralConsentAt: null,
              updatedAt: now,
            })
            .where(eq(enrollments.id, enrollment.id))
          if (enrollment.muralConsentAt !== null) await markMuralSync(tx, enrollment.institutionId)
        }
      }
      // Não desfaz plano nem decisões históricas. A próxima criança exige outro aceite nominal.
      await tx
        .update(identityIntents)
        .set({
          state: 'ended',
          version: intent.version + 1,
          lastStatus: 404,
          nextAttemptAt: now,
          updatedAt: now,
        })
        .where(eq(identityIntents.sourceRef, intent.sourceRef))
    })
  }

  failed(intent: IdentityIntent, status: number, now: Date): Promise<void> {
    return withStaff(this.db, async (tx) => {
      const delay = Math.min(300_000, 1000 * 2 ** Math.min(intent.attempts, 8))
      await tx
        .update(identityIntents)
        .set({
          attempts: sql`${identityIntents.attempts} + 1`,
          lastStatus: status,
          nextAttemptAt: new Date(now.getTime() + delay),
          updatedAt: now,
        })
        .where(
          and(
            eq(identityIntents.sourceRef, intent.sourceRef),
            eq(identityIntents.version, intent.version),
          ),
        )
    })
  }

  pending(now: Date, limit: number): Promise<string[]> {
    return withStaff(this.db, async (tx) =>
      (
        await tx
          .select({ ref: identityIntents.sourceRef })
          .from(identityIntents)
          .where(
            and(
              sql`${identityIntents.acknowledgedVersion} < ${identityIntents.version}`,
              lte(identityIntents.nextAttemptAt, now),
            ),
          )
          .orderBy(asc(identityIntents.nextAttemptAt), asc(identityIntents.sourceRef))
          .limit(limit)
      ).map((row) => row.ref),
    )
  }

  pendingFor(kind: IdentityIntent['entityKind'], id: string): Promise<string[]> {
    return withStaff(this.db, async (tx) =>
      (
        await tx
          .select({ ref: identityIntents.sourceRef })
          .from(identityIntents)
          .where(
            and(
              eq(identityIntents.entityKind, kind),
              eq(identityIntents.entityId, id),
              sql`${identityIntents.acknowledgedVersion} < ${identityIntents.version}`,
            ),
          )
      ).map((row) => row.ref),
    )
  }
}
