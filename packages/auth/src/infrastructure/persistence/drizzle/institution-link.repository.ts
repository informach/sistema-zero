import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type InstitutionIdentityCommand,
  type InstitutionIdentityReceipt,
  sameInstitutionIdentityScope,
} from '@sistemazero/core/institutions'
import { and, asc, eq, gt, isNull, lte, ne, notExists, or, sql } from 'drizzle-orm'
import type {
  InstitutionLinkRecord,
  InstitutionLinkSubject,
} from '../../../domain/institution-links/institution-link'
import type {
  FindInForceInput,
  InstitutionLinkRepository,
} from '../../../domain/ports/institution-link-repository.port'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import { UserNotFoundError } from '../../../domain/user/user.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  institutionLinkSources,
  institutionLinks,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'

type Row = typeof institutionLinks.$inferSelect

/** Vínculos com instituições (Famílias e Escolas, lote 10). */
export class DrizzleInstitutionLinkRepository implements InstitutionLinkRepository {
  constructor(private readonly db: Database) {}

  async applySource(
    command: InstitutionIdentityCommand,
    now: Date,
  ): Promise<InstitutionIdentityReceipt> {
    return this.db.transaction(async (tx) => {
      // Fonte primeiro, depois agregado: fontes diferentes do mesmo vínculo serializam no
      // agregado; uma origem nunca pode mudar de sujeito para contornar um tombstone.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`identity-source:${command.sourceRef}`}, 0))`,
      )
      const scope = command.scope
      // Mesma ordem de arquivamento/exclusão: conta antes do perfil e da projeção. O teste de
      // existência na aplicação é amigável; este lock fecha a corrida entre ele e a gravação.
      const ownerId =
        scope.subjectKind === 'account'
          ? scope.subjectId
          : (
              await tx
                .select({ ownerId: profiles.accountUserId })
                .from(profiles)
                .where(eq(profiles.id, scope.subjectId))
                .limit(1)
            )[0]?.ownerId
      const account = ownerId
        ? (
            await tx
              .select({ status: users.status })
              .from(users)
              .where(eq(users.id, ownerId))
              .for('update')
              .limit(1)
          )[0]
        : null
      const profile =
        scope.subjectKind === 'profile'
          ? (
              await tx
                .select({ status: profiles.status, ownerId: profiles.accountUserId })
                .from(profiles)
                .where(eq(profiles.id, scope.subjectId))
                .for('update')
                .limit(1)
            )[0]
          : null
      const [currentAccount] =
        scope.subjectKind === 'account'
          ? await tx
              .select({ id: users.id })
              .from(users)
              .where(
                and(
                  eq(users.id, scope.subjectId),
                  activeAccountPredicate(),
                  notExists(
                    tx
                      .select({ id: userDeletionReceipts.userId })
                      .from(userDeletionReceipts)
                      .where(eq(userDeletionReceipts.userId, users.id)),
                  ),
                ),
              )
          : []
      // Historical registration is not authority over a learner's current link.
      const subjectUsable =
        scope.subjectKind === 'account'
          ? Boolean(currentAccount)
          : profile?.status === 'active' && profile.ownerId === ownerId
      if (!subjectUsable && command.state !== 'ended') {
        if (scope.subjectKind === 'account' && account)
          throw new ValidationError('A conta responsável está inativa')
        if (scope.subjectKind === 'account') throw new UserNotFoundError()
        throw new ProfileNotFoundError()
      }

      const scopeKey = `${scope.subjectKind}:${scope.subjectId}:${scope.institutionId}:${scope.role}`
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`identity-scope:${scopeKey}`}, 0))`,
      )
      const [before] = await tx
        .select()
        .from(institutionLinkSources)
        .where(eq(institutionLinkSources.sourceRef, command.sourceRef))
        .for('update')
        .limit(1)
      if (before && !sameInstitutionIdentityScope(scope, before))
        throw new ValidationError('A origem do vínculo não pode mudar de sujeito ou contexto')
      if (
        before?.version === command.version &&
        (before.state !== command.state || before.grade !== scope.grade)
      )
        throw new ValidationError('A mesma versão da origem tem outro estado')
      if (!before || before.version < command.version) {
        await tx
          .insert(institutionLinkSources)
          .values({
            sourceRef: command.sourceRef,
            version: command.version,
            state: command.state,
            ...scope,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: institutionLinkSources.sourceRef,
            set: {
              version: command.version,
              state: command.state,
              grade: scope.grade,
              updatedAt: now,
            },
          })
      }
      const version = before && before.version > command.version ? before.version : command.version
      const state = before && before.version > command.version ? before.state : command.state
      const sourceScope = and(
        eq(institutionLinkSources.subjectId, scope.subjectId),
        eq(institutionLinkSources.subjectKind, scope.subjectKind),
        eq(institutionLinkSources.institutionId, scope.institutionId),
        eq(institutionLinkSources.role, scope.role),
      )
      const sources = await tx.select().from(institutionLinkSources).where(sourceScope)
      const active = subjectUsable && sources.some((source) => source.state === 'active')
      const prepared = subjectUsable && sources.some((source) => source.state === 'prepared')
      const representative = sources
        .filter((source) => source.state === (active ? 'active' : 'prepared'))
        .sort(
          (a, b) =>
            b.updatedAt.getTime() - a.updatedAt.getTime() || a.sourceRef.localeCompare(b.sourceRef),
        )[0]
      const aggregateScope = and(
        eq(institutionLinks.subjectId, scope.subjectId),
        eq(institutionLinks.subjectKind, scope.subjectKind),
        eq(institutionLinks.institutionId, scope.institutionId),
        eq(institutionLinks.role, scope.role),
      )
      const [open] = await tx
        .select()
        .from(institutionLinks)
        .where(and(aggregateScope, ne(institutionLinks.status, 'ended')))
        .for('update')
        .limit(1)
      const desiredStatus = active ? 'active' : prepared ? 'pending' : 'ended'
      let linkId: string | null = open?.id ?? null
      if (open) {
        await tx
          .update(institutionLinks)
          .set({
            status: desiredStatus,
            updatedAt: now,
            grade: representative?.grade ?? open.grade,
            institutionKind: representative?.institutionKind ?? open.institutionKind,
            startsAt: active ? (open.startsAt > now ? now : open.startsAt) : open.startsAt,
            endsAt: desiredStatus === 'ended' ? now : null,
          })
          .where(eq(institutionLinks.id, open.id))
      } else if (desiredStatus !== 'ended') {
        linkId = randomUUID()
        await tx.insert(institutionLinks).values({
          id: linkId,
          ...scope,
          status: desiredStatus,
          startsAt: now,
          endsAt: null,
          createdAt: now,
          updatedAt: now,
        })
      }
      return { sourceRef: command.sourceRef, version, state, linkId, active }
    })
  }

  async listInForce(
    subject: InstitutionLinkSubject,
    at: Date,
    limit: number,
  ): Promise<InstitutionLinkRecord[]> {
    const rows = await this.db
      .select()
      .from(institutionLinks)
      .where(
        and(
          eq(institutionLinks.subjectId, subject.id),
          // O perfil-padrão legado tem o id da conta: o tipo separa os dois.
          eq(institutionLinks.subjectKind, subject.kind),
          institutionLinkInForce(at),
        ),
      )
      .orderBy(
        asc(institutionLinks.startsAt),
        asc(institutionLinks.createdAt),
        asc(institutionLinks.id),
      )
      .limit(limit)
    return rows.map(toRecord)
  }

  async hasInForceSchoolStaff(accountId: string, at: Date): Promise<boolean> {
    const [row] = await this.db
      .select({ id: institutionLinks.id })
      .from(institutionLinks)
      .where(
        and(
          eq(institutionLinks.subjectId, accountId),
          eq(institutionLinks.subjectKind, 'account'),
          eq(institutionLinks.institutionKind, 'escola'),
          ne(institutionLinks.role, 'aluno'),
          institutionLinkInForce(at),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  async findInForce(input: FindInForceInput): Promise<InstitutionLinkRecord[]> {
    const rows = await this.db
      .select()
      .from(institutionLinks)
      .where(
        and(
          eq(institutionLinks.subjectId, input.subjectId),
          input.subjectKind ? eq(institutionLinks.subjectKind, input.subjectKind) : undefined,
          eq(institutionLinks.institutionId, input.institutionId),
          input.role ? eq(institutionLinks.role, input.role) : undefined,
          institutionLinkInForce(input.at),
        ),
      )
      .orderBy(asc(institutionLinks.startsAt), asc(institutionLinks.id))
    return rows.map(toRecord)
  }
}

/** Ativo e no prazo (a mesma régua de `isLinkInForce`). */
export function institutionLinkInForce(at: Date) {
  return and(
    eq(institutionLinks.status, 'active'),
    lte(institutionLinks.startsAt, at),
    or(isNull(institutionLinks.endsAt), gt(institutionLinks.endsAt, at)),
  )
}

function toRecord(row: Row): InstitutionLinkRecord {
  return {
    id: row.id,
    subjectId: row.subjectId,
    subjectKind: row.subjectKind,
    institutionId: row.institutionId,
    institutionKind: row.institutionKind,
    role: row.role,
    grade: row.grade,
    status: row.status,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
