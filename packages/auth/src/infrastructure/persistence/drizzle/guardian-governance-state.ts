import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { GuardianGovernanceReceiptSchema } from '@sistemazero/core/family-identity/guardian-governance'
import { UnauthorizedError } from '@sistemazero/core/http'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  FamilyAuthorityUnavailableError,
  GuardianVersionConflictError,
} from '../../../domain/family/family.errors'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import { ParentReauthenticationRequiredError } from '../../../domain/study-access/errors'
import { PARENT_AUTH_MAX_AGE_SECONDS } from '../../../domain/study-access/policy'
import { lockAccountIdentities } from './account-deletion-state'
import type { Database } from './db'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import {
  currentGuardianAuthorityPredicate,
  guardianAuthorityDeadline,
} from './guardian-authority-state'
import { readCurrentRegularSession } from './regular-session-state'
import {
  guardianAuthorities,
  type guardianChanges,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from './schema'
import { isSqlConstraintFailure, isSqlTransientFailure } from './sql-window-failure'

export type GuardianChangeRow = typeof guardianChanges.$inferSelect
export type GuardianTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type GovernanceGuardian = {
  row: typeof profileGuardians.$inferSelect
  until: Date | null
}
export type GuardianCommandContext = {
  profileId: string
  guardians: Map<string, GovernanceGuardian>
  now(): Date
  narrow(until: Date | null): void
  budget(): Promise<void>
}

/** Um único lote factual, sem consulta remota nem uma leitura por responsável. */
export async function readGovernanceGuardiansOn(
  tx: GuardianTransaction,
  profileId: string,
  now: Date,
  budget: () => Promise<void>,
  profileStates: readonly ('active' | 'archived')[] = ['active'],
) {
  await budget()
  return readCurrentGuardiansOn(tx, profileId, now, profileStates)
}

/** Leitor factual compartilhado; a transação chamadora conserva sua janela física original. */
export async function readCurrentGuardiansOn(
  tx: Pick<Database, 'select'>,
  profileId: string,
  now: Date,
  profileStates: readonly ('active' | 'archived')[] = ['active'],
) {
  const rows = await tx
    .select({
      guardian: profileGuardians,
      deadline: guardianAuthorityDeadline(),
      birthDate: profiles.birthDate,
    })
    .from(profileGuardians)
    .innerJoin(users, eq(users.id, profileGuardians.userId))
    .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
    .innerJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .where(
      and(
        currentGuardianAuthorityPredicate(profileGuardians.userId, profileId, now),
        guardianMinorAgePredicate(now),
        inArray(profiles.status, [...profileStates]),
        inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
      ),
    )
    .orderBy(asc(profileGuardians.userId))
    .limit(101)
  if (rows.length > 100) throw new FamilyAuthorityUnavailableError()
  return new Map<string, GovernanceGuardian>(
    rows.map((row) => {
      const ends = [
        row.guardian.endsAt,
        row.deadline,
        guardianParentalAgeDeadline(row.birthDate, now, null),
      ].filter((value): value is Date => value !== null)
      return [
        row.guardian.userId,
        {
          row: row.guardian,
          until: ends.length ? new Date(Math.min(...ends.map((value) => value.getTime()))) : null,
        },
      ]
    }),
  )
}

export function requireGovernanceGuardian(
  context: GuardianCommandContext,
  userId: string,
  permission?: 'manage_consents',
) {
  const guardian = context.guardians.get(userId)
  if (!guardian || (permission && !guardian.row.permissions.includes(permission)))
    throw new ProfileNotFoundError()
  context.narrow(guardian.until)
  context.now()
  return guardian
}

export function governanceReceipt(row: GuardianChangeRow, now: Date) {
  return GuardianGovernanceReceiptSchema.parse({
    changeId: row.id,
    profileId: row.profileId,
    kind: row.kind,
    requestedByUserId: row.requestedByUserId,
    targetUserId: row.targetUserId,
    state:
      row.state === 'pending' && row.expiresAt !== null && row.expiresAt <= now
        ? 'expired'
        : row.state,
    version: row.version,
    guardianAuthorizationVersion: row.resultGuardianVersion ?? row.targetGuardianVersion,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt?.toISOString() ?? null,
    completedAt: row.completedAt?.toISOString() ?? null,
  })
}

async function activeGuardianIds(
  tx: GuardianTransaction,
  profileId: string,
  budget: () => Promise<void>,
) {
  await budget()
  const rows = await tx
    .select({ userId: profileGuardians.userId })
    .from(profileGuardians)
    .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.state, 'active')))
    .orderBy(asc(profileGuardians.userId))
    .limit(101)
  if (rows.length > 100) throw new FamilyAuthorityUnavailableError()
  return rows.map((row) => row.userId)
}

