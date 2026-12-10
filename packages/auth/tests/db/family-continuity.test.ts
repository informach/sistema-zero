import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  FAMILY_CONTINUITY_POLICY_VERSION,
  FamilyContinuityClaimCommandSchema,
  familyContinuityMilestones,
} from '@sistemazero/core/family-continuity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq } from 'drizzle-orm'
import { codeMatchesHash } from '../../src/application/otp/otp-code'
import { FamilyAuthorityUnavailableError } from '../../src/domain/family/family.errors'
import { DrizzleFamilyContinuityRepository } from '../../src/infrastructure/persistence/drizzle/family-continuity.repository'
import { DrizzleLearnerStorageRepository } from '../../src/infrastructure/persistence/drizzle/learner-storage.repository'
import {
  familyAccounts,
  otpCodes,
  profileAdultDelegations,
  profileAdultOwners,
  profileContinuityInvitations,
  profiles,
  refreshTokenFamilies,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudyAccessRepository } from '../../src/infrastructure/persistence/drizzle/study-access.repository'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL obrigatória.')
if (url) {
  const target = new URL(url)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(target.pathname)
  )
    throw new Error('Apenas banco descartável Auth de QA.')
}

async function rejectionOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action()
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}

describe.skipIf(!url)(
  'continuidade: vínculo próprio, contato e delegação no PostgreSQL real',
  () => {
    let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
    beforeAll(async () => {
      if (!url) throw new Error('URL ausente.')
      fixture = await familyShowcaseAuthFixture(url)
    }, 30_000)
    afterAll(async () => {
      await fixture?.close()
    })

    async function setup() {
      const parent = await fixture.session()
      const owner = await fixture.session()
      const profile = await fixture.guarded(parent.userId)
      const birthDate = `${new Date().getUTCFullYear() - 20}-01-01`
      await fixture.connection.db
        .update(profiles)
        .set({ birthDate })
        .where(eq(profiles.id, profile.id))
      const repository = new DrizzleFamilyContinuityRepository(
        fixture.connection.db,
        () => new Date(),
        { maxAttempts: 5, matches: codeMatchesHash },
      )
      const command = {
        requestId: randomUUID(),
        profileId: profile.id,
        recipientEmail: owner.user.email,
      }
      const invitation = await repository.invite(parent, command)
      if (!invitation.token) throw new Error('Convite sintético sem segredo inicial.')
      const claim = FamilyContinuityClaimCommandSchema.parse({
        token: invitation.token,
        code: '012345',
        policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
        acknowledgeOwnProfile: true,
      })
      const otpId = randomUUID()
      await fixture.connection.db.insert(otpCodes).values({
        id: otpId,
        userId: owner.userId,
        purpose: 'step_up',
        codeHash: sha256Hex(claim.code),
        expiresAt: new Date(Date.now() + 600_000),
      })
      return { parent, owner, profile, repository, command, invitation, claim, otpId, birthDate }
    }

    test('somente o titular nominal com código próprio assume; replay não duplica nem recria o segredo', async () => {
      const s = await setup()
      const stranger = await fixture.session()
      const before = await fixture.connection.db
        .select()
        .from(profiles)
        .where(eq(profiles.id, s.profile.id))
      expect((await s.repository.invite(s.parent, s.command)).token).toBeNull()
      expect(await rejectionOf(() => s.repository.claim(stranger, s.claim))).toBeInstanceOf(
        ValidationError,
      )
      expect(await s.repository.claim(s.owner, { ...s.claim, code: '000000' })).toEqual({
        kind: 'invalid_contact_code',
      })
      const [failedOtp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(failedOtp?.attempts).toBe(1)
      expect(failedOtp?.consumedAt).toBeNull()
      const accepted = await s.repository.claim(s.owner, s.claim)
      expect(accepted).toMatchObject({
        kind: 'claimed',
        ownership: { profileId: s.profile.id, userId: s.owner.userId, version: 1 },
      })
      expect(await s.repository.claim(s.owner, s.claim)).toEqual(accepted)
      expect(
        await fixture.connection.db.select().from(profiles).where(eq(profiles.id, s.profile.id)),
      ).toEqual(before)
      const owners = await fixture.connection.db
        .select()
        .from(profileAdultOwners)
        .where(eq(profileAdultOwners.profileId, s.profile.id))
      expect(owners.length).toBe(1)
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.consumedAt instanceof Date).toBe(true)
      const [invitation] = await fixture.connection.db
        .select()
        .from(profileContinuityInvitations)
        .where(eq(profileContinuityInvitations.id, s.command.requestId))
      expect(invitation?.recipientEmail).toBeNull()
      expect(
        await fixture.connection.db
          .select()
          .from(profileAdultDelegations)
          .where(eq(profileAdultDelegations.profileId, s.profile.id)),
      ).toEqual([])
    })

    test('tentativas erradas são confirmadas, travam o código e nunca criam titularidade', async () => {
      const s = await setup()
      for (let attempt = 0; attempt < 5; attempt++)
        expect(await s.repository.claim(s.owner, { ...s.claim, code: '000000' })).toEqual({
          kind: 'invalid_contact_code',
        })
      expect(await s.repository.claim(s.owner, s.claim)).toEqual({ kind: 'invalid_contact_code' })
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.attempts).toBe(5)
      expect(otp?.consumedAt instanceof Date).toBe(true)
      expect(
        await fixture.connection.db
          .select()
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, s.profile.id)),
      ).toEqual([])
    })

    test('delegação nasce apenas por escolha do titular, expira aos 25 e retirada recusa replay antigo', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const command = {
        profileId: s.profile.id,
        guardianUserId: s.parent.userId,
        expectedVersion: 0,
        permissions: ['read_progress' as const],
      }
      expect(await s.repository.delegate(s.owner, command)).toEqual({ version: 1 })
      const [delegation] = await fixture.connection.db
        .select()
        .from(profileAdultDelegations)
        .where(
          and(
            eq(profileAdultDelegations.profileId, s.profile.id),
            eq(profileAdultDelegations.guardianUserId, s.parent.userId),
          ),
        )
      expect(delegation?.expiresAt.toISOString()).toBe(
        familyContinuityMilestones(s.birthDate)?.dependentUntil,
      )
      expect(
        await s.repository.delegate(s.owner, { ...command, expectedVersion: 1, permissions: [] }),
      ).toEqual({ version: 2 })
      expect(await rejectionOf(() => s.repository.delegate(s.owner, command))).toBeInstanceOf(
        ValidationError,
      )
      const [revoked] = await fixture.connection.db
        .select()
        .from(profileAdultDelegations)
        .where(
          and(
            eq(profileAdultDelegations.profileId, s.profile.id),
            eq(profileAdultDelegations.guardianUserId, s.parent.userId),
          ),
        )
      expect(revoked?.permissions).toEqual([])
      expect(revoked?.version).toBe(2)
      expect(revoked?.revokedAt instanceof Date).toBe(true)
    })

    test('estourar a janela desfaz também o consumo OTP e o vínculo', async () => {
      const s = await setup()
      const start = Date.now()
      let reads = 0
      const repository = new DrizzleFamilyContinuityRepository(
        fixture.connection.db,
        () => new Date(start + (++reads >= 3 ? 3_000 : 0)),
        { maxAttempts: 5, matches: codeMatchesHash },
      )
      expect(await rejectionOf(() => repository.claim(s.owner, s.claim))).toBeInstanceOf(
        FamilyAuthorityUnavailableError,
      )
      expect(
        await fixture.connection.db
          .select()
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, s.profile.id)),
      ).toEqual([])
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.consumedAt).toBeNull()
    })

    test('o titular emite e resgata estudo próprio; fim da família não troca autoria nem revoga identidade', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const now = new Date()
      const code = {
        id: randomUUID(),
        codeHash: sha256Hex('ABCDEFGHJK'),
        accountUserId: s.owner.userId,
        profileId: s.profile.id,
        label: 'Meu acesso',
        durationDays: 30,
        expiresAt: new Date(now.getTime() + 600_000),
      }
      await s.repository.createOwnStudyCode(s.owner, code)
      const study = new DrizzleStudyAccessRepository(fixture.connection.db, {
        clock: () => new Date(),
      })
      const deviceHash = sha256Hex(randomUUID())
      const grant = await study.redeemCode({ codeHash: code.codeHash, deviceHash, now: new Date() })
      if (!grant) throw new Error('Código próprio não gerou autorização de estudo.')
      expect(grant.accountUserId).toBe(s.owner.userId)
      expect(grant.profileId).toBe(s.profile.id)
      const sessionId = randomUUID()
      expect(await study.activate(deviceHash, s.profile.id, sessionId, new Date())).toMatchObject({
        id: grant.id,
      })
      await fixture.connection.db.insert(refreshTokenFamilies).values({
        id: sessionId,
        userId: s.owner.userId,
        kidsContext: { kind: 'student', sessionId, deviceId: grant.deviceId, grantId: grant.id },
        expiresAt: grant.expiresAt,
      })
      const storage = new DrizzleLearnerStorageRepository(fixture.connection.db, () => new Date())
      const actor = { userId: s.owner.userId, profileId: s.profile.id, sessionId }
      const expected = {
        state: 'resolved',
        identity: {
          kind: 'learner_profile',
          profileId: s.profile.id,
          creatorAccountSnapshotId: s.profile.creator.id,
        },
      }
      expect(await storage.read(actor)).toMatchObject(expected)
      const [profile] = await fixture.connection.db
        .select()
        .from(profiles)
        .where(eq(profiles.id, s.profile.id))
      if (!profile?.familyId) throw new Error('Família sintética ausente.')
      await fixture.connection.db
        .update(familyAccounts)
        .set({ state: 'closed', principalUserId: null })
        .where(eq(familyAccounts.id, profile.familyId))
      // A identidade continua; este recibo não concede nem renova a fonte financeira no Members.
      expect(await storage.read(actor)).toMatchObject(expected)
      expect(await study.recognizedProfiles(deviceHash, new Date())).toMatchObject([
        { id: s.profile.id, available: true },
      ])
    })
  },
)
