import { randomUUID } from 'node:crypto'
import {
  type GuardianAuthorizationDecision,
  GuardianAuthorizationDecisionSchema,
} from '@sistemazero/core/family-identity'
import { TooManyRequestsError } from '@sistemazero/core/http'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, lte, or, sql } from 'drizzle-orm'
import type {
  RecognizedStudyProfile,
  StudyAccessRepository,
  StudyCodeInput,
  StudyGrant,
  StudyPurgeResult,
} from '../../../domain/ports/study-access-repository.port'
import {
  DeviceOtherFamilyError,
  ParentReauthenticationRequiredError,
  StudyAccessRequiredError,
  StudyAuthorityUnavailableError,
  StudyGrantClosedError,
  StudyPinError,
} from '../../../domain/study-access/errors'
import {
  CONTINUOUS_STUDY_DAYS,
  isRecentParentAuth,
  PARENT_AUTH_MAX_AGE_SECONDS,
  STUDY_ATTEMPT_LIMIT,
  STUDY_ATTEMPT_WINDOW_MS,
  STUDY_DEVICE_TTL_MS,
  STUDY_PIN_LIMIT,
  STUDY_PIN_LOCK_MS,
  studyAccessExpiresAt,
} from '../../../domain/study-access/policy'
import { createBunPasswordHasher } from '../../security/bun-password-hasher'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { DrizzleGuardianAuthorizationRepository } from './guardian-authorization.repository'
import { readCurrentParentSession } from './parent-session-state'
import {
  auditLogs,
  familyAccounts,
  familyMembers,
  profiles,
  refreshTokenFamilies,
  studyAttempts,
  studyCodes,
  studyDevices,
  studyGrantHistory,
  studyGrants,
  studyProfilePins,
  users,
} from './schema'
import {
  deviceBindingPredicate,
  deviceStudyCustodyPredicate,
  familyStudyStatePredicate,
  profileDelegationScope,
  profileDelegationValid,
  profileStudyCustodyPredicate,
} from './study-custody-state'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export interface StudyAccessRepositoryOptions {
  clock?: () => Date
  /** Linhas por DELETE da purga (bounded sob o `statement_timeout`). */
  purgeBatchSize?: number
  /** Teto de lotes por tabela em UM ciclo; o resto fica para o ciclo seguinte. */
  purgeMaxBatches?: number
}

/**
 * O lock do aparelho serializa autorizações e alternâncias entre irmãos. ⚠️ Ordem dos locks:
 * sempre APARELHO antes de AUTORIZAÇÃO (é a ordem do `activate`); invertida, um encerramento
 * concorrente com uma troca de irmão vira deadlock.
 */
export class DrizzleStudyAccessRepository implements StudyAccessRepository {
  private readonly clock: () => Date
  private readonly purgeBatchSize: number
  private readonly purgeMaxBatches: number

  constructor(
    private readonly db: Database,
    options: StudyAccessRepositoryOptions = {},
  ) {
    this.clock = options.clock ?? (() => new Date())
    this.purgeBatchSize = options.purgeBatchSize ?? 5_000
    this.purgeMaxBatches = options.purgeMaxBatches ?? 20
  }

