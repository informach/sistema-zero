import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { defaultLessonSection } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import postgres from 'postgres'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../src/domain/learning/learner-profile.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import type { SaveLearningSectionProgress } from '../../src/domain/ports/learning-section-progress-repository.port'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { lockLessonStructure } from '../../src/infrastructure/persistence/drizzle/lesson-structure'
import {
  accessGrants,
  accountDeletionFences,
  canonicalLearnerProfiles,
  courses,
  learningLessonSubjects,
  learningPreferences,
  lessonCompletions,
  lessonEvidence,
  lessonProgress,
  lessonSectionProgress,
  lessonStructures,
  lessons,
  modules,
  profilePreferences,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { openKidsJourneyTestDatabase } from './kids-journey-database'

const target = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !target)
  throw new Error('URL SQL familiar obrigatória.')
if (target) {
  const value = new URL(target)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(value.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(value.pathname)
  )
    throw new Error('Exige PostgreSQL local descartável identificado.')
}
const name = `kids_journey_storage_${randomUUID().replaceAll('-', '')}`,
  base = Date.parse('2026-12-01T00:00:00Z')
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  created = false
function current() {
  if (!connection) throw new Error('Banco ausente.')
  return connection
}
async function rejected(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (e) {
    return e
  }
  throw new Error('Deveria recusar.')
}
function child(shared = false) {
  const creator = randomUUID(),
    profileId = shared ? creator : randomUUID()
  const scope: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor: { userId: randomUUID(), profileId, sessionId: randomUUID() },
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
      authorizationVersion: 1,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  }
  return { creator, profileId, scope }
}
const clock = () => new Date(base)
const preferences = () => new DrizzleLearningPreferencesRepository(current().db, clock)