/** Contas → perfil → SID regular. A janela inclui cada espera e permanece a original. */
export async function writeGuardianChange<T>(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  resolve: (
    tx: GuardianTransaction,
    budget: () => Promise<void>,
  ) => Promise<{ profileId: string; parties: readonly string[] }>,
  execute: (tx: GuardianTransaction, context: GuardianCommandContext) => Promise<T>,
  profileStates: readonly ('active' | 'archived')[] = ['active'],
) {
  const window = createAuthorityWindow({
    clock,
    unavailable: () => new FamilyAuthorityUnavailableError(),
  })
  try {
    const result = await db.transaction(async (tx) => {
      const budget = async () => {
        const remaining = `${window.remainingMs()}ms`
        await tx.execute(
          sql`select set_config('statement_timeout',${remaining},true),set_config('lock_timeout',${remaining},true)`,
        )
        window.current()
      }
      await budget()
      const selected = await resolve(tx, budget)
      const original = await activeGuardianIds(tx, selected.profileId, budget)
      const accounts = new Set([actor.userId, ...selected.parties, ...original])
      await lockAccountIdentities(tx, [...accounts], budget)
      await budget()
      const [profile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(eq(profiles.id, selected.profileId), inArray(profiles.status, [...profileStates])),
        )
        .for('update')
      if (!profile) throw new ProfileNotFoundError()
      const currentIds = await activeGuardianIds(tx, profile.id, budget)
      if (currentIds.some((id) => !accounts.has(id))) throw new FamilyAuthorityUnavailableError()
      await budget()
      await tx
        .select({ id: refreshTokenFamilies.id })
        .from(refreshTokenFamilies)
        .where(
          and(
            eq(refreshTokenFamilies.id, actor.sessionId),
            eq(refreshTokenFamilies.userId, actor.userId),
          ),
        )
        .for('update')
      await budget()
      const now = window.current()
      const session = await readCurrentRegularSession(tx, { actor }, now)
      if (
        !session ||
        session.app === 'escola' ||
        (session.authenticatedAt && session.authenticatedAt > now)
      )
        throw new UnauthorizedError('Entre novamente na sua conta.')
      if (!session.authenticatedAt) throw new ParentReauthenticationRequiredError()
      const recentUntil = new Date(
        session.authenticatedAt.getTime() + PARENT_AUTH_MAX_AGE_SECONDS * 1000,
      )
      if (recentUntil <= now) throw new ParentReauthenticationRequiredError()
      window.narrow(session.expiresAt)
      window.narrow(recentUntil)
      const guardians = await readGovernanceGuardiansOn(
        tx,
        profile.id,
        window.current(),
        budget,
        profileStates,
      )
      const value = await execute(tx, {
        profileId: profile.id,
        guardians,
        now: window.current,
        narrow: window.narrow,
        budget,
      })
      await budget()
      window.current()
      return value
    })
    window.current()
    return result
  } catch (cause) {
    if (isSqlTransientFailure(cause)) throw new FamilyAuthorityUnavailableError()
    if (
      isSqlConstraintFailure(cause, [
        'guardian_changes_pkey',
        'guardian_changes_response_uq',
        'guardian_review_cases_pkey',
        'guardian_review_cases_review_nonce_uq',
        'guardian_review_cases_accept_nonce_uq',
      ])
    )
      throw new GuardianVersionConflictError()
    throw cause
  }
}

export function assertGovernanceVersion(
  guardian: GovernanceGuardian,
  expected: number,
  authorityId?: string,
) {
  if (
    guardian.row.authorizationVersion !== expected ||
    (authorityId && guardian.row.authorityDecisionRef !== authorityId)
  )
    throw new GuardianVersionConflictError()
}