  async forgetAsParent(
    actor: GuardianAuthorizationDecision['actor'],
    tokenHash: string,
  ): Promise<void> {
    const startedAt = this.clock()
    const current = () => {
      const now = this.clock()
      if (
        !Number.isFinite(now.getTime()) ||
        now < startedAt ||
        now.getTime() >= startedAt.getTime() + 2000
      )
        throw new StudyAuthorityUnavailableError()
      return now
    }
    try {
      await this.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('lock_timeout', ${`${2000 - (current().getTime() - startedAt.getTime())}ms`}, true)`,
        )
        await lockProfileAccount(tx, actor.userId)
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, actor.userId))
          .for('update')
        const hint = await readStudyDevice(tx, tokenHash, current())
        const linkedProfiles = async (deviceId: string) => {
          const rows = await tx
            .selectDistinct({ id: studyGrants.profileId })
            .from(studyGrants)
            .where(eq(studyGrants.deviceId, deviceId))
            .union(
              tx
                .select({ id: studyGrantHistory.profileId })
                .from(studyGrantHistory)
                .where(eq(studyGrantHistory.deviceId, deviceId)),
            )
          return rows.map((row) => row.id).sort()
        }
        const profileIds = hint ? await linkedProfiles(hint.id) : []
        if (profileIds.length)
          await tx
            .select({ id: profiles.id })
            .from(profiles)
            .where(inArray(profiles.id, profileIds))
            .orderBy(asc(profiles.id))
            .for('update')
        await tx
          .select({ id: refreshTokenFamilies.id })
          .from(refreshTokenFamilies)
          .where(eq(refreshTokenFamilies.id, actor.sessionId))
          .for('update')
        const parentUntil = await requireRecentParent(tx, actor, current())
        if (parentUntil <= current().getTime()) throw new StudyAuthorityUnavailableError()
        if (!hint) return
        await lockDevice(tx, hint.id)
        const device = await readStudyDevice(tx, tokenHash, current())
        if (!device || device.id !== hint.id) throw new StudyAccessRequiredError()
        const actualProfiles = await linkedProfiles(device.id)
        if (actualProfiles.some((id) => !profileIds.includes(id)))
          throw new StudyAccessRequiredError()
        const validate = async () => {
          const now = current()
          let validUntil = await requireRecentParent(tx, actor, now)
          if (!actualProfiles.length) {
            if (device.accountUserId !== actor.userId) {
              if (!device.familyId) throw new StudyAccessRequiredError()
              const [member] = await tx
                .select({ id: familyMembers.userId, endsAt: familyMembers.endsAt })
                .from(familyMembers)
                .where(
                  and(
                    eq(familyMembers.familyId, device.familyId),
                    eq(familyMembers.userId, actor.userId),
                    lte(familyMembers.startsAt, now),
                    or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
                    sql`'manage_family' = any(${familyMembers.permissions})`,
                  ),
                )
                .limit(1)
              if (!member) throw new StudyAccessRequiredError()
              if (member.endsAt) validUntil = Math.min(validUntil, member.endsAt.getTime())
            }
          }
          for (const profileId of actualProfiles) {
            const answer = await new DrizzleGuardianAuthorizationRepository(tx).authorize(
              {
                actor,
                profileId,
                permission: 'organize_activities',
              },
              now,
            )
            if (!answer.allowed) {
              if (!device.familyId && device.accountUserId !== actor.userId)
                throw new DeviceOtherFamilyError()
              throw new StudyAccessRequiredError()
            }
            if (Date.parse(answer.validUntil) <= current().getTime())
              throw new StudyAccessRequiredError()
            validUntil = Math.min(validUntil, Date.parse(answer.validUntil))
          }
          if (validUntil <= current().getTime()) throw new StudyAuthorityUnavailableError()
        }
        await validate()
        if (device.activeSessionId) await revokeFamily(tx, device.activeSessionId, current())
        await tx.delete(studyDevices).where(eq(studyDevices.id, device.id))
        await tx.insert(auditLogs).values({
          id: randomUUID(),
          actorId: actor.userId,
          action: 'auth.study.device_forgotten',
          method: 'DELETE',
          path: '/auth/study-access/device',
          targetId: device.id,
          status: 200,
          createdAt: current(),
        })
        await validate()
      })
    } catch (cause) {
      throwStudyDatabaseError(cause)
    }
  }

  async hasPin(profileId: string) {
    const [row] = await this.db
      .select({ profileId: studyProfilePins.profileId })
      .from(studyProfilePins)
      .where(eq(studyProfilePins.profileId, profileId))
      .limit(1)
    return Boolean(row)
  }

  async setPinAsParent(authority: GuardianAuthorizationDecision, pin: string | null) {
    const profileId = authority.profileId
    const pinHash = pin === null ? null : await createBunPasswordHasher().hash(pin)
    await this.withParentAuthority(authority, async (tx) => {
      if (pinHash === null) {
        await tx.delete(studyProfilePins).where(eq(studyProfilePins.profileId, profileId))
      } else {
        await tx
          .insert(studyProfilePins)
          .values({ profileId, pinHash })
          .onConflictDoUpdate({
            target: studyProfilePins.profileId,
            set: { pinHash, failures: 0, blockedUntil: null },
          })
      }
      await recordParentStudyAction(
        tx,
        authority,
        pinHash === null ? 'pin_removed' : 'pin_set',
        profileId,
        this.clock(),
      )
    })
  }

  async createAsParent(
    authority: GuardianAuthorizationDecision,
    input: Parameters<StudyAccessRepository['createAsParent']>[1],
  ): Promise<StudyGrant | null> {
    return this.withParentAuthority(authority, async (tx) => {
      const target = input.kind === 'code' ? input.code : input
      if (
        target.accountUserId !== authority.actor.userId ||
        target.profileId !== authority.profileId
      )
        throw new StudyAccessRequiredError()
      if (input.kind === 'code') {
        await insertCode(tx, input.code, this.clock())
        await recordParentStudyAction(tx, authority, 'code_created', input.code.id, this.clock())
        return null
      }
      const grant = await createCurrentGrant(tx, input)
      if (grant)
        await recordParentStudyAction(tx, authority, 'device_authorized', grant.id, this.clock())
      return grant
    })
  }

  async updateAsParent(
    authority: GuardianAuthorizationDecision,
    grantId: string,
    input: Parameters<StudyAccessRepository['updateAsParent']>[2],
  ): Promise<boolean> {
    return this.withParentAuthority(authority, async (tx) => {
      const [target] = await tx
        .select()
        .from(studyGrants)
        .where(and(eq(studyGrants.id, grantId), eq(studyGrants.profileId, authority.profileId)))
        .limit(1)
      if (!target) {
        const [archived] = await tx
          .select({ id: studyGrantHistory.id })
          .from(studyGrantHistory)
          .where(
            and(
              eq(studyGrantHistory.id, grantId),
              eq(studyGrantHistory.profileId, authority.profileId),
            ),
          )
          .limit(1)
        if (!archived) return false
        if (input.action === 'revoke') return true
        throw new StudyGrantClosedError()
      }
      if (target.revokedAt && input.action !== 'revoke') throw new StudyGrantClosedError()
      await lockDevice(tx, target.deviceId)
      if (
        input.action === 'renew' &&
        !(await activeProfile(tx, target.accountUserId, target.profileId, this.clock()))
      )
        throw new StudyAccessRequiredError()
      const changed = await updateGrant(tx, target.accountUserId, grantId, input, this.clock())
      if (changed) await recordParentStudyAction(tx, authority, input.action, grantId, this.clock())
      return changed
    })
  }

  private async withParentAuthority<T>(
    authorityInput: GuardianAuthorizationDecision,
    effect: (tx: Transaction) => Promise<T>,
  ): Promise<T> {
    const authority = GuardianAuthorizationDecisionSchema.parse(authorityInput)
    const startedAt = this.clock()
    const current = () => {
      const now = this.clock(),
        until = Date.parse(authority.validUntil)
      if (
        !Number.isFinite(now.getTime()) ||
        now < startedAt ||
        until <= now.getTime() ||
        until > startedAt.getTime() + 2000
      )
        throw new StudyAuthorityUnavailableError()
      return now
    }
    if (
      !authority.allowed ||
      authority.authorizationVersion === null ||
      authority.permission !== 'organize_activities'
    )
      throw new StudyAccessRequiredError()
    current()
    try {
      return await this.db.transaction(async (tx) => {
        const remaining = Date.parse(authority.validUntil) - current().getTime()
        await tx.execute(sql`select set_config('lock_timeout', ${`${remaining}ms`}, true)`)
        // Same actor → user → profile order as invitation/revocation. Device follows these locks.
        await lockProfileAccount(tx, authority.actor.userId)
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, authority.actor.userId))
          .for('update')
        await tx
          .select({ id: profiles.id })
          .from(profiles)
          .where(eq(profiles.id, authority.profileId))
          .for('update')
        await tx
          .select({ id: refreshTokenFamilies.id })
          .from(refreshTokenFamilies)
          .where(eq(refreshTokenFamilies.id, authority.actor.sessionId))
          .for('update')
        const validate = async () => {
          const now = current()
          const parentUntil = await requireRecentParent(tx, authority.actor, now)
          const answer = await new DrizzleGuardianAuthorizationRepository(tx).authorize(
            {
              actor: authority.actor,
              profileId: authority.profileId,
              permission: authority.permission,
            },
            now,
          )
          if (
            !answer.allowed ||
            answer.authorizationVersion !== authority.authorizationVersion ||
            !(await activeProfile(tx, authority.actor.userId, authority.profileId, now))
          )
            throw new StudyAccessRequiredError()
          if (parentUntil <= current().getTime()) throw new StudyAuthorityUnavailableError()
        }
        await validate()
        const result = await effect(tx)
        // An expired lease or a delayed SQL effect rolls the whole mutation back.
        await validate()
        return result
      })
    } catch (cause) {
      throwStudyDatabaseError(cause)
    }
  }

  async createCode(input: StudyCodeInput): Promise<void> {
    await this.db.transaction(async (tx) => {
      await lockProfileAccount(tx, input.accountUserId)
      await insertCode(tx, input, this.clock())
    })
  }

  async redeemCode(input: {
    codeHash: string
    deviceHash: string
    expectedProfileId?: string
    now: Date
  }): Promise<StudyGrant | null> {
    const [hint] = await this.db
      .select({ accountUserId: studyCodes.accountUserId })
      .from(studyCodes)
      .where(eq(studyCodes.codeHash, input.codeHash))
      .limit(1)
    if (!hint) return null
    return this.db.transaction(async (tx) => {
      await lockProfileAccount(tx, hint.accountUserId)
      const [code] = await tx
        .select()
        .from(studyCodes)
        .where(
          and(
            eq(studyCodes.codeHash, input.codeHash),
            gt(studyCodes.expiresAt, input.now),
            isNull(studyCodes.revokedAt),
          ),
        )
        .for('update')
        .limit(1)
      if (!code || (input.expectedProfileId && code.profileId !== input.expectedProfileId))
        return null
      if (!(await activeProfile(tx, code.accountUserId, code.profileId, input.now))) return null
      if (code.consumedAt) {
        // Só o MESMO navegador recupera uma resposta perdida. Outro não reutiliza o código.
        const [existing] = await tx
          .select()
          .from(studyDevices)
          .where(
            and(
              eq(studyDevices.tokenHash, input.deviceHash),
              gt(studyDevices.expiresAt, input.now),
            ),
          )
          .limit(1)
        if (!existing || code.consumedDeviceId !== existing.id || !code.grantId) return null
        const [grant] = await tx
          .select()
          .from(studyGrants)
          .where(
            and(
              eq(studyGrants.id, code.grantId),
              isNull(studyGrants.revokedAt),
              gt(studyGrants.expiresAt, input.now),
            ),
          )
          .limit(1)
        return grant ?? null
      }
      // Navegador de outra família com acesso vivo LANÇA aqui: o rollback mantém o código
      // intacto para a família certa usar em outro navegador.
      const device = await prepareDevice(
        tx,
        input.deviceHash,
        code.accountUserId,
        code.profileId,
        input.now,
      )
      if (!device) return null
      const grant = await saveGrant(tx, {
        ...code,
        deviceId: device.id,
        continuous: code.durationDays === CONTINUOUS_STUDY_DAYS,
        expiresAt: studyAccessExpiresAt(code.durationDays, input.now),
        now: input.now,
      })
      await tx
        .update(studyCodes)
        .set({ consumedAt: input.now, consumedDeviceId: device.id, grantId: grant.id })
        .where(eq(studyCodes.id, code.id))
      return grant
    })
  }

  async createGrant(input: {
    accountUserId: string
    profileId: string
    deviceHash: string
    label: string
    expiresAt: Date
    now: Date
  }): Promise<StudyGrant | null> {
    return this.db.transaction(async (tx) => {
      await lockProfileAccount(tx, input.accountUserId)
      return createCurrentGrant(tx, input)
    })
  }

  async getDevice(deviceHash: string, now: Date) {
    return readStudyDevice(this.db, deviceHash, now)
  }

  async findGrant(grantId: string) {
    const [grant] = await this.db
      .select(studyGrantProjection(studyGrants))
      .from(studyGrants)
      .where(eq(studyGrants.id, grantId))
      .unionAll(
        this.db
          .select(studyGrantProjection(studyGrantHistory))
          .from(studyGrantHistory)
          .where(eq(studyGrantHistory.id, grantId)),
      )
      .limit(1)
    return grant ?? null
  }

  async recognizedProfiles(deviceHash: string, now: Date): Promise<RecognizedStudyProfile[]> {
    return this.db.transaction(
      async (tx) => {
        const device = await readStudyDevice(tx, deviceHash, now)
        if (!device) return []
        const candidates = await tx
          .select({
            profile: {
              id: profiles.id,
              publicNickname: profiles.publicNickname,
              accountUserId: profiles.accountUserId,
              custodyKind: profiles.custodyKind,
              familyId: profiles.familyId,
              hasGuardianHistory: profileHasGuardianHistory(),
            },
            pinRequired: sql<boolean>`exists(select 1 from ${studyProfilePins} where ${studyProfilePins.profileId} = ${profiles.id})`,
            grant: studyGrants,
          })
          .from(profiles)
          .leftJoin(
            studyGrants,
            and(eq(studyGrants.profileId, profiles.id), eq(studyGrants.deviceId, device.id)),
          )
          .where(
            and(
              eq(profiles.status, 'active'),
              eq(profiles.admissionState, 'ready'),
              or(
                isNotNull(studyGrants.id),
                and(
                  device.accountUserId
                    ? eq(profiles.accountUserId, device.accountUserId)
                    : sql`false`,
                  isNull(profiles.custodyKind),
                  sql`not (${profileHasGuardianHistory()})`,
                ),
              ),
            ),
          )
          .orderBy(profiles.sortOrder, profiles.createdAt, desc(studyGrants.createdAt))
        const checked: { candidate: (typeof candidates)[number]; validUntil: Date | null }[] = []
        const latestByProfile = new Map<string, (typeof candidates)[number]>()
        for (const row of candidates) {
          const previous = latestByProfile.get(row.profile.id)
          if (!previous || (previous.grant?.revokedAt && row.grant && !row.grant.revokedAt))
            latestByProfile.set(row.profile.id, row)
        }
        for (const candidate of latestByProfile.values()) {
          const authorizer = candidate.grant?.accountUserId ?? device.accountUserId
          if (!authorizer || !deviceMatchesProfile(device, candidate.profile, authorizer)) continue
          const authority = await profileDelegationScope(
            tx,
            authorizer,
            candidate.profile.id,
            candidate.profile,
            this.clock(),
          )
          if (authority) checked.push({ candidate, validUntil: authority.validUntil })
        }
        const completedAt = this.clock()
        if (
          !Number.isFinite(completedAt.getTime()) ||
          completedAt < now ||
          completedAt.getTime() >= now.getTime() + 2000
        )
          throw new StudyAuthorityUnavailableError()
        const visible = checked
          .filter((row) => row.validUntil === null || row.validUntil > completedAt)
          .map((row) => row.candidate)
        const live = (grant: StudyGrant | null) =>
          Boolean(grant && !grant.revokedAt && grant.expiresAt > completedAt)
        if (device.expiresAt <= completedAt || !visible.some((row) => live(row.grant))) return []
        const latest = visible
          .map((row) => row.grant)
          .filter((grant): grant is NonNullable<typeof grant> => Boolean(grant?.lastUsedAt))
          .sort(
            (left, right) => (right.lastUsedAt?.getTime() ?? 0) - (left.lastUsedAt?.getTime() ?? 0),
          )[0]
        return visible.map(({ profile, grant, pinRequired }) => ({
          ...(live(grant) && pinRequired ? { pinRequired: true } : {}),
          id: profile.id,
          name: profile.publicNickname ?? 'Criador(a)',
          available: live(grant),
          expiresAt: grant?.expiresAt.toISOString() ?? null,
          revoked: Boolean(grant?.revokedAt),
          lastUsed: Boolean(grant && latest && grant.id === latest.id),
        }))
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async listProfileGrants(profileId: string) {
    return this.db
      .select(studyGrantProjection(studyGrants))
      .from(studyGrants)
      .where(eq(studyGrants.profileId, profileId))
      .unionAll(
        this.db
          .select(studyGrantProjection(studyGrantHistory))
          .from(studyGrantHistory)
          .where(eq(studyGrantHistory.profileId, profileId)),
      )
      .orderBy(sql`"created_at"`)
  }

  async listGrants(accountUserId: string, profileId?: string) {
    return this.db
      .select(studyGrantProjection(studyGrants))
      .from(studyGrants)
      .where(
        and(
          eq(studyGrants.accountUserId, accountUserId),
          profileId ? eq(studyGrants.profileId, profileId) : undefined,
        ),
      )
      .unionAll(
        this.db
          .select(studyGrantProjection(studyGrantHistory))
          .from(studyGrantHistory)
          .where(
            and(
              eq(studyGrantHistory.accountUserId, accountUserId),
              profileId ? eq(studyGrantHistory.profileId, profileId) : undefined,
            ),
          ),
      )
      .orderBy(sql`"created_at"`)
  }

  async activate(
    deviceHash: string,
    profileId: string,
    sessionId: string,
    now: Date,
    pin?: string,
  ): Promise<StudyGrant | null> {
    const [hint] = await this.db
      .select({ accountUserId: studyGrants.accountUserId })
      .from(studyGrants)
      .innerJoin(studyDevices, eq(studyDevices.id, studyGrants.deviceId))
      .where(
        and(
          eq(studyDevices.tokenHash, deviceHash),
          eq(studyGrants.profileId, profileId),
          isNull(studyGrants.revokedAt),
          gt(studyGrants.expiresAt, now),
        ),
      )
      .orderBy(desc(studyGrants.createdAt))
      .limit(1)
    if (!hint) return null
    const result = await this.db.transaction(async (tx) => {
      await lockProfileAccount(tx, hint.accountUserId)
      // Serializa a instalação do primeiro PIN mesmo quando ainda não existe linha.
      await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .for('share')
      const [device] = await tx
        .select()
        .from(studyDevices)
        .where(
          and(
            eq(studyDevices.tokenHash, deviceHash),
            gt(studyDevices.expiresAt, now),
            deviceStudyCustodyPredicate(),
          ),
        )
        .for('update')
        .limit(1)
      if (
        !device ||
        !(await activeProfile(tx, hint.accountUserId, profileId, now)) ||
        !(await deviceAllowsProfile(tx, device, profileId, hint.accountUserId))
      )
        return null
      const [grant] = await tx
        .select()
        .from(studyGrants)
        .where(
          and(
            eq(studyGrants.deviceId, device.id),
            eq(studyGrants.profileId, profileId),
            eq(studyGrants.accountUserId, hint.accountUserId),
            isNull(studyGrants.revokedAt),
            gt(studyGrants.expiresAt, now),
          ),
        )
        .for('update')
        .limit(1)
      if (!grant) return null
      const verdict = await verifyStudyPin(tx, profileId, pin, now)
      if (verdict !== 'ok') return verdict
      if (device.activeSessionId) await revokeFamily(tx, device.activeSessionId, now)
      await tx
        .update(studyDevices)
        .set({ activeSessionId: sessionId, activeGrantId: grant.id })
        .where(eq(studyDevices.id, device.id))
      const expiresAt = grant.continuous
        ? new Date(now.getTime() + STUDY_DEVICE_TTL_MS)
        : grant.expiresAt
      if (grant.continuous)
        await tx.update(studyDevices).set({ expiresAt }).where(eq(studyDevices.id, device.id))
      await tx
        .update(studyGrants)
        .set({ lastUsedAt: now, expiresAt })
        .where(eq(studyGrants.id, grant.id))
      return { ...grant, lastUsedAt: now, expiresAt }
    })
    // A falha precisa ser confirmada antes de responder, inclusive entre aparelhos diferentes.
    if (result === 'blocked') throw new TooManyRequestsError(STUDY_PIN_LOCK_MS / 1000)
    if (result === 'invalid' || result === 'missing') throw new StudyPinError(result === 'missing')
    return result
  }

  async suspend(deviceHash: string, now: Date): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [device] = await tx
        .select()
        .from(studyDevices)
        .where(eq(studyDevices.tokenHash, deviceHash))
        .for('update')
        .limit(1)
      if (!device) return
      if (device.activeSessionId) await revokeFamily(tx, device.activeSessionId, now)
      await tx
        .update(studyDevices)
        .set({ activeSessionId: null, activeGrantId: null })
        .where(eq(studyDevices.id, device.id))
    })
  }

  async renew(
    accountUserId: string,
    grantId: string,
    expiresAt: Date,
    now: Date,
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [target] = await tx
        .select({ deviceId: studyGrants.deviceId })
        .from(studyGrants)
        .where(and(eq(studyGrants.accountUserId, accountUserId), eq(studyGrants.id, grantId)))
        .limit(1)
      if (!target) return false
      await lockDevice(tx, target.deviceId)
      return updateGrant(tx, accountUserId, grantId, { action: 'renew', expiresAt }, now)
    })
  }

  async forgetDevice(deviceHash: string, accountUserId: string, now: Date): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [device] = await tx
        .select()
        .from(studyDevices)
        .where(eq(studyDevices.tokenHash, deviceHash))
        .for('update')
        .limit(1)
      if (!device) return
      // O responsável só esquece o navegador da PRÓPRIA família.
      if (device.accountUserId !== accountUserId) throw new DeviceOtherFamilyError()
      if (device.activeSessionId) await revokeFamily(tx, device.activeSessionId, now)
      // As autorizações pertencem ao navegador e saem por cascade. Perfis e progresso não mudam.
      await tx.delete(studyDevices).where(eq(studyDevices.id, device.id))
    })
  }

  async rename(accountUserId: string, grantId: string, label: string): Promise<boolean> {
    return this.db.transaction((tx) =>
      updateGrant(tx, accountUserId, grantId, { action: 'rename', label }, this.clock()),
    )
  }

  async revoke(accountUserId: string, grantId: string, now: Date): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [target] = await tx
        .select({ deviceId: studyGrants.deviceId })
        .from(studyGrants)
        .where(and(eq(studyGrants.accountUserId, accountUserId), eq(studyGrants.id, grantId)))
        .limit(1)
      if (!target) return false
      await lockDevice(tx, target.deviceId)
      return updateGrant(tx, accountUserId, grantId, { action: 'revoke' }, now)
    })
  }

  async revokeOnDevice(deviceHash: string, profileId: string, now: Date): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [device] = await tx
        .select({ id: studyDevices.id })
        .from(studyDevices)
        .where(and(eq(studyDevices.tokenHash, deviceHash), gt(studyDevices.expiresAt, now)))
        .for('update')
        .limit(1)
      if (!device) return
      const revoked = await tx
        .update(studyGrants)
        .set({
          revokedAt: sql`coalesce(${studyGrants.revokedAt}, ${now.toISOString()}::timestamptz)`,
        })
        .where(and(eq(studyGrants.deviceId, device.id), eq(studyGrants.profileId, profileId)))
        .returning({ id: studyGrants.id })
      for (const grant of revoked) await endSessionOfGrant(tx, device.id, grant.id, now)
    })
  }

  async validateSession(
    claim: KidsSessionClaim,
    accountUserId: string,
    profileId: string | null,
    now: Date,
  ): Promise<boolean> {
    // E5: a sessão do crachá da escola tem leitor próprio (`DrizzleSchoolAccessRepository`).
    if (claim.kind !== 'student' || !profileId) return false
    const session = await readCurrentStudentSession(this.db, accountUserId, claim.sessionId, now)
    if (
      !session ||
      session.claim.grantId !== claim.grantId ||
      session.claim.deviceId !== claim.deviceId
    )
      return false
    return (
      (await readCurrentStudyAuthorization(this.db, accountUserId, profileId, session, now)) !==
      null
    )
  }

  async takeAttempt(keyHash: string, now: Date): Promise<boolean> {
    const resetsAt = new Date(now.getTime() + STUDY_ATTEMPT_WINDOW_MS)
    const [attempt] = await this.db
      .insert(studyAttempts)
      .values({ keyHash, count: 1, resetsAt })
      .onConflictDoUpdate({
        target: studyAttempts.keyHash,
        set: {
          count: sql`case when ${studyAttempts.resetsAt} <= ${now.toISOString()}::timestamptz then 1 else ${studyAttempts.count} + 1 end`,
          resetsAt: sql`case when ${studyAttempts.resetsAt} <= ${now.toISOString()}::timestamptz then ${resetsAt.toISOString()}::timestamptz else ${studyAttempts.resetsAt} end`,
        },
      })
      .returning({ count: studyAttempts.count })
    return Boolean(attempt && attempt.count <= STUDY_ATTEMPT_LIMIT)
  }

  async attemptsExhausted(keyHash: string, now: Date): Promise<boolean> {
    const [attempt] = await this.db
      .select({ count: studyAttempts.count })
      .from(studyAttempts)
      .where(and(eq(studyAttempts.keyHash, keyHash), gt(studyAttempts.resetsAt, now)))
      .limit(1)
    return Boolean(attempt && attempt.count >= STUDY_ATTEMPT_LIMIT)
  }

  async deleteExpired(expiredBefore: Date, grantsEndedBefore: Date): Promise<StudyPurgeResult> {
    const size = this.purgeBatchSize
    const codes = await this.drain(async () => {
      const batch = this.db
        .select({ id: studyCodes.id })
        .from(studyCodes)
        .where(lt(studyCodes.expiresAt, expiredBefore))
        .limit(size)
      const deleted = await this.db
        .delete(studyCodes)
        .where(inArray(studyCodes.id, batch))
        .returning({ id: studyCodes.id })
      return deleted.length
    })
    const attempts = await this.drain(async () => {
      const batch = this.db
        .select({ id: studyAttempts.keyHash })
        .from(studyAttempts)
        .where(lt(studyAttempts.resetsAt, expiredBefore))
        .limit(size)
      const deleted = await this.db
        .delete(studyAttempts)
        .where(inArray(studyAttempts.keyHash, batch))
        .returning({ id: studyAttempts.keyHash })
      return deleted.length
    })
    // Encerrada há mais que a retenção, ou vencida (sem encerramento) há mais que ela.
    const grants = await this.drain(async () => {
      const batch = this.db
        .select({ id: studyGrants.id })
        .from(studyGrants)
        .where(
          or(
            and(isNotNull(studyGrants.revokedAt), lt(studyGrants.revokedAt, grantsEndedBefore)),
            and(isNull(studyGrants.revokedAt), lt(studyGrants.expiresAt, grantsEndedBefore)),
          ),
        )
        .limit(size)
      const deleted = await this.db
        .delete(studyGrants)
        .where(inArray(studyGrants.id, batch))
        .returning({ id: studyGrants.id })
      return deleted.length
    })
    const archivedGrants = await this.drain(async () => {
      const batch = this.db
        .select({ id: studyGrantHistory.id })
        .from(studyGrantHistory)
        .where(lt(studyGrantHistory.endedAt, grantsEndedBefore))
        .limit(size)
      const deleted = await this.db
        .delete(studyGrantHistory)
        .where(inArray(studyGrantHistory.id, batch))
        .returning({ id: studyGrantHistory.id })
      return deleted.length
    })
    // Aparelho expirado leva as autorizações restantes por cascade.
    const devices = await this.drain(async () => {
      const batch = this.db
        .select({ id: studyDevices.id })
        .from(studyDevices)
        .where(lt(studyDevices.expiresAt, expiredBefore))
        .limit(size)
      const deleted = await this.db
        .delete(studyDevices)
        .where(inArray(studyDevices.id, batch))
        .returning({ id: studyDevices.id })
      return deleted.length
    })
    return { codes, attempts, grants: grants + archivedGrants, devices }
  }

  /**
   * Repete o lote enquanto ele vier CHEIO, até o teto por ciclo. ⚠️ Um lote só por ciclo
   * (6 h) deixava um backlog grande crescer mais rápido do que a purga apagava.
   */
  private async drain(step: () => Promise<number>): Promise<number> {
    let total = 0
    for (let batch = 0; batch < this.purgeMaxBatches; batch++) {
      const deleted = await step()
      total += deleted
      if (deleted < this.purgeBatchSize) break
    }
    return total
  }
}

async function readStudyDevice(db: Pick<Database, 'select'>, deviceHash: string, now: Date) {
  const [device] = await db
    .select({
      id: studyDevices.id,
      accountUserId: studyDevices.accountUserId,
      familyId: studyDevices.familyId,
      activeSessionId: studyDevices.activeSessionId,
      expiresAt: studyDevices.expiresAt,
    })
    .from(studyDevices)
    .leftJoin(users, eq(users.id, studyDevices.accountUserId))
    .where(
      and(
        eq(studyDevices.tokenHash, deviceHash),
        gt(studyDevices.expiresAt, now),
        deviceStudyCustodyPredicate(),
        or(isNotNull(studyDevices.familyId), activeAccountPredicate()),
      ),
    )
    .limit(1)
  return device ?? null
}

async function activeProfile(
  tx: Transaction,
  accountUserId: string,
  profileId: string,
  now: Date,
): Promise<boolean> {
  const [profile] = await tx
    .select({
      accountUserId: profiles.accountUserId,
      custodyKind: profiles.custodyKind,
      hasGuardianHistory: profileHasGuardianHistory(),
    })
    .from(profiles)
    .innerJoin(users, eq(users.id, accountUserId))
    .where(
      and(
        eq(profiles.id, profileId),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        profileStudyCustodyPredicate(),
        activeAccountPredicate(),
      ),
    )
    .limit(1)
  return profile ? profileDelegationValid(tx, accountUserId, profileId, profile, now) : false
}

async function lockProfileAccount(tx: Transaction, userId: string): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`)
}

/** Uma autorização da família DONA do navegador ainda serve para entrar? */
async function familyHasLiveGrant(tx: Transaction, deviceId: string, now: Date): Promise<boolean> {
  const grants = await tx
    .select({
      profileId: profiles.id,
      authorizerUserId: studyGrants.accountUserId,
      accountUserId: profiles.accountUserId,
      custodyKind: profiles.custodyKind,
      hasGuardianHistory: profileHasGuardianHistory(),
    })
    .from(studyGrants)
    .innerJoin(profiles, eq(profiles.id, studyGrants.profileId))
    .innerJoin(studyDevices, eq(studyDevices.id, studyGrants.deviceId))
    .innerJoin(users, eq(users.id, studyGrants.accountUserId))
    .where(
      and(
        eq(studyGrants.deviceId, deviceId),
        deviceBindingPredicate(),
        deviceStudyCustodyPredicate(),
        isNull(studyGrants.revokedAt),
        gt(studyGrants.expiresAt, now),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        activeAccountPredicate(),
      ),
    )
  for (const grant of grants)
    if (await profileDelegationValid(tx, grant.authorizerUserId, grant.profileId, grant, now))
      return true
  return false
}

async function prepareDevice(
  tx: Transaction,
  tokenHash: string,
  accountUserId: string,
  profileId: string,
  now: Date,
) {
  const scope = await readDeviceScope(tx, accountUserId, profileId)
  if (!scope) return null
  await tx
    .insert(studyDevices)
    .values({
      id: randomUUID(),
      accountUserId,
      ...scope,
      tokenHash,
      expiresAt: new Date(now.getTime() + STUDY_DEVICE_TTL_MS),
    })
    .onConflictDoNothing()
  const [device] = await tx
    .select()
    .from(studyDevices)
    .where(eq(studyDevices.tokenHash, tokenHash))
    .for('update')
    .limit(1)
  if (!device) return null
  const expired = device.expiresAt <= now
  const otherFamily =
    device.familyId !== scope.familyId ||
    (scope.familyId === null && device.accountUserId !== accountUserId)
  // ⚠️ O navegador só fica preso à família anterior enquanto ELA tiver um acesso vivo aqui.
  // Sem isso, o computador emprestado recusava para sempre o código de outra família.
  if (otherFamily && !expired && (await familyHasLiveGrant(tx, device.id, now)))
    throw new DeviceOtherFamilyError()
  // Só chegamos aqui com nova autorização adulta ou um código válido. Credencial expirada
  // ou navegador que troca de família: nada da sessão e das autorizações antigas reabre.
  const reset = expired || otherFamily
  if (reset) {
    if (device.activeSessionId) await revokeFamily(tx, device.activeSessionId, now)
    await tx
      .update(studyGrants)
      .set({ revokedAt: now })
      .where(and(eq(studyGrants.deviceId, device.id), isNull(studyGrants.revokedAt)))
    // Transferência/expiração inicia uma nova credencial persistida. O cookie pode
    // continuar no navegador, mas as referências anteriores nunca são reabertas.
    await tx
      .update(studyDevices)
      .set({ tokenHash: null, retiredAt: now, activeSessionId: null, activeGrantId: null })
      .where(eq(studyDevices.id, device.id))
    const [replacement] = await tx
      .insert(studyDevices)
      .values({
        id: randomUUID(),
        accountUserId,
        ...scope,
        tokenHash,
        expiresAt: new Date(now.getTime() + STUDY_DEVICE_TTL_MS),
      })
      .returning()
    if (!replacement) throw new Error('Nova credencial do aparelho não foi persistida.')
    return replacement
  }
  const [prepared] = await tx
    .update(studyDevices)
    .set({
      expiresAt: new Date(now.getTime() + STUDY_DEVICE_TTL_MS),
    })
    .where(eq(studyDevices.id, device.id))
    .returning()
  return prepared ?? null
}

async function verifyStudyPin(
  tx: Transaction,
  profileId: string,
  pin: string | undefined,
  now: Date,
) {
  const match = eq(studyProfilePins.profileId, profileId)
  const [credential] = await tx.select().from(studyProfilePins).where(match).for('update')
  if (!credential) return 'ok' as const
  if (credential.blockedUntil && credential.blockedUntil > now) return 'blocked' as const
  if (!pin) return 'missing' as const
  if (!(await createBunPasswordHasher().verify(pin, credential.pinHash))) {
    const failures = (credential.blockedUntil ? 0 : credential.failures) + 1
    const blockedUntil =
      failures >= STUDY_PIN_LIMIT ? new Date(now.getTime() + STUDY_PIN_LOCK_MS) : null
    await tx.update(studyProfilePins).set({ failures, blockedUntil }).where(match)
    return blockedUntil ? ('blocked' as const) : ('invalid' as const)
  }
  if (credential.failures)
    await tx.update(studyProfilePins).set({ failures: 0, blockedUntil: null }).where(match)
  return 'ok' as const
}

async function saveGrant(
  tx: Transaction,
  input: {
    accountUserId: string
    profileId: string
    deviceId: string
    label: string
    continuous?: boolean
    expiresAt: Date
    now: Date
  },
): Promise<StudyGrant> {
  const [previous] = await tx
    .select()
    .from(studyGrants)
    .where(
      and(eq(studyGrants.deviceId, input.deviceId), eq(studyGrants.profileId, input.profileId)),
    )
    .for('update')
    .limit(1)
  if (previous && !previous.revokedAt && previous.accountUserId === input.accountUserId) {
    const [renewed] = await tx
      .update(studyGrants)
      .set({
        label: input.label,
        expiresAt: input.expiresAt,
        continuous: input.continuous ?? false,
      })
      .where(eq(studyGrants.id, previous.id))
      .returning()
    if (!renewed) throw new Error('Autorização não foi renovada.')
    return renewed
  }
  if (previous) {
    const revokedAt = previous.revokedAt ?? input.now
    await tx.insert(studyGrantHistory).values({
      ...previous,
      revokedAt,
      endedAt: new Date(Math.min(previous.expiresAt.getTime(), revokedAt.getTime())),
      archivedAt: input.now,
    })
    await endSessionOfGrant(tx, input.deviceId, previous.id, input.now)
    await tx.delete(studyGrants).where(eq(studyGrants.id, previous.id))
  }
  const [grant] = await tx
    .insert(studyGrants)
    .values({
      id: randomUUID(),
      accountUserId: input.accountUserId,
      profileId: input.profileId,
      deviceId: input.deviceId,
      label: input.label,
      continuous: input.continuous ?? false,
      expiresAt: input.expiresAt,
      revokedAt: null,
      lastUsedAt: null,
      createdAt: input.now,
    })
    .returning()
  if (!grant) throw new Error('Autorização não foi persistida')
  return grant
}

async function lockDevice(tx: Transaction, deviceId: string): Promise<void> {
  await tx
    .select({ id: studyDevices.id })
    .from(studyDevices)
    .where(eq(studyDevices.id, deviceId))
    .for('update')
    .limit(1)
}

/** Derruba a sessão infantil aberta no navegador SE ela foi aberta com esta autorização. */
async function endSessionOfGrant(
  tx: Transaction,
  deviceId: string,
  grantId: string,
  now: Date,
): Promise<void> {
  const [device] = await tx
    .select({
      activeSessionId: studyDevices.activeSessionId,
      activeGrantId: studyDevices.activeGrantId,
    })
    .from(studyDevices)
    .where(eq(studyDevices.id, deviceId))
    .limit(1)
  if (!device?.activeSessionId) return
  if (device.activeGrantId !== null) {
    if (device.activeGrantId !== grantId) return
  } else {
    // Sessão produtiva anterior à expansão: só a referência persistida comprova a origem.
    const [family] = await tx
      .select({ context: refreshTokenFamilies.kidsContext })
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, device.activeSessionId))
      .limit(1)
    if (family?.context?.kind !== 'student' || family.context.grantId !== grantId) return
  }
  await revokeFamily(tx, device.activeSessionId, now)
  await tx
    .update(studyDevices)
    .set({ activeSessionId: null, activeGrantId: null })
    .where(eq(studyDevices.id, deviceId))
}