describe.skipIf(!target)('namespace e janela de armazenamento no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!target) throw new Error('URL ausente.')
    const url = new URL(target)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    if (!/^kids_journey_storage_[0-9a-f]{32}$/.test(name)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = await openKidsJourneyTestDatabase(url.toString())
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin)
      try {
        if (created) await admin.unsafe(`drop database "${name}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })

  test('adulto e criança com mesmo UUID conservam preferências independentes', async () => {
    const c = child(true),
      adult: LearningStorageContext = { kind: 'adult_account', accountId: c.profileId },
      repo = preferences()
    await repo.setPalette(adult, 'pink')
    await repo.setPalette(c.scope, 'green')
    expect(await repo.getPalette(adult)).toBe('pink')
    expect(await repo.getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(2)
    await repo.setPalette(c.scope, null)
    expect(await repo.getPalette(c.scope)).toBeNull()
    expect(await repo.getPalette(adult)).toBe('pink')
  })

  test.each([
    false,
    true,
  ])('cerca do login não impede escrita infantil, UUID compartilhado=%s', async (shared) => {
    const c = child(shared),
      repo = preferences()
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const adult: LearningStorageContext = { kind: 'adult_account', accountId: c.creator }
    expect(await rejected(() => repo.setPalette(adult, 'orange'))).toBeInstanceOf(ForbiddenError)
    expect(await rejected(() => repo.getPalette(adult))).toBeInstanceOf(ForbiddenError)
    await repo.setPalette(c.scope, 'teal')
    expect(await repo.getPalette(c.scope)).toBe('teal')
    expect(
      (
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(c.creator)
    expect(await current().db.select().from(accessGrants)).toHaveLength(0)
  })

  test('cerca infantil terminal não fecha a identidade adulta com UUID igual', async () => {
    const c = child(true),
      repo = preferences(),
      adult: LearningStorageContext = { kind: 'adult_account', accountId: c.profileId }
    await repo.setPalette(c.scope, 'green')
    await repo.setPalette(adult, 'pink')
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.setPalette(c.scope, 'orange'))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(await rejected(() => repo.getPalette(c.scope))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    await repo.setPalette(adult, 'purple')
    expect(await repo.getPalette(adult)).toBe('purple')
    expect(
      (
        await current()
          .db.select()
          .from(learningPreferences)
          .where(eq(learningPreferences.subjectId, c.profileId))
      ).find((r) => r.subjectKind === 'learner_profile')?.palette,
    ).toBe('green')
  })

  test('outro guardião conserva mesma proveniência e mudança do criador é recusada', async () => {
    const c = child(),
      repo = preferences()
    await repo.setPalette(c.scope, 'green')
    const next = {
      ...c.scope,
      scope: {
        ...c.scope.scope,
        actor: { ...c.scope.scope.actor, userId: randomUUID(), sessionId: randomUUID() },
        authorizationVersion: 2,
      },
    }
    await repo.setPalette(next, 'orange')
    expect(await repo.getPalette(c.scope)).toBe('orange')
    expect(
      await rejected(() =>
        repo.setPalette(
          {
            ...next,
            scope: {
              ...next.scope,
              identity: { ...next.scope.identity, creatorAccountSnapshotId: randomUUID() },
            },
          },
          'pink',
        ),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      (
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(c.creator)
  })

  test('janela vencida antes da gravação não classifica nem altera o perfil', async () => {
    const c = child(),
      repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(base + 2000))
    expect(await rejected(() => repo.setPalette(c.scope, 'pink'))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('preferência antiga de teste não vira origem, namespace ou cópia implícita', async () => {
    const c = child(),
      repo = preferences()
    await current()
      .db.insert(profilePreferences)
      .values({ userId: c.profileId, accountId: c.creator, palette: 'orange', updatedAt: clock() })
    expect(await repo.getPalette(c.scope)).toBeNull()
    await repo.setPalette(c.scope, 'teal')
    expect(
      (
        await current()
          .db.select()
          .from(profilePreferences)
          .where(eq(profilePreferences.userId, c.profileId))
      )[0]?.palette,
    ).toBe('orange')
  })

  test('purga antiga recusa dados canônicos antes de instalar cerca do login', async () => {
    const c = child(),
      repo = preferences()
    await repo.setPalette(c.scope, 'green')
    expect(
      await rejected(() =>
        new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
          accountId: c.creator,
          userIds: [c.creator, c.profileId],
          cleanup: {
            id: randomUUID(),
            prefixes: ['synthetic/'],
            createdAt: clock(),
            notBefore: clock(),
          },
        }),
      ),
    ).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
    expect(await repo.getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, c.creator)),
    ).toHaveLength(0)
  })

  test('purga legada de adulto sem criança canônica remove somente suas novas preferências', async () => {
    const accountId = randomUUID(),
      c = child(),
      repo = preferences()
    await repo.setPalette({ kind: 'adult_account', accountId }, 'orange')
    await repo.setPalette(c.scope, 'green')
    await new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
      accountId,
      userIds: [accountId],
      cleanup: {
        id: randomUUID(),
        prefixes: ['synthetic/'],
        createdAt: clock(),
        notBefore: clock(),
      },
    })
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, accountId)),
    ).toHaveLength(0)
    expect(await repo.getPalette(c.scope)).toBe('green')
  })

  async function waitForWrite() {
    for (let i = 0; i < 200; i++) {
      const rows = await current().db.execute(
        sql`select 1 from pg_stat_activity where datname = current_database() and wait_event = 'advisory'`,
      )
      if (rows.length) return
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    throw new Error('Escrita não esperou a trava real.')
  }

  async function sectionFixture(
    audience: 'kids' | 'adult' = 'kids',
    learner: 'child' | 'parents' = 'child',
  ) {
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      sectionId = randomUUID(),
      revision = randomUUID()
    await current()
      .db.insert(courses)
      .values({
        id: courseId,
        slug: `subject-${courseId}`,
        title: 'Aula sintética',
        audience,
        learner,
        status: 'published',
        createdAt: clock(),
        updatedAt: clock(),
      })
    await current().db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: clock(),
      updatedAt: clock(),
    })
    await current()
      .db.insert(lessons)
      .values({
        id: lessonId,
        moduleId,
        courseId,
        slug: `section-${lessonId}`,
        title: 'Aula',
        sortOrder: 0,
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
    await current()
      .db.insert(lessonStructures)
      .values({
        lessonId,
        revision,
        sections: [
          {
            ...defaultLessonSection(sectionId, 'Cor', []),
            completion: { version: 1, blockIds: [], platformAction: 'change-theme' },
          },
        ],
      })
    const input: SaveLearningSectionProgress = {
      lessonId,
      structureRevision: revision,
      records: [
        {
          sectionId,
          revision: 'f'.repeat(32),
          completedAt: clock().toISOString(),
          projectPassed: false,
        },
      ],
      blockRevisions: [],
      evidence: {
        id: randomUUID(),
        kind: 'platform_action',
        blockId: null,
        sectionId,
        revision: 'f'.repeat(32),
        createdAt: clock().toISOString(),
        payload: { action: 'change-theme', passed: true, palette: 'green' },
      },
    }
    return { courseId, lessonId, sectionId, input }
  }

  test('progresso e evidência usam a origem A, preservam a criança após cerca A e isolam adulto com UUID igual', async () => {
    const c = child(true),
      kids = await sectionFixture(),
      adult = await sectionFixture('adult'),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save({ kind: 'adult_account', accountId: c.creator }, adult.input)
    expect(
      await repo.read({ kind: 'adult_account', accountId: c.creator }, adult.lessonId),
    ).toHaveLength(1)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    await repo.save(c.scope, kids.input)
    const nextScope = {
      ...c.scope,
      scope: {
        ...c.scope.scope,
        actor: { ...c.scope.scope.actor, userId: randomUUID(), sessionId: randomUUID() },
      },
    }
    expect(await repo.read(nextScope, kids.lessonId)).toHaveLength(1)
    expect(
      (
        await current()
          .db.select()
          .from(lessonEvidence)
          .where(eq(lessonEvidence.lessonId, kids.lessonId))
      )[0]?.accountId,
    ).toBe(c.creator)
    expect(
      await rejected(() => repo.save({ kind: 'adult_account', accountId: c.creator }, adult.input)),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.save(nextScope, kids.input))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, adult.lessonId)),
    ).toHaveLength(1)
  })

  test('público da aula e proveniência divergentes são recusados sem evidência ou conclusão novas', async () => {
    const c = child(),
      kids = await sectionFixture(),
      adult = await sectionFixture('adult'),
      parents = await sectionFixture('kids', 'parents'),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    expect(await rejected(() => repo.save(c.scope, adult.input))).toBeInstanceOf(ForbiddenError)
    expect(await rejected(() => repo.read(c.scope, parents.lessonId))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(
      await rejected(() =>
        repo.save({ kind: 'adult_account', accountId: c.profileId }, kids.input),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await repo.save({ kind: 'adult_account', accountId: c.creator }, parents.input)
    expect(
      await repo.read({ kind: 'adult_account', accountId: c.creator }, parents.lessonId),
    ).toHaveLength(1)
    await current()
      .db.insert(lessonSectionProgress)
      .values({
        userId: c.profileId,
        accountId: randomUUID(),
        lessonId: kids.lessonId,
        sectionId: kids.sectionId,
        revision: 'f'.repeat(32),
        projectPassed: false,
        completedAt: null,
      })
    expect(await rejected(() => repo.read(c.scope, kids.lessonId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await rejected(() => repo.save(c.scope, kids.input))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, kids.lessonId)),
    ).toHaveLength(0)
  })

  test('editar o catálogo depois da conclusão não reclassifica progresso infantil como adulto com mesmo UUID', async () => {
    const c = child(true),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save(c.scope, fixture.input)
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, fixture.courseId))
    expect(
      await rejected(() =>
        repo.read({ kind: 'adult_account', accountId: c.creator }, fixture.lessonId),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test.each([
    'navigation',
    'completion',
    'watched',
  ] as const)('fato legado isolado de %s não é classificado pelo catálogo ou UUID', async (kind) => {
    const c = child(true),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    expect(await repo.read(c.scope, fixture.lessonId)).toEqual([])
    if (kind === 'navigation')
      await new DrizzleLearningRepository(current().db).saveNavigation(
        { userId: c.profileId, accountId: c.creator },
        fixture.lessonId,
        fixture.sectionId,
      )
    if (kind === 'completion')
      await current().db.insert(lessonCompletions).values({
        id: randomUUID(),
        userId: c.profileId,
        lessonId: fixture.lessonId,
        courseId: fixture.courseId,
        completedAt: clock(),
      })
    if (kind === 'watched')
      await current().db.insert(lessonProgress).values({
        id: randomUUID(),
        userId: c.profileId,
        lessonId: fixture.lessonId,
        courseId: fixture.courseId,
        positionSeconds: 20,
        updatedAt: clock(),
      })
    expect(await rejected(() => repo.read(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await rejected(() => repo.save(c.scope, fixture.input))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('excluir aula preserva namespace do histórico que não tem FK para o catálogo', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save(c.scope, fixture.input)
    await current().db.delete(lessons).where(eq(lessons.id, fixture.lessonId))
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('binding existente não esconde divergência posterior na proveniência do progresso', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save(c.scope, fixture.input)
    await current()
      .db.update(lessonSectionProgress)
      .set({ accountId: randomUUID() })
      .where(eq(lessonSectionProgress.lessonId, fixture.lessonId))
    expect(await rejected(() => repo.read(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(await rejected(() => repo.save(c.scope, fixture.input))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('salvar progresso e editar aula obedecem à mesma ordem advisory antes da linha da aula', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const admin = current()
      .db.transaction(async (tx) => {
        await tx.execute(sql`set local lock_timeout='400ms'`)
        await lockLessonStructure(tx, fixture.lessonId)
        locked.resolve()
        await release.promise
        await tx
          .update(lessons)
          .set({ title: 'Título atualizado' })
          .where(eq(lessons.id, fixture.lessonId))
      })
      .then(
        () => null,
        (e) => e,
      )
    await locked.promise
    const pending = repo.save(c.scope, fixture.input).then(
      () => null,
      (e) => e,
    )
    try {
      await waitForWrite()
      release.resolve()
      expect(await admin).toBeNull()
      expect(await pending).toBeNull()
    } finally {
      release.resolve()
      await admin
      await pending
    }
    expect(await repo.read(c.scope, fixture.lessonId)).toHaveLength(1)
  })

  test('prazo vencido durante INSERT da evidência desfaz evidência, conclusão e classificação', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      lock = 'storage-test:section-evidence-insert'
    let time = base
    const repo = new DrizzleLearningSectionProgressRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_section_evidence() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:section-evidence-insert',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_section_evidence before insert on members.lesson_evidence for each row execute function members.test_block_section_evidence()`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = repo.save(c.scope, fixture.input).then(
      () => null,
      (e) => e,
    )
    try {
      await waitForWrite()
      time = base + 2000
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_section_evidence on members.lesson_evidence`,
      )
      await current().db.execute(sql`drop function members.test_block_section_evidence()`)
    }
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test.each([
    'owner_lock',
    'insert',
  ] as const)('prazo vencido durante %s desfaz preferência e classificação', async (stage) => {
    const c = child(),
      context = {
        ...c.scope,
        scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
      }
    let time = base
    const repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(time))
    const lock =
      stage === 'insert' ? 'storage-test:preference-insert' : `members-account:${c.creator}`
    if (stage === 'insert') {
      await current().db.execute(
        sql`create function members.test_block_preference_insert() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:preference-insert',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_block_preference_insert before insert on members.learning_preferences for each row execute function members.test_block_preference_insert()`,
      )
    }
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = repo.setPalette(context, 'green').then(
      () => null,
      (e) => e,
    )
    try {
      await waitForWrite()
      // Caller mutation after the await must not extend the captured proof or replace origin.
      context.scope.validUntil = new Date(base + 2000).toISOString()
      context.scope.identity = { ...context.scope.identity, creatorAccountSnapshotId: randomUUID() }
      time = base + 1001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      if (stage === 'insert') {
        await current().db.execute(
          sql`drop trigger test_block_preference_insert on members.learning_preferences`,
        )
        await current().db.execute(sql`drop function members.test_block_preference_insert()`)
      }
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('timeout real segue o prazo restante e retorna indisponibilidade', async () => {
    const c = child(),
      release = Promise.withResolvers<void>(),
      locked = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${c.creator}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const start = Date.now(),
      context = {
        ...c.scope,
        scope: {
          ...c.scope.scope,
          checkedAt: new Date(start).toISOString(),
          validUntil: new Date(start + 800).toISOString(),
        },
      }
    const pending = new DrizzleLearningPreferencesRepository(current().db, () => new Date())
      .setPalette(context, 'green')
      .then(
        () => null,
        (e) => e,
      )
    try {
      await waitForWrite()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })
})
