import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import { familyCourseSupplements } from '../../src/domain/access-rights/access-facts'
import { TRIAL_MS, trialSourceId } from '../../src/domain/access-rights/family-trial'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import {
  adultFamilyPackageUntilOn,
  familyPackageIntervalsOn,
  learnerFamilyPackageUntilOn,
} from '../../src/infrastructure/persistence/drizzle/adult-family-package'
import { DrizzleFamilyProfileSourcesReader } from '../../src/infrastructure/persistence/drizzle/family-profile-sources.reader'
import { createFamilyTrial } from '../../src/infrastructure/persistence/drizzle/family-trial'
import { needsPaidSeat } from '../../src/infrastructure/persistence/drizzle/family-trial-contacts'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

test.skipIf(!accessRightsDatabaseUrl)(
  'convite e ativação únicos por família, licenças por perfil e fim do teste',
  async () => {
    const store = await openAccessRightsDatabase()
    try {
      const { db } = store.connection
      let familyId = randomUUID()
      const profileIds = [randomUUID(), randomUUID()]
      let linked = true
      let accountId = randomUUID()
      const actor = { userId: accountId, sessionId: randomUUID() }
      let now = Date.now()
      const proof = () => ({
        accountId,
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 1200).toISOString(),
      })
      let profiles = profileIds
      let selected = profileIds.slice(0, 1)
      const trial = createFamilyTrial(
        db,
        {
          checkoutScope: async () => ({
            op: 'checkout_scope',
            ...proof(),
            family: !linked
              ? null
              : { familyId, familyVersion: 1, profileIds: profiles, legacyAccountIds: [] },
          }),
          selectionScope: async () => ({
            op: 'selection_scope',
            ...proof(),
            familyId,
            profileIds: selected,
            allowed: true,
          }),
        },
        {
          read: async (request) => ({
            state: 'resolved',
            request,
            ...proof(),
            userVersion: 1,
            role: 'customer',
          }),
        },
        () => new Date(now),
      )
      expect(await trial(actor, 'activate')).toEqual({ state: 'hidden' })
      selected = profileIds
      expect(await trial(actor, 'read')).toEqual({ state: 'available', invite: true })
      expect(await trial(actor, 'mute')).toMatchObject({ muted: true, invite: false })
      expect(await trial(actor, 'resume')).toMatchObject({ invite: true })
      const shown = await Promise.all([trial(actor, 'show'), trial(actor, 'show')])
      expect(shown.filter((s) => 'invite' in s && s.invite)).toHaveLength(1)
      expect(await trial(actor, 'read')).toEqual({ state: 'available', invite: false })
      now += 86400000
      const [a, b] = await Promise.all([trial(actor, 'activate'), trial(actor, 'activate')])
      expect(a).toEqual(b)
      expect(a).toMatchObject({
        state: 'active',
        startedAt: new Date(now).toISOString(),
        endsAt: new Date(now + TRIAL_MS).toISOString(),
      })
      const adultAccess = (ids: string[], at: number, lock = false) =>
        db.transaction((tx) => adultFamilyPackageUntilOn(tx, ids, new Date(at).toISOString(), lock))
      const learnerAccess = (profileId: string, at: number) =>
        db.transaction((tx) =>
          learnerFamilyPackageUntilOn(tx, familyId, profileId, new Date(at).toISOString()),
        )
      const pending = (profiles: string[], at: number) =>
        db.transaction((tx) =>
          needsPaidSeat(tx, familyId, profiles, trialSourceId(familyId), new Date(at)),
        )
      expect(await pending(profileIds, now)).toBe(true)
      expect(await pending([randomUUID()], now)).toBe(false)
      expect(await pending([], now)).toBe(false)
      expect(await learnerAccess(randomUUID(), now)).toBeNull()
      for (const id of profileIds) {
        expect(await learnerAccess(id, now)).toBe(now + TRIAL_MS)
        expect(await learnerAccess(id, now + TRIAL_MS)).toBeNull()
      }
      expect(await trial(actor, 'read')).toEqual(a)
      expect(await adultAccess([familyId], now - 1)).toBeNull()
      expect(await adultAccess([randomUUID()], now)).toBeNull()
      expect(await adultAccess([familyId], now)).toBe(now + TRIAL_MS)
      expect(await adultAccess([randomUUID(), familyId], now + TRIAL_MS - 1, true)).toBe(
        now + TRIAL_MS,
      )
      expect(await adultAccess([familyId], now + TRIAL_MS)).toBeNull()
      // MP-11 (Passo 2): o período do pacote entra no T do jogo do adulto, também depois do fim.
      const trialPeriod = {
        startsAt: new Date(now).toISOString(),
        endsAt: new Date(now + TRIAL_MS).toISOString(),
      }
      expect(await familyPackageIntervalsOn(db, [familyId])).toMatchObject([trialPeriod])
      expect(await familyPackageIntervalsOn(db, [randomUUID(), familyId])).toMatchObject([
        trialPeriod,
      ])
      expect(await familyPackageIntervalsOn(db, [randomUUID()])).toEqual([])
      expect(await familyPackageIntervalsOn(db, [])).toEqual([])
      const rights = new DrizzleAccessRightsRepository(db)
      for (const profileId of profileIds) {
        const evidence = await rights.profileEvidence(profileId)
        const selection = {
          profileId,
          action: 'read' as const,
          resource: { kind: 'course' as const, courseId: randomUUID() },
        }
        expect(licenseCoverage(selection, evidence, new Date(now)).state).toBe('covered')
        expect(
          licenseCoverage(
            selection,
            familyCourseSupplements(evidence, profileId, familyId),
            new Date(now),
          ).state,
        ).toBe('covered')
        expect(familyCourseSupplements(evidence, profileId, randomUUID())).toHaveLength(0)
        expect(licenseCoverage(selection, evidence, new Date(now + TRIAL_MS)).state).not.toBe(
          'covered',
        )
        for (const tool of ['pinta', 'molda', 'pensa', 'studio'] as const) {
          expect(
            licenseCoverage(
              { profileId, resource: { kind: 'free_tool', tool }, action: 'start' },
              evidence,
              new Date(now),
            ).state,
          ).toBe('covered')
        }
      }
      now += 5 * 86400000
      expect(await trial(actor, 'remind')).toEqual(a)
      await db.execute(
        sql`insert into members.pensa_boards(id, subject_kind,subject_id,subject_generation,title,revision,request_id,document,updated_at) values(gen_random_uuid(),'adult_account',${accountId},'1','QA',1,gen_random_uuid(),'{}',${new Date(now - 100).toISOString()})`,
      )
      expect(await trial(actor, 'remind')).toEqual(a)
      actor.sessionId = randomUUID()
      const reminders = await Promise.all([trial(actor, 'remind'), trial(actor, 'remind')])
      expect(reminders.filter((r) => r.reminder)).toHaveLength(1)
      now += 2 * 86400000
      expect(await trial(actor, 'activate')).toEqual({ state: 'expired' })
      familyId = randomUUID()
      profiles = []
      selected = []
      expect(await trial(actor, 'activate')).toEqual({ state: 'hidden' })
      linked = false
      accountId = actor.userId = randomUUID()
      expect(await trial(actor, 'activate')).toEqual({ state: 'hidden' })
      expect(await trial(actor, 'read')).toMatchObject({
        state: 'available',
        prepare: true,
        invite: true,
      })
      expect(await trial(actor, 'mute')).toMatchObject({ muted: true, invite: false })
      expect(await trial(actor, 'read')).toMatchObject({ muted: true, invite: false })
      expect(await trial(actor, 'resume')).toMatchObject({ muted: false, invite: true })
      expect(await trial(actor, 'dismiss')).toMatchObject({ invite: false })
      linked = true
      expect(await trial(actor, 'read')).toMatchObject({ invite: false })
      now += 31 * 86400000
      expect(await trial(actor, 'read')).toMatchObject({ invite: true })
      const list = () =>
        new DrizzleFamilyProfileSourcesReader(db).list(familyId, new Date(now), () => {}, {
          cursor: null,
          limit: 10,
        })
      expect((await list()).sources).toHaveLength(0)
      expect((await trial(actor, 'activate')).state).toBe('active')
      const available = (await list()).sources
      expect(available).toHaveLength(1)
      expect(available[0]).toMatchObject({
        profileCapacity: 1,
        allocated: 0,
        endsAt: new Date(now + TRIAL_MS).toISOString(),
      })
      now += TRIAL_MS
      expect((await list()).sources).toHaveLength(0)
      expect((await trial(actor, 'activate')).state).toBe('expired')
    } finally {
      await store.close()
    }
  },
  120000,
)