async function revokeFamily(tx: Transaction, familyId: string, now: Date): Promise<void> {
  await tx
    .update(refreshTokenFamilies)
    .set({ revokedAt: now, updatedAt: now })
    .where(and(eq(refreshTokenFamilies.id, familyId), isNull(refreshTokenFamilies.revokedAt)))
}

async function insertCode(tx: Transaction, input: StudyCodeInput, now: Date) {
  if (!(await activeProfile(tx, input.accountUserId, input.profileId, now)))
    throw new StudyAccessRequiredError()
  await tx.insert(studyCodes).values(input)
}

async function createCurrentGrant(
  tx: Transaction,
  input: Parameters<StudyAccessRepository['createGrant']>[0],
) {
  if (!(await activeProfile(tx, input.accountUserId, input.profileId, input.now))) return null
  const device = await prepareDevice(
    tx,
    input.deviceHash,
    input.accountUserId,
    input.profileId,
    input.now,
  )
  if (!device) return null
  return saveGrant(tx, { ...input, deviceId: device.id })
}

async function updateGrant(
  tx: Transaction,
  accountUserId: string,
  grantId: string,
  input: Parameters<StudyAccessRepository['updateAsParent']>[2],
  now: Date,
): Promise<boolean> {
  const filter = and(eq(studyGrants.accountUserId, accountUserId), eq(studyGrants.id, grantId))
  if (input.action === 'renew') {
    const [changed] = await tx
      .update(studyGrants)
      .set({ expiresAt: input.expiresAt, continuous: input.continuous ?? false })
      .where(and(filter, isNull(studyGrants.revokedAt)))
      .returning({ deviceId: studyGrants.deviceId })
    if (!changed) return false
    await tx
      .update(studyDevices)
      .set({ expiresAt: new Date(now.getTime() + STUDY_DEVICE_TTL_MS) })
      .where(eq(studyDevices.id, changed.deviceId))
    return true
  }
  if (input.action === 'rename') {
    const changed = await tx
      .update(studyGrants)
      .set({ label: input.label })
      .where(filter)
      .returning({ id: studyGrants.id })
    return changed.length === 1
  }
  const [changed] = await tx
    .update(studyGrants)
    .set({ revokedAt: sql`coalesce(${studyGrants.revokedAt}, ${now.toISOString()}::timestamptz)` })
    .where(filter)
    .returning({ deviceId: studyGrants.deviceId })
  if (!changed) return false
  await endSessionOfGrant(tx, changed.deviceId, grantId, now)
  return true
}

