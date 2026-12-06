/** PostgreSQL/projection real. The job authority frame is a labeled synthetic fixture. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorization,
  type ParentReportAuthorizationRequest,
} from '@sistemazero/core/parent-report-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { CurrentParentReportDelivery } from '../../src/domain/guardians/parent-report-delivery-context'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { DrizzleParentReportFactsReader } from '../../src/infrastructure/persistence/drizzle/parent-report-facts.reader'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  gamificationProfiles,
  kidsJourneyEarned,
  parentReportPrefs,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'
import { openOwnedKidsJourneyTestDatabase } from './owned-kids-journey-database'

const configured = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL local de teste obrigatória.')
type ParentReportChildIdentity = Extract<
  ParentReportAuthorization['result'],
  { state: 'authorized' }
>['children'][number]['identity']
const birth = '2025-01-01T00:00:00.123456Z',
  clock = () => new Date()
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!configured)('fatos periódicos — propósito próprio e geração no Postgres', () => {
  let database: Awaited<ReturnType<typeof openOwnedKidsJourneyTestDatabase>> | undefined
  const current = () => {
    if (!database) throw new Error('Banco próprio ausente.')
    return database
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const target = new URL(configured)
    target.pathname = '/kids_journey_parent_report_fixture'
    database = await openOwnedKidsJourneyTestDatabase(target.toString())
    await publishKidsSeedForTest(database.db)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  }, 10_000)
  async function child(anchor = true) {
    const profileId = randomUUID(),
      creator = profileId,
      guardian = randomUUID(),
      now = clock()
    await current()
      .db.insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: creator, createdAt: now })
    await current().db.insert(kidsJourneyEarned).values({
      userId: profileId,
      accountId: creator,
      level: 'coder',
      capabilities: [],
      policyVersion: 1,
      updatedAt: now,
    })
    await current()
      .db.insert(gamificationProfiles)
      .values([
        {
          id: randomUUID(),
          userId: profileId,
          accountId: creator,
          audience: 'kids',
          xp: 7,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: randomUUID(),
          userId: profileId,
          accountId: profileId,
          audience: 'adult',
          xp: 999,
          createdAt: now,
          updatedAt: now,
        },
      ])
    if (anchor)
      await current().db.execute(sql`
      insert into members.creation_subject_generations(subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,generation_hash,source_frame_sha256,accepted_at)
      values('learner_profile',${profileId}::uuid,${creator}::uuid,${birth}::timestamptz,
        encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1','learner_profile',${profileId}::uuid,${creator}::uuid,${birth}::text)::text,'UTF8')),'hex'),${'a'.repeat(64)},clock_timestamp())`)
    return { profileId, creator, guardian }
  }
  /**
   * Revisão do C3: o perfil que a família assumiu da escola. O registro, a Jornada e a
   * gamificação têm a conta nula e a origem da matrícula; a geração é a da origem institucional.
   */
  async function takenFromSchool() {
    const profileId = randomUUID(),
      guardian = randomUUID(),
      now = clock(),
      provenance = {
        kind: 'institution' as const,
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      },
      origin = institutionalProfileProvenance(
        { kind: 'learner_profile', profileId, creatorAccountSnapshotId: null, provenance },
        birth,
      )
    await current()
      .db.insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: null, ...origin, createdAt: now })
    await current().db.insert(kidsJourneyEarned).values({
      userId: profileId,
      accountId: null,
      institutionOriginSha256: origin.institutionOriginSha256,
      level: 'coder',
      capabilities: [],
      policyVersion: 1,
      updatedAt: now,
    })
    await current().db.insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: profileId,
      accountId: null,
      institutionOriginSha256: origin.institutionOriginSha256,
      audience: 'kids',
      xp: 40,
      createdAt: now,
      updatedAt: now,
    })
    await current().db.execute(sql`
      insert into members.creation_subject_generations(subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,institution_origin_sha256,generation_hash,source_frame_sha256,accepted_at)
      values('learner_profile',${profileId}::uuid,null,${birth}::timestamptz,${origin.institutionOriginSha256},
        encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-institution-v1','learner_profile',${profileId}::uuid,${origin.institutionOriginSha256}::text,${birth}::text)::text,'UTF8')),'hex'),${'a'.repeat(64)},clock_timestamp())`)
    return { profileId, guardian, provenance }
  }
  function scope(
    f: Awaited<ReturnType<typeof child>>,
    generation = birth,
    ttl = 2000,
    identity?: ParentReportChildIdentity,
  ) {
    const started = Date.now(),
      request: ParentReportAuthorizationRequest = {
        purpose: 'weekly_parent_report_v1',
        operationId: randomUUID(),
        guardianId: f.guardian,
        profileIds: [f.profileId],
        window: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(started + ttl).toISOString(),
        },
      },
      result: ParentReportAuthorization['result'] = {
        state: 'authorized',
        recipient: {
          accountId: f.guardian,
          email: 'synthetic@example.invalid',
          name: 'Responsável',
          generationCreatedAt: birth,
        },
        children: [
          {
            identity: identity ?? {
              kind: 'learner_profile',
              profileId: f.profileId,
              creatorAccountSnapshotId: f.creator,
            },
            generationCreatedAt: generation,
            name: 'Criança',
            authorizationVersion: 1,
            basis: 'guardian',
          },
        ],
      },
      frame: ParentReportAuthorization = {
        source: 'auth-weekly-parent-report-v1',
        request,
        result,
        validUntil: request.window.validUntil,
        snapshotHash: sha256Hex(canonicalParentReportAuthorization({ request, result })),
      }
    return CurrentParentReportDelivery.capture({ frame, request, started, clock })
  }
  const reader = () => new DrizzleParentReportFactsReader(current().db)
  const read = (input: CurrentParentReportDelivery, observedAt = input.request.window.checkedAt) =>
    reader().read(input, { observedAt })
  test('A fechado e UUID adulto=P não mudam os fatos infantis autorizados a B', async () => {
    const f = await child()
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.creator, createdAt: clock() })
    const snapshot = await read(scope(f))
    expect(snapshot.disabled).toBe(false)
    const facts = snapshot.facts
    expect(facts).toHaveLength(1)
    expect(facts[0]?.profileId).toBe(f.profileId)
    expect(facts[0]?.gamification?.xp).toBe(7)
    expect(facts[0]?.gamification?.accountId).toBe(f.creator)
    expect(facts[0]?.week.xpEarned).toBe(0)
  })
  test('revisão do C3: o perfil assumido da escola (fatos sem conta) entra no resumo; outra matrícula não', async () => {
    const taken = await takenFromSchool()
    const institutionalScope = (provenance = taken.provenance) =>
      scope(
        { profileId: taken.profileId, creator: taken.profileId, guardian: taken.guardian },
        birth,
        2000,
        {
          kind: 'learner_profile',
          profileId: taken.profileId,
          creatorAccountSnapshotId: null,
          provenance,
        },
      )
    const snapshot = await read(institutionalScope())
    expect(snapshot.facts).toHaveLength(1)
    expect(snapshot.facts[0]?.profileId).toBe(taken.profileId)
    expect(snapshot.facts[0]?.gamification?.xp).toBe(40)
    expect(snapshot.facts[0]?.gamification?.accountId).toBeNull()
    // A mesma identidade com outra matrícula nunca lê os fatos deste perfil.
    expect(
      await failure(
        read(institutionalScope({ ...taken.provenance, registrationId: randomUUID() })),
      ),
    ).toMatchObject({ code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
  })
  test('geração divergente, ausência de âncora e exclusão não produzem resumo nem adoção', async () => {
    const f = await child(),
      unqualified = await child(false)
    for (const input of [scope(f, '2025-01-01T00:00:00.123457Z'), scope(unqualified)])
      expect(await failure(read(input))).toMatchObject({
        code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED',
      })
    expect(
      await current().db.execute(
        sql`select 1 from members.creation_subject_generations where subject_kind='learner_profile' and subject_id=${unqualified.profileId}::uuid`,
      ),
    ).toHaveLength(0)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, f.profileId))
    expect(await failure(read(scope(f)))).toMatchObject({
      code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED',
    })
  })
  test('opt-out atual recusa explicitamente antes dos fatos e período futuro não é projetado', async () => {
    const f = await child(false)
    await current()
      .db.insert(parentReportPrefs)
      .values({ accountId: f.guardian, disabled: true, updatedAt: clock() })
    expect(await read(scope(f))).toEqual({ disabled: true, facts: [] })
    const currentScope = scope(f)
    expect(
      await failure(
        read(
          currentScope,
          new Date(Date.parse(currentScope.request.window.checkedAt) + 1).toISOString(),
        ),
      ),
    ).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
  })
  test('lock real do relatório termina na janela original e não retorna snapshot parcial', async () => {
    const f = await child(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.lesson_evidence in access exclusive mode`)
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = failure(read(scope(f)))
    try {
      const until = Date.now() + 1000
      let observed = false
      while (Date.now() < until) {
        const rows = await current().db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%candidate.lesson_id%'`,
        )
        if (rows.length) {
          observed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(observed).toBe(true)
      const error = await pending
      expect(error).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
      expect(JSON.stringify(error)).not.toMatch(/select|params|query/)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect((await read(scope(f))).facts).toHaveLength(1)
  }, 10_000)
})
