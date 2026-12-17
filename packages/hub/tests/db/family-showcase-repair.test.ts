import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { FamilyShowcaseReadContext } from '../../src/domain/showcase/family-showcase-read-context'
import { readFamilyShowcase } from '../../src/infrastructure/persistence/drizzle/family-showcase.reader'
import {
  adultSubject,
  childSubject,
  familyRosterFrame,
  familyShowcaseHubFixture,
} from '../support/family-showcase-v2-fixture'

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL

test.skipIf(!base)(
  'o reparo preserva o dono e a geração, recusa conflitos e não abre a leitura de terceiros',
  async () => {
    if (!base) throw new Error('Apenas banco local')
    const { familyAuthorshipSql } = await import(
      resolve(import.meta.dir, '../../../../scripts/ci/family-authorship-plan.mjs')
    )
    const f = await familyShowcaseHubFixture(base)
    const sql = f.connection.sql
    try {
      // Hub real. Apenas as colunas que comprovam a geração em Auth e Members.
      await sql
        .unsafe(`
    create schema auth; create schema members;
    create table auth.users(id uuid primary key,status text);
    create table auth.profiles(id uuid primary key,account_user_id uuid,created_at timestamptz,status text);
    create table auth.family_identity_backfill_items(profile_id uuid,expected_account_user_id uuid,state text);
    create table auth.learner_removal_operations(profile_id uuid,cancelled_at timestamptz);
    create table auth.profile_creation_intents(profile_id uuid);
    create table auth.profile_guardians(profile_id uuid);
    create table auth.profile_consent_decisions(profile_id uuid);
    create table auth.profile_admissions(profile_id uuid);
    create table members.creation_subject_generations(subject_id uuid);
    create table members.gamification_profiles(user_id uuid);
    create table members.studio_submissions(user_id uuid);
    create table members.canonical_learner_profiles(profile_id uuid primary key,creator_account_snapshot_id uuid,deleted_at timestamptz);
    create table members.subject_domain_origins(subject_id uuid,subject_kind text,creator_account_snapshot_id uuid,auth_created_at timestamptz);
    create table members.learner_profile_erasure_fences(profile_id uuid)`)
        .simple()
      const seed = async () => {
        const profile = randomUUID(),
          owner = randomUUID(),
          subject = childSubject(profile, owner)
        const id = await f.publish(subject, 'kids', false)
        await sql`insert into auth.users values(${owner},'active')`
        await sql`insert into auth.profiles values(${profile},${owner},${subject.subjectCreatedAt},'active')`
        await sql`insert into auth.family_identity_backfill_items values(${profile},${owner},'preserved')`
        await sql`insert into members.canonical_learner_profiles values(${profile},${owner},null)`
        await sql`insert into members.subject_domain_origins values(${profile},'learner_profile',${owner},${subject.subjectCreatedAt})`
        await sql`update hub.threads set author_account_id=null,showcase_idempotency_key=id::text where id=${id}`
        await sql`insert into hub.studio_publication_reservations (id,idempotency_key,play_id,author_id,audience,phase,thread_id,created_at,updated_at) select id,id::text,play_id,author_id,'kids','finalized',id,created_at,created_at from hub.threads where id=${id}`
        return { profile, owner, subject, id }
      }
      const read = async (viewer: string, subject?: ReturnType<typeof childSubject>) => {
        const ctx = await FamilyShowcaseReadContext.capture(
          { userId: viewer, sessionId: randomUUID(), sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
          {
            async read(request) {
              return familyRosterFrame(
                request,
                subject ? [adultSubject(viewer), subject] : [adultSubject(viewer)],
              )
            },
          },
        )
        return readFamilyShowcase(f.connection.db, ctx, 48)
      }
      const good = await seed(),
        stale = await seed(),
        conflict = await seed(),
        removed = await seed(),
        orphan = await seed()
      await sql`update members.subject_domain_origins set auth_created_at=auth_created_at+interval '1 microsecond' where subject_id=${stale.profile}`
      await sql`update hub.studio_publication_reservations set account_id=${randomUUID()} where thread_id=${conflict.id}`
      await sql`insert into members.learner_profile_erasure_fences values(${removed.profile})`
      await sql`delete from auth.profiles where id=${orphan.profile}`
      const audit = async () => {
        const conn = await sql.reserve()
        try {
          const rows = await conn.unsafe(await familyAuthorshipSql()).simple()
          return JSON.parse(JSON.stringify(rows)).find((r: unknown[]) => r[0])?.[0]
            .json_build_object
        } finally {
          conn.release()
        }
      }
      await expect(read(good.owner, good.subject)).rejects.toMatchObject({
        code: 'HUB_SUBJECT_CLASSIFICATION_REQUIRED',
      })
      const plan = await audit()
      expect(plan).toMatchObject({ pending: 5, eligible: 1, missingProfiles: 1 })
      const run = async (digest: string) => {
        const conn = await sql.reserve()
        try {
          await conn.unsafe(await familyAuthorshipSql({ count: 1, digest })).simple()
        } catch (error) {
          await conn`rollback`
          throw error
        } finally {
          conn.release()
        }
      }
      await expect(run('0'.repeat(64))).rejects.toThrow('MURAL_BATCH_CHANGED')
      expect(await audit()).toEqual(plan)
      await run(plan.digest)
      expect((await read(good.owner, good.subject)).items.map((row) => row.threadId)).toEqual([
        good.id,
      ])
      expect((await read(randomUUID())).items).toHaveLength(0)
      expect(
        (
          await read(good.owner, {
            ...good.subject,
            subjectCreatedAt: '2026-01-01T00:00:00.123457Z',
          })
        ).items,
      ).toHaveLength(0)
      expect(await audit()).toMatchObject({ pending: 4, eligible: 0, classifiedKids: 1 })
      await expect(run(plan.digest)).rejects.toThrow('MURAL_BATCH_CHANGED')
      expect(
        await sql`select id from hub.threads where author_account_id is not null`,
      ).toHaveLength(1)
    } finally {
      await f.close()
    }
  },
  30000,
)