type DeviceScope = { familyId: string | null }
type BoundDevice = DeviceScope & { accountUserId: string | null }
type CustodyProfile = {
  id: string
  familyId: string | null
  custodyKind: string | null
  /** E5: nulo só no perfil provisório da escola, que nunca casa com um aparelho da família. */
  accountUserId: string | null
}

function deviceMatchesProfile(device: BoundDevice, profile: CustodyProfile, authorizer: string) {
  if (device.familyId !== null)
    return profile.custodyKind === 'family_account' && profile.familyId === device.familyId
  return profile.accountUserId === device.accountUserId && device.accountUserId === authorizer
}

async function deviceAllowsProfile(
  tx: Pick<Database, 'select'>,
  device: BoundDevice,
  profileId: string,
  authorizer: string,
) {
  const [profile] = await tx.select().from(profiles).where(eq(profiles.id, profileId)).limit(1)
  return Boolean(profile && deviceMatchesProfile(device, profile, authorizer))
}

async function readDeviceScope(
  tx: Pick<Database, 'select'>,
  userId: string,
  profileId: string,
): Promise<DeviceScope | null> {
  const [profile] = await tx.select().from(profiles).where(eq(profiles.id, profileId)).limit(1)
  if (!profile) return null
  if (profile.custodyKind === 'family_account' && profile.familyId) {
    const [family] = await tx
      .select({ id: familyAccounts.id })
      .from(familyAccounts)
      .where(and(eq(familyAccounts.id, profile.familyId), familyStudyStatePredicate()))
      .limit(1)
    return family ? { familyId: profile.familyId } : null
  }
  return profile.custodyKind === null && profile.accountUserId === userId
    ? { familyId: null }
    : null
}

async function requireRecentParent(
  tx: Pick<Database, 'select'>,
  actor: GuardianAuthorizationDecision['actor'],
  now: Date,
) {
  const session = await readCurrentParentSession(tx, actor.userId, actor.sessionId, now)
  if (!session) throw new StudyAccessRequiredError()
  if (
    session.authenticatedAt > Math.floor(now.getTime() / 1000) ||
    !isRecentParentAuth(session.authenticatedAt, now)
  )
    throw new ParentReauthenticationRequiredError()
  return Math.min(
    Date.parse(session.expiresAt),
    (session.authenticatedAt + PARENT_AUTH_MAX_AGE_SECONDS + 1) * 1000,
  )
}

function throwStudyDatabaseError(cause: unknown): never {
  const nested = cause && typeof cause === 'object' && 'cause' in cause ? cause.cause : cause
  if (
    nested &&
    typeof nested === 'object' &&
    'code' in nested &&
    ['55P03', '57014'].includes(String(nested.code))
  )
    throw new StudyAuthorityUnavailableError()
  throw cause
}

async function recordParentStudyAction(
  tx: Transaction,
  authority: GuardianAuthorizationDecision,
  action:
    | 'pin_set'
    | 'pin_removed'
    | 'code_created'
    | 'device_authorized'
    | 'renew'
    | 'rename'
    | 'revoke',
  targetId: string,
  now: Date,
) {
  await tx.insert(auditLogs).values({
    id: randomUUID(),
    actorId: authority.actor.userId,
    action: `auth.study.${action}`,
    method:
      action.startsWith('pin_') || action === 'code_created' || action === 'device_authorized'
        ? 'POST'
        : 'PATCH',
    path: `/auth/profiles/${authority.profileId}/study-access`,
    targetId,
    status: 200,
    createdAt: now,
  })
}

function studyGrantProjection(table: typeof studyGrants | typeof studyGrantHistory) {
  return {
    id: table.id,
    accountUserId: table.accountUserId,
    profileId: table.profileId,
    deviceId: table.deviceId,
    continuous: table.continuous,
    label: table.label,
    expiresAt: table.expiresAt,
    revokedAt: table.revokedAt,
    lastUsedAt: table.lastUsedAt,
    createdAt: table.createdAt,
  }
}
